'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { Prisma } from '@/generated/prisma/client';
import { defineAction } from '@/lib/action';
import { diffObjects, withAudit } from '@/lib/audit';
import { db } from '@/lib/db';
import {
  checkbox,
  httpsUrl,
  localeField,
  optionalHttpsUrl,
  optionalText,
  requiredEmail,
  requiredText,
  optionalId,
} from '@/lib/fields';
import { LOCALES } from '@/lib/locale';
import { revalidatePublicSite } from '@/lib/revalidate';
import { SOCIAL_KEYS } from '@/lib/social';
import { tags } from '@/lib/tags';
import { checkMedia } from '@/lib/media-check';
import { LOGO_RULES, SHARE_IMAGE_RULES } from '@/lib/media-rules';

/* ---------- language texts: Save draft / Publish ---------- */
const textsSchema = z.object({
  intent: z.enum(['save', 'publish']),
  locale: localeField,
  siteName: requiredText('Site name', 120),
  defaultMetaTitle: requiredText('Default meta title', 255),
  defaultMetaDescription: requiredText('Default meta description', 500),
  footerText: optionalText(2000),
  copyrightText: optionalText(255),
});

export const saveTextsAction = defineAction(textsSchema, async (input, user) => {
  const { intent, locale } = input;
  const values = {
    siteName: input.siteName,
    defaultMetaTitle: input.defaultMetaTitle,
    defaultMetaDescription: input.defaultMetaDescription,
    footerText: input.footerText ?? '',
    copyrightText: input.copyrightText ?? '',
  };
  const where = `Site Settings · ${locale.toUpperCase()}`;

  if (intent === 'save') {
    await withAudit(
      (tx) =>
        tx.settingText.upsert({
          where: { locale },
          update: { draft: values, draftUpdatedAt: new Date(), draftUserName: user.name },
          create: {
            locale,
            status: 'draft',
            draft: values,
            draftUpdatedAt: new Date(),
            draftUserName: user.name,
          },
        }),
      {
        user,
        action: 'update',
        entity: 'setting_text',
        entityId: locale,
        location: where,
        changes: { intent, ...values },
      },
    );
    revalidatePath('/settings');
    return { message: 'Draft saved. The live site is unchanged.' };
  }

  // publish: the form becomes the live content and the draft is cleared
  const live = {
    ...values,
    footerText: input.footerText ?? null,
    copyrightText: input.copyrightText ?? null,
  };
  await withAudit(
    (tx) =>
      tx.settingText.upsert({
        where: { locale },
        update: {
          ...live,
          status: 'published',
          draft: Prisma.DbNull,
          draftUpdatedAt: null,
          draftUserName: null,
        },
        create: { locale, ...live, status: 'published' },
      }),
    {
      user,
      action: 'publish',
      entity: 'setting_text',
      entityId: locale,
      location: where,
      changes: { intent, ...values },
    },
  );
  revalidatePath('/settings');

  const refreshed = await revalidatePublicSite([tags.settings(locale)]);
  return {
    message: refreshed.ok
      ? 'Published, and the live site was refreshed.'
      : `Published, but the live site was not refreshed (${refreshed.error}). Press Publish again.`,
  };
});

/* ---------- general settings: Save goes live at once ---------- */
const phoneNumber = z
  .string({ error: 'Phone number is required' })
  .trim()
  .regex(/^\+?[\d\s()-]{6,30}$/, 'Enter a valid phone number, for example +91 93196 46667');
const generalSchema = z.object({
  contactEmail: requiredEmail,
  logoLightId: optionalId,
  logoDarkId: optionalId,
  defaultOgImageId: optionalId,
  emails: z
    .array(z.object({ value: requiredEmail }))
    .max(5, 'At most 5 emails')
    .default([]),
  phones: z
    .array(z.object({ value: phoneNumber }))
    .max(5, 'At most 5 phone numbers')
    .default([]),
  address: optionalText(500),
  dashboardLoginUrl: httpsUrl,
  dashboardSignupUrl: httpsUrl,
  blogUrl: optionalHttpsUrl,
  analyticsId: optionalText(60),
  social: z
    .array(
      z.object({
        platform: z.enum(SOCIAL_KEYS, { error: 'Choose a platform' }),
        url: httpsUrl,
        active: checkbox,
      }),
    )
    .max(10, 'At most 10 social links')
    .default([]),
});

export const saveGeneralAction = defineAction(generalSchema, async (input, user) => {
  const problems = {
    logoLightId: await checkMedia(input.logoLightId, LOGO_RULES),
    logoDarkId: await checkMedia(input.logoDarkId, LOGO_RULES),
    defaultOgImageId: await checkMedia(input.defaultOgImageId, SHARE_IMAGE_RULES),
  };
  const fieldErrors = Object.fromEntries(Object.entries(problems).filter(([, v]) => v)) as Record<
    string,
    string
  >;
  if (Object.keys(fieldErrors).length > 0)
    return { ok: false, message: 'Please fix the highlighted fields.', fieldErrors };
  const data = {
    logoLightId: input.logoLightId ?? null,
    logoDarkId: input.logoDarkId ?? null,
    defaultOgImageId: input.defaultOgImageId ?? null,
    contactEmail: input.contactEmail.toLowerCase(),
    emails: input.emails.map((e) => e.value.toLowerCase()),
    phones: input.phones.map((p) => p.value),
    address: input.address ?? null,
    dashboardLoginUrl: input.dashboardLoginUrl,
    dashboardSignupUrl: input.dashboardSignupUrl,
    blogUrl: input.blogUrl ?? null,
    analyticsId: input.analyticsId ?? null,
    social: input.social.map((s, i) => ({ ...s, order: i + 1 })),
  };

  const row = await db.setting.findUnique({ where: { id: 1 } });
  const before = row
    ? Object.fromEntries(Object.keys(data).map((k) => [k, (row as Record<string, unknown>)[k]]))
    : {};

  await withAudit((tx) => tx.setting.update({ where: { id: 1 }, data }), {
    user,
    action: 'update',
    entity: 'setting',
    entityId: '1',
    location: 'Site Settings · General',
    changes: diffObjects(before, data),
  });
  revalidatePath('/settings');

  const refreshed = await revalidatePublicSite(LOCALES.map((l) => tags.settings(l)));
  return {
    message: refreshed.ok
      ? 'Saved, and the live site was refreshed.'
      : `Saved, but the live site was not refreshed (${refreshed.error}). Press Save again.`,
  };
});
