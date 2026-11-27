export const FAQ_GROUPS = [
  { key: 'home', label: 'Home page' },
  { key: 'about', label: 'About page' },
  { key: 'import_page', label: 'Import page' },
  { key: 'export_page', label: 'Export page' },
  { key: 'data_page', label: 'Data pages' },
  { key: 'general', label: 'FAQ page' },
] as const;

export type FaqKey = (typeof FAQ_GROUPS)[number]['key'];

export type FaqItem = { id: string; question: string; answer: string; published: boolean };
export type FaqValues = Record<FaqKey, FaqItem[]>;
