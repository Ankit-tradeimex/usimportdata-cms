'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { defineAction } from '@/lib/action';
import { withAudit } from '@/lib/audit';
import { db } from '@/lib/db';
import { getMediaUsage } from '@/lib/media-usage';
import { revalidatePublicSite } from '@/lib/revalidate';
import { removeFile } from '@/lib/storage';
import { tags } from '@/lib/tags';

const TRASH_TYPES = ['faqs', 'featured', 'clients', 'media'] as const;
const schema = z.object({
  type: z.enum(TRASH_TYPES),
  id: z.coerce.number().int().positive(),
});

const NOT_IN_TRASH = { ok: false as const, message: 'That item is no longer in the Trash.' };

/* ---------- restore: clears the deleted mark, keeps draft or published as it was ---------- */
export const restoreTrashAction = defineAction(schema, async (input, user) => {
  const { type, id } = input;

  if (type === 'faqs') {
    const item = await db.faq.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!item) return NOT_IN_TRASH;
    await withAudit((tx) => tx.faq.update({ where: { id }, data: { deletedAt: null } }), {
      user,
      action: 'restore',
      entity: 'faqs',
      entityId: String(id),
      location: `Trash · FAQ · ${item.locale.toUpperCase()}`,
      changes: { question: item.question },
    });
    revalidatePath('/trash');
    const refreshed = await revalidatePublicSite([tags.faqs(item.locale)]);
    return {
      message: refreshed.ok
        ? 'Restored, and the live site was refreshed.'
        : `Restored, but the live site was not refreshed (${refreshed.error}).`,
    };
  }

  if (type === 'featured') {
    const item = await db.featured.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!item) return NOT_IN_TRASH;
    await withAudit((tx) => tx.featured.update({ where: { id }, data: { deletedAt: null } }), {
      user,
      action: 'restore',
      entity: 'featured',
      entityId: String(id),
      location: 'Trash · As Featured',
      changes: { name: item.name, slug: item.slug },
    });
    revalidatePath('/trash');
    return { message: 'Restored.' };
  }

  if (type === 'clients') {
    const item = await db.client.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!item) return NOT_IN_TRASH;
    await withAudit((tx) => tx.client.update({ where: { id }, data: { deletedAt: null } }), {
      user,
      action: 'restore',
      entity: 'client',
      entityId: String(id),
      location: 'Trash · Happy Clients',
      changes: { name: item.name },
    });
    revalidatePath('/trash');
    return { message: 'Restored.' };
  }

  // media
  const item = await db.media.findFirst({ where: { id, deletedAt: { not: null } } });
  if (!item) return NOT_IN_TRASH;
  await withAudit((tx) => tx.media.update({ where: { id }, data: { deletedAt: null } }), {
    user,
    action: 'restore',
    entity: 'media',
    entityId: String(id),
    location: `Trash · ${item.fileName}`,
    changes: { fileName: item.fileName },
  });
  revalidatePath('/trash');
  revalidatePath('/media');
  return { message: 'Restored.' };
});

/* ---------- delete forever: removed from the database (and the file, for media) ---------- */
export const deleteForeverAction = defineAction(schema, async (input, user) => {
  const { type, id } = input;

  if (type === 'faqs') {
    const item = await db.faq.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!item) return NOT_IN_TRASH;
    await withAudit((tx) => tx.faq.delete({ where: { id } }), {
      user,
      action: 'delete',
      entity: 'faqs',
      entityId: String(id),
      location: 'Trash · Delete forever',
      changes: { question: item.question },
    });
    revalidatePath('/trash');
    return { message: 'Deleted forever.' };
  }

  if (type === 'featured') {
    const item = await db.featured.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!item) return NOT_IN_TRASH;
    await withAudit((tx) => tx.featured.delete({ where: { id } }), {
      user,
      action: 'delete',
      entity: 'featured',
      entityId: String(id),
      location: 'Trash · Delete forever',
      changes: { name: item.name, slug: item.slug },
    });
    revalidatePath('/trash');
    return { message: 'Deleted forever.' };
  }

  if (type === 'clients') {
    const item = await db.client.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!item) return NOT_IN_TRASH;
    await withAudit((tx) => tx.client.delete({ where: { id } }), {
      user,
      action: 'delete',
      entity: 'client',
      entityId: String(id),
      location: 'Trash · Delete forever',
      changes: { name: item.name },
    });
    revalidatePath('/trash');
    return { message: 'Deleted forever.' };
  }

  // media: refuse while any page still uses the image
  const item = await db.media.findFirst({ where: { id, deletedAt: { not: null } } });
  if (!item) return NOT_IN_TRASH;

  const usedIn = (await getMediaUsage([id])).get(id) ?? [];
  if (usedIn.length > 0) {
    return {
      ok: false,
      message: `Not deleted: it is still used in ${usedIn.join(', ')}. Remove it there first.`,
    };
  }

  await withAudit((tx) => tx.media.delete({ where: { id } }), {
    user,
    action: 'delete',
    entity: 'media',
    entityId: String(id),
    location: 'Trash · Delete forever',
    changes: { fileName: item.fileName, url: item.url },
  });

  // the database row is gone; now remove the stored file (a failure here is logged, not shown as a save error)
  try {
    await removeFile(item.url);
  } catch (error) {
    console.error('[trash] file not removed:', (error as Error).message);
  }

  revalidatePath('/trash');
  revalidatePath('/media');
  return { message: 'Deleted forever. The file was removed.' };
});
