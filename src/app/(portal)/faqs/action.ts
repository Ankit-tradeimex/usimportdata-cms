'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { defineAction } from '@/lib/action';
import { withAudit } from '@/lib/audit';
import { checkbox, localeField, optionalId, requiredRichText, requiredText } from '@/lib/fields';
import { FAQ_GROUPS } from '@/lib/faq';
import { revalidatePublicSite } from '@/lib/revalidate';
import { tags } from '@/lib/tags';

const item = z.object({
  id: optionalId,
  question: requiredText('Question', 255),
  answer: requiredRichText('Answer', 8000),
  published: checkbox,
});
const list = z.array(item).max(30, 'At most 30 questions in a group').default([]);

const schema = z.object({
  locale: localeField,
  home: list,
  import_page: list,
  export_page: list,
  general: list,
  faq_about: list,
  faq_trade_data: list,
  faq_business: list,
  faq_pricing: list,
});

export const saveFaqsAction = defineAction(schema, async (input, user) => {
  const { locale } = input;

  // every submitted question, with its group and its position in the group
  const submitted = FAQ_GROUPS.flatMap((g) =>
    input[g.key].map((f, order) => ({ ...f, group: g.key, order })),
  );

  await withAudit(
    async (tx) => {
      const existing = await tx.faq.findMany({
        where: { locale, deletedAt: null },
        select: { id: true },
      });
      const existingIds = new Set(existing.map((e) => e.id));
      const kept = new Set<number>();

      for (const f of submitted) {
        const data = {
          group: f.group,
          order: f.order,
          question: f.question,
          answer: f.answer,
          status: f.published ? ('published' as const) : ('draft' as const),
        };
        if (f.id && existingIds.has(f.id)) {
          kept.add(f.id);
          await tx.faq.update({ where: { id: f.id }, data });
        } else {
          await tx.faq.create({ data: { ...data, locale } });
        }
      }

      // questions that were removed in the form go to the Trash, they are not erased
      const removed = [...existingIds].filter((id) => !kept.has(id));
      if (removed.length > 0) {
        await tx.faq.updateMany({
          where: { id: { in: removed } },
          data: { deletedAt: new Date() },
        });
      }
      return { movedToTrash: removed.length };
    },
    {
      user,
      action: 'publish',
      entity: 'faqs',
      entityId: locale,
      location: `FAQs · ${locale.toUpperCase()}`,
      changes: (r) => ({ ...input, movedToTrash: r.movedToTrash }),
    },
  );
  revalidatePath('/faqs');

  const refreshed = await revalidatePublicSite([tags.faqs(locale)]);
  return {
    message: refreshed.ok
      ? 'Saved, and the live site was refreshed.'
      : `Saved, but the live site was not refreshed (${refreshed.error}). Press Save again.`,
  };
});
