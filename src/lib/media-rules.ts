import { formatBytes } from '@/lib/media';

export type MediaRules = { mimes?: readonly string[]; minWidth?: number; maxBytes?: number };

export type PickerImage = {
  id: number;
  url: string;
  fileName: string;
  altText: string | null;
  mime: string;
  width: number | null;
  height: number | null;
  size: number;
  folder: string | null;
};

const TYPE_LABEL: Record<string, string> = {
  'image/jpeg': 'JPG',
  'image/png': 'PNG',
  'image/webp': 'WebP',
  'image/svg+xml': 'SVG',
};

// the reason an image can't be used here, or null when it is fine
export function mediaProblem(
  m: { mime: string; width: number | null; size: number },
  rules: MediaRules = {},
): string | null {
  if (rules.mimes && !rules.mimes.includes(m.mime)) {
    return `Use ${rules.mimes.map((t) => TYPE_LABEL[t] ?? t).join(', ')}`;
  }
  if (rules.minWidth && (m.width ?? 0) < rules.minWidth)
    return `Needs at least ${rules.minWidth}px width`;
  if (rules.maxBytes && m.size > rules.maxBytes)
    return `Must be ${formatBytes(rules.maxBytes)} or smaller`;
  return null;
}

export const LOGO_RULES: MediaRules = { mimes: ['image/svg+xml', 'image/png', 'image/webp'] };
export const SHARE_IMAGE_RULES: MediaRules = {
  mimes: ['image/jpeg', 'image/png', 'image/webp'],
  minWidth: 1200,
};
