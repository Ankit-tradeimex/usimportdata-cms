'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { defineAction } from '@/lib/action';
import { diffObjects, withAudit } from '@/lib/audit';
import { db } from '@/lib/db';

const schema = z.object({
  id: z.coerce.number().int().positive(),
  status: z.enum(['new', 'contacted', 'closed']),
  notes: z.string().max(5000, 'Use at most 5000 characters.').default(''),
});

// status and internal notes of one enquiry. Every change goes to the audit log.
export const updateSubmissionAction = defineAction(schema, async (input, user) => {
  const before = await db.submission.findUnique({ where: { id: input.id } });
  if (!before) return { ok: false, message: 'This enquiry was not found.' };

  const next = { status: input.status, notes: input.notes.trim() || null };
  const changes = diffObjects({ status: before.status, notes: before.notes }, next);
  if (Object.keys(changes).length === 0) return { message: 'Nothing to save. No changes.' };

  await withAudit((tx) => tx.submission.update({ where: { id: before.id }, data: next }), {
    user,
    action: 'update',
    entity: 'submission',
    entityId: String(before.id),
    location: 'Submissions > Update',
    changes,
  });

  revalidatePath('/submissions');
  revalidatePath(`/submissions/${before.id}`);
  return { message: 'Saved.' };
});
