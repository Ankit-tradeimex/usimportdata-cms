export const SOCIAL_KEYS = [
  'facebook',
  'instagram',
  'linkedin',
  'x',
  'youtube',
  'whatsapp',
] as const;
export type SocialKey = (typeof SOCIAL_KEYS)[number];

export const SOCIAL_LABELS: Record<SocialKey, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  x: 'X (Twitter)',
  youtube: 'YouTube',
  whatsapp: 'WhatsApp',
};

// how a link is stored in Setting.social
export type SocialLink = { platform: SocialKey; url: string; active: boolean; order: number };
