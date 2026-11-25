import 'dotenv/config';
import { createClient } from '@/lib/db';

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY);

const AUDIT_DAYS = Number(process.env.AUDIT_RETENTION_DAYS) || 14;
const TRASH_DAYS = Number(process.env.TRASH_RETENTION_DAYS) || 30;

// the cleanup job may use its own database user, the only one allowed to delete audit rows
const db = createClient(process.env.CLEANUP_DATABASE_URL || process.env.DATABASE_URL!);

async function main() {
  const logs = await db.auditLog.deleteMany({ where: { createdAt: { lt: daysAgo(AUDIT_DAYS) } } });
  const sessions = await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  const faqs = await db.faq.deleteMany({ where: { deletedAt: { lt: daysAgo(TRASH_DAYS) } } });
  const sections = await db.section.deleteMany({
    where: { deletedAt: { lt: daysAgo(TRASH_DAYS) } },
  });
  const featured = await db.featured.deleteMany({
    where: { deletedAt: { lt: daysAgo(TRASH_DAYS) } },
  });
  const clients = await db.client.deleteMany({ where: { deletedAt: { lt: daysAgo(TRASH_DAYS) } } });
  // media files are removed later, together with the stored files, when the Media module exists

  const result = {
    auditLogs: logs.count,
    sessions: sessions.count,
    faqs: faqs.count,
    sections: sections.count,
    featured: featured.count,
    clients: clients.count,
  };

  // the cleanup writes its own audit row, so you can see that it ran
  await db.auditLog.create({
    data: {
      userId: null,
      userName: 'System',
      userEmail: 'system',
      action: 'delete',
      entity: 'cleanup',
      location: 'Cleanup script',
      changes: result,
    },
  });

  console.log('Cleanup done:', result);
}

main()
  .then(() => db.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await db.$disconnect();
    process.exit(1);
  });
