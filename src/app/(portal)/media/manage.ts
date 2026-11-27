'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { defineAction } from '@/lib/action';
import { diffObjects, withAudit } from '@/lib/audit';
import { db } from '@/lib/db';
import { requiredText } from '@/lib/fields';
import { slugify } from '@/lib/media';
import { getMediaUsage } from '@/lib/media-usage';

const id = z.coerce.number().int().positive();
const folderName = requiredText('Folder name', 60, 2);

export const createFolderAction = defineAction(
  z.object({ name: folderName }),
  async ({ name }, user) => {
    const slug = slugify(name);
    if (!slug)
      return {
        ok: false,
        message: 'Folder not created.',
        fieldErrors: { name: 'Use letters or numbers in the name' },
      };
    if (await db.mediaFolder.findUnique({ where: { slug } })) {
      return {
        ok: false,
        message: 'Folder not created.',
        fieldErrors: { name: 'A folder with this name already exists' },
      };
    }
    await withAudit((tx) => tx.mediaFolder.create({ data: { slug, name } }), {
      user,
      action: 'create',
      entity: 'media_folder',
      entityId: (r) => String(r.id),
      location: 'Media · Folders',
      changes: { name, slug },
    });
    revalidatePath('/media');
    return { message: 'Folder created.' };
  },
);

export const renameFolderAction = defineAction(
  z.object({ id, name: folderName }),
  async (input, user) => {
    const folder = await db.mediaFolder.findUnique({ where: { id: input.id } });
    if (!folder) return { ok: false, message: 'That folder no longer exists.' };

    const clash = await db.mediaFolder.findFirst({
      where: { id: { not: folder.id }, OR: [{ name: input.name }, { slug: slugify(input.name) }] },
    });
    if (clash)
      return {
        ok: false,
        message: 'Not renamed.',
        fieldErrors: { name: 'A folder with this name already exists' },
      };

    await withAudit(
      (tx) => tx.mediaFolder.update({ where: { id: folder.id }, data: { name: input.name } }),
      {
        user,
        action: 'update',
        entity: 'media_folder',
        entityId: String(folder.id),
        location: 'Media · Folders',
        changes: { name: { from: folder.name, to: input.name } },
      },
    );
    revalidatePath('/media');
    return { message: 'Renamed.' };
  },
);

export const deleteFolderAction = defineAction(z.object({ id }), async (input, user) => {
  const folder = await db.mediaFolder.findUnique({ where: { id: input.id } });
  if (!folder) return { ok: false, message: 'That folder no longer exists.' };
  if (folder.slug === 'general')
    return { ok: false, message: 'The General folder cannot be deleted.' };

  const count = await db.media.count({ where: { folder: folder.slug } }); // Trash included
  if (count > 0)
    return {
      ok: false,
      message: `Not deleted: it still has ${count} image(s), including the ones in Trash.`,
    };

  await withAudit((tx) => tx.mediaFolder.delete({ where: { id: folder.id } }), {
    user,
    action: 'delete',
    entity: 'media_folder',
    entityId: String(folder.id),
    location: 'Media · Folders',
    changes: { name: folder.name },
  });
  revalidatePath('/media');
  return { message: 'Deleted.' };
});

/* ---------- one image: edit and delete ---------- */
export const updateMediaAction = defineAction(
  z.object({ id, altText: requiredText('Alt text', 255, 3), folder: z.string().min(1) }),
  async (input, user) => {
    const media = await db.media.findFirst({ where: { id: input.id, deletedAt: null } });
    if (!media) return { ok: false, message: 'That image no longer exists.' };
    if (!(await db.mediaFolder.findUnique({ where: { slug: input.folder } })))
      return { ok: false, message: 'That folder does not exist.' };

    const data = { altText: input.altText, folder: input.folder };
    await withAudit((tx) => tx.media.update({ where: { id: media.id }, data }), {
      user,
      action: 'update',
      entity: 'media',
      entityId: String(media.id),
      location: `Media · ${media.fileName}`,
      changes: diffObjects({ altText: media.altText, folder: media.folder }, data),
    });
    revalidatePath('/media');
    return { message: 'Saved.' };
  },
);

export const deleteMediaAction = defineAction(z.object({ id }), async (input, user) => {
  const media = await db.media.findFirst({ where: { id: input.id, deletedAt: null } });
  if (!media) return { ok: false, message: 'That image no longer exists.' };

  const usedIn = (await getMediaUsage([media.id])).get(media.id) ?? [];
  if (usedIn.length > 0)
    return {
      ok: false,
      message: `Not deleted: it is used in ${usedIn.join(', ')}. Remove it there first.`,
    };

  await withAudit(
    (tx) => tx.media.update({ where: { id: media.id }, data: { deletedAt: new Date() } }),
    {
      user,
      action: 'delete',
      entity: 'media',
      entityId: String(media.id),
      location: `Media · ${media.fileName}`,
      changes: { fileName: media.fileName, url: media.url, movedToTrash: true },
    },
  );
  revalidatePath('/media');
  return { message: 'Moved to Trash.' };
});
