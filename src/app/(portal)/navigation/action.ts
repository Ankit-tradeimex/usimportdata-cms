'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { defineAction } from '@/lib/action';
import { withAudit } from '@/lib/audit';
import { checkbox, localeField, requiredText } from '@/lib/fields';
import { revalidatePublicSite } from '@/lib/revalidate';
import { tags } from '@/lib/tags';

// "/about" (a page on this site) or "https://..." (outside). "//x.com" is refused.
const address = z
  .string({ error: 'Address is required' })
  .trim()
  .regex(
    /^(\/(?!\/)\S*|https:\/\/\S+)$/,
    'Use an address starting with / (a page on this site) or https://',
  );

const base = {
  label: requiredText('Label', 120),
  url: address,
  newTab: checkbox,
  visible: checkbox,
};
const flat = z.object(base);
const top = z.object({
  ...base,
  children: z.array(flat).max(15, 'At most 15 sub-links').default([]),
});

const list = (max: number) => z.array(flat).max(max, `At most ${max} links`).default([]);

const schema = z.object({
  locale: localeField,
  header: z.array(top).max(10, 'At most 10 menu items').default([]),
  footer_company: list(20),
  footer_data: list(20),
  footer_top_imports: list(20),
  footer_top_exports: list(20),
  footer_legal: list(20),
});

const FOOTERS = [
  'footer_company',
  'footer_data',
  'footer_top_imports',
  'footer_top_exports',
  'footer_legal',
] as const;

export const saveNavigationAction = defineAction(schema, async (input, user) => {
  const { locale } = input;

  await withAudit(
    async (tx) => {
      // the menus of one language are replaced as a whole
      await tx.navItem.deleteMany({ where: { locale } });

      for (const [i, item] of input.header.entries()) {
        await tx.navItem.create({
          data: {
            location: 'header',
            locale,
            order: i,
            label: item.label,
            url: item.url,
            newTab: item.newTab,
            visible: item.visible,
            children: {
              create: item.children.map((c, j) => ({
                location: 'header' as const,
                locale,
                order: j,
                label: c.label,
                url: c.url,
                newTab: c.newTab,
                visible: c.visible,
              })),
            },
          },
        });
      }

      for (const location of FOOTERS) {
        const items = input[location];
        if (items.length === 0) continue;
        await tx.navItem.createMany({
          data: items.map((it, i) => ({
            location,
            locale,
            order: i,
            label: it.label,
            url: it.url,
            newTab: it.newTab,
            visible: it.visible,
          })),
        });
      }
    },
    {
      user,
      action: 'publish',
      entity: 'navigation',
      entityId: locale,
      location: `Navigation · ${locale.toUpperCase()}`,
      changes: input,
    },
  );
  revalidatePath('/navigation');

  const refreshed = await revalidatePublicSite([tags.nav(locale)]);
  return {
    message: refreshed.ok
      ? 'Saved, and the live site was refreshed.'
      : `Saved, but the live site was not refreshed (${refreshed.error}). Press Save again.`,
  };
});
