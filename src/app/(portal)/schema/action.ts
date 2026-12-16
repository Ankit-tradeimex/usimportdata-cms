'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { defineAction } from '@/lib/action';
import { withAudit } from '@/lib/audit';
import { db } from '@/lib/db';
import { checkbox, optionalId, requiredText } from '@/lib/fields';
import { revalidatePublicSite } from '@/lib/revalidate';
import { tags } from '@/lib/tags';

const item = z.object({
  id: optionalId,
  name: requiredText('Name', 120),
  code: z
    .string({ error: 'Paste the JSON-LD code' })
    .trim()
    .min(1, 'Paste the JSON-LD code')
    .max(20000, 'The code can be at most 20000 characters'),
  scope: z.enum(['all', 'only', 'except']),
  // ticked pages: none ticked sends nothing, one sends a text, many send a list
  pages: z.preprocess(
    (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]),
    z.array(z.string().max(190)).max(40),
  ),
  active: checkbox,
});

const schema = z.object({
  schemas: z.array(item).max(20, 'At most 20 schemas').default([]),
});

// checks the pasted code and returns it tidy. A <script> wrapper around it is removed.
function cleanJsonLd(raw: string): { json: string } | { error: string } {
  let text = raw.trim();
  const wrapped = text.match(/^<script[^>]*>([\s\S]*?)<\/script>\s*$/i);
  if (wrapped) text = wrapped[1].trim();

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: 'This is not valid JSON. Check the commas, quotes and brackets.' };
  }

  const list = Array.isArray(data) ? data : [data];
  if (
    list.length === 0 ||
    list.some((x) => typeof x !== 'object' || x === null || Array.isArray(x))
  ) {
    return { error: 'The code must be one schema object, or a list of schema objects.' };
  }
  const objects = list as Record<string, unknown>[];
  if (objects.some((x) => !('@type' in x) && !('@graph' in x))) {
    return { error: 'Every schema needs a "@type" (or a "@graph").' };
  }
  if (objects.some((x) => !JSON.stringify(x['@context'] ?? '').includes('schema.org'))) {
    return { error: 'Add "@context": "https://schema.org" to the schema.' };
  }
  return { json: JSON.stringify(data, null, 2) };
}

export const saveSchemasAction = defineAction(schema, async (input, user) => {
  // the pages you may choose come from our own table, never from the browser
  const pages = await db.page.findMany({
    where: { key: { not: 'shared' } },
    select: { path: true },
  });
  const known = new Set(pages.map((p) => p.path));

  const fieldErrors: Record<string, string> = {};
  const cleaned = input.schemas.map((s, i) => {
    const result = cleanJsonLd(s.code);
    if ('error' in result) fieldErrors[`schemas.${i}.code`] = result.error;
    const chosen = s.pages.filter((p) => known.has(p));
    if (s.scope !== 'all' && chosen.length === 0) {
      fieldErrors[`schemas.${i}.pages`] = 'Choose at least one page.';
    }
    return { ...s, code: 'json' in result ? result.json : s.code, pages: chosen };
  });
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: 'Please fix the highlighted fields.', fieldErrors };
  }

  await withAudit(
    async (tx) => {
      const existing = await tx.schemaMarkup.findMany({
        where: { deletedAt: null },
        select: { id: true },
      });
      const existingIds = new Set(existing.map((e) => e.id));
      const kept = new Set<number>();

      for (const [order, s] of cleaned.entries()) {
        const data = {
          name: s.name,
          code: s.code,
          scope: s.scope,
          paths: s.pages,
          active: s.active,
          order,
        };
        if (s.id && existingIds.has(s.id)) {
          kept.add(s.id);
          await tx.schemaMarkup.update({ where: { id: s.id }, data });
        } else {
          await tx.schemaMarkup.create({ data });
        }
      }

      // a schema removed in the form goes to the Trash, it is not erased
      const removed = [...existingIds].filter((id) => !kept.has(id));
      if (removed.length > 0) {
        await tx.schemaMarkup.updateMany({
          where: { id: { in: removed } },
          data: { deletedAt: new Date() },
        });
      }
      return { movedToTrash: removed.length };
    },
    {
      user,
      action: 'publish',
      entity: 'schema',
      entityId: 'all',
      location: 'Schema',
      changes: (r) => ({ count: cleaned.length, movedToTrash: r.movedToTrash }),
    },
  );
  revalidatePath('/schema');

  const refreshed = await revalidatePublicSite([tags.schema()]);
  return {
    message: refreshed.ok
      ? 'Saved, and the live site was refreshed.'
      : `Saved, but the live site was not refreshed (${refreshed.error}). Press Save again.`,
  };
});
