'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { Prisma } from '@/generated/prisma/client';
import { defineAction } from '@/lib/action';
import { withAudit } from '@/lib/audit';
import { db } from '@/lib/db';
import { localeField } from '@/lib/fields';
import { checkMedia } from '@/lib/media-check';
import { PAGE_IMAGE_RULES } from '@/lib/media-rules';
import { PAGE_DEFINITIONS } from '@/lib/page-definitions';
import { buildPageSchema, collectImages } from '@/lib/page-schema';
import { revalidatePublicSite } from '@/lib/revalidate';
import { tags } from '@/lib/tags';

// the section fields differ per page, so they are checked inside, against the page's definition
const schema = z.looseObject({
  intent: z.enum(['save', 'publish']),
  locale: localeField,
  pageKey: z.string().min(1),
});

const FAILED = 'Please fix the highlighted fields.';

export const savePageAction = defineAction(schema, async (input, user) => {
  const { intent, locale } = input;

  const def = PAGE_DEFINITIONS[input.pageKey];
  const page = def ? await db.page.findUnique({ where: { key: def.key } }) : null;
  if (!def || !page) return { ok: false, message: 'That page does not exist.' };

  const parsed = buildPageSchema(def).safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join('.');
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, message: FAILED, fieldErrors };
  }
  const data = parsed.data as Record<string, Record<string, unknown>>;

  // every chosen picture must exist and fit the rules
  const fieldErrors: Record<string, string> = {};
  for (const section of def.sections) {
    for (const img of collectImages(section.fields, data[section.key], section.key)) {
      const problem = await checkMedia(img.id, PAGE_IMAGE_RULES);
      if (problem) fieldErrors[img.path] = problem;
    }
  }
  if (Object.keys(fieldErrors).length > 0) return { ok: false, message: FAILED, fieldErrors };

  const audit = {
    user,
    entity: 'page',
    entityId: `${def.key}:${locale}`,
    location: `Pages · ${def.title} · ${locale.toUpperCase()}`,
    changes: { intent, sections: def.sections.map((s) => s.key), values: data },
  };

  if (intent === 'save') {
    await withAudit(
      async (tx) => {
        for (const [order, s] of def.sections.entries()) {
          const draft = data[s.key] as Prisma.InputJsonValue;
          await tx.section.upsert({
            where: { pageId_key_locale: { pageId: page.id, key: s.key, locale } },
            update: { draft, draftUpdatedAt: new Date(), draftUserName: user.name },
            create: {
              pageId: page.id,
              key: s.key,
              type: s.key,
              order,
              locale,
              content: {},
              status: 'draft',
              draft,
              draftUpdatedAt: new Date(),
              draftUserName: user.name,
            },
          });
        }
      },
      { ...audit, action: 'update' },
    );
    revalidatePath(`/pages/${def.key}`);
    revalidatePath('/pages');
    return { message: 'Draft saved for every tab. The live site is unchanged.' };
  }

  // publish: the form becomes the live content of every section, and the drafts are cleared
  await withAudit(
    async (tx) => {
      for (const [order, s] of def.sections.entries()) {
        const content = data[s.key] as Prisma.InputJsonValue;
        await tx.section.upsert({
          where: { pageId_key_locale: { pageId: page.id, key: s.key, locale } },
          update: {
            content,
            status: 'published',
            draft: Prisma.DbNull,
            draftUpdatedAt: null,
            draftUserName: null,
          },
          create: {
            pageId: page.id,
            key: s.key,
            type: s.key,
            order,
            locale,
            content,
            status: 'published',
          },
        });
      }
      await tx.page.update({ where: { id: page.id }, data: { status: 'published' } });
    },
    { ...audit, action: 'publish' },
  );
  revalidatePath(`/pages/${def.key}`);
  revalidatePath('/pages');

  const refreshed = await revalidatePublicSite([tags.page(def.key, locale)]);
  return {
    message: refreshed.ok
      ? 'Published, and the live site was refreshed.'
      : `Published, but the live site was not refreshed (${refreshed.error}). Press Publish again.`,
  };
});
