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
import { CLIENT_LOGO_RULES } from '@/lib/media-rules';
import { revalidatePublicSite } from '@/lib/revalidate';
import { tags } from '@/lib/tags';

const schema = z.object({
  id: optionalId,
  locale: localeField,
  name: requiredText('Company name', 80),
  logoId: optionalId,
  website: optionalHttpsUrl,
  personName: optionalText(120),
  showOnHome: checkbox,
  showAsTestimonial: checkbox,
  // 1 to 5 stars, or empty for no stars
  rating: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.coerce.number().int().min(1, 'Choose 1 to 5 stars').max(5, 'Choose 1 to 5 stars').optional(),
  ),
  published: checkbox,
  quote: optionalText(300),
  personRole: optionalText(120),
});

export const saveClientAction = defineAction(schema, async (input, user) => {
  const { locale } = input;

  const existing = input.id
    ? await db.client.findFirst({ where: { id: input.id, deletedAt: null } })
    : null;
  if (input.id && !existing) return { ok: false, message: 'That client no longer exists.' };

  const errors: Record<string, string> = {};
  const logoProblem = await checkMedia(input.logoId, CLIENT_LOGO_RULES);
  if (logoProblem) errors.logoId = logoProblem;
  else if (input.published && !input.logoId) errors.logoId = 'Add a logo before publishing';
  if (input.showAsTestimonial && locale === 'en' && !input.quote)
    errors.quote = 'Add a comment (English) to show this client as a testimonial';
  if (Object.keys(errors).length > 0)
    return { ok: false, message: 'Please fix the highlighted fields.', fieldErrors: errors };

  const shared = {
    name: input.name,
    logoId: input.logoId ?? null,
    website: input.website ?? null,
    personName: input.personName ?? null,
    showOnHome: input.showOnHome,
    showAsTestimonial: input.showAsTestimonial,
    rating: input.rating ?? null,
    status: input.published ? ('published' as const) : ('draft' as const),
  };
  const texts = { quote: input.quote ?? null, personRole: input.personRole ?? null };

  const saved = await withAudit(
    async (tx) => {
      let client;
      if (existing) {
        client = await tx.client.update({ where: { id: existing.id }, data: shared });
      } else {
        const last = await tx.client.aggregate({ _max: { sortOrder: true } });
        client = await tx.client.create({
          data: { ...shared, sortOrder: (last._max.sortOrder ?? 0) + 1 },
        });
      }
      await tx.clientText.upsert({
        where: { clientId_locale: { clientId: client.id, locale } },
        update: texts,
        create: { clientId: client.id, locale, ...texts },
      });
      return client;
    },
    {
      user,
      action: existing ? 'update' : 'create',
      entity: 'client',
      entityId: (r) => String(r.id),
      location: `Happy Clients · ${input.name} · ${locale.toUpperCase()}`,
      changes: { locale, ...shared, ...texts },
    },
  );

  revalidatePath('/clients');
  const refreshed = await revalidatePublicSite([tags.clients()]);

  if (!existing) redirect(`/clients/${saved.id}`);

  return {
    message: refreshed.ok
      ? 'Saved, and the live site was refreshed.'
      : `Saved, but the live site was not refreshed (${refreshed.error}). Press Save again.`,
  };
});
