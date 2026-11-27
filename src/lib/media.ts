export const DEFAULT_FOLDERS = [
  { value: 'general', label: 'General' },
  { value: 'logos', label: 'Logos' },
  { value: 'share-images', label: 'Share images' },
  { value: 'publications', label: 'Publications (As Featured)' },
  { value: 'clients', label: 'Clients' },
  { value: 'articles', label: 'Page images' },
] as const;

// "Press Kits 2026!" -> "press-kits-2026"
export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
