'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { defineAction } from '@/lib/action';
import { withAudit } from '@/lib/audit';
import { db } from '@/lib/db';
import {
  checkbox,
  localeField,
  optionalHttpsUrl,
  optionalId,
  optionalText,
  requiredText,
} from '@/lib/fields';
import { checkMedia } from '@/lib/media-check';
import { FEATURED_IMAGE_RULES, FEATURED_LOGO_RULES } from '@/lib/media-rules';
import { revalidatePublicSite } from '@/lib/revalidate';
import { tags } from '@/lib/tags';

const schema = z.object({
  id: optionalId,
  locale: localeField,
  slug: z
    .string({ error: 'Slug is required' })
    .trim()
    .min(1, 'Slug is required')
    .max(80, 'Slug can be at most 80 characters')
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, digits and single hyphens only'),
  name: requiredText('Name', 80),
  logoId: optionalId,
  imageId: optionalId,
  url: optionalHttpsUrl,
  showOnHome: checkbox,
  published: checkbox,
  title: optionalText(120),
  summary: optionalText(400),
  description: optionalText(700),
  metaTitle: optionalText(70),
});

export const saveFeaturedAction = defineAction(schema, async (input, user) => {
  const { locale, slug } = input;

  const existing = input.id
    ? await db.featured.findFirst({ where: { id: input.id, deletedAt: null } })
    : null;
  if (input.id && !existing) return { ok: false, message: 'That entry no longer exists.' };

  const errors: Record<string, string> = {};

  const logoProblem = await checkMedia(input.logoId, FEATURED_LOGO_RULES);
  if (logoProblem) errors.logoId = logoProblem;
  else if (input.published && !input.logoId) errors.logoId = 'Add a logo before publishing';

  const imageProblem = await checkMedia(input.imageId, FEATURED_IMAGE_RULES);
  if (imageProblem) errors.imageId = imageProblem;

  if (existing?.publishedAt && existing.slug !== slug) {
    errors.slug = 'The slug is locked because this entry has been published';
  } else {
    const clash = await db.featured.findFirst({
      where: { slug, ...(existing ? { id: { not: existing.id } } : {}) },
    });
    if (clash)
      errors.slug = clash.deletedAt
        ? 'This slug belongs to an entry in the Trash'
        : 'This slug is already used';
  }

  if (Object.keys(errors).length > 0)
    return { ok: false, message: 'Please fix the highlighted fields.', fieldErrors: errors };

  const shared = {
    slug,
    name: input.name,
    logoId: input.logoId ?? null,
    imageId: input.imageId ?? null,
    url: input.url ?? null,
    showOnHome: input.showOnHome,
    status: input.published ? ('published' as const) : ('draft' as const),
  };
  const texts = {
    title: input.title ?? null,
    summary: input.summary ?? null,
    description: input.description ?? null,
    metaTitle: input.metaTitle ?? null,
  };

  const saved = await withAudit(
    async (tx) => {
      const firstPublish = input.published && !existing?.publishedAt ? new Date() : undefined;

      let entry;
      if (existing) {
        entry = await tx.featured.update({
          where: { id: existing.id },
          data: { ...shared, ...(firstPublish ? { publishedAt: firstPublish } : {}) },
        });
      } else {
        const last = await tx.featured.aggregate({ _max: { sortOrder: true } });
        entry = await tx.featured.create({
          data: {
            ...shared,
            sortOrder: (last._max.sortOrder ?? 0) + 1,
            publishedAt: firstPublish ?? null,
          },
        });
      }

      await tx.featuredText.upsert({
        where: { featuredId_locale: { featuredId: entry.id, locale } },
        update: texts,
        create: { featuredId: entry.id, locale, ...texts },
      });
      return entry;
    },
    {
      user,
      action: existing ? 'update' : 'create',
      entity: 'featured',
      entityId: (r) => String(r.id),
      location: `As Featured · ${input.name} · ${locale.toUpperCase()}`,
      changes: { locale, ...shared, ...texts },
    },
  );

  revalidatePath('/featured');
  const refreshed = await revalidatePublicSite([tags.featured()]);

  if (!existing) redirect(`/featured/${saved.id}`); // a new entry continues on its own page

  return {
    message: refreshed.ok
      ? 'Saved, and the live site was refreshed.'
      : `Saved, but the live site was not refreshed (${refreshed.error}). Press Save again.`,
  };
});
