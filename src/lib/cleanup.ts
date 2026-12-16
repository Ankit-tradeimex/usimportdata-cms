import { db } from '@/lib/db';

/*
  Keeps the database small. Two entry points:
  - runCleanupIfDue(): called after every save. Does the work at most once a day. The "once a day" claim
    is stored in the settings row, so two saves (or two servers) never both run it.
  - runCleanup(): always runs. Used by scripts/cleanup.ts for manual runs.
*/

const DAY = 86_400_000;
const BATCH = 1000; // rows per delete, so one big delete never times out

// reads a number of days from .env; a missing or invalid value uses the default
function days(name: string, fallback: number) {
  const raw = process.env[name];
  const n = raw === undefined || raw === '' ? Number.NaN : Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export const auditRetentionDays = () => days('AUDIT_RETENTION_DAYS', 14);
const trashRetentionDays = () => days('TRASH_RETENTION_DAYS', 30);

// deletes old audit rows in batches (find ids, delete those ids, repeat)
async function purgeAudit(cutoff: Date) {
  let removed = 0;
  for (;;) {
    const rows = await db.auditLog.findMany({
      where: { createdAt: { lt: cutoff } },
      select: { id: true },
      take: BATCH,
    });
    if (rows.length === 0) break;
    const { count } = await db.auditLog.deleteMany({
      where: { id: { in: rows.map((r) => r.id) } },
    });
    removed += count;
    if (count === 0 || rows.length < BATCH) break;
  }
  return removed;
}

export async function runCleanup() {
  const now = Date.now();
  const auditCutoff = new Date(now - auditRetentionDays() * DAY);
  const trashCutoff = new Date(now - trashRetentionDays() * DAY);

  const sessions = await db.session.deleteMany({ where: { expiresAt: { lt: new Date(now) } } });
  const faqs = await db.faq.deleteMany({ where: { deletedAt: { lt: trashCutoff } } });
  const sections = await db.section.deleteMany({ where: { deletedAt: { lt: trashCutoff } } });
  const featured = await db.featured.deleteMany({ where: { deletedAt: { lt: trashCutoff } } });
  const clients = await db.client.deleteMany({ where: { deletedAt: { lt: trashCutoff } } });

  const result = {
    auditLogs: await purgeAudit(auditCutoff),
    sessions: sessions.count,
    faqs: faqs.count,
    sections: sections.count,
    featured: featured.count,
    clients: clients.count,
  };

  // one audit row per run, so you can see when cleanup ran (written directly, so it never triggers another run)
  await db.auditLog.create({
    data: {
      userId: null,
      userName: 'System',
      userEmail: 'system',
      action: 'delete',
      entity: 'cleanup',
      location: 'Automatic cleanup',
      changes: result,
    },
  });

  return result;
}

// Called after saves. Claims today's run in the settings row (one conditional update).
// Only the save that wins the claim runs the cleanup. Never throws.
export async function runCleanupIfDue() {
  try {
    const yesterday = new Date(Date.now() - DAY);
    const claimed = await db.setting.updateMany({
      where: {
        id: 1,
        OR: [{ lastAuditCleanupAt: null }, { lastAuditCleanupAt: { lt: yesterday } }],
      },
      data: { lastAuditCleanupAt: new Date() },
    });
    if (claimed.count === 0) return; // already done in the last day

    const result = await runCleanup();
    console.log('[cleanup] daily run done:', result);
  } catch (error) {
    console.error('[cleanup] failed:', (error as Error).message);
  }
}
