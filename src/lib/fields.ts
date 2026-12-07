import { z } from 'zod';
import sanitizeHtml from 'sanitize-html';
import { LOCALES } from '@/lib/locale';

// required text: "Title is required", "Title can be at most 60 characters"
export const requiredText = (label: string, max: number, min = 1) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, min === 1 ? `${label} is required` : `${label} needs at least ${min} characters`)
    .max(max, `${label} can be at most ${max} characters`);

// optional text: an empty box becomes undefined
export const optionalText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().max(max, `Can be at most ${max} characters`).optional(),
  );

// a switch: checked sends "on", unchecked sends nothing
export const checkbox = z.preprocess((v) => v === 'on' || v === 'true' || v === true, z.boolean());

// a link that must start with https://
export const httpsUrl = z
  .string({ error: 'Enter a link' })
  .trim()
  .refine((v) => /^https:\/\/\S+\.\S+/.test(v), 'Enter a link starting with https://');

// a number that must be filled in. An empty box is "required", not 0.
export const requiredNumber = (
  label: string,
  { min, max }: { min?: number; max?: number } = {},
) => {
  let n = z.number({ error: `${label} is required` });
  if (min !== undefined) n = n.min(min, `${label} must be at least ${min}`);
  if (max !== undefined) n = n.max(max, `${label} must be at most ${max}`);
  return z.preprocess((v) => (typeof v === 'string' && v.trim() !== '' ? Number(v) : undefined), n);
};
// rich text from the editor. The server cleans it again (never trust the browser), and an empty editor becomes undefined.
export const cleanHtml = (html: string) =>
  sanitizeHtml(html, {
    allowedTags: [
      'p',
      'br',
      'h1',
      'h2',
      'h3',
      'h4',
      'strong',
      'em',
      'u',
      's',
      'ul',
      'ol',
      'li',
      'blockquote',
      'a',
      'hr',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
      'colgroup',
      'col',
      'span', // only used for the text-size setting below
    ],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
      th: ['colspan', 'rowspan', 'colwidth'],
      td: ['colspan', 'rowspan', 'colwidth'],
      p: ['style'],
      h1: ['style'],
      h2: ['style'],
      h3: ['style'],
      h4: ['style'],
      span: ['class'],
    },
    allowedClasses: { span: ['fs-sm', 'fs-lg', 'fs-xl'] }, // the text-size presets, nothing else
    allowedStyles: { '*': { 'text-align': [/^(left|center|right|justify)$/] } },
    allowedSchemes: ['https', 'mailto', 'tel'],
    allowProtocolRelative: false,
    transformTags: {
      a: (tag, attribs) => ({ tagName: tag, attribs: { ...attribs, rel: 'noopener noreferrer' } }),
    },
  }).trim();

export const richText = (max: number) =>
  z.preprocess(
    (v) => {
      if (typeof v !== 'string') return undefined;
      const html = cleanHtml(v);
      return html === '' || html === '<p></p>' ? undefined : html;
    },
    z.string().max(max, `Content is too long (at most ${max} characters)`).optional(),
  );

// the language a form is saving, sent as a hidden field
export const localeField = z.enum(LOCALES, { error: 'Choose a language' });

const emptyToUndefined = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v);

export const requiredEmail = z
  .string({ error: 'Email is required' })
  .trim()
  .pipe(z.email('Enter a valid email address'));
export const optionalEmail = z.preprocess(
  emptyToUndefined,
  z.email('Enter a valid email address').optional(),
);
export const optionalHttpsUrl = z.preprocess(emptyToUndefined, httpsUrl.optional());

// a database id sent back by the form. Empty means "this is a new item".
export const optionalId = z.preprocess(
  emptyToUndefined,
  z.coerce.number().int().positive().optional(),
);

// like richText, but it must not be empty
export const requiredRichText = (label: string, max: number) =>
  z.preprocess(
    (v) => {
      if (typeof v !== 'string') return undefined;
      const html = cleanHtml(v);
      return html === '' || html === '<p></p>' ? undefined : html;
    },
    z
      .string({ error: `${label} is required` })
      .max(max, `${label} is too long (at most ${max} characters)`),
  );
