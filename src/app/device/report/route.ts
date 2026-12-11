import { writeAudit } from '@/lib/audit';
import { db } from '@/lib/db';
import { reply, sameOrigin } from '@/lib/device-http';
import { getActiveSession } from '@/lib/session';

// POST /api/device/report
// A browser that has a valid session cookie but not the key for it says so here. This is what a copied cookie
// looks like (or a browser whose data was cleared), so it goes into the audit log.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ ok: false, error: 'forbidden' }, 403);

  const active = await getActiveSession();
  if (!active) return reply({ ok: false, error: 'not_logged_in' }, 401);
  const { session } = active;

  // one entry per session every 10 minutes, so this cannot be used to fill the log
  const recent = await db.auditLog.findFirst({
    where: {
      action: 'device_rejected',
      entity: 'session',
      entityId: String(session.id),
      createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) },
    },
    select: { id: true },
  });
  if (!recent) {
    await writeAudit({
      userId: session.user.id,
      userName: session.user.name,
      userEmail: session.user.email,
      action: 'device_rejected',
      entity: 'session',
      entityId: String(session.id),
      location: 'Device check',
      changes: { reason: 'browser_has_no_key' },
    });
  }
  return reply({ ok: true });
}
