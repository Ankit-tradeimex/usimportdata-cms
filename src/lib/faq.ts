export const FAQ_GROUPS = [
  { key: 'home', label: 'Home page' },
  { key: 'import_page', label: 'Import page' },
  { key: 'export_page', label: 'Export page' },
  { key: 'general', label: 'FAQ page' },
  { key: 'faq_about', label: 'FAQ page · About us' },
  { key: 'faq_trade_data', label: 'FAQ page · US trade data' },
  { key: 'faq_business', label: 'FAQ page · Business in the US' },
  { key: 'faq_pricing', label: 'FAQ page · Pricing' },
] as const;

export type FaqKey = (typeof FAQ_GROUPS)[number]['key'];

export type FaqItem = { id: string; question: string; answer: string; published: boolean };
export type FaqValues = Record<FaqKey, FaqItem[]>;
