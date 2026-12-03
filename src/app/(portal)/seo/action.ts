'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { Prisma } from '@/generated/prisma/client';
import { defineAction } from '@/lib/action';
import { withAudit } from '@/lib/audit';
import { db } from '@/lib/db';
import {
  checkbox,
  localeField,
  optionalHttpsUrl,
  optionalText,
  requiredText,
  optionalId,
} from '@/lib/fields';
import { revalidatePublicSite } from '@/lib/revalidate';
import { tags } from '@/lib/tags';
import { checkMedia } from '@/lib/media-check';
import { SHARE_IMAGE_RULES } from '@/lib/media-rules';

const schema = z.object({
  intent: z.enum(['save', 'publish']),
  locale: localeField,
  pageKey: z.string().min(1),
  title: requiredText('Meta title', 70),
  description: requiredText('Meta description', 300),
  keywords: optionalText(500),
  canonical: optionalHttpsUrl,
  ogImageId: optionalId,
  noindex: checkbox,
  ogTitle: optionalText(95),
  ogDescription: optionalText(200),
});

export const saveSeoAction = defineAction(schema, async (input, user) => {
  const { intent, locale } = input;

  // the page address comes from our own table, never from the browser
  const page = await db.page.findUnique({ where: { key: input.pageKey } });
  if (!page) return { ok: false, message: 'That page does not exist.' };

  const imageProblem = await checkMedia(input.ogImageId, SHARE_IMAGE_RULES);
  if (imageProblem)
    return {
      ok: false,
      message: 'Please fix the highlighted fields.',
      fieldErrors: { ogImageId: imageProblem },
    };

  const values = {
    title: input.title,
    description: input.description,
    keywords: input.keywords ?? '',
    canonical: input.canonical ?? '',
    noindex: input.noindex,
    ogTitle: input.ogTitle ?? '',
    ogDescription: input.ogDescription ?? '',
    ogImageId: input.ogImageId ? String(input.ogImageId) : '',
  };
  const where = { path_locale: { path: page.path, locale } };
  const audit = {
    user,
    entity: 'seo',
    entityId: `${page.key}:${locale}`,
    location: `SEO · ${page.key} · ${locale.toUpperCase()}`,
    changes: { intent, path: page.path, ...values },
  };

  if (intent === 'save') {
    await withAudit(
      (tx) =>
        tx.seo.upsert({
          where,
          update: { draft: values, draftUpdatedAt: new Date(), draftUserName: user.name },
          create: {
            path: page.path,
            locale,
            status: 'draft',
            draft: values,
            draftUpdatedAt: new Date(),
            draftUserName: user.name,
          },
        }),
      { ...audit, action: 'update' },
    );
    revalidatePath('/seo');
    return { message: 'Draft saved. The live site is unchanged.' };
  }

  // publish: the form becomes the live content and the draft is cleared
  const live = {
    title: values.title,
    description: values.description,
    keywords: input.keywords ?? null,
    canonical: input.canonical ?? null,
    noindex: values.noindex,
    ogImageId: input.ogImageId ?? null,
    ogTitle: input.ogTitle ?? null,
    ogDescription: input.ogDescription ?? null,
  };
  await withAudit(
    (tx) =>
      tx.seo.upsert({
        where,
        update: {
          ...live,
          status: 'published',
          draft: Prisma.DbNull,
          draftUpdatedAt: null,
          draftUserName: null,
        },
        create: { path: page.path, locale, ...live, status: 'published' },
      }),
    { ...audit, action: 'publish' },
  );
  revalidatePath('/seo');

  const refreshed = await revalidatePublicSite([tags.seo(locale)]);
  return {
    message: refreshed.ok
      ? 'Published, and the live site was refreshed.'
      : `Published, but the live site was not refreshed (${refreshed.error}). Press Publish again.`,
  };
});
