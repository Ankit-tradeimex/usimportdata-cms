'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { imageSize } from 'image-size';
import { z } from 'zod';
import { defineAction } from '@/lib/action';
import { withAudit } from '@/lib/audit';
import { db } from '@/lib/db';
import { optionalText, requiredText } from '@/lib/fields';
import { MAX_UPLOAD_BYTES } from '@/lib/media';
import { removeFile, saveFile } from '@/lib/storage';

const MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  svg: 'image/svg+xml',
};
const UNSAFE_SVG = /<script|<foreignObject|<iframe|<embed|<object|javascript:|\son\w+\s*=/i;

const schema = z.object({
  file: z
    .instanceof(File, { error: 'Choose an image' })
    .refine((f) => f.size > 0, 'Choose an image')
    .refine((f) => f.size <= MAX_UPLOAD_BYTES, 'The image must be 5 MB or smaller'),
  altText: requiredText('Alt text', 255, 3),
  folder: optionalText(60),
});

const slugOf = (name: string) =>
  name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50) || 'image';

export const uploadMediaAction = defineAction(schema, async (input, user) => {
  const known = input.folder
    ? await db.mediaFolder.findUnique({ where: { slug: input.folder } })
    : null;
  const folder = known ? known.slug : 'general';
  const buffer = Buffer.from(await input.file.arrayBuffer());

  // the real content decides, not the file name or the type the browser claims
  let info: ReturnType<typeof imageSize>;
  try {
    info = imageSize(buffer);
  } catch {
    return {
      ok: false,
      message: 'That file is not a valid image.',
      fieldErrors: { file: 'That file is not a valid image' },
    };
  }
  const type = info.type ?? '';
  if (!MIME[type]) {
    return {
      ok: false,
      message: 'That image type is not allowed.',
      fieldErrors: { file: 'Use a JPG, PNG, WebP or SVG image' },
    };
  }
  if (type === 'svg' && UNSAFE_SVG.test(buffer.toString('utf8'))) {
    return {
      ok: false,
      message: 'That SVG contains code and was refused.',
      fieldErrors: { file: 'This SVG contains scripts and cannot be uploaded' },
    };
  }

  const now = new Date();
  const key = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${randomBytes(4).toString('hex')}-${slugOf(input.file.name)}.${type}`;
  const url = await saveFile(key, buffer);

  try {
    await withAudit(
      (tx) =>
        tx.media.create({
          data: {
            url,
            fileName: input.file.name.slice(0, 255),
            altText: input.altText,
            mime: MIME[type],
            size: buffer.length,
            width: info.width ?? null,
            height: info.height ?? null,
            folder,
          },
        }),
      {
        user,
        action: 'create',
        entity: 'media',
        entityId: (r) => String(r.id),
        location: `Media · ${folder}`,
        changes: (r) => ({
          url: r.url,
          fileName: r.fileName,
          altText: r.altText,
          size: r.size,
          width: r.width,
          height: r.height,
          folder,
        }),
      },
    );
  } catch (error) {
    await removeFile(url); // no database row, so no orphan file
    throw error;
  }

  revalidatePath('/media');
  return { message: 'Uploaded.' };
});
