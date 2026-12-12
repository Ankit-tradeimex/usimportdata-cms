import { z } from 'zod';
import { cleanHtml, optionalId } from '@/lib/fields';
import type { FieldDef, PageDef } from '@/lib/page-definitions';

const LINK_RE = /^(\/(?!\/)\S*|#\S*|https:\/\/\S+)$/;
const NUMBER_RE = /^\d{1,7}(\.\d{1,2})?$/;
const BLOCK_START = /^<(p|h[1-4]|ul|ol|blockquote|table|hr)[\s>/]/i;

// what the editor sent, cleaned again on the server. An empty editor becomes ''. Bare text is wrapped in a paragraph.
function cleanEditorHtml(value: unknown): string {
  if (typeof value !== 'string') return '';
  const html = cleanHtml(value);
  if (html === '' || html === '<p></p>') return '';
  return BLOCK_START.test(html) ? html : `<p>${html}</p>`;
}

function fieldSchema(f: FieldDef): z.ZodType {
  switch (f.type) {
    case 'text':
    case 'textarea': {
      const max = f.max ?? 200;
      const base = z
        .string({ error: `${f.label} is required` })
        .trim()
        .max(max, `${f.label} must be ${max} characters or fewer`);
      return f.required ? base.min(1, `${f.label} is required`) : base.default('');
    }
    case 'richtext': {
      const max = f.max ?? 3000;
      const base = z
        .string()
        .max(max, `${f.label} is too long (at most ${max} characters, including formatting)`);
      return z.preprocess(
        cleanEditorHtml,
        f.required ? base.min(1, `${f.label} is required`) : base,
      );
    }
    case 'link':
      return z
        .string()
        .trim()
        .max(300, `${f.label} is too long`)
        .default('')
        .refine(
          (v) => v === '' || LINK_RE.test(v),
          'Use /page, #section or a full https:// address',
        );
    case 'number':
      return z
        .string()
        .trim()
        .default('')
        .refine((v) => v === '' || NUMBER_RE.test(v), 'Use digits only, for example 8 or 1.2');
    case 'image':
      return optionalId.transform((v: unknown) => (v ? String(v) : ''));
    case 'select':
      return z.enum(f.options.map((o) => o.value) as [string, ...string[]], {
        error: `Choose a value for ${f.label}`,
      });
    case 'list': {
      const item = z.object(
        Object.fromEntries(f.fields.map((sub) => [sub.name, fieldSchema(sub)])),
      );
      const min = f.fixed ? f.max : (f.min ?? 0);
      return z
        .array(item, { error: `${f.label} is missing` })
        .min(min, `${f.label}: at least ${min} needed`)
        .max(f.max, `${f.label}: at most ${f.max} allowed`);
    }
  }
}

// one object per section, keyed by section key: { hero: {...}, faq: {...} }
export function buildPageSchema(def: PageDef) {
  return z.object(
    Object.fromEntries(
      def.sections.map((s) => {
        const shape = z.object(Object.fromEntries(s.fields.map((f) => [f.name, fieldSchema(f)])));
        // a tab with no fields (for example Numbers strip) sends nothing, so it is allowed to be missing
        return [s.key, s.fields.length === 0 ? shape.default({}) : shape];
      }),
    ),
  );
}

// every picture chosen in a section, with the field path used for error messages
export function collectImages(
  fields: FieldDef[],
  values: Record<string, unknown>,
  prefix: string,
): { path: string; id: number }[] {
  const out: { path: string; id: number }[] = [];
  for (const f of fields) {
    const v = values?.[f.name];
    if (f.type === 'image' && typeof v === 'string' && v)
      out.push({ path: `${prefix}.${f.name}`, id: Number(v) });
    if (f.type === 'list' && Array.isArray(v)) {
      v.forEach((row, i) =>
        out.push(
          ...collectImages(f.fields, row as Record<string, unknown>, `${prefix}.${f.name}.${i}`),
        ),
      );
    }
  }
  return out;
}
