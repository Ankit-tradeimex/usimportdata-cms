'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { defineAction } from '@/lib/action';
import { withAudit } from '@/lib/audit';
import { db } from '@/lib/db';
import { revalidatePublicSite } from '@/lib/revalidate';
import { getCurrentUser } from '@/lib/session';
import { tags } from '@/lib/tags';
import type { FormState } from '@/types/form';

// called from the list when a row is dropped in a new place
export async function reorderFeaturedAction(ids: number[]): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: 'Your session has expired. Please log in again.' };

  const parsed = z.array(z.number().int().positive()).max(500).safeParse(ids);
  if (!parsed.success) return { ok: false, message: 'Invalid order.' };

  try {
    await withAudit(
      async (tx) => {
        for (const [index, id] of parsed.data.entries()) {
          await tx.featured.updateMany({
            where: { id, deletedAt: null },
            data: { sortOrder: index + 1 },
          });
        }
      },
      {
        user,
        action: 'update',
        entity: 'featured',
        location: 'As Featured · Order',
        changes: { order: parsed.data },
      },
    );
    revalidatePath('/featured');
    await revalidatePublicSite([tags.featured()]);
    return { ok: true, message: 'Order saved.' };
  } catch (error) {
    console.error(error);
    return { ok: false, message: 'The order could not be saved.' };
  }
}

export const deleteFeaturedAction = defineAction(
  z.object({ id: z.coerce.number().int().positive() }),
  async ({ id }, user) => {
    const entry = await db.featured.findFirst({ where: { id, deletedAt: null } });
    if (!entry) return { ok: false, message: 'That entry no longer exists.' };

    await withAudit(
      (tx) => tx.featured.update({ where: { id }, data: { deletedAt: new Date() } }),
      {
        user,
        action: 'delete',
        entity: 'featured',
        entityId: String(id),
        location: `As Featured · ${entry.name}`,
        changes: { name: entry.name, slug: entry.slug, movedToTrash: true },
      },
    );
    revalidatePath('/featured');
    await revalidatePublicSite([tags.featured()]);
    return { message: 'Moved to Trash.' };
  },
);
