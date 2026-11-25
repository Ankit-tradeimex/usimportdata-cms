'use server';

import { z } from 'zod';
import { defineAction } from '@/lib/action';
import { writeAudit } from '@/lib/audit';
import { localeField, optionalText, requiredNumber, requiredText, richText } from '@/lib/fields';
import { revalidatePublicSite } from '@/lib/revalidate';

const partner = z.object({
  country: requiredText('Country', 60),
  share: requiredNumber('Share', { min: 0, max: 100 }),
});

const schema = z.object({
  intent: z.enum(['save', 'publish']),
  locale: localeField,
  heading: requiredText('Heading', 120),
  subheading: optionalText(200),
  partners: z.array(partner).max(10).default([]),
  body: richText(20000),
});

export const demoAction = defineAction(schema, async (input, user) => {
  await writeAudit({
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    action: input.intent === 'publish' ? 'publish' : 'update',
    entity: 'playground',
    location: `Playground · ${input.locale.toUpperCase()}`,
    changes: input,
  });
  if (input.intent !== 'publish') return { message: 'Draft saved (demo).' };

  const refreshed = await revalidatePublicSite([`playground:${input.locale}`]);
  return {
    message: refreshed.ok
      ? 'Published, and the live site was refreshed.'
      : `Published, but the live site was not refreshed (${refreshed.error}). Press Publish again.`,
  };
});
