'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { withAudit } from '@/lib/audit';
import { db } from '@/lib/db';
import { LOCALES } from '@/lib/locale';
import { PAGE_DEFINITIONS, resolveLayout } from '@/lib/page-definitions';
import { revalidatePublicSite } from '@/lib/revalidate';
import { getCurrentUser } from '@/lib/session';
import { tags } from '@/lib/tags';
import type { FormState } from '@/types/form';

const itemsSchema = z.array(z.object({ key: z.string(), visible: z.boolean() })).max(50);

// saves the order and the Show/Hide switches of a page. Live at once, the same for every language.
export async function saveLayoutAction(pageKey: string, items: { key: string; visible: boolean }[]): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: 'Your session has expired. Please log in again.' };

  const def = PAGE_DEFINITIONS[pageKey];
  const page = def ? await db.page.findUnique({ where: { key: pageKey } }) : null;
  if (!def || !page) return { ok: false, message: 'That page does not exist.' };

  const parsed = itemsSchema.safeParse(items);
  if (!parsed.success) return { ok: false, message: 'Invalid order.' };

  // keep only known sections, locked ones first, and never hide a locked one
  const layout = resolveLayout(def, parsed.data).map((item) => ({
    key: item.key,
    visible: def.locked.includes(item.key) ? true : item.visible,
  }));

  try {
    await withAudit((tx) => tx.page.update({ where: { id: page.id }, data: { layout } }), {
      user,
      action: 'update',
      entity: 'page',
      entityId: def.key,
      location: `Pages · ${def.title} · Order`,
      changes: { layout },
    });
    revalidatePath(`/pages/${def.key}`);
    const refreshed = await revalidatePublicSite(LOCALES.map((l) => tags.page(def.key, l)));
    return {
      ok: true,
      message: refreshed.ok ? 'Saved, and the live site was refreshed.' : `Saved, but the live site was not refreshed (${refreshed.error}).`,
    };
  } catch (error) {
    console.error(error);
    return { ok: false, message: 'The order could not be saved.' };
  }
}
