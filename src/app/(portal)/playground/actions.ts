'use server';

import { z } from 'zod';
import { defineAction } from '@/lib/action';
import { writeAudit } from '@/lib/audit';
import { optionalText, requiredNumber, requiredText, richText } from '@/lib/fields';

const partner = z.object({
  country: requiredText('Country', 60),
  share: requiredNumber('Share', { min: 0, max: 100 }),
});

const schema = z.object({
  intent: z.enum(['save', 'publish']),
  heading: requiredText('Heading', 120),
  subheading: optionalText(200),
  body: richText(20000),

  partners: z.array(partner).max(10).default([]),
});

export const demoAction = defineAction(schema, async (input, user) => {
  await writeAudit({
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    action: input.intent === 'publish' ? 'publish' : 'update',
    entity: 'playground',
    location: 'Playground',
    changes: input,
  });
  return { message: input.intent === 'publish' ? 'Published (demo).' : 'Draft saved (demo).' };
});
