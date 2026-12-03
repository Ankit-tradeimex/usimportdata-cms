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

export async function reorderClientsAction(ids: number[]): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: 'Your session has expired. Please log in again.' };

  const parsed = z.array(z.number().int().positive()).max(500).safeParse(ids);
  if (!parsed.success) return { ok: false, message: 'Invalid order.' };

  try {
    await withAudit(
      async (tx) => {
        for (const [index, id] of parsed.data.entries()) {
          await tx.client.updateMany({
            where: { id, deletedAt: null },
            data: { sortOrder: index + 1 },
          });
        }
      },
      {
        user,
        action: 'update',
        entity: 'client',
        location: 'Happy Clients · Order',
        changes: { order: parsed.data },
      },
    );
    revalidatePath('/clients');
    await revalidatePublicSite([tags.clients()]);
    return { ok: true, message: 'Order saved.' };
  } catch (error) {
    console.error(error);
    return { ok: false, message: 'The order could not be saved.' };
  }
}

export const deleteClientAction = defineAction(
  z.object({ id: z.coerce.number().int().positive() }),
  async ({ id }, user) => {
    const client = await db.client.findFirst({ where: { id, deletedAt: null } });
    if (!client) return { ok: false, message: 'That client no longer exists.' };

    await withAudit((tx) => tx.client.update({ where: { id }, data: { deletedAt: new Date() } }), {
      user,
      action: 'delete',
      entity: 'client',
      entityId: String(id),
      location: `Happy Clients · ${client.name}`,
      changes: { name: client.name, movedToTrash: true },
    });
    revalidatePath('/clients');
    await revalidatePublicSite([tags.clients()]);
    return { message: 'Moved to Trash.' };
  },
);
