import type { Locale } from '@/lib/locale';

// cache tag names. The public site must use exactly the same names when it reads this content.
export const tags = {
  page: (key: string, locale: Locale) => `page:${key}:${locale}`,
  faqs: (locale: Locale) => `faqs:${locale}`,
  settings: (locale: Locale) => `settings:${locale}`,
  schema: () => 'schema',
  nav: (locale: Locale) => `nav:${locale}`,
  seo: (locale: Locale) => `seo:${locale}`,
  textTemplates: (locale: Locale) => `text-templates:${locale}`,
  redirects: () => 'redirects',
  featured: () => 'featured', // all languages
  clients: () => 'clients',
};
