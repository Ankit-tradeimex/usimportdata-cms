import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { diffObjects, withAudit } from '@/lib/audit';

// temporary: creates, edits and deletes a test FAQ, each step with its own audit row
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response('Not logged in', { status: 401 });

  const created = await withAudit(
    {
      user,
      action: 'create',
      entity: 'faq',
      entityId: (f) => String(f.id),
      location: 'Audit test',
      changes: (f) => f,
    },
    (tx) =>
      tx.faq.create({
        data: { question: 'Audit test?', answer: 'First answer', group: 'general' },
      }),
  );

  const before = created;
  const updated = await withAudit(
    {
      user,
      action: 'update',
      entity: 'faq',
      entityId: String(created.id),
      location: 'Audit test',
      changes: (after) => diffObjects(before, after),
    },
    (tx) => tx.faq.update({ where: { id: created.id }, data: { answer: 'Second answer' } }),
  );

  await withAudit(
    {
      user,
      action: 'delete',
      entity: 'faq',
      entityId: String(created.id),
      location: 'Audit test',
      changes: updated,
    },
    (tx) => tx.faq.delete({ where: { id: created.id } }),
  );

  const count = await db.faq.count();
  return Response.json({ ok: true, faqsLeft: count });
}
