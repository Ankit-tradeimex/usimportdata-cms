// Describes every editable page: its sections (= tabs in the portal), their fields,
// and the current English wording (used by the seed and as a fallback).
// This file has no imports on purpose, so prisma/seed.ts can import it too.

import { COUNTRY_OPTIONS } from './countries';

export type Option = { value: string; label: string };

export type FieldDef =
  | {
      type: 'text' | 'textarea' | 'link' | 'number';
      name: string;
      label: string;
      max?: number;
      rows?: number;
      hint?: string;
      required?: boolean;
    }
  | {
      type: 'richtext';
      name: string;
      label: string;
      max?: number;
      hint?: string;
      required?: boolean;
    } // edited in the text editor, stored as clean HTML
  | { type: 'image'; name: string; label: string; hint?: string }
  | { type: 'select'; name: string; label: string; options: Option[]; hint?: string }
  | {
      type: 'list';
      name: string;
      label: string;
      itemLabel: string;
      fields: FieldDef[];
      max: number; // for a fixed list, this is the exact number of items
      min?: number;
      fixed?: boolean; // true = the editor changes the text, but cannot add or remove items
      hint?: string;
    };

export type SectionDef = {
  key: string;
  label: string; // the tab name
  description?: string;
  fields: FieldDef[];
  defaults: Record<string, unknown>;
};

export type PageDef = {
  key: string; // same as pages.key in the database
  title: string;
  locked: string[]; // sections that always stay at the top and cannot be hidden
  sections: SectionDef[];
};

/* ---------- small helpers to keep the definitions short ---------- */
const text = (
  name: string,
  label: string,
  o: { max?: number; hint?: string; required?: boolean } = {},
): FieldDef => ({ type: 'text', name, label, max: 120, ...o });
// every long text is edited in the text editor. The old plain-text length is the size guide: HTML needs more room.
const area = (
  name: string,
  label: string,
  o: { max?: number; rows?: number; hint?: string } = {},
): FieldDef => ({
  type: 'richtext',
  name,
  label,
  max: (o.max ?? 600) * 6,
  hint: o.hint,
});
const link = (name: string, label: string, o: { required?: boolean } = {}): FieldDef => ({
  type: 'link',
  name,
  label,
  hint: 'Use /page, #section or https://…',
  ...o,
});
const number = (name: string, label: string, hint?: string): FieldDef => ({
  type: 'number',
  name,
  label,
  max: 10,
  hint,
});
const image = (name: string, label: string, hint?: string): FieldDef => ({
  type: 'image',
  name,
  label,
  hint,
});
const badge = (): FieldDef => text('badge', 'Small label above the heading', { max: 80 });
const heading = (): FieldDef[] => [
  text('heading', 'Heading', { max: 100, required: true }),
  text('highlight', 'Highlighted part of the heading', {
    max: 100,
    hint: 'Shown in colour after the heading. Optional.',
  }),
];

export const ICON_OPTIONS: Option[] = [
  'TrendingUp',
  'Globe2',
  'BarChart3',
  'Target',
  'Ship',
  'Plane',
  'FileText',
  'Search',
  'Container',
  'Anchor',
  'CheckCircle2',
  'ArrowUpRight',
  'CalendarCheck',
  'Activity',
  'Boxes',
].map((v) => ({ value: v, label: v.replace(/([a-z])([A-Z0-9])/g, '$1 $2') }));

/* ================================ HOME ================================ */
const HOME: PageDef = {
  key: 'home',
  title: 'Home',
  locked: ['hero'],
  sections: [
    {
      key: 'hero',
      label: 'Hero',
      description:
        'The top of the home page: heading, globe text and the text below it. The numbers strip is edited in Shared content.',
      fields: [
        badge(),
        text('headingLine1', 'Heading, line 1', { max: 60, required: true }),
        text('headingLine2', 'Heading, line 2', { max: 60, required: true }),
        {
          type: 'list',
          name: 'words',
          label: 'Rotating words',
          hint: 'Typed one after another under the heading.',
          itemLabel: 'Word',
          min: 1,
          max: 8,
          fields: [text('text', 'Words', { max: 40, required: true })],
        },
        area('intro', 'Paragraph under the heading', { max: 500 }),
        text('button1Label', 'Button 1 text', { max: 40 }),
        link('button1Link', 'Button 1 link'),
        text('button2Label', 'Button 2 text', { max: 40 }),
        link('button2Link', 'Button 2 link'),
        text('legendExports', 'Globe legend: exports', { max: 60 }),
        text('legendImports', 'Globe legend: imports', { max: 60 }),
        {
          type: 'list',
          name: 'ticker',
          label: 'Market ticker',
          itemLabel: 'Item',
          min: 0,
          max: 8,
          hint: 'The strip of market values under the heading. Update the values by hand. Remove all items to hide the strip.',
          fields: [
            text('name', 'Name', { max: 30, required: true }),
            text('value', 'Value', { max: 20, required: true }),
            text('change', 'Change', { max: 12, hint: 'For example +1.33% or -3.21%' }),
            {
              type: 'select',
              name: 'direction',
              label: 'Direction',
              options: [
                { value: 'up', label: 'Up (green arrow)' },
                { value: 'down', label: 'Down (red arrow)' },
              ],
            },
          ],
        },
        area('aboutText', 'Text below the numbers', {
          max: 2500,
          hint: 'Write as many paragraphs as you need. You can add links and tables.',
        }),
        image(
          'image',
          'Picture next to that text',
          'Leave empty to keep the built-in picture. JPG, PNG or WebP, at least 400 px wide.',
        ),
        text('imageAlt', 'Picture description', { max: 120 }),
      ],
      defaults: {
        badge: 'Explore the Latest U.S. Trade Trends with US-Importdata',
        headingLine1: 'The Best U.S.',
        headingLine2: 'Import-Export',
        words: [
          { text: 'Trade Data Provider.' },
          { text: 'Data Platform.' },
          { text: 'Intelligence Partner.' },
          { text: 'Research Platform.' },
        ],
        intro:
          'As an exclusive product of TradeImeX, USImportdata is a trusted source for US import-export trade data that provides you with complete insights into the US trade activities with its frequently updated US Import-Export database.',
        button1Label: 'Request A Quote',
        button1Link: '/contact-us',
        button2Label: 'View Sample Data',
        button2Link: '/data-sample',
        legendExports: 'Exports from the U.S.',
        legendImports: 'Imports into the U.S.',
        ticker: [
          { name: 'S&P 500', value: '5,386.19', change: '+1.33%', direction: 'up' },
          { name: 'NASDAQ 100', value: '18,432.72', change: '+1.87%', direction: 'up' },
          { name: 'DOW JONES', value: '39,512.84', change: '+0.88%', direction: 'up' },
          { name: 'VIX', value: '12.84', change: '-3.21%', direction: 'down' },
          { name: 'GOLD', value: '2,389.64', change: '+0.65%', direction: 'up' },
          { name: 'OIL (WTI)', value: '81.47', change: '+1.26%', direction: 'up' },
        ],
        aboutText:
          'Our detailed US import data and US export reports contain all import and export records and trade statistics of the USA. Our US Bill of Lading records for import data of the USA and trade data of USA cover all the major trade data fields such as product description, HS code, date of shipment, US exporter/importer details, quantity, port, and more. Access US port data and live US maritime data for goods trade via sea route with our exclusive B/L trade reports for the US.\n\n' +
          'Being a leading US import-export data provider and a trusted source of US trade statistics, USImportdata helps you to find profitable buyers and suppliers in the USA according to your product needs with our US importers data and US exporters data. Our live US shipment data and import-export data help you target the US market, access our filtered records, and detailed US import-export data by country, HS code, company, product, and port.\n\n' +
          'We empower businesses to optimize their trade strategies with our US import data and US export statistics by helping to find verified company suppliers & buyers in the US and understand their competitor company’s import-export activities.',
        image: '',
        imageAlt: 'Interactive Navigation',
      },
    },
    {
      key: 'search',
      label: 'Search',
      description:
        'The two buttons that switch between the AI search and the live data search. The example searches are edited in Shared content.',
      fields: [
        text('aiLabel', 'AI search button', { max: 40 }),
        text('liveLabel', 'Live data search button', { max: 40 }),
      ],
      defaults: {
        aiLabel: 'AI Search',
        liveLabel: 'Search Live Data',
      },
    },
    {
      key: 'why_choose_us',
      label: 'Why Choose Us',
      fields: [
        badge(),
        ...heading(),
        {
          type: 'list',
          name: 'filters',
          label: 'Filter chips',
          itemLabel: 'Chip',
          min: 1,
          max: 8,
          fields: [text('text', 'Text', { max: 30, required: true })],
        },
        area('paragraph1', 'First paragraph', { max: 500 }),
        area('paragraph2', 'Second paragraph', { max: 500 }),
        {
          type: 'list',
          name: 'cards',
          label: 'Cards',
          hint: 'Each card has its own picture, so the number of cards is fixed.',
          itemLabel: 'Card',
          max: 4,
          fixed: true,
          fields: [
            text('title', 'Title', { max: 60, required: true }),
            area('text', 'Text', { max: 300, rows: 3 }),
          ],
        },
        text('buttonLabel', 'Button text', { max: 40 }),
        link('buttonLink', 'Button link'),
      ],
      defaults: {
        badge: 'Why Choose Us',
        heading: 'Access US Import-Export Data By',
        highlight: 'Country, HS Code, Company, Port, and Products',
        filters: [
          { text: 'Country' },
          { text: 'HS Code' },
          { text: 'Company' },
          { text: 'Port' },
          { text: 'Product' },
        ],
        paragraph1:
          'Discover answers to your questions about US import and export data. Our live search comes with advanced filters for HS code, company, country, port and product, so you can stay informed and access US maritime shipment data without hassle.',
        paragraph2:
          'Our importers-exporters database helps you find top US buyers and suppliers with ease. Search US buyers data and US suppliers data to get a list of the top importers and exporters for your product, and enjoy the benefits below.',
        cards: [
          {
            title: 'Simultaneous US Trade Insights',
            text: 'See US import and US export data side by side. Live search gives you insights across both directions of trade in a single view.',
          },
          {
            title: 'Improved Decision-Making',
            text: 'Live import-export search and customized reports by company help your team make faster, better-informed decisions.',
          },
          {
            title: 'Enhanced Market Intelligence',
            text: 'Connect with new importers and exporters in the USA. Find high-paying buyers or quality suppliers from our verified data.',
          },
          {
            title: 'Increased Transparency',
            text: 'Transparency matters in global trade. Live search gives your business clear visibility into US shipment data.',
          },
        ],
        buttonLabel: 'Explore Live Trade Data',
        buttonLink: '#search',
      },
    },
    {
      key: 'key_features',
      label: 'Key Features',
      fields: [
        badge(),
        ...heading(),
        {
          type: 'list',
          name: 'steps',
          label: 'Steps',
          hint: 'Each step has its own icon, so the number of steps is fixed.',
          itemLabel: 'Step',
          max: 4,
          fixed: true,
          fields: [
            text('title', 'Title', { max: 90, required: true }),
            area('text', 'Text', { max: 400, rows: 4 }),
          ],
        },
        image(
          'image',
          'Picture',
          'Leave empty to keep the built-in picture. JPG, PNG or WebP, at least 400 px wide.',
        ),
        text('imageAlt', 'Picture description', { max: 120 }),
      ],
      defaults: {
        badge: 'Key Features',
        heading: 'USImportData Live Search: Key Features of the',
        highlight: 'Live US Import-Export Database',
        steps: [
          {
            title: 'Comprehensive US Bill of Lading Data Coverage',
            text: 'Access detailed US trade records with up-to-date USA import-export bill of lading data. Get live insights on US maritime trade, connect with new buyers and suppliers, and filter the US importers-exporters database to build your own list of buyers and suppliers.',
          },
          {
            title: 'Quick Updates on US Import-Export Trade Activities',
            text: 'Stay informed of the latest US trade activity as it happens. Get quick updates on US trade statistics for a better, faster experience.',
          },
          {
            title: 'Customized USA Trade Data with Advanced Filters',
            text: 'Use filtered live search on US export and import data by company, HS code, country, port and product. These advanced filters fit your specific requirements for US trade activities.',
          },
          {
            title: 'Affordable Pricing',
            text: 'Avail our US trade data services at affordable prices. We provide quality data at a reasonable price.',
          },
        ],
        image: '',
        imageAlt: 'Global Shipping',
      },
    },
    {
      key: 'trade_statistics',
      label: 'Trade Statistics',
      fields: [
        image(
          'image',
          'Picture',
          'Leave empty to keep the built-in picture. JPG, PNG or WebP, at least 400 px wide.',
        ),
        text('imageAlt', 'Picture description', { max: 120 }),
        badge(),
        ...heading(),
        area('paragraph', 'Paragraph', { max: 400, rows: 3 }),
        {
          type: 'list',
          name: 'benefits',
          label: 'Benefit cards',
          itemLabel: 'Card',
          min: 2,
          max: 8,
          fields: [
            { type: 'select', name: 'icon', label: 'Icon', options: ICON_OPTIONS },
            text('title', 'Title', { max: 60, required: true }),
            area('description', 'Text', { max: 250, rows: 3 }),
          ],
        },
      ],
      defaults: {
        image: '',
        imageAlt: 'Trade Data Illustration',
        badge: 'Your Gateway to Comprehensive US Trade Data',
        heading: 'Exclusive US',
        highlight: 'Trade Statistics',
        paragraph:
          'We at USImportdata provide exclusive statistics that are included in the US trade records. These statistics cover exclusive information related to US trade activities.',
        benefits: [
          {
            icon: 'TrendingUp',
            title: 'Discover New Opportunities',
            description:
              'Identify potential buyers, suppliers, and high-growth markets using reliable US trade data.',
          },
          {
            icon: 'Globe2',
            title: 'Expand Into Global Markets',
            description:
              'Explore international trade connections and discover new opportunities for business growth.',
          },
          {
            icon: 'BarChart3',
            title: 'Make Data-Driven Decisions',
            description:
              'Analyze shipment trends, trade volumes, and market activity to build smarter strategies.',
          },
          {
            icon: 'Target',
            title: 'Reach the Right Customers',
            description:
              'Find relevant importers and exporters to make your marketing and sales efforts more effective.',
          },
        ],
      },
    },
    {
      key: 'bill_of_lading',
      label: 'Bill of Lading',
      fields: [
        badge(),
        ...heading(),
        area('paragraph', 'Paragraph', { max: 400, rows: 3 }),
        {
          type: 'list',
          name: 'cards',
          label: 'Cards',
          itemLabel: 'Card',
          min: 2,
          max: 8,
          fields: [
            { type: 'select', name: 'icon', label: 'Icon', options: ICON_OPTIONS },
            text('tag', 'Small tag', { max: 24 }),
            text('title', 'Title', { max: 70, required: true }),
            area('text', 'Text', { max: 250, rows: 3 }),
          ],
        },
      ],
      defaults: {
        badge: 'Bill of Lading Data',
        heading: 'Explore great possibilities in US trade with',
        highlight: 'US Bill of Lading Data',
        paragraph:
          'Discover how our platform helps businesses acquire US shipment data, with exclusive US import-export data reports under our B/L data.',
        cards: [
          {
            icon: 'CalendarCheck',
            tag: 'Fresh data',
            title: 'Up-to-date information',
            text: 'Access the latest data on US imports and exports to stay ahead of the competition.',
          },
          {
            icon: 'Activity',
            tag: 'Insights',
            title: 'Market analysis',
            text: 'Gain insights into US market trends and consumer behavior to make informed business decisions.',
          },
          {
            icon: 'TrendingUp',
            tag: 'Trends',
            title: 'Access Latest US Trade Trends',
            text: 'Get access to the latest import-export trade trends in the US market and adjust your strategies accordingly.',
          },
          {
            icon: 'Boxes',
            tag: 'Suppliers',
            title: 'Improve supply chain management',
            text: 'Optimize your supply chain by identifying key US suppliers and trade partners.',
          },
        ],
      },
    },
    {
      key: 'countries',
      label: 'Countries',
      description:
        'The country cards on the home page: choose the countries, their names and where each card goes. The flag follows the country you choose.',
      fields: [
        badge(),
        ...heading(),
        area('paragraph', 'Paragraph', { max: 300, rows: 3 }),
        {
          type: 'list',
          name: 'items',
          label: 'Country cards',
          hint: 'Drag to reorder. The home page shows them in this order.',
          itemLabel: 'Country',
          min: 0,
          max: 24,
          fields: [
            {
              type: 'select',
              name: 'code',
              label: 'Country (the flag follows it)',
              options: COUNTRY_OPTIONS,
            },
            text('name', 'Name shown on the card', { max: 60, required: true }),
            link('link', 'Card link', { required: true }),
            {
              type: 'select',
              name: 'target',
              label: 'Open the card link in',
              options: [
                { value: 'same', label: 'Same tab' },
                { value: 'new', label: 'New tab' },
              ],
            },
          ],
        },
        text('buttonLabel', 'Button text', { max: 40 }),
        link('buttonLink', 'Button link'),
        text('cardSubtitle', 'Text under each country name', { max: 50 }),
        text('cardAction', 'Text shown when pointing at a card', { max: 20 }),
      ],
      defaults: {
        badge: 'Global Coverage',
        heading: 'Browse more',
        highlight: 'countries',
        paragraph:
          'Explore US trade data by partner country and see who is buying from and selling to the United States.',
        items: [
          { code: 'CN', name: 'China', link: '/country/china', target: 'same' },
          { code: 'IN', name: 'India', link: '/country/india', target: 'same' },
          { code: 'VN', name: 'Vietnam', link: '/country/vietnam', target: 'same' },
          { code: 'MX', name: 'Mexico', link: '/country/mexico', target: 'same' },
          { code: 'DE', name: 'Germany', link: '/country/germany', target: 'same' },
          { code: 'JP', name: 'Japan', link: '/country/japan', target: 'same' },
          { code: 'KR', name: 'South Korea', link: '/country/south-korea', target: 'same' },
          { code: 'GB', name: 'United Kingdom', link: '/country/united-kingdom', target: 'same' },
          { code: 'NL', name: 'Netherlands', link: '/country/netherlands', target: 'same' },
          { code: 'BR', name: 'Brazil', link: '/country/brazil', target: 'same' },
          {
            code: 'AE',
            name: 'United Arab Emirates',
            link: '/country/united-arab-emirates',
            target: 'same',
          },
          { code: 'SG', name: 'Singapore', link: '/country/singapore', target: 'same' },
        ],
        buttonLabel: 'View all countries',
        buttonLink: '/countries',
        cardSubtitle: 'Import & Export data',
        cardAction: 'Explore',
      },
    },
    {
      key: 'ai_intelligence',
      label: 'AI Intelligence',
      description:
        'The words and cards of this section are edited in Shared content (it is the same on every page). Here you only set where it sits on the home page, in the Order tab.',
      fields: [],
      defaults: {},
    },
    {
      key: 'as_featured',
      label: 'As Featured',
      description:
        'The logos come from the As Featured module. Only the words around them are edited here.',
      fields: [
        text('heading', 'Heading', { max: 60, required: true }),
        area('paragraph', 'Paragraph', { max: 500, rows: 4 }),
        text('buttonLabel', 'Button text', { max: 40 }),
        text('tileLabel', 'Text shown when pointing at a logo', { max: 30 }),
      ],
      defaults: {
        heading: 'As Featured',
        paragraph:
          'USImportData.com has been referenced by leading global media platforms, financial publications, and policy analysts for accurate, shipment-level trade data, market intelligence, verified databases, and actionable import-export insights.',
        buttonLabel: 'Discover More',
        tileLabel: 'Read coverage',
      },
    },
    {
      key: 'happy_clients',
      label: 'Happy Clients',
      description:
        'The logos come from the Happy Clients module. Only the words around them are edited here.',
      fields: [
        badge(),
        ...heading(),
        area('paragraph', 'Paragraph', { max: 300, rows: 3 }),
        text('buttonLabel', 'Button text', { max: 40 }),
      ],
      defaults: {
        badge: 'Happy & Satisfied',
        heading: 'Our',
        highlight: 'Happy Clients',
        paragraph:
          'Importers, exporters and trade teams rely on USImportdata for accurate, shipment-level trade data. Here are some of the companies that trust us.',
        buttonLabel: 'View All Clients',
      },
    },
    {
      key: 'testimonials',
      label: 'Testimonials',
      description:
        'The cards come from the comments in Happy Clients. Only the words around them are edited here.',
      fields: [badge(), ...heading(), area('paragraph', 'Paragraph', { max: 300, rows: 3 })],
      defaults: {
        badge: 'Client Testimonials',
        heading: 'Trusted by 10k+',
        highlight: 'businesses worldwide',
        paragraph:
          'See what importers, exporters and trade professionals say about our US trade data.',
      },
    },
    {
      key: 'faq',
      label: 'FAQ',
      description:
        'The questions come from the FAQs module (Home group). Only the words and picture around them are edited here.',
      fields: [
        badge(),
        ...heading(),
        area('paragraph', 'Paragraph', { max: 300, rows: 3 }),
        image(
          'image',
          'Picture',
          'Leave empty to keep the built-in picture. JPG, PNG or WebP, at least 400 px wide.',
        ),
        text('imageAlt', 'Picture description', { max: 120 }),
      ],
      defaults: {
        badge: 'FAQ',
        heading: 'Frequently Asked',
        highlight: 'Questions',
        paragraph:
          "Everything you need to know about US import-export data. Can't find your answer? Our team is happy to help.",
        image: '',
        imageAlt: 'FAQ',
      },
    },
  ],
};

/* ============================ SHARED CONTENT ============================ */
// Content that is the SAME on every page that shows it (one place to edit, shown everywhere).
const SHARED: PageDef = {
  key: 'shared',
  title: 'Shared content',
  locked: [],
  sections: [
    {
      key: 'numbers',
      label: 'Numbers strip',
      description:
        'The four numbers strip (years, clients, countries, reports). Shown on the home page, About and any page that uses it.',
      fields: [
        {
          type: 'list',
          name: 'stats',
          label: 'Numbers',
          hint: 'Four boxes. The count-up animation runs to the number you enter.',
          itemLabel: 'Number',
          max: 4,
          fixed: true,
          fields: [
            number('value', 'Number'),
            text('suffix', 'After the number', { max: 6, hint: 'For example + or k+' }),
            text('label', 'Label', { max: 60 }),
          ],
        },
      ],
      defaults: {
        stats: [
          { value: '8', suffix: '+', label: 'Years Of Experience' },
          { value: '10', suffix: 'k+', label: 'Clients' },
          { value: '100', suffix: '+', label: 'Countries Covered' },
          { value: '1', suffix: 'B+', label: 'Reports Delivered' },
        ],
      },
    },
    {
      key: 'ai_search',
      label: 'AI search',
      description:
        'The example searches of the AI search bar. Shown on the home page and the AI Search page.',
      fields: [
        {
          type: 'list',
          name: 'aiExamples',
          label: 'AI search: typing examples',
          itemLabel: 'Example',
          min: 1,
          max: 8,
          hint: 'Typed one after another inside the empty AI search box. Any language.',
          fields: [text('text', 'Example search', { max: 120, required: true })],
        },
        {
          type: 'list',
          name: 'aiSuggestions',
          label: 'AI search: suggestion buttons',
          itemLabel: 'Suggestion',
          min: 1,
          max: 8,
          hint: 'The buttons under the AI search box. A click fills the box with the text.',
          fields: [
            text('lang', 'Language tag', {
              max: 4,
              hint: 'Two letters shown on the button, for example EN, HI or ES.',
            }),
            text('text', 'Search text', { max: 120, required: true }),
          ],
        },
      ],
      defaults: {
        aiExamples: [
          { text: 'Show me fish export data of Maldives with HS code' },
          { text: 'सेब का आयात डेटा दिखाओ' },
          { text: 'Datos de importación de café de Brasil 2025' },
          { text: 'Top importers of electronics from China' },
          { text: '显示印度的棉花出口数据' },
        ],
        aiSuggestions: [
          { lang: 'EN', text: 'Show me fish export data of Maldives with HS code' },
          { lang: 'EN', text: 'Who imports cotton from India in 2025?' },
          { lang: 'HI', text: 'चावल का निर्यात डेटा दिखाओ' },
          { lang: 'ES', text: 'Datos de importación de café de Brasil' },
          { lang: 'ZH', text: '显示中国电子产品进口数据' },
          { lang: 'FR', text: 'Exportations de vin vers la France' },
        ],
      },
    },
    {
      key: 'live_search',
      label: 'Live search',
      description:
        'The "Try" examples of the live data search form. Shown on the home page and the Search Live Data page.',
      fields: [
        {
          type: 'list',
          name: 'liveExamples',
          label: 'Live search: "Try" examples',
          itemLabel: 'Example',
          min: 0,
          max: 6,
          hint: 'The buttons under the live data search. A click fills both the product and the HS code. Remove all to hide them.',
          fields: [
            text('product', 'Product', { max: 60, required: true }),
            text('hs', 'HS code', { max: 10, hint: 'Digits only: 2, 4, 6, 8 or 10 digits.' }),
          ],
        },
      ],
      defaults: {
        liveExamples: [
          { product: 'Smartphones', hs: '851713' },
          { product: 'Cotton T-shirts', hs: '6109' },
          { product: 'Lithium batteries', hs: '850760' },
        ],
      },
    },
    {
      key: 'ai_intelligence',
      label: 'AI Intelligence',
      fields: [
        badge(),
        ...heading(),
        area('paragraph', 'Paragraph', { max: 300, rows: 3 }),
        {
          type: 'list',
          name: 'nodes',
          label: 'Cards around the globe',
          hint: 'Their places and icons are fixed, so the number of cards is fixed.',
          itemLabel: 'Card',
          max: 8,
          fixed: true,
          fields: [
            text('title', 'Title', { max: 40, required: true }),
            text('text', 'Text', { max: 60 }),
          ],
        },
        text('panelTitle', 'Panel title', { max: 60 }),
        text('liveLabel', 'Live label', { max: 20 }),
        {
          type: 'list',
          name: 'stats',
          label: 'Panel numbers',
          hint: 'Placeholder figures. Replace them with real ones.',
          itemLabel: 'Number',
          max: 3,
          fixed: true,
          fields: [
            text('label', 'Label', { max: 30 }),
            number('value', 'Number', 'Decimals allowed, for example 1.2'),
            text('suffix', 'After the number', { max: 6 }),
          ],
        },
        text('pillLeft', 'Bottom bar, first part', { max: 30 }),
        text('pillRight', 'Bottom bar, second part', { max: 40 }),
      ],
      defaults: {
        badge: 'AI-Powered Trade Intelligence',
        heading: 'One AI Platform for',
        highlight: 'Complete US Trade Intelligence',
        paragraph:
          'Search, analyze and understand US trade in one place, from shipment data to buyers, suppliers and market trends.',
        nodes: [
          { title: 'Smart Trade Search', text: 'Search using natural language' },
          { title: 'Buyer Discovery', text: 'Find potential US buyers' },
          { title: 'Shipment Analysis', text: 'Understand trade shipments' },
          { title: 'Supplier Discovery', text: 'Explore trusted suppliers' },
          { title: 'Company Intelligence', text: 'Analyze company trade activity' },
          { title: 'HS Code Intelligence', text: 'Get insights on HS codes' },
          { title: 'Market Insights', text: 'Discover trends & opportunities' },
          { title: 'AI Report Generation', text: 'Create detailed trade reports' },
        ],
        panelTitle: 'US Trade Analytics Overview',
        liveLabel: 'Live Data',
        stats: [
          { label: 'Shipments', value: '1.2', suffix: 'K+' },
          { label: 'Companies', value: '850', suffix: '+' },
          { label: 'HS Codes', value: '320', suffix: '+' },
        ],
        pillLeft: 'One Platform',
        pillRight: 'Complete Trade Intelligence',
      },
    },
    {
      key: 'legal_box',
      label: 'Legal pages box',
      description:
        'The "Questions about this page?" box at the bottom of Terms of Use, Privacy Policy and Disclaimer.',
      fields: [
        text('heading', 'Heading', { max: 80, required: true }),
        { type: 'textarea', name: 'text', label: 'Text', max: 300, rows: 3 },
        text('buttonLabel', 'Button text', { max: 40 }),
        link('buttonLink', 'Button link'),
      ],
      defaults: {
        heading: 'Questions about this page?',
        text: 'Our team is happy to explain anything on this page. Send us a message and we will get back to you.',
        buttonLabel: 'Contact Us',
        buttonLink: '/contact-us',
      },
    },
  ],
};

/* ============================== LEGAL PAGES ============================== */
// Terms of Use, Privacy Policy and Disclaimer share one layout: a title, an intro, a date and one long text.
const legalPage = (key: string, title: string, defaults: Record<string, unknown>): PageDef => ({
  key,
  title,
  locked: ['content'],
  sections: [
    {
      key: 'content',
      label: 'Content',
      description:
        'The title, intro, date and full text of this page. The table of contents and the reading time are made from the headings, so use Heading 2 for each main part and Heading 3 for sub-parts.',
      fields: [
        text('title', 'Page title', { max: 80, required: true }),
        {
          type: 'textarea',
          name: 'description',
          label: 'Intro',
          max: 300,
          rows: 3,
          hint: 'Shown under the title.',
        },
        text('updatedAt', 'Last updated date', {
          max: 10,
          hint: 'Year-month-day, for example 2026-11-23.',
        }),
        {
          type: 'richtext',
          name: 'content',
          label: 'Text',
          max: 60000,
          hint: 'The full text of the page.',
        },
      ],
      defaults,
    },
  ],
});

const TERMS_OF_USE = legalPage('terms-of-use', 'Terms of Use', {
  title: 'Terms of Use',
  description: 'The rules for using the USImportdata website and its trade data.',
  updatedAt: '2026-11-23',
  content:
    '<h2>Acceptance of Terms</h2>\n<p>By visiting or using this website you agree to these Terms of Use. If you do not agree, please do not use the website.</p>\n\n<h2>Use of the Website and Data</h2>\n<p>USImportdata is an exclusive product of TradeImeX. The website and its data are provided for your own business use. You agree to:</p>\n<ul>\n  <li>use the website only for lawful purposes;</li>\n  <li>not copy, resell or republish our data without written permission;</li>\n  <li>not try to break, overload or gain unauthorised access to the website.</li>\n</ul>\n\n<h2>Accounts and Access</h2>\n<p>Some features are available only in the dashboard after you sign up. You are responsible for keeping your login details safe and for everything done under your account.</p>\n\n<h2>Intellectual Property</h2>\n<p>The design, text, logos and data on this website belong to TradeImeX or its licensors. Nothing here gives you ownership of them.</p>\n\n<h2>Third-Party Links</h2>\n<p>Our pages may link to websites that we do not control. We are not responsible for their content or their policies.</p>\n\n<h2>Limitation of Liability</h2>\n<p>We work to keep the website available and the data accurate, but we provide them as they are. To the extent the law allows, we are not liable for losses that come from using the website or relying on its data.</p>\n\n<h2>Changes to These Terms</h2>\n<p>We may update these terms from time to time. The date at the top of this page shows when they were last changed.</p>\n\n<h2>Contact Us</h2>\n<p>If you have questions about these terms, please use our <a href="/contact-us">contact page</a>.</p>',
});

const PRIVACY_POLICY = legalPage('privacy-policy', 'Privacy Policy', {
  title: 'Privacy Policy',
  description:
    'What information USImportdata collects, why we collect it and the choices you have.',
  updatedAt: '2026-11-23',
  content:
    '<h2>Information We Collect</h2>\n<p>We collect the information you give us and some information that is collected automatically.</p>\n<h3>Information you give us</h3>\n<ul>\n  <li>Your name, business email address, company and phone number when you contact us or sign up.</li>\n  <li>The message you send through our forms.</li>\n</ul>\n<h3>Information collected automatically</h3>\n<ul>\n  <li>Technical details such as browser type, device and pages visited.</li>\n  <li>Cookies and similar technologies (see below).</li>\n</ul>\n\n<h2>How We Use Information</h2>\n<p>We use your information to answer your requests, provide and improve our services, keep the website secure, and send you updates you have asked for.</p>\n\n<h2>Cookies and Tracking</h2>\n<p>Cookies help the website work and help us understand how it is used. You can control cookies in your browser settings, but some features may not work without them.</p>\n\n<h2>Sharing of Information</h2>\n<p>We do not sell your personal information. We may share it with service providers who help us run the website, or when the law requires it.</p>\n\n<h2>Data Retention</h2>\n<p>We keep your information only as long as we need it for the purposes above, or as long as the law requires.</p>\n\n<h2>Your Choices</h2>\n<p>You may ask to see, correct or delete the personal information we hold about you, or ask us to stop sending you messages.</p>\n\n<h2>Security</h2>\n<p>We use reasonable measures to protect your information. No method of sending or storing data is completely secure, so we cannot promise absolute security.</p>\n\n<h2>Changes to This Policy</h2>\n<p>We may update this policy from time to time. The date at the top of this page shows when it was last changed.</p>\n\n<h2>Contact Us</h2>\n<p>For any privacy question, please use our <a href="/contact-us">contact page</a>.</p>',
});

const DISCLAIMER = legalPage('disclaimer', 'Disclaimer', {
  title: 'Disclaimer',
  description: 'Important notes about the information and trade data shown on USImportdata.',
  updatedAt: '2026-11-23',
  content:
    '<h2>General Information</h2>\n<p>The information on this website is for general information only. It is not a promise or a guarantee of any result.</p>\n\n<h2>Data Accuracy</h2>\n<p>Our trade data comes from public and commercial sources such as shipping and customs records. We work to keep it correct and current, but records can be incomplete, delayed or changed by the source. We do not guarantee that the data is free from errors.</p>\n\n<h2>No Professional Advice</h2>\n<p>Nothing on this website is legal, financial, tax or investment advice. Please check the data yourself and speak to a qualified professional before you make business decisions.</p>\n\n<h2>Sample Data</h2>\n<p>Some pages show sample or preview records so you can see how our data looks. Sample records may not reflect real shipments.</p>\n\n<h2>Third-Party Content and Links</h2>\n<p>We are not responsible for the content, accuracy or policies of other websites that we link to.</p>\n\n<h2>Limitation of Liability</h2>\n<p>To the extent the law allows, USImportdata and TradeImeX are not liable for any loss or damage that comes from using this website or relying on its content.</p>\n\n<h2>Contact Us</h2>\n<p>If you think something on the website is wrong, please tell us through our <a href="/contact-us">contact page</a>.</p>',
});

/* ================================ ABOUT ================================ */
const ABOUT: PageDef = {
  key: 'about',
  title: 'About',
  locked: ['hero'],
  sections: [
    {
      key: 'hero',
      label: 'Hero',
      description:
        'The top of the About page: heading, text, two buttons and the short check lists.',
      fields: [
        badge(),
        text('titleTop', 'Heading, first part', { max: 60, required: true }),
        text('titleAccent', 'Heading, highlighted part', {
          max: 60,
          hint: 'Shown in colour after the first part.',
        }),
        text('company', 'Company line', { max: 80 }),
        area('text', 'Text', { max: 400 }),
        text('primaryLabel', 'First button: text', { max: 40 }),
        link('primaryLink', 'First button: link'),
        text('secondaryLabel', 'Second button: text', { max: 40 }),
        link('secondaryLink', 'Second button: link'),
        {
          type: 'list',
          name: 'chips',
          label: 'Points under the buttons',
          itemLabel: 'Point',
          min: 1,
          max: 6,
          fields: [text('text', 'Text', { max: 50, required: true })],
        },
        {
          type: 'list',
          name: 'insights',
          label: 'Points inside the picture card',
          itemLabel: 'Point',
          min: 1,
          max: 5,
          hint: 'The check list on the card to the right of the heading.',
          fields: [text('text', 'Text', { max: 50, required: true })],
        },
      ],
      defaults: {
        badge: 'About Us',
        titleTop: 'Your Gateway to',
        titleAccent: 'US Trade Data',
        company: 'TradeImeX ® Info Solution Pvt. Ltd.',
        text: 'As an exclusive product of TradeImeX, USimportdata is a leading US trade data-providing platform, imparting comprehensive US import-export data to clients globally.',
        primaryLabel: 'Explore the data',
        primaryLink: '/us-import-data',
        secondaryLabel: 'Contact us',
        secondaryLink: '/contact-us',
        chips: [
          {
            text: 'US importers & exporters',
          },
          {
            text: 'Market tendencies',
          },
          {
            text: 'Competitor history',
          },
        ],
        insights: [
          {
            text: 'US market tendencies',
          },
          {
            text: 'Purchaser conduct',
          },
          {
            text: 'Competitor history',
          },
        ],
      },
    },
    {
      key: 'our_story',
      label: 'Our story',
      description: 'The heading with the quote, and the three story steps.',
      fields: [
        text('eyebrow', 'Small label', { max: 40 }),
        text('title', 'Heading', { max: 60, required: true }),
        text('accent', 'Highlighted part of the heading', { max: 60 }),
        { type: 'textarea', name: 'quote', label: 'Quote', max: 300, rows: 3 },
        { type: 'textarea', name: 'closing', label: 'Closing sentence', max: 300, rows: 3 },
        {
          type: 'list',
          name: 'chapters',
          label: 'Story steps',
          itemLabel: 'Step',
          hint: 'Their icons and order are fixed, so the number of steps is fixed.',
          max: 3,
          fixed: true,
          fields: [
            text('label', 'Step name', { max: 40, required: true }),
            area('text', 'Text', { max: 400 }),
          ],
        },
      ],
      defaults: {
        eyebrow: 'Our story',
        title: 'Why we built',
        accent: 'USimportdata',
        quote:
          'In the fast-paced world of international trade, staying ahead of the competition is important for businesses to thrive and grow.',
        closing:
          'Look no further than USimportdata in case you’re an aspiring or seasoned dealer or trader trying to enter the enormous United States marketplace.',
        chapters: [
          {
            label: 'The need',
            text: 'Due to the ever-changing marketplace dynamics and global trade regulations, gaining access to correct and updated US trade data is important for making informed business choices. This is where USimportdata, your trusted US trade data provider, is available.',
          },
          {
            label: 'What we do',
            text: 'By collating and analyzing facts from various assets, USimportdata gives valuable insights into the US market tendencies, purchaser conduct, and competitor history.',
          },
          {
            label: 'What you discover',
            text: 'With our US trade data, discover specific insights and forecasts of the leading goods imported and exported from the USA and the pinnacle US importers, exporters, and companies.',
          },
        ],
      },
    },
    {
      key: 'numbers',
      label: 'Numbers strip',
      description:
        'The numbers strip between the story and Who we are. It is the same strip as on the Home page, so it is edited in Shared Content. Use the Order tab to move or hide it.',
      fields: [],
      defaults: {},
    },
    {
      key: 'who_we_are',
      label: 'Who we are',
      description: 'The heading, the years box, the intro and the three offering cards.',
      fields: [
        text('title', 'Heading', { max: 60, required: true }),
        text('accent', 'Highlighted part of the heading', { max: 60 }),
        area('intro', 'Intro', { max: 900 }),
        text('yearsNote', 'Years box: small line', {
          max: 40,
          hint: 'The number and label of the years box come from Shared Content -> Numbers strip (first box).',
        }),
        {
          type: 'list',
          name: 'offerings',
          label: 'Offering cards',
          itemLabel: 'Card',
          hint: 'Their icons are fixed, so the number of cards is fixed.',
          max: 3,
          fixed: true,
          fields: [
            text('title', 'Title', { max: 60, required: true }),
            area('text', 'Text', { max: 600 }),
          ],
        },
      ],
      defaults: {
        title: 'Who We Are and',
        accent: 'What We Do',
        intro:
          'USimportdata is a renowned and dependable provider of US import-export data, providing complete and actual-time insights into the USA market. With 7+ years of experience within the industry, we’ve established ourselves as a trusted source of trade data for groups of all sizes, from small agencies to multinational agencies. At USimportdata, we apprehend the importance of data-pushed choice-making in the ultra-modern competitive commercial enterprise landscape. Our platform offers an extensive variety of offerings to help businesses navigate the complexities of the US trade, which include:',
        yearsNote: 'in US trade data',
        offerings: [
          {
            title: 'Accurate US Trade Data Analysis',
            text: 'Our team of experts compiles and analyzes vast amounts of US import-export data from various reliable sources to provide our clients with accurate and actionable insights. Whether you need information on market trends, competitor analysis, or regulatory changes, USimportdata has got you covered. With USimportdata, you will get hassle-free and easy access to accurate US trade data.',
          },
          {
            title: 'Personalized Data',
            text: 'We are aware that each business has different demands and specifications in the US. That’s why we offer personalized data tailored to your US market, industry, and business goals. Our reports are easy to understand, visually engaging, and packed with valuable insights to help you make informed decisions. Our personalized US trade data helps you thrive in your business with confidence.',
          },
          {
            title: 'Immediate results',
            text: 'Time is of the essence in the hectic world of global trade. With USimportdata, you can access quick updates on US trade data, market trends, and regulatory changes to stay ahead of the curve. Our platform is constantly updated with the latest information, ensuring that you always have the most current US import-export information at your fingertips.',
          },
        ],
      },
    },
    {
      key: 'why_choose',
      label: 'Why choose us',
      description: 'The heading, the intro and the four tabs.',
      fields: [
        text('title', 'Heading', { max: 80, required: true }),
        text('accent', 'Highlighted part of the heading', { max: 80 }),
        area('intro', 'Intro', { max: 500 }),
        {
          type: 'list',
          name: 'tabs',
          label: 'Tabs',
          itemLabel: 'Tab',
          hint: 'Their icons are fixed, so the number of tabs is fixed.',
          max: 4,
          fixed: true,
          fields: [
            text('label', 'Tab name', { max: 50, required: true }),
            area('text', 'Text', { max: 500 }),
          ],
        },
      ],
      defaults: {
        title: 'What makes USimportdata the',
        accent: 'best option for US trade data?',
        intro:
          'When it comes to choosing a US trade data provider, there are several reasons why USimportdata stands out from the competition. USimportdata is unique in many ways as your go-to platform for acquiring US trade data with many assets included for a user-friendly experience:',
        tabs: [
          {
            label: 'Reliability And Accuracy',
            text: 'At USimportdata, we pride ourselves on the accuracy and reliability of our US trade data. Our team works tirelessly to ensure that our clients receive the most up-to-date and reliable information available, allowing them to make informed decisions with confidence.',
          },
          {
            label: 'Detailed Information',
            text: 'We offer detailed information on the US market, including detailed information on imports, exports, tariffs, trade partners, and more. With USimportdata, you can access a wealth of data to gain a deep understanding of the market landscape and identify new growth opportunities.',
          },
          {
            label: 'User-Friendly Platform',
            text: 'Our platform is designed with the user in mind, making it easy to navigate and access the information you need quickly and efficiently. The USimportdata user-friendly interface makes it easy to find the US trade data you need to make informed decisions.',
          },
          {
            label: 'Market Analysis and Insights',
            text: 'At USimportdata, we provide market insights and analysis as per your requirements for US trade data, helping businesses understand the US market trends, identify opportunities, and make strategic decisions.',
          },
        ],
      },
    },
    {
      key: 'vision',
      label: 'Vision',
      description: 'The dark box with the Contact button, and the vision with its four cards.',
      fields: [
        text('situationTitle', 'Dark box: heading', { max: 80, required: true }),
        text('situationAccent', 'Dark box: highlighted part', { max: 60 }),
        area('situationText', 'Dark box: text', { max: 900 }),
        text('ctaLabel', 'Dark box: button text', { max: 40 }),
        link('ctaLink', 'Dark box: button link'),
        text('visionTitle', 'Vision: heading', { max: 80, required: true }),
        text('visionAccent', 'Vision: highlighted part', { max: 60 }),
        area('visionText', 'Vision: text', { max: 700 }),
        text('orbitLabel', 'Centre of the circle', { max: 20 }),
        {
          type: 'list',
          name: 'pillars',
          label: 'Vision cards',
          itemLabel: 'Card',
          hint: 'Their icons are fixed, so the number of cards is fixed.',
          max: 4,
          fixed: true,
          fields: [
            text('title', 'Title', { max: 60, required: true }),
            area('text', 'Text', { max: 400 }),
          ],
        },
      ],
      defaults: {
        situationTitle: 'Illustrating the present situation of',
        situationAccent: 'the US trade',
        situationText:
          'If you’re equipped to take your enterprise to the next degree with accurate and dependable US trade data, then look no further than USimportdata. With our comprehensive services, customized reviews, and actual-time updates, we are here to aid your enterprise every step of the way. Contact us to know how USimportdata can help you attain your US trade desires. Our know-how permits you to get entry to the most accurate and current US trade data, US trade market developments, and import-export data. Remember, when it comes to trade data, accuracy, and reliability matter – choose USimportdata for all your US trade data needs!',
        ctaLabel: 'Contact us',
        ctaLink: '/contact-us',
        visionTitle: 'The vision of USimportdata',
        visionAccent: 'for US trade data',
        visionText:
          'USimportdata is at the forefront of providing US import-export data to businesses around the world. This information empowers agencies to make strategic choices, optimize supply chains, and identify new growth possibilities. At USimportdata, our vision is simple: to be the most precise and best US trade data provider company. We are dedicated to excellence in the whole lot we do, from the accuracy of our information to the satisfaction of our customer support.',
        orbitLabel: 'Our vision',
        pillars: [
          {
            title: 'Building Long-Term Relationships',
            text: 'At USimportdata, we are not just a US data provider. We are committed to building long-term relationships with our clients, offering personalized support and guidance to them.',
          },
          {
            title: 'Driving Innovation and Growth',
            text: 'We believe that access to high-quality trade data is essential for driving innovation and growth. By arming businesses with the information.',
          },
          {
            title: 'Empowering Businesses in the US',
            text: 'Our vision at USimportdata is to empower US businesses by providing them with the tools and insights they need to thrive in the global marketplace.',
          },
          {
            title: 'Trust in US data presentation',
            text: 'Our vision of transparency is evident in how we present our data. We strive to make our US trade reports easy to understand, so users can quickly find the information they need.',
          },
        ],
      },
    },
    {
      key: 'commitment',
      label: 'Commitment',
      description: 'The heading, the text and the four cards.',
      fields: [
        text('title', 'Heading', { max: 80, required: true }),
        text('accent', 'Highlighted part of the heading', { max: 60 }),
        area('text', 'Text', { max: 900 }),
        {
          type: 'list',
          name: 'pillars',
          label: 'Cards',
          itemLabel: 'Card',
          hint: 'Their icons and colours are fixed, so the number of cards is fixed.',
          max: 4,
          fixed: true,
          fields: [
            text('title', 'Title', { max: 40, required: true }),
            area('text', 'Text', { max: 400 }),
          ],
        },
      ],
      defaults: {
        title: 'The commitment of USimportdata',
        accent: 'to US trade data',
        text: 'At USimportdata, we are devoted to excellence in everything we do. This commitment is meditated within the excellence of our US trade data, the reliability of our platform, and the extent of the data details we offer to our clients. USimportdata is the leading US trade data provider - we’re a trusted partner in supporting our clients navigate the complexities of US trade. Our determination to accuracy, reliability, and excellence sets us apart from the opposition and permits our customers to make knowledgeable selections with confidence.',
        pillars: [
          {
            title: 'Accuracy',
            text: 'Our US trade data is sourced directly from customs authorities, ensuring that you receive the most reliable information available.',
          },
          {
            title: 'Timeliness',
            text: 'We update our database in real-time, so you can access the latest trade data whenever you need it.',
          },
          {
            title: 'Customization',
            text: 'We offer customized data solutions to meet your specific business needs, giving you the flexibility to focus on what matters most',
          },
          {
            title: 'Expertise',
            text: 'Our team of data analysts and industry experts are here to help you understand the numbers and provide valuable insights into the USA market trends and opportunities.',
          },
        ],
      },
    },
  ],
};

/* ================================ CLIENTS ================================ */
const CLIENTS: PageDef = {
  key: 'clients',
  title: 'Clients',
  locked: ['hero'],
  sections: [
    {
      key: 'hero',
      label: 'Hero',
      description:
        'The top of the Clients page. The names circling in the picture are your clients from Happy Clients, and the big number is the second box of the Numbers strip in Shared Content.',
      fields: [
        badge(),
        text('titleTop', 'Heading, first part', { max: 80, required: true }),
        text('titleAccent', 'Heading, highlighted part', {
          max: 80,
          hint: 'Shown in colour after the first part.',
        }),
        area('text', 'Text', { max: 500 }),
        text('primaryLabel', 'First button: text', { max: 40 }),
        link('primaryLink', 'First button: link'),
        text('secondaryLabel', 'Second button: text', { max: 40 }),
        link('secondaryLink', 'Second button: link'),
        {
          type: 'list',
          name: 'points',
          label: 'Points under the buttons',
          itemLabel: 'Point',
          min: 1,
          max: 6,
          fields: [text('text', 'Text', { max: 80, required: true })],
        },
        text('statLabel', 'Label under the big number', { max: 40 }),
      ],
      defaults: {
        badge: 'Our Clients',
        titleTop: 'Empowering Businesses with',
        titleAccent: 'Accurate and Actionable US Trade Data',
        text: 'USImportdata has been a trusted name as a US trade data provider, in the field of US trade intelligence, transforming how companies access and interpret import–export data. We empower organizations and companies with the insights they need to make informed, strategic decisions in one of the world’s most dynamic markets.',
        primaryLabel: 'Explore the data',
        primaryLink: '/us-import-data',
        secondaryLabel: 'Contact us',
        secondaryLink: '/contact-us',
        points: [
          {
            text: 'Importers & exporters',
          },
          {
            text: 'Manufacturing & retail',
          },
          {
            text: 'Consumer electronics & market research',
          },
        ],
        statLabel: 'clients globally',
      },
    },
    {
      key: 'expertise',
      label: 'Expertise',
      description:
        'The small pill, the heading, the paragraph that lights up while scrolling, and the two groups of tags.',
      fields: [
        text('pillLabel', 'Pill: text', { max: 60 }),
        link('pillLink', 'Pill: link'),
        text('title', 'Heading', { max: 80, required: true }),
        text('accent', 'Highlighted part of the heading', { max: 80 }),
        {
          type: 'textarea',
          name: 'paragraph',
          label: 'Paragraph',
          max: 1800,
          rows: 8,
          hint: 'Plain text, because the words light up one by one. Put two stars on each side of words to highlight them, for example **clear, actionable insights**.',
        },
        text('group1Title', 'First group: title', { max: 60 }),
        {
          type: 'list',
          name: 'group1Items',
          label: 'First group: tags',
          itemLabel: 'Tag',
          min: 1,
          max: 8,
          fields: [text('text', 'Text', { max: 80, required: true })],
        },
        text('group2Title', 'Second group: title', { max: 60 }),
        {
          type: 'list',
          name: 'group2Items',
          label: 'Second group: tags',
          itemLabel: 'Tag',
          min: 1,
          max: 8,
          fields: [text('text', 'Text', { max: 80, required: true })],
        },
      ],
      defaults: {
        pillLabel: 'Get Our Latest Updates',
        pillLink: '/blogs',
        title: 'Unmatched Expertise in',
        accent: 'US Trade Data',
        paragraph:
          'With years of experience and a deep understanding of international trade flows, **USImportdata** has become a key trade data provider for businesses navigating the complexities of the US import–export ecosystem. Our data covers millions of trade records across product categories, helping clients identify market trends, supplier performance, demand patterns, and competitor activity. Whether it’s understanding HS codes, monitoring shipment volumes, or assessing trade dynamics across regions, USImportdata provides **clear, actionable insights** with our database that power confident business decisions. We help clients overcome common challenges in US trade, from identifying reliable buyers and suppliers to tracking price movements and analyzing market potential.',
        group1Title: 'Our data helps you identify',
        group1Items: [
          {
            text: 'Market trends',
          },
          {
            text: 'Supplier performance',
          },
          {
            text: 'Demand patterns',
          },
          {
            text: 'Competitor activity',
          },
        ],
        group2Title: 'Challenges we help you overcome',
        group2Items: [
          {
            text: 'Identifying reliable buyers and suppliers',
          },
          {
            text: 'Tracking price movements',
          },
          {
            text: 'Analyzing market potential',
          },
        ],
      },
    },
    {
      key: 'network',
      label: 'Client network',
      description:
        'The heading, text and number on the left. The logo tiles on the right are the clients of Happy Clients, so there is nothing to upload here.',
      fields: [
        text('title', 'Heading', { max: 60, required: true }),
        text('accent', 'Highlighted part of the heading', { max: 60 }),
        area('text', 'Text', { max: 700 }),
        text('lead', 'Line above the logos', { max: 80 }),
        text('statLabel', 'Label under the big number', {
          max: 40,
          hint: 'The number itself is the second box of the Numbers strip in Shared Content.',
        }),
        text('ctaLabel', 'Link text', { max: 60 }),
        link('ctaLink', 'Link'),
        text('moreLabel', 'Last tile text', { max: 40 }),
      ],
      defaults: {
        title: 'A Growing',
        accent: 'Client Network',
        text: 'USImportdata takes pride in its diverse and expanding client base across the United States and worldwide. With more than 10,000 active users, our trade database platform supports companies of all sizes, from startups exploring new markets to multinational corporations managing complex import–export trade. Our extensive network is proof of our commitment to data accuracy, service quality, and client success.',
        lead: 'Some of our esteemed clients include:',
        statLabel: 'active users',
        ctaLabel: 'Join them: contact us',
        ctaLink: '/contact-us',
        moreLabel: 'and many more',
      },
    },
    {
      key: 'supports',
      label: 'Supports businesses',
      description: 'The heading and the four cards that stack while scrolling.',
      fields: [
        text('title', 'Heading, first part', { max: 60, required: true }),
        text('accent', 'Highlighted part of the heading', { max: 60 }),
        text('titleEnd', 'Heading, last part', { max: 40 }),
        {
          type: 'list',
          name: 'items',
          label: 'Cards',
          itemLabel: 'Card',
          hint: 'Their pictures and colours are fixed, so the number of cards is fixed.',
          max: 4,
          fixed: true,
          fields: [
            text('tag', 'Small tag', { max: 40 }),
            text('title', 'Title', { max: 80, required: true }),
            area('text', 'Text', { max: 600 }),
            {
              type: 'textarea',
              name: 'points',
              label: 'Points',
              max: 300,
              rows: 4,
              hint: 'One point per line.',
            },
          ],
        },
      ],
      defaults: {
        title: 'How USImportdata',
        accent: 'Supports Businesses',
        titleEnd: 'in the US?',
        items: [
          {
            tag: 'Businesses',
            title: 'For Small and Growing Businesses',
            text: 'Accurate US trade data gives small businesses the edge to identify new buyers, analyze competitors, and find profitable product categories. USImportdata helps these businesses discover untapped opportunities and make data-backed decisions to expand confidently in the US and beyond.',
            points: 'Identify new buyers\nAnalyze competitors\nFind profitable product categories',
          },
          {
            tag: 'Supply Chains',
            title: 'For Large Corporations and Global Brands',
            text: 'Enterprises rely on USImportdata’s database to monitor trade volumes, track partner activity, and assess trade data in real time. Our trade database enables corporations to refine sourcing strategies, benchmark against competitors, and improve overall market visibility.',
            points: 'Monitor trade volumes\nTrack partner activity\nBenchmark against competitors',
          },
          {
            tag: 'Consumer Trends',
            title: 'For Retailers and Distributors',
            text: 'Retailers use our US import–export data to stay on top of consumer demand trends, monitor product flow, and anticipate changes in market behavior. USImportdata equips retail companies with a clear understanding of what’s moving, where, and at what trade volume or quantity, ensuring they stay one step ahead.',
            points:
              'Follow consumer demand trends\nMonitor product flow\nSee trade volume and quantity',
          },
          {
            tag: 'Market Research Firms',
            title: 'For Market Researchers and Analysts',
            text: 'Research firms, financial analysts, and consultancies depend on our verified trade data to uncover patterns, validate insights, and forecast trade performance across sectors. We provide the reliable foundation behind data-driven research and market intelligence reports.',
            points: 'Uncover patterns\nValidate insights\nForecast trade performance',
          },
        ],
      },
    },
    {
      key: 'quality',
      label: 'Quality',
      description: 'The heading, the statement, the three reasons and the closing banner.',
      fields: [
        text('title', 'Heading', { max: 80, required: true }),
        text('accent', 'Highlighted part of the heading', { max: 80 }),
        area('intro', 'Statement', {
          max: 700,
          hint: 'Use bold for the words you want to stand out.',
        }),
        text('lead', 'Line above the reasons', { max: 80 }),
        {
          type: 'list',
          name: 'reasons',
          label: 'Reasons',
          itemLabel: 'Reason',
          hint: 'Their icons are fixed, so the number of reasons is fixed.',
          max: 3,
          fixed: true,
          fields: [
            text('label', 'Name', { max: 40, required: true }),
            { type: 'textarea', name: 'text', label: 'Text', max: 250, rows: 3 },
          ],
        },
        area('closing', 'Closing banner text', {
          max: 500,
          hint: 'Use bold for the words you want to stand out.',
        }),
      ],
      defaults: {
        title: 'Commitment to Quality and',
        accent: 'Client Satisfaction',
        intro:
          '<p>At <strong>USImportdata</strong>, we combine advanced data technology with trade expertise to deliver <strong>100% verified and up-to-date US import–export data</strong>. We work hard for our clients by combining technological expertise with economic sense to ensure that our US trade database is accurate and updated in every manner. Our main goal is always to satisfy our customers and clients with our US import-export data, and we put a lot of effort into doing so.</p>',
        lead: 'Our clients trust us for three key reasons:',
        closing:
          '<p>With a client-first approach and track record of excellence in data-providing, <strong>USImportdata</strong> stands as a <strong>global leader in providing the US trade database</strong>, helping businesses leverage real data to capture real opportunities.</p>',
        reasons: [
          {
            label: 'Accuracy',
            text: 'Every dataset is verified and updated regularly to ensure reliability.',
          },
          {
            label: 'Affordability',
            text: 'We provide comprehensive trade intelligence & database at reasonable pricing.',
          },
          {
            label: 'Support',
            text: 'Our responsive customer team ensures that every client gets timely assistance and tailored solutions.',
          },
        ],
      },
    },
  ],
};
// Only the words of the /as-featured page. The publications and their texts come from the As Featured module.
const AS_FEATURED: PageDef = {
  key: 'as-featured',
  title: 'As Featured',
  locked: ['hero'],
  sections: [
    {
      key: 'hero',
      label: 'Hero',
      description:
        'The top of the As Featured page. The intro paragraph is the one of Home -> As Featured, so it is edited there.',
      fields: [
        text('heading', 'Heading', { max: 80, required: true }),
        text('countLabel', 'Word after the number', {
          max: 30,
          hint: 'The small label shows the number of publications, for example "12 publications". This is the word after it.',
        }),
      ],
      defaults: {
        heading: 'As Featured On',
        countLabel: 'publications',
      },
    },
    {
      key: 'grid',
      label: 'Publications',
      description:
        'The cards come from the As Featured module. Only the link text on each card is edited here.',
      fields: [text('cardLabel', 'Link text on each card', { max: 40 })],
      defaults: { cardLabel: 'Read Full Coverage' },
    },
    {
      key: 'cta',
      label: 'Closing box',
      description: 'The dark box with two buttons under the cards.',
      fields: [
        text('heading', 'Heading', { max: 100, required: true }),
        area('text', 'Text', { max: 300 }),
        text('primaryLabel', 'First button: text', { max: 40 }),
        link('primaryLink', 'First button: link'),
        text('secondaryLabel', 'Second button: text', { max: 40 }),
        link('secondaryLink', 'Second button: link'),
      ],
      defaults: {
        heading: 'Explore the data behind the headlines',
        text: 'Search shipment-level US import and export records, the same data that reporters and analysts rely on.',
        primaryLabel: 'Search Live Data',
        primaryLink: '/search-live-data',
        secondaryLabel: 'Contact Us',
        secondaryLink: '/contact-us',
      },
    },
  ],
};

const CONTACT_PAGE: PageDef = {
  key: 'contact-us',
  title: 'Contact',
  locked: ['hero'],
  sections: [
    {
      key: 'hero',
      label: 'Hero',
      description:
        'The top of the Contact page. The two buttons use the first email and the first phone number of Site Settings.',
      fields: [
        badge(),
        text('titleTop', 'Heading, first part', { max: 60, required: true }),
        text('titleAccent', 'Heading, highlighted part', {
          max: 60,
          hint: 'Shown in colour after the first part.',
        }),
        area('text', 'Text', { max: 400 }),
        text('emailLabel', 'Email button text', { max: 30 }),
        text('phoneLabel', 'Phone button text', { max: 30 }),
      ],
      defaults: {
        badge: 'Contact our experts',
        titleTop: 'Tell us your',
        titleAccent: 'data requirement',
        text: 'Share what you are looking for, such as a product, HS code, country or market, and our team will guide you to the right US trade data.',
        emailLabel: 'Email us',
        phoneLabel: 'Call us',
      },
    },
    {
      key: 'details',
      label: 'Contact details',
      description:
        'The cards on the left. The emails, phone numbers and address themselves are edited in Site Settings (Contact), so they are the same everywhere. The enquiry form on the right is not edited here.',
      fields: [
        text('emailTitle', 'Email card: title', { max: 40 }),
        text('phoneTitle', 'Phone card: title', { max: 40 }),
        text('addressTitle', 'Address card: title', { max: 40 }),
        text('company', 'Company name', {
          max: 120,
          hint: 'Leave empty to keep the built-in name.',
        }),
        text('companyText', 'Text under the company name', { max: 160 }),
      ],
      defaults: {
        emailTitle: 'Email us',
        phoneTitle: 'Call us',
        addressTitle: 'Visit us',
        company: '',
        companyText: 'USimportdata is an exclusive product of TradeImeX.',
      },
    },
    {
      key: 'map',
      label: 'Map',
      description:
        'The Google map at the bottom. In Google Maps choose Share, then Embed a map, and copy only the address inside src="...". It must start with https://www.google.com/maps/embed.',
      fields: [
        text('mapUrl', 'Map embed address', { max: 1500 }),
        text('mapTitle', 'Map description', {
          max: 120,
          hint: 'Read out by screen readers.',
        }),
      ],
      defaults: {
        mapUrl:
          'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3499.3175847554717!2d77.1368446!3d28.71005349999999!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390d071148ef8341%3A0xe55ab5577ff48f81!2sTradeImex%20-%20Global%20Trade%20Import%20Export%20Data%20Provider!5e0!3m2!1sen!2sin!4v1795002795865!5m2!1sen!2sin',
        mapTitle: 'TradeImex office location on Google Maps',
      },
    },
  ],
};

const AI_SEARCH_PAGE: PageDef = {
  key: 'ai-search',
  title: 'AI Search',
  locked: ['hero'],
  sections: [
    {
      key: 'hero',
      label: 'Hero',
      description:
        'The top of the AI Search page. The first button always goes down to the search bar.',
      fields: [
        text('crumb', 'Breadcrumb name', { max: 40 }),
        text('badge', 'Small label above the heading', { max: 80 }),
        text('titleTop', 'Heading, first part', { max: 80, required: true }),
        text('titleAccent', 'Heading, highlighted part', { max: 60 }),
        area('text', 'Text', { max: 300 }),
        text('primaryLabel', 'First button text', { max: 30 }),
        text('secondaryLabel', 'Second button text', { max: 30 }),
        link('secondaryLink', 'Second button link'),
        {
          type: 'list',
          name: 'trust',
          label: 'Three small boxes',
          itemLabel: 'Box',
          max: 3,
          fixed: true,
          hint: 'Their icons are fixed.',
          fields: [text('label', 'Text', { max: 30 })],
        },
        {
          type: 'list',
          name: 'orbit',
          label: 'Orbiting searches',
          itemLabel: 'Search',
          max: 5,
          fixed: true,
          hint: 'Their colours and places are fixed.',
          fields: [
            text('text', 'Search text', { max: 40, required: true }),
            text('lang', 'Language tag', { max: 4, hint: 'Two letters, for example EN.' }),
          ],
        },
        text('understoodTitle', '"AI understood" card title', { max: 30 }),
        {
          type: 'textarea',
          name: 'chips',
          label: '"AI understood" chips',
          max: 200,
          rows: 4,
          hint: 'One chip per line.',
        },
      ],
      defaults: {
        crumb: 'AI Search',
        badge: 'AI-powered US trade search',
        titleTop: 'Search US trade data by',
        titleAccent: 'just asking',
        text: 'No forms and no long filters. Describe the US import or export data you want, in any language, and our AI sets the filters and finds the matching shipment records for you.',
        primaryLabel: 'Try AI Search',
        secondaryLabel: 'Search manually',
        secondaryLink: '/search-live-data',
        trust: [
          {
            label: 'Any language',
          },
          {
            label: 'No filters needed',
          },
          {
            label: 'Instant records',
          },
        ],
        orbit: [
          {
            text: 'fish export',
            lang: 'EN',
          },
          {
            text: 'चावल निर्यात',
            lang: 'HI',
          },
          {
            text: 'café Brasil',
            lang: 'ES',
          },
          {
            text: '电子产品',
            lang: 'ZH',
          },
          {
            text: 'vin France',
            lang: 'FR',
          },
        ],
        understoodTitle: 'AI understood',
        chips: 'US Export\nFish\nMaldives\nHS Code',
      },
    },
    {
      key: 'search',
      label: 'Search bar',
      description:
        'The AI search bar itself. Its example searches and suggestion buttons are edited in Shared Content (AI search). Use the Order tab to move or hide it.',
      fields: [],
      defaults: {},
    },
    {
      key: 'manual_cta',
      label: 'Manual search box',
      description: 'The dark box after the search bar that points to the manual search.',
      fields: [
        text('heading', 'Heading', { max: 80, required: true }),
        text('highlight', 'Highlighted part of the heading', { max: 60 }),
        area('text', 'Text', { max: 300 }),
        text('buttonLabel', 'Button text', { max: 30 }),
        link('buttonLink', 'Button link'),
      ],
      defaults: {
        heading: 'Prefer your own filters?',
        highlight: 'Search manually.',
        text: 'Choose import or export, search by product, HS code or company, and narrow it down by country and year. Full control, straight to live US shipment records.',
        buttonLabel: 'Search Live Data',
        buttonLink: '/search-live-data',
      },
    },
    {
      key: 'ai_intelligence',
      label: 'AI Intelligence',
      description:
        'The globe section. Its text is edited in Shared Content (AI Intelligence), so it is the same on every page. Use the Order tab to move or hide it.',
      fields: [],
      defaults: {},
    },
    {
      key: 'demo',
      label: 'Demo strip',
      description: 'The animated "from one sentence to records" strip.',
      fields: [
        text('badge', 'Small label above the heading', { max: 80 }),
        text('heading', 'Heading', { max: 100, required: true }),
        text('highlight', 'Highlighted part of the heading', { max: 100 }),
        area('text', 'Text', { max: 300 }),
        text('step1Title', 'Step 1 title', { max: 30 }),
        text('step1Note', 'Step 1 note', { max: 100 }),
        text('step2Title', 'Step 2 title', { max: 30 }),
        text('step2Note', 'Step 2 note', { max: 100 }),
        text('step3Title', 'Step 3 title', { max: 30 }),
        text('step3Note', 'Step 3 note', { max: 100 }),
        {
          type: 'list',
          name: 'examples',
          label: 'Demo examples',
          itemLabel: 'Example',
          max: 3,
          min: 1,
          hint: 'Shown one after another. Records are fictional examples.',
          fields: [
            text('lang', 'Tab name', { max: 20, required: true }),
            text('text', 'What the visitor types', { max: 140, required: true }),
            text('translated', 'English translation', {
              max: 140,
              hint: 'Leave empty for English.',
            }),
            {
              type: 'textarea',
              name: 'chips',
              label: 'Filters it sets',
              max: 400,
              rows: 5,
              hint: 'One per line, like  Product: Fish',
            },
            {
              type: 'textarea',
              name: 'rows',
              label: 'Sample records',
              max: 800,
              rows: 5,
              hint: 'One per line: import or export | Product | Route | HS code. Example records only.',
            },
          ],
        },
      ],
      defaults: {
        badge: 'See it in action',
        heading: 'From one sentence to',
        highlight: 'shipment records',
        text: 'Watch how a plain request, in any language, becomes the right filters and matching US trade data.',
        step1Title: 'You type',
        step1Note: 'No dropdowns. Just write what you need.',
        step2Title: 'AI understands',
        step2Note: 'Product, country, HS code and year are filled in for you.',
        step3Title: 'You get records',
        step3Note: 'Example records, shown for illustration.',
        examples: [
          {
            lang: 'English',
            text: 'Show me fish export data of Maldives with HS code',
            translated: '',
            chips: 'Data: US Export\nProduct: Fish\nCountry: Maldives\nHS Code: Included',
            rows: 'export | Frozen fish | Seattle → Male | 030389\nexport | Frozen fish | Seattle → Male | 030389\nexport | Fish fillets | Miami → Male | 030499',
          },
          {
            lang: 'हिन्दी',
            text: 'भारत से कॉफी का आयात डेटा दिखाओ',
            translated: 'Show coffee import data from India',
            chips: 'Data: US Import\nProduct: Coffee\nCountry: India',
            rows: 'import | Coffee, not roasted | Chennai → Savannah | 090111\nimport | Coffee, not roasted | Tuticorin → Charleston | 090111\nimport | Coffee, roasted | Mumbai → Newark | 090121',
          },
          {
            lang: 'Español',
            text: 'Datos de importación de café de Brasil 2025',
            translated: 'Coffee import data from Brazil, 2025',
            chips: 'Data: US Import\nProduct: Coffee\nCountry: Brazil\nYear: 2025',
            rows: 'import | Coffee, not roasted | Santos → Savannah | 090111\nimport | Coffee, not roasted | Santos → Houston | 090111\nimport | Coffee, decaffeinated | Vitória → Norfolk | 090112',
          },
        ],
      },
    },
    {
      key: 'languages',
      label: 'Languages',
      description: 'The "ask in your language" section with the language buttons.',
      fields: [
        text('badge', 'Small label above the heading', { max: 80 }),
        text('heading', 'Heading', { max: 100, required: true }),
        text('highlight', 'Highlighted part of the heading', {
          max: 100,
          hint: 'Shown in colour after the heading.',
        }),
        area('text', 'Text', { max: 300 }),
        text('moreLine', '"And more" line', { max: 160 }),
        text('youType', 'Label: You type', { max: 30 }),
        text('understands', 'Label: AI understands', { max: 30 }),
        text('filtersLabel', 'Label: Filters it sets', { max: 30 }),
        {
          type: 'list',
          name: 'languages',
          label: 'Languages',
          itemLabel: 'Language',
          max: 10,
          min: 1,
          fields: [
            text('code', 'Language code', {
              max: 5,
              hint: 'Two letters, for example hi. Used for the text direction and spelling tools.',
              required: true,
            }),
            text('name', 'Name in English', { max: 30, required: true }),
            text('native', 'Name in its own language', { max: 30, hint: 'Shown on the button.' }),
            text('question', 'Example question', { max: 160, required: true }),
            {
              type: 'select',
              name: 'filterType',
              label: 'Filter: Type',
              options: [
                { value: 'Export', label: 'Export' },
                { value: 'Import', label: 'Import' },
              ],
            },
            text('product', 'Filter: Product', { max: 40 }),
            text('country', 'Filter: Country', { max: 40 }),
            text('extra', 'Filter: Extra', { max: 40 }),
            {
              type: 'select',
              name: 'rtl',
              label: 'Write right to left',
              options: [
                { value: 'no', label: 'No' },
                { value: 'yes', label: 'Yes' },
              ],
            },
          ],
        },
      ],
      defaults: {
        badge: 'Works in your language',
        heading: 'Ask in the language',
        highlight: 'you think in.',
        text: 'You do not need to translate your question first. Write it in your own language and the AI works out the product, the country and whether you mean imports or exports, then sets the filters for you.',
        moreLine:
          'And more, including Japanese, Korean, Turkish, Italian, Russian, Bengali and others.',
        youType: 'You type',
        understands: 'AI understands',
        filtersLabel: 'Filters it sets',
        languages: [
          {
            code: 'en',
            name: 'English',
            native: 'English',
            question: 'Fish export data of Maldives with HS code',
            filterType: 'Export',
            product: 'Fish',
            country: 'Maldives',
            extra: 'HS code',
            rtl: 'no',
          },
          {
            code: 'hi',
            name: 'Hindi',
            native: 'हिन्दी',
            question: 'भारत से अमेरिका को चाय का निर्यात डेटा',
            filterType: 'Export',
            product: 'Tea',
            country: 'India',
            extra: 'To the US',
            rtl: 'no',
          },
          {
            code: 'es',
            name: 'Spanish',
            native: 'Español',
            question: 'Importadores de café de Colombia en EE. UU.',
            filterType: 'Import',
            product: 'Coffee',
            country: 'Colombia',
            extra: 'Importers',
            rtl: 'no',
          },
          {
            code: 'fr',
            name: 'French',
            native: 'Français',
            question: 'Données d’exportation de vin de France vers les États-Unis',
            filterType: 'Export',
            product: 'Wine',
            country: 'France',
            extra: 'To the US',
            rtl: 'no',
          },
          {
            code: 'de',
            name: 'German',
            native: 'Deutsch',
            question: 'Maschinen aus Deutschland, die in die USA importiert werden',
            filterType: 'Import',
            product: 'Machinery',
            country: 'Germany',
            extra: 'Into the US',
            rtl: 'no',
          },
          {
            code: 'zh',
            name: 'Chinese',
            native: '中文',
            question: '从中国进口到美国的电子产品数据',
            filterType: 'Import',
            product: 'Electronics',
            country: 'China',
            extra: 'Into the US',
            rtl: 'no',
          },
          {
            code: 'ar',
            name: 'Arabic',
            native: 'العربية',
            question: 'بيانات استيراد التمور من الإمارات إلى الولايات المتحدة',
            filterType: 'Import',
            product: 'Dates',
            country: 'UAE',
            extra: 'Into the US',
            rtl: 'yes',
          },
          {
            code: 'pt',
            name: 'Portuguese',
            native: 'Português',
            question: 'Exportadores de calçados do Brasil para os EUA',
            filterType: 'Export',
            product: 'Footwear',
            country: 'Brazil',
            extra: 'Exporters',
            rtl: 'no',
          },
        ],
      },
    },
    {
      key: 'examples',
      label: 'Example searches',
      description: 'The "start with one of these" section with copy buttons.',
      fields: [
        text('badge', 'Small label above the heading', { max: 80 }),
        text('heading', 'Heading', { max: 100, required: true }),
        text('highlight', 'Highlighted part of the heading', {
          max: 100,
          hint: 'Shown in colour after the heading.',
        }),
        area('text', 'Text', { max: 300 }),
        text('tryLabel', 'Button text', { max: 40 }),
        {
          type: 'list',
          name: 'groups',
          label: 'Groups',
          itemLabel: 'Group',
          max: 8,
          min: 1,
          hint: 'The icon follows the place in the list.',
          fields: [
            text('label', 'Tab name', { max: 30, required: true }),
            text('blurb', 'Short text', { max: 120 }),
            {
              type: 'textarea',
              name: 'queries',
              label: 'Searches',
              max: 700,
              rows: 5,
              hint: 'One per line: the search | a short tag',
            },
          ],
        },
      ],
      defaults: {
        badge: 'Example searches',
        heading: 'Not sure what to ask?',
        highlight: 'Start with one of these.',
        text: 'Pick what you are trying to do and see the kind of question that works. Copy one into the search bar, or change it to fit your product.',
        tryLabel: 'Try it in the search bar',
        groups: [
          {
            label: 'Find suppliers',
            blurb: 'See who is shipping a product to the US, and from where.',
            queries:
              'Who exports cotton fabric from India to the US? | Exporters\nTop suppliers of ceramic tiles to the US from Spain | Suppliers\nFurniture exporters from Vietnam shipping to California | Exporters',
          },
          {
            label: 'Find buyers',
            blurb: 'Find the US companies importing the product you sell.',
            queries:
              'Which US companies import frozen shrimp from Ecuador? | Importers\nImporters of organic spices from India | Importers\nWho buys leather goods from Italy in the US? | Importers',
          },
          {
            label: 'HS codes',
            blurb: 'Describe a product in plain words and get the matching code.',
            queries:
              'HS code for stainless steel kitchen sinks | HS code\nFish export data of Maldives with HS code | HS + records\nWhat is the HS code for lithium-ion batteries? | HS code',
          },
          {
            label: 'Market research',
            blurb: 'Understand volumes, trends and who is growing.',
            queries:
              'US coffee imports by country in 2025 | By country\nCompare US solar panel imports from 2023 to 2025 | Year on year\nTop 10 countries exporting medical devices to the US | Top 10',
          },
          {
            label: 'Shipments & ports',
            blurb: 'Track routes, ports and individual shipment records.',
            queries:
              'Shipments from Shanghai to Los Angeles port this year | Port to port\nContainers of machinery arriving at Savannah from Germany | Containers\nBill of lading records for tea imports from Sri Lanka | Bill of lading',
          },
          {
            label: 'Your language',
            blurb: 'Ask in the language you think in. The AI sets the filters.',
            queries:
              'भारत से अमेरिका को चाय का निर्यात डेटा | Hindi\nImportadores de café de Colombia en EE. UU. | Spanish\nDonnées d’exportation de vin de France vers les États-Unis | French',
          },
        ],
      },
    },
    {
      key: 'understands',
      label: 'What the AI understands',
      description: 'The marked-up sentence section.',
      fields: [
        text('badge', 'Small label above the heading', { max: 80 }),
        text('heading', 'Heading', { max: 100, required: true }),
        text('highlight', 'Highlighted part of the heading', {
          max: 100,
          hint: 'Shown in colour after the heading.',
        }),
        area('text', 'Text', { max: 300 }),
        text('exampleLabel', 'Label: Example', { max: 20 }),
        text('filtersLabel', 'Label: Filters set', { max: 30 }),
        {
          type: 'list',
          name: 'examples',
          label: 'Example sentences',
          itemLabel: 'Sentence',
          max: 6,
          min: 1,
          fields: [
            text('sentence', 'Sentence', {
              max: 200,
              hint: 'Mark the words the AI picks up like {fish:product}. Kinds: type, product, hs, country, year, company, port.',
              required: true,
            }),
          ],
        },
        {
          type: 'list',
          name: 'kinds',
          label: 'What it can pick up',
          itemLabel: 'Kind',
          max: 7,
          fixed: true,
          hint: 'Order, icons and colours are fixed: Import or export, Product, HS code, Country, Time period, Company, Port.',
          fields: [text('label', 'Name', { max: 30 }), text('hint', 'Short text', { max: 80 })],
        },
      ],
      defaults: {
        badge: 'What the AI understands',
        heading: 'It reads your sentence',
        highlight: 'like a trade analyst.',
        text: 'From one plain sentence it picks out the product, the countries, the direction of trade, the time period and more, then turns them into filters.',
        exampleLabel: 'Example',
        filtersLabel: 'Filters set',
        examples: [
          {
            sentence:
              'Show me {fish:product} {export:type} data of {Maldives:country} with {HS code:hs}',
          },
          {
            sentence: 'Who {imports:type} {cotton:product} from {India:country} in {2024:year}',
          },
          {
            sentence:
              'Shipments by {Acme Foods Inc:company} from {Shanghai:port} to {Los Angeles:port}',
          },
          {
            sentence: 'HS {0302:hs} {imports:type} from {Norway:country} {last year:year}',
          },
        ],
        kinds: [
          {
            label: 'Import or export',
            hint: 'Which direction the trade is going.',
          },
          {
            label: 'Product',
            hint: 'What is being shipped, in everyday words.',
          },
          {
            label: 'HS code',
            hint: 'A code you give, or one it should find for you.',
          },
          {
            label: 'Country',
            hint: 'Where it comes from or where it goes.',
          },
          {
            label: 'Time period',
            hint: 'A year, or words like “last year”.',
          },
          {
            label: 'Company',
            hint: 'An importer, exporter or supplier name.',
          },
          {
            label: 'Port',
            hint: 'Where cargo is loaded or unloaded.',
          },
        ],
      },
    },
    {
      key: 'ai_vs_manual',
      label: 'AI vs manual',
      description: 'The comparison section.',
      fields: [
        text('badge', 'Small label above the heading', { max: 80 }),
        text('heading', 'Heading', { max: 100, required: true }),
        text('highlight', 'Highlighted part of the heading', {
          max: 100,
          hint: 'Shown in colour after the heading.',
        }),
        area('text', 'Text', { max: 300 }),
        text('aiTitle', 'AI side: title', { max: 30 }),
        text('aiSub', 'AI side: small text', { max: 40 }),
        {
          type: 'textarea',
          name: 'aiSteps',
          label: 'AI side: steps',
          max: 300,
          rows: 3,
          hint: 'One step per line.',
        },
        text('aiQuote', 'AI side: example question', { max: 120 }),
        text('manualTitle', 'Manual side: title', { max: 30 }),
        text('manualSub', 'Manual side: small text', { max: 50 }),
        {
          type: 'textarea',
          name: 'manualSteps',
          label: 'Manual side: steps',
          max: 500,
          rows: 6,
          hint: 'One step per line.',
        },
        text('stepsLabel', 'Word after the step count', { max: 20 }),
        {
          type: 'list',
          name: 'rows',
          label: 'Comparison rows',
          itemLabel: 'Row',
          max: 4,
          fixed: true,
          hint: 'Icons are fixed.',
          fields: [
            text('label', 'Row name', { max: 40 }),
            text('ai', 'AI search', { max: 80 }),
            text('manual', 'Manual search', { max: 80 }),
          ],
        },
      ],
      defaults: {
        badge: 'AI search vs manual search',
        heading: 'Same records.',
        highlight: 'Fewer steps.',
        text: 'Both ways lead to the same live US shipment data. The difference is how much you have to do to get there.',
        aiTitle: 'AI search',
        aiSub: 'Just ask',
        aiSteps: 'Type your question in a sentence\nGet matching records',
        aiQuote: 'Fish export data of Maldives with HS code',
        manualTitle: 'Manual search',
        manualSub: 'Set every filter yourself',
        manualSteps:
          'Choose import or export\nEnter the product or HS code\nPick the country\nSet the year\nAdd any extra filters\nPress search',
        stepsLabel: 'steps',
        rows: [
          {
            label: 'Speed to first result',
            ai: 'One sentence, then results',
            manual: 'Fill the filters, then search',
          },
          {
            label: 'Language',
            ai: 'Ask in your own language',
            manual: 'Filters are in English',
          },
          {
            label: 'Learning curve',
            ai: 'None. Write it like you would say it',
            manual: 'Know your HS code or exact product name',
          },
          {
            label: 'Control',
            ai: 'AI sets the filters, you can adjust them',
            manual: 'You choose every filter yourself',
          },
        ],
      },
    },
    {
      key: 'audience',
      label: 'Who it is for',
      description: 'The six audience cards.',
      fields: [
        text('badge', 'Small label above the heading', { max: 80 }),
        text('heading', 'Heading', { max: 100, required: true }),
        text('highlight', 'Highlighted part of the heading', {
          max: 100,
          hint: 'Shown in colour after the heading.',
        }),
        area('text', 'Text', { max: 300 }),
        {
          type: 'list',
          name: 'cards',
          label: 'Cards',
          itemLabel: 'Card',
          max: 6,
          fixed: true,
          hint: 'Icons, colours and sizes are fixed.',
          fields: [
            text('title', 'Title', { max: 50, required: true }),
            text('text', 'Text', { max: 160 }),
            text('ask', 'Example question', { max: 120 }),
          ],
        },
      ],
      defaults: {
        badge: 'Who it’s for',
        heading: 'Built for anyone who works',
        highlight: 'with US trade.',
        text: 'You do not need to be a data expert. If you can describe what you are looking for, you can search it.',
        cards: [
          {
            title: 'Importers & sourcing teams',
            text: 'Find new suppliers, compare countries and see who already ships what you need.',
            ask: 'Top suppliers of ceramic tiles to the US from Spain',
          },
          {
            title: 'Exporters',
            text: 'Spot the US buyers for your product and see where your competitors sell.',
            ask: 'Which US companies import frozen shrimp from Ecuador?',
          },
          {
            title: 'Sales & business development',
            text: 'Build lead lists from real shipments instead of guessing who might buy.',
            ask: 'Importers of organic spices from India',
          },
          {
            title: 'Freight forwarders & logistics',
            text: 'Follow lanes, ports and container movement to find shippers and plan capacity.',
            ask: 'Containers of machinery arriving at Savannah from Germany',
          },
          {
            title: 'Market researchers & analysts',
            text: 'Check volumes and year-on-year changes without building a query first.',
            ask: 'Compare US solar panel imports from 2023 to 2025',
          },
          {
            title: 'Customs brokers & compliance',
            text: 'Look up the right HS code and check records for a product in plain words.',
            ask: 'What is the HS code for lithium-ion batteries?',
          },
        ],
      },
    },
    {
      key: 'faq',
      label: 'FAQ',
      description:
        'The questions of this page are written here. The words and picture around them too.',
      fields: [
        text('badge', 'Small label above the heading', { max: 80 }),
        text('heading', 'Heading', { max: 100, required: true }),
        text('highlight', 'Highlighted part of the heading', {
          max: 100,
          hint: 'Shown in colour after the heading.',
        }),
        area('paragraph', 'Paragraph', { max: 300 }),
        image(
          'image',
          'Picture',
          'Leave empty to keep the built-in picture. JPG, PNG or WebP, at least 400 px wide.',
        ),
        text('imageAlt', 'Picture description', { max: 120 }),
        {
          type: 'list',
          name: 'faqs',
          label: 'Questions',
          itemLabel: 'Question',
          max: 20,
          min: 1,
          fields: [
            text('question', 'Question', { max: 200, required: true }),
            area('answer', 'Answer', { max: 800 }),
          ],
        },
      ],
      defaults: {
        badge: 'FAQ',
        heading: 'Frequently Asked',
        highlight: 'Questions',
        paragraph:
          "Everything you need to know about AI Search. Can't find your answer? Our team is happy to help.",
        image: '',
        imageAlt: 'FAQ',
        faqs: [
          {
            question: 'What is AI Search on USImportdata?',
            answer:
              'AI Search lets you describe what you want in a normal sentence, such as “fish export data of Maldives with HS code”. The AI works out the product, country and whether you mean imports or exports, sets the filters for you and takes you to the matching US shipment records.',
          },
          {
            question: 'How is AI Search different from the manual search?',
            answer:
              'Both lead to the same US import and export data. With manual search you choose import or export, enter the product or HS code, pick the country and year, and then search. With AI Search you write one sentence and the filters are set for you. You can use manual search any time you want full control over every filter.',
          },
          {
            question: 'Do I need to know the HS code to use AI Search?',
            answer:
              'No. You can describe the product in everyday words, and you can also ask for the HS code to be included in your results. If you already know the code, you can type it in the sentence as well.',
          },
          {
            question: 'Can I search in a language other than English?',
            answer:
              'Yes. You can write your question in your own language, for example Hindi, Spanish, French, German, Chinese, Arabic or Portuguese, and the AI will understand it and set the filters.',
          },
          {
            question: 'What can I ask AI Search to find?',
            answer:
              'You can ask about products, HS codes, countries, importers and exporters, ports and time periods. For example, you can find suppliers or buyers for a product, compare years, or look at shipments between two ports.',
          },
        ],
      },
    },
  ],
};
const SEARCH_LIVE_PAGE: PageDef = {
  key: 'search-live-data',
  title: 'Search Live Data',
  locked: ['hero'],
  sections: [
    {
      key: 'hero',
      label: 'Hero',
      description:
        'The top of the Search Live Data page. The first button always goes down to the search form.',
      fields: [
        text('crumb', 'Breadcrumb name', { max: 40 }),
        text('badge', 'Small label above the heading', { max: 80 }),
        text('titleTop', 'Heading, first part', { max: 60, required: true }),
        text('titleAccent', 'Heading, highlighted part', { max: 60 }),
        text('subLine', 'Line under the heading', { max: 100 }),
        area('text', 'Text', { max: 350 }),
        text('primaryLabel', 'First button text', { max: 30 }),
        text('secondaryLabel', 'Second button text', { max: 30 }),
        link('secondaryLink', 'Second button link'),
        {
          type: 'list',
          name: 'highlights',
          label: 'Three small boxes',
          itemLabel: 'Box',
          max: 3,
          fixed: true,
          hint: 'Their icons are fixed.',
          fields: [text('label', 'Text', { max: 30 })],
        },
        text('feedTitle', 'Feed card title', { max: 40 }),
        text('feedNote', 'Feed card small note', { max: 30 }),
        text('feedPlaceholder', 'Feed card search text', { max: 60 }),
        {
          type: 'textarea',
          name: 'feed',
          label: 'Example records in the feed',
          max: 1200,
          rows: 8,
          hint: 'One per line: import or export | Product | HS code | Route | TEU. Fictional examples. Keep at least 4 lines.',
        },
      ],
      defaults: {
        crumb: 'Search Live Data',
        badge: 'Live U.S. Trade Data',
        titleTop: 'Search',
        titleAccent: 'Live US Data',
        subLine: 'Imports and exports, shipment by shipment.',
        text: 'Look up US import and export records by product, HS code or company. Track what is moving through US ports, find verified buyers and suppliers, and watch your competitors, all from one search.',
        primaryLabel: 'Start Searching',
        secondaryLabel: 'View Sample Data',
        secondaryLink: '/data-sample',
        highlights: [
          {
            label: 'Updated regularly',
          },
          {
            label: 'Import & export',
          },
          {
            label: 'HS-code level',
          },
        ],
        feedTitle: 'Live shipment feed',
        feedNote: 'example records',
        feedPlaceholder: 'Search by product, HS code or company…',
        feed: 'import | Coffee, not roasted | 090111 | Santos → Savannah | 6\nexport | Raw cotton | 520100 | Houston → Ho Chi Minh | 12\nimport | Aluminium bodystock | 760612 | Busan → Charleston | 6\nexport | Energy drinks | 220210 | Los Angeles → Melbourne | 8\nimport | Smartphones | 851713 | Shenzhen → Long Beach | 4\nexport | Frozen fish | 030389 | Seattle → Male | 3\nimport | Wine, in bottles | 220421 | Genoa → Newark | 5\nexport | Medicaments | 300490 | Newark → Rotterdam | 7',
      },
    },
    {
      key: 'search',
      label: 'Search form',
      description:
        'The live data search form itself. Its "Try" examples are edited in Shared Content (Live search). Use the Order tab to move or hide it.',
      fields: [],
      defaults: {},
    },
    {
      key: 'ai_cta',
      label: 'AI Search box',
      description: 'The dark box that points to AI Search.',
      fields: [
        text('heading', 'Heading', { max: 80, required: true }),
        text('highlight', 'Highlighted part of the heading', { max: 60 }),
        area('text', 'Text', { max: 300 }),
        text('buttonLabel', 'Button text', { max: 30 }),
        link('buttonLink', 'Button link'),
      ],
      defaults: {
        heading: 'Skip the filters.',
        highlight: 'Just ask.',
        text: 'Type what you want to know, like “fish export data of Maldives with HS code”, and our AI finds the matching US import and export records. No dropdowns, no long forms, and it works in your language.',
        buttonLabel: 'Try AI Search',
        buttonLink: '/ai-search',
      },
    },
    {
      key: 'benefits',
      label: 'Benefits',
      description: 'The benefits section with the analytics preview.',
      fields: [
        text('badge', 'Small label above the heading', { max: 80 }),
        text('heading', 'Heading', { max: 100, required: true }),
        text('highlight', 'Highlighted part of the heading', {
          max: 100,
          hint: 'Shown in colour after the heading.',
        }),
        area('text', 'Text', { max: 300 }),
        text('previewTitle', 'Preview card title', { max: 40 }),
        text('previewBadge', 'Preview card badge', { max: 30 }),
        text('valueLabel', 'Preview: value label', { max: 30 }),
        text('value', 'Preview: value', { max: 12 }),
        text('growth', 'Preview: growth text', { max: 30 }),
        text('destLabel', 'Preview: destination label', { max: 30 }),
        text('dest', 'Preview: destination', { max: 30 }),
        text('shipLabel', 'Preview: shipments label', { max: 30 }),
        text('ships', 'Preview: shipments', { max: 12 }),
        {
          type: 'list',
          name: 'benefits',
          label: 'Benefit cards',
          itemLabel: 'Card',
          max: 4,
          fixed: true,
          hint: 'Icons and colours are fixed.',
          fields: [
            text('title', 'Title', { max: 50, required: true }),
            area('description', 'Text', { max: 200 }),
          ],
        },
      ],
      defaults: {
        badge: 'Live Search Feature',
        heading: 'Benefits of Using the Live Search Feature of',
        highlight: 'USImportdata',
        text: 'Get instant, accurate and actionable trade data — faster than ever. Discover opportunities and make informed business decisions.',
        previewTitle: 'Trade Analytics Preview',
        previewBadge: 'Illustrative data',
        valueLabel: 'Sample export value',
        value: '$12.8B',
        growth: '8.5% growth',
        destLabel: 'Sample destination',
        dest: 'Bangladesh',
        shipLabel: 'Sample shipments',
        ships: '2.1M',
        benefits: [
          {
            title: 'Competitive Advantage',
            description:
              'Stay ahead of competitors by getting access to quick search US trade data and making strategic choices based on accurate data.',
          },
          {
            title: 'Market Intelligence',
            description:
              'Gain valuable insights into US market traits, client possibilities, and enterprise dynamics to manual your commercial enterprise approach.',
          },
          {
            title: 'Risk Mitigation',
            description:
              'Identify the dangers which include supply chain disruptions, regulatory adjustments, or marketplace fluctuations to mitigate their impact proactively.',
          },
          {
            title: 'Opportunity Identification',
            description:
              'Discover new US markets, partners, or merchandise by analyzing live US trade data and statistics and uncovering hidden possibilities.',
          },
        ],
      },
    },
    {
      key: 'hs',
      label: 'HS codes block',
      description: 'The first block with the typing demo.',
      fields: [
        text('title', 'Heading', { max: 120, required: true }),
        text('subtitle', 'Highlighted part of the heading', { max: 120 }),
        area('text', 'Text', { max: 900 }),
        text('toolbarLabel', 'Demo card title', { max: 30 }),
        text('foundLabel', 'Demo: found label', { max: 30 }),
        text('demoNote', 'Demo: note', { max: 100 }),
        {
          type: 'textarea',
          name: 'demos',
          label: 'Demo searches',
          max: 600,
          rows: 4,
          hint: 'One per line: product | HS code | description. They are typed one after another.',
        },
      ],
      defaults: {
        title: 'Easily Find HS Codes with our Live Search Toolbar',
        subtitle: 'Find US Import-Export Data by HS Code',
        text: 'Sometimes you (the client) are not aware of your product’s HS codes either, so with our live search toolbar, you can check the relevant US trade data by HS code of your product along with other shipping details. Our Live Search Toolbar offers a seamless solution for easily finding HS Codes with just a few clicks. Gain a competitive edge by utilizing our Live Search Toolbar to effortlessly navigate through the complexities of HS Codes, ensuring accuracy and precision in your business endeavors.',
        toolbarLabel: 'Live search toolbar',
        foundLabel: 'HS code found',
        demoNote: 'Then see the matching US trade data and shipping details.',
        demos:
          'coffee | 0901 | Coffee, whether or not roasted\nfrozen fish | 0303 | Fish, frozen\nsmartphones | 8517 | Telephone sets, including smartphones',
      },
    },
    {
      key: 'navigate',
      label: 'Navigate block',
      description: 'The dark block with the radar.',
      fields: [
        text('title', 'Heading', { max: 120, required: true }),
        area('text', 'Text', { max: 1200 }),
        {
          type: 'textarea',
          name: 'radarLabels',
          label: 'Three floating labels',
          max: 120,
          rows: 3,
          hint: 'One per line, 3 lines.',
        },
      ],
      defaults: {
        title: 'Search and Navigate Live US Trade Data with USImportdata Database',
        text: 'With the USimportdata platform, customers can navigate and search live US trade data easily, supporting them to make knowledgeable selections and pick out new growth possibilities. USimportdata is a leading platform for agencies searching to harness the power of live US shipment data and US Maritime data. By leveraging the platform’s advanced search capabilities and comprehensive US bill of lading database, customers can get the right of entry to treasured insights, track marketplace trends, and US trade records to make informed selections that force commercial enterprise success in the US. Start exploring USimportdata and explore an array of opportunities in the US trade market.',
        radarLabels: 'US shipments\nUS maritime data\nMarket trends',
      },
    },
    {
      key: 'why',
      label: 'Why it matters block',
      description: 'The "why is live data important" block.',
      fields: [
        text('title', 'Heading', { max: 120, required: true }),
        area('text', 'Text', { max: 1200 }),
        text('searchByLabel', 'Label above the tags', { max: 40 }),
        {
          type: 'textarea',
          name: 'searchBy',
          label: 'Tags',
          max: 200,
          rows: 5,
          hint: 'One per line.',
        },
        {
          type: 'textarea',
          name: 'points',
          label: 'Three points',
          max: 300,
          rows: 3,
          hint: 'One per line, 3 lines.',
        },
      ],
      defaults: {
        title: 'Why is Live US Bill of Lading Data Important?',
        text: 'Searching live US trade data and information is essential for corporations in the US and global trade. By accessing the live search feature of US trade data by HS Code, by product, by country, by company and by port, businesses can stay knowledgeable on US market conditions, identify capability risks, and capture new opportunities. Whether you’re a manufacturer looking to source raw materials or a retailer searching to expand your product offerings, gaining access to up-to-date US trade data is fundamental to achievement. By having access to US trade statistics, you can search for your competitors and buyers-suppliers data to know about US trade activities, US Maritime trade data, and buying or selling companions.',
        searchByLabel: 'Search live data by',
        searchBy: 'HS Code\nProduct\nCountry\nCompany\nPort',
        points:
          'Stay knowledgeable on US market conditions\nIdentify capability risks\nCapture new opportunities',
      },
    },
    {
      key: 'one_stop',
      label: 'One-stop block',
      description: 'The last block.',
      fields: [
        text('badge', 'Small label', { max: 40 }),
        text('accent', 'Heading, highlighted part', { max: 40 }),
        text('title', 'Heading', { max: 120, required: true }),
        area('text', 'Text', { max: 900 }),
        {
          type: 'textarea',
          name: 'items',
          label: 'Four boxes',
          max: 200,
          rows: 4,
          hint: 'One per line, 4 lines.',
        },
      ],
      defaults: {
        badge: 'All in one place',
        accent: 'USImportdata:',
        title: 'Your One-Stop Solution for Live US Shipment Data',
        text: 'USImportdata offers a comprehensive database of US trade records and US trade activities permitting customers to look for unique goods, agencies, or industries in the USA. With advanced search capabilities and customizable filters, searching for the US trade data you want has never been simpler. Whether you’re a seasoned importer/exporter or simply getting started within the global trade, our platform has the tools you need to prevail in the US market.',
        items: 'Unique goods\nAgencies\nIndustries\nCustomizable filters',
      },
    },
  ],
};

const TRADE_MAJOR_ICONS: Option[] = [
  { value: 'date', label: 'Calendar' },
  { value: 'company', label: 'Company' },
  { value: 'shipper', label: 'Ship' },
  { value: 'hs', label: 'Hash (HS code)' },
  { value: 'description', label: 'Document' },
  { value: 'unit', label: 'Ruler' },
  { value: 'weight', label: 'Scale' },
  { value: 'port', label: 'Anchor' },
  { value: 'portIn', label: 'Container' },
  { value: 'country', label: 'Globe' },
  { value: 'package', label: 'Package' },
  { value: 'tag', label: 'Tag' },
  { value: 'codes', label: 'Barcode' },
  { value: 'route', label: 'Route' },
];
const TRADE_CARD_ICONS: Option[] = [
  { value: 'rank', label: 'Medal (rank)' },
  { value: 'share', label: 'Pie chart (share)' },
  { value: 'flag', label: 'Flag of a country' },
  { value: 'product', label: 'Fuel' },
  { value: 'cog', label: 'Cog' },
];
const TRADE_BENEFIT_ICONS: Option[] = [
  { value: 'revenue', label: 'Trending up' },
  { value: 'expand', label: 'Globe' },
  { value: 'marketing', label: 'Megaphone' },
  { value: 'brand', label: 'Badge' },
  { value: 'goals', label: 'Target' },
  { value: 'performance', label: 'Gauge' },
  { value: 'leads', label: 'Add person' },
  { value: 'demand', label: 'Flame' },
  { value: 'competitors', label: 'Eye' },
  { value: 'strategy', label: 'Light bulb' },
];
const TRADE_COUNTRY_OPTIONS: Option[] = [{ value: '', label: 'None' }, ...COUNTRY_OPTIONS];

const tradePage = (
  key: string,
  title: string,
  d: Record<string, Record<string, unknown>>,
): PageDef => ({
  key,
  title,
  locked: ['hero'],
  sections: [
    {
      key: 'hero',
      label: 'Hero',
      description:
        'The top of the page. The 3D globe, its colours and the "Drag to rotate" hint are fixed.',
      fields: [
        text('crumb', 'Breadcrumb name', { max: 40 }),
        text('eyebrow', 'Small label above the heading', { max: 80 }),
        text('titleTop', 'Heading, first part', { max: 40, required: true }),
        text('titleAccent', 'Heading, highlighted part', { max: 40 }),
        text('titleBottom', 'Line under the heading', { max: 100 }),
        area('text', 'Text', { max: 400 }),
        text('primaryLabel', 'First button text', { max: 30 }),
        link('primaryLink', 'First button link'),
        text('secondaryLabel', 'Second button text', { max: 30 }),
        link('secondaryLink', 'Second button link'),
        {
          type: 'list',
          name: 'stats',
          label: 'Four numbers',
          itemLabel: 'Number',
          max: 4,
          fixed: true,
          hint: 'The count-up animation runs to the number you enter.',
          fields: [
            number('value', 'Number'),
            text('suffix', 'After the number', { max: 6, hint: 'For example M+ or K+' }),
            text('label', 'Label', { max: 30 }),
          ],
        },
        {
          type: 'list',
          name: 'floatCards',
          label: 'Three cards floating over the globe',
          itemLabel: 'Card',
          max: 3,
          fixed: true,
          hint: 'Their places are fixed.',
          fields: [
            text('label', 'Small label', { max: 30 }),
            text('value', 'Main text', { max: 40 }),
            text('sub', 'Text under it', { max: 40 }),
          ],
        },
        text('legend', 'Globe legend', { max: 50 }),
      ],
      defaults: d.hero,
    },
    {
      key: 'overview',
      label: 'Overview',
      description:
        'The overview text and the four cards next to it. For a card with a flag, choose the Flag icon and a country.',
      fields: [
        text('title', 'Heading', { max: 100, required: true }),
        area('text', 'Text', { max: 3500 }),
        {
          type: 'list',
          name: 'cards',
          label: 'Four cards',
          itemLabel: 'Card',
          max: 4,
          fixed: true,
          hint: 'A card shows either a counting number or a text. Fill the number to get a counter, or leave it empty to show the text.',
          fields: [
            { type: 'select', name: 'icon', label: 'Icon', options: TRADE_CARD_ICONS },
            number('count', 'Counting number', 'Leave empty to show the text instead.'),
            text('suffix', 'After the number', { max: 6, hint: 'For example % ' }),
            {
              type: 'select',
              name: 'country',
              label: 'Country (used by the Flag icon)',
              options: TRADE_COUNTRY_OPTIONS,
            },
            text('value', 'Big text', { max: 60 }),
            { type: 'textarea', name: 'text', label: 'Text under it', max: 260, rows: 3 },
          ],
        },
      ],
      defaults: d.overview,
    },
    {
      key: 'major_info',
      label: 'Major information',
      description:
        'The cards that list what the data contains. Drag to reorder, and choose an icon for each.',
      fields: [
        text('title', 'Heading', { max: 120, required: true }),
        {
          type: 'list',
          name: 'items',
          label: 'Cards',
          itemLabel: 'Card',
          min: 1,
          max: 12,
          fields: [
            { type: 'select', name: 'icon', label: 'Icon', options: TRADE_MAJOR_ICONS },
            text('label', 'Text', { max: 80, required: true }),
          ],
        },
      ],
      defaults: d.major_info,
    },
    {
      key: 'top_hs',
      label: 'Top HS codes',
      description:
        'The coloured band with the ranked list and the donut. Values are in US$ billions.',
      fields: [
        text('title', 'Heading', { max: 100, required: true }),
        text('subtitle', 'Heading, second part', { max: 100 }),
        area('intro', 'Intro text', { max: 900 }),
        text('totalLabel', 'Text in the donut centre, after "Top 10"', { max: 40 }),
        text('totalValueLabel', 'Label: total value box', { max: 40 }),
        text('shareLabel', 'Label: combined share box', { max: 40 }),
        {
          type: 'list',
          name: 'items',
          label: 'Commodities',
          itemLabel: 'Commodity',
          min: 1,
          max: 10,
          hint: 'Drag to reorder. The donut and the bars follow the numbers.',
          fields: [
            text('name', 'Name', { max: 80, required: true }),
            text('hs', 'HS code', { max: 10 }),
            number('value', 'Value (US$ billions)'),
            number('pct', 'Share (%)'),
          ],
        },
      ],
      defaults: d.top_hs,
    },
    {
      key: 'top_partners',
      label: 'Top partners',
      description:
        'The scrolling list of partner countries. The flag follows the country you choose. Values are in US$ billions.',
      fields: [
        text('title', 'Heading', { max: 100, required: true }),
        text('subtitle', 'Heading, second part', { max: 100 }),
        area('intro', 'Intro text', { max: 900 }),
        text('valueLabel', 'Label: trade value box', { max: 40 }),
        text('shareLabel', 'Label: share box', { max: 40 }),
        {
          type: 'list',
          name: 'items',
          label: 'Partner countries',
          itemLabel: 'Country',
          min: 1,
          max: 10,
          hint: 'Drag to reorder.',
          fields: [
            text('name', 'Name shown', { max: 60, required: true }),
            {
              type: 'select',
              name: 'country',
              label: 'Country (the flag follows it)',
              options: COUNTRY_OPTIONS,
            },
            number('value', 'Value (US$ billions)'),
            number('pct', 'Share (%)'),
            { type: 'textarea', name: 'note', label: 'Note', max: 300, rows: 3 },
          ],
        },
      ],
      defaults: d.top_partners,
    },
    {
      key: 'top_ports',
      label: 'Top ports',
      description:
        'The dark band with the port cards. A card shows the logo you add. If you add none, the built-in logo of the same port name is used, then an anchor icon.',
      fields: [
        text('title', 'Heading', { max: 100, required: true }),
        { type: 'textarea', name: 'subtitle', label: 'Text under the heading', max: 400, rows: 3 },
        text('amountUnit', 'Unit shown after each amount', {
          max: 30,
          hint: 'For example Billion Tons. Used only for cards that have an amount.',
        }),
        {
          type: 'list',
          name: 'items',
          label: 'Ports',
          itemLabel: 'Port',
          min: 1,
          max: 10,
          hint: 'Drag to reorder.',
          fields: [
            text('name', 'Port name', { max: 80, required: true }),
            number('amount', 'Amount', 'Optional. Leave empty to show nothing.'),
            image(
              'logo',
              'Logo',
              'Optional. Leave empty to keep the built-in logo. JPG, PNG, WebP or SVG.',
            ),
          ],
        },
      ],
      defaults: d.top_ports,
    },
    {
      key: 'top_companies',
      label: 'Top companies',
      description:
        'The podium (first 3) and the leaderboard. Companies are sorted by their value, highest first. Add at least 3.',
      fields: [
        text('title', 'Heading', { max: 100, required: true }),
        text('subtitle', 'Heading, second part', { max: 100 }),
        area('intro', 'Intro text', { max: 1500 }),
        text('unit', 'Unit', { max: 20, hint: 'For example TEU' }),
        text('totalLabel', 'Label of the total box', { max: 40 }),
        text('totalNote', 'Small text in the total box', { max: 120 }),
        {
          type: 'list',
          name: 'items',
          label: 'Companies',
          itemLabel: 'Company',
          min: 3,
          max: 10,
          fields: [
            text('name', 'Company name', { max: 80, required: true }),
            text('industry', 'Industry', { max: 60 }),
            number('value', 'Value', 'Numbers only, for example 864800'),
            image(
              'logo',
              'Logo',
              'Optional. Leave empty to keep the built-in logo, then the initials.',
            ),
          ],
        },
      ],
      defaults: d.top_companies,
    },
    {
      key: 'five_year',
      label: '5-year comparison',
      description:
        'Paste or edit the table below. The animated race, the line chart and the data table on the page are all made from it.',
      fields: [
        text('title', 'Heading', { max: 140, required: true }),
        area('table', 'Table', {
          max: 2000,
          rows: 14,
          hint: 'First row: a label, then the years. Next rows: one country per row, then one value per year (US$ billions). Last row: the total (US$ trillions). The flag is found from the country name.',
        }),
      ],
      defaults: d.five_year,
    },
    {
      key: 'benefits',
      label: 'Benefits',
      description: 'The list of benefits with icons. The picture on the right is optional.',
      fields: [
        text('title', 'Heading', { max: 120, required: true }),
        {
          type: 'list',
          name: 'items',
          label: 'Benefits',
          itemLabel: 'Benefit',
          min: 1,
          max: 10,
          fields: [
            { type: 'select', name: 'icon', label: 'Icon', options: TRADE_BENEFIT_ICONS },
            { type: 'textarea', name: 'text', label: 'Text', max: 220, rows: 2 },
          ],
        },
        image('image', 'Picture', 'Optional. Leave empty to keep the built-in animated dashboard.'),
      ],
      defaults: d.benefits,
    },
    {
      key: 'faq',
      label: 'FAQ',
      description:
        'The questions come from the FAQs module (group: this page). Only the words and picture around them are edited here.',
      fields: [
        badge(),
        ...heading(),
        area('paragraph', 'Paragraph', { max: 300, rows: 3 }),
        image(
          'image',
          'Picture',
          'Leave empty to keep the built-in picture. JPG, PNG or WebP, at least 400 px wide.',
        ),
        text('imageAlt', 'Picture description', { max: 120 }),
      ],
      defaults: d.faq,
    },
  ],
});

const IMPORT_PAGE = tradePage('import', 'Import Page', {
  top_ports: {
    title: 'Top 10 US Import Ports in 2025',
    subtitle:
      'The US is home to some of the busiest ports in the world. The top 10 US Import Ports in 2025 include:',
    amountUnit: '',
    items: [
      {
        name: 'Port of Los Angeles',
        amount: '',
        logo: '',
      },
      {
        name: 'Chicago’s O’Hare International Airport',
        amount: '',
        logo: '',
      },
      {
        name: 'New York’s JFK International Airport',
        amount: '',
        logo: '',
      },
      {
        name: 'Port of Houston',
        amount: '',
        logo: '',
      },
      {
        name: 'Port of Newark',
        amount: '',
        logo: '',
      },
      {
        name: 'Detroit’s Ambassador Bridge',
        amount: '',
        logo: '',
      },
      {
        name: 'Los Angeles International Airport',
        amount: '',
        logo: '',
      },
      {
        name: 'Port of Savannah',
        amount: '',
        logo: '',
      },
      {
        name: 'Port Huron Blue Water Bridge',
        amount: '',
        logo: '',
      },
      {
        name: 'Plaquemines Port',
        amount: '',
        logo: '',
      },
    ],
  },
  top_companies: {
    title: 'Top 10 US Importer Companies in 2025',
    subtitle: 'US Importers Data',
    intro:
      'Based on our multiple and detailed reports of US bill of lading data, US importers data, US import database by company, and the list of US Buyers data, these are the top 10 importers companies in the USA. These numbers as per US Buyers data, which indicate shipment capacity, are given in TEUs (Twenty-foot Equivalent Units). The retail industry uses the majority of the goods that are imported into the US based on US trade activities. In 2025, the top 10 US importers based on their volume of imports, according to the US Importers data include:',
    unit: 'TEU',
    totalLabel: 'Top 10 combined',
    totalNote: 'Shipment volume of the ten largest US importers in 2025',
    items: [
      {
        name: 'Walmart',
        industry: 'Grocery',
        value: '864800',
        logo: '',
      },
      {
        name: 'Target',
        industry: 'Food and beverages',
        value: '590300',
        logo: '',
      },
      {
        name: 'Home Depot',
        industry: 'Construction and design',
        value: '388000',
        logo: '',
      },
      {
        name: 'Lowe’s',
        industry: 'Construction and design',
        value: '287500',
        logo: '',
      },
      {
        name: 'Dole Food',
        industry: 'Food products',
        value: '220200',
        logo: '',
      },
      {
        name: 'Samsung America',
        industry: 'Electronics',
        value: '184800',
        logo: '',
      },
      {
        name: 'Family Dollar',
        industry: 'Food products',
        value: '168400',
        logo: '',
      },
      {
        name: 'LG Group',
        industry: 'Electronics',
        value: '161600',
        logo: '',
      },
      {
        name: 'Philips Electronics',
        industry: 'Electronics',
        value: '142900',
        logo: '',
      },
      {
        name: 'Ikea',
        industry: 'Furniture',
        value: '120500',
        logo: '',
      },
    ],
  },
  five_year: {
    title: 'Statistical comparison of US import data in the last 5 years',
    table:
      '<table><tbody><tr><th>Import Partners</th><th>2021</th><th>2022</th><th>2023</th><th>2024</th><th>2025</th></tr><tr><td>Mexico</td><td>388.31</td><td>459.20</td><td>480.08</td><td>509.98</td><td>538.97</td></tr><tr><td>Canada</td><td>366.47</td><td>448.33</td><td>431.19</td><td>422.17</td><td>392.99</td></tr><tr><td>China</td><td>540.07</td><td>575.71</td><td>448.03</td><td>462.63</td><td>327.49</td></tr><tr><td>Taiwan</td><td>80.65</td><td>96.07</td><td>89.91</td><td>118.73</td><td>205.03</td></tr><tr><td>Vietnam</td><td>108.17</td><td>135.87</td><td>118.94</td><td>142.47</td><td>201.05</td></tr><tr><td>Germany</td><td>138.23</td><td>150.46</td><td>163.08</td><td>163.54</td><td>159.17</td></tr><tr><td>Japan</td><td>139.11</td><td>154.44</td><td>151.58</td><td>152.06</td><td>149.81</td></tr><tr><td>Ireland</td><td>74.02</td><td>82.50</td><td>82.71</td><td>103.75</td><td>133.89</td></tr><tr><td>South Korea</td><td>98.77</td><td>120.87</td><td>119.72</td><td>135.46</td><td>129.04</td></tr><tr><td>India</td><td>76.92</td><td>90.99</td><td>87.28</td><td>91.23</td><td>107.59</td></tr><tr><td>Total Imports</td><td>2.93</td><td>3.37</td><td>3.17</td><td>3.35</td><td>3.50</td></tr></tbody></table>',
  },
  benefits: {
    title: 'Benefits of the US Import Data',
    image: '',
    items: [
      {
        icon: 'revenue',
        text: 'Businesses looking to increase revenue can gain from the US import data.',
      },
      {
        icon: 'expand',
        text: 'The US import data is crucial for businesses looking to expand into other markets.',
      },
      {
        icon: 'marketing',
        text: 'Utilize US import statistics when creating your marketing strategy in the US.',
      },
      {
        icon: 'brand',
        text: 'Establish a strong brand identification in the import market in the US.',
      },
      {
        icon: 'goals',
        text: 'Establish long-term goals for your US business and boost return on investment.',
      },
    ],
  },
  faq: {
    badge: 'FAQ',
    heading: 'Frequently Asked',
    highlight: 'Questions',
    paragraph:
      'Common questions about US import data. Can’t find your answer? Our team is happy to help.',
    image: '',
    imageAlt: 'FAQ',
  },
  hero: {
    crumb: 'US Import Data',
    eyebrow: 'U.S. Import Data & Bill of Lading Records',
    titleTop: 'US',
    titleAccent: 'Import Data',
    titleBottom: 'Every shipment entering the USA.',
    text: 'Access detailed US import records, including importer and supplier details, HS codes, product descriptions, quantity, ports and shipment dates, so you can find verified suppliers and track what your competitors buy.',
    primaryLabel: 'Request A Quote',
    primaryLink: '/contact-us',
    secondaryLabel: 'View Sample Data',
    secondaryLink: '/data-sample',
    stats: [
      {
        value: '52',
        suffix: 'M+',
        label: 'Import Records',
      },
      {
        value: '180',
        suffix: '+',
        label: 'Origin Countries',
      },
      {
        value: '12',
        suffix: 'K+',
        label: 'HS Codes',
      },
      {
        value: '350',
        suffix: '+',
        label: 'US Ports',
      },
    ],
    floatCards: [
      {
        label: 'Top Origin',
        value: 'China',
        sub: '+4.2% vs last month',
      },
      {
        label: 'Top HS Chapter',
        value: '85 · Electronics',
        sub: '1.8M shipments',
      },
      {
        label: 'Live Feed',
        value: 'Updated daily',
        sub: 'New B/L records added',
      },
    ],
    legend: 'Imports into the U.S.',
  },
  overview: {
    title: 'US Import Data Overview',
    text: "<p>The US import data is a critical and useful resource for businesses and policymakers, providing valuable insights into the flow of goods entering the United States. Even though the US is by far a worldwide powerhouse, a significant part of the United States of America, or USA, is found in North America. The US consists of 50 states and one federal district.  As the world's most developed nation, the US is a powerhouse in terms of imports, ranked as the number 1 importer in the world.</p><p>The USA’s neighbors are the Bahamas, Canada, and Mexico. Detailed information in the US bill of lading data allows companies to understand the product description, volume, origin, and destination of imports and the products being imported. Several key trends shape US imports and the overall import market in the US. According to the US import records and US import data, the US imported goods worth $3.50 trillion in 2025, with an increase of 4% from the previous year.</p><p>The US had a total import market share of 13.5% globally in 2025, according to the US trade statistics and US import records.   Based on the US import database by HS Code and data on US import products, the Major US imports in 2025 include nuclear reactors and machinery ($665.11 billion), electrical machinery and equipment ($513.56 billion), Vehicles ($337.94 billion), Mineral fuels and mineral oils ($216.42 billion), and pharmaceutical products ($213.82 billion).</p><p>Our US import database by Country reports and data on US trade partners indicate that the major import partners of the US in 2025 include Mexico ($538.97 billion), Canada ($392.99 billion), China ($327.49 billion), Taiwan ($205.03 billion), and Vietnam ($201.05 billion). Staying informed about the latest US shipment data and US import records is essential for businesses looking to thrive in the US market. Let us now delve into the details of US import statistics for the year 2025, providing insights into US import statistics, Top US import countries, US trade partners, top US import products, and key markets.</p>",
    cards: [
      {
        icon: 'rank',
        count: '1',
        suffix: '',
        country: '',
        value: '',
        text: 'The US has been ranked 1st in global imports, making it the biggest importer in the world and showing a strong position in the global import sector.',
      },
      {
        icon: 'share',
        count: '13.5',
        suffix: '%',
        country: '',
        value: '',
        text: 'The US has a 13.5% market share in the global import market, which makes its presence increasingly significant.',
      },
      {
        icon: 'flag',
        count: '',
        suffix: '',
        country: 'MX',
        value: 'Mexico',
        text: 'Mexico is the biggest import partner of the USA for goods imports in 2025.',
      },
      {
        icon: 'cog',
        count: '',
        suffix: '',
        country: '',
        value: 'NUCLEAR REACTORS AND MACHINERY',
        text: 'Nuclear reactors and machinery are the biggest US imports in 2025, playing a huge role in the country’s economy.',
      },
    ],
  },
  major_info: {
    title: 'Major Information Included in the US Import Data',
    items: [
      {
        icon: 'date',
        label: 'Consignment Date',
      },
      {
        icon: 'company',
        label: 'Consignee Name and Address',
      },
      {
        icon: 'shipper',
        label: 'Shipper Name and Address',
      },
      {
        icon: 'hs',
        label: 'HS Code',
      },
      {
        icon: 'description',
        label: 'Product Description',
      },
      {
        icon: 'unit',
        label: 'Unit',
      },
      {
        icon: 'weight',
        label: 'Weight and Quantity',
      },
      {
        icon: 'port',
        label: 'Loading Port',
      },
      {
        icon: 'portIn',
        label: 'Unloading Port',
      },
      {
        icon: 'country',
        label: 'Origin Country',
      },
    ],
  },
  top_hs: {
    title: 'Top 10 US Imports in 2025',
    subtitle: 'US Imports by HS Code',
    intro:
      'When it comes to US imports by HS code, the US is known for its prowess in various commodities such as mineral oils, electronics, machinery, and pharmaceuticals, which are in high demand in the US. As per our reports on US import database by product and HS Code, nuclear reactors and machinery are the biggest US imports worth $665.11 billion in 2025. The top 10 US import commodities in 2025 according to the US trade data and USA Maritime data for the goods entering the country include:',
    totalLabel: 'of all US imports',
    totalValueLabel: 'Top 10 total value',
    shareLabel: 'Combined share',
    items: [
      {
        name: 'Nuclear reactors and machinery',
        hs: '84',
        value: '665.11',
        pct: '18.97',
      },
      {
        name: 'Electrical machinery and equipment',
        hs: '85',
        value: '513.56',
        pct: '14.65',
      },
      {
        name: 'Vehicles',
        hs: '87',
        value: '337.94',
        pct: '9.64',
      },
      {
        name: 'Mineral fuels and mineral oils',
        hs: '27',
        value: '216.42',
        pct: '6.17',
      },
      {
        name: 'Pharmaceutical products',
        hs: '30',
        value: '213.82',
        pct: '6.1',
      },
      {
        name: 'Special combined nomenclature commodities',
        hs: '99',
        value: '154.13',
        pct: '4.4',
      },
      {
        name: 'Optical, medical, or surgical instruments',
        hs: '90',
        value: '148.18',
        pct: '4.23',
      },
      {
        name: 'Precious stones and metals, pearls',
        hs: '71',
        value: '125.67',
        pct: '3.58',
      },
      {
        name: 'Plastics and articles thereof',
        hs: '39',
        value: '103.85',
        pct: '2.96',
      },
      {
        name: 'Furniture, bedding, and mattresses',
        hs: '94',
        value: '74.01',
        pct: '2.11',
      },
    ],
  },
  top_partners: {
    title: 'Top 10 US Import Partners',
    subtitle: 'US Import Data by Country',
    intro:
      'The US is a major player in the global import market, bringing in a wide range of products from all over the world. According to US Import data by country, Mexico is the biggest import partner of the US as Mexico exported goods worth $509.98 billion to the US in 2025. The Top 10 US import partners in 2025 according to the US trade records and US shipment data include:',
    valueLabel: 'Trade value, 2025',
    shareLabel: 'Share of total',
    items: [
      {
        name: 'Mexico',
        country: 'MX',
        value: '538.97',
        pct: '15.4',
        note: 'Vehicles are the biggest US imports from Mexico worth $130.03 billion in 2025.',
      },
      {
        name: 'Canada',
        country: 'CA',
        value: '392.99',
        pct: '11.2',
        note: 'Electrical machinery and equipment are the biggest US imports from Canada worth $126.67 billion in 2025.',
      },
      {
        name: 'China',
        country: 'CN',
        value: '327.49',
        pct: '9.3',
        note: 'Mineral fuels and mineral oils are the biggest US imports from China worth $131.9 billion in 2025.',
      },
      {
        name: 'Taiwan',
        country: 'TW',
        value: '205.03',
        pct: '5.8',
        note: 'Nuclear reactors and machinery are the biggest US imports from Taiwan worth $34.59 billion in 2025.',
      },
      {
        name: 'Vietnam',
        country: 'VN',
        value: '201.05',
        pct: '5.7',
        note: 'Vehicles are the biggest US imports from Vietnam worth $50.80 billion in 2025.',
      },
      {
        name: 'Germany',
        country: 'DE',
        value: '159.17',
        pct: '4.5',
        note: 'Electrical machinery and equipment are the biggest US imports from Germany worth $41.78 billion in 2025.',
      },
      {
        name: 'Japan',
        country: 'JP',
        value: '149.81',
        pct: '4.3',
        note: 'Vehicles are the biggest US imports from Japan worth $38.42 billion in 2025.',
      },
      {
        name: 'Ireland',
        country: 'IE',
        value: '133.89',
        pct: '3.8',
        note: 'Nuclear reactors and machinery are the biggest US imports from Ireland worth $34.51 billion in 2025.',
      },
      {
        name: 'South Korea',
        country: 'KR',
        value: '129.04',
        pct: '3.7',
        note: 'Pharmaceutical products are the biggest US imports from South Korea worth $36.02 billion in 2025.',
      },
      {
        name: 'India',
        country: 'IN',
        value: '107.59',
        pct: '3.1',
        note: 'Natural or cultured pearls, precious stones, and metals are the biggest US imports from India worth $12.36 billion in 2025.',
      },
    ],
  },
});

const EXPORT_PAGE = tradePage('export', 'Export Page', {
  top_ports: {
    title: 'Top 10 US Export Ports in 2025',
    subtitle:
      'The US is home to some of the busiest ports in the world. The top 10 US Export Ports in 2025 include:',
    amountUnit: 'Billion Tons',
    items: [
      {
        name: 'Port of Houston',
        amount: '139.79',
        logo: '',
      },
      {
        name: 'Port of Corpus Christi',
        amount: '108.09',
        logo: '',
      },
      {
        name: 'Port of South Louisiana',
        amount: '82.29',
        logo: '',
      },
      {
        name: 'Port of Hampton Roads Virginia',
        amount: '40.72',
        logo: '',
      },
      {
        name: 'Port of Beaumont Texas',
        amount: '29.61',
        logo: '',
      },
      {
        name: 'Port of Greater Baton Rouge Louisiana',
        amount: '22.60',
        logo: '',
      },
      {
        name: 'Port of New Orleans Louisiana',
        amount: '22.52',
        logo: '',
      },
      {
        name: 'Port of Long Beach California',
        amount: '19.13',
        logo: '',
      },
      {
        name: 'Port of Los Angeles California',
        amount: '16.29',
        logo: '',
      },
      {
        name: 'Port of New York and New Jersey Port Newark',
        amount: '15.25',
        logo: '',
      },
    ],
  },
  top_companies: {
    title: 'Top 10 US Export Companies in 2025',
    subtitle: 'US Exports by Company',
    intro:
      'The US is famous for its top-class companies, exporting goods around the world. US Export statistics by company records show that Exxon Mobil Corporation is the biggest export company in the US, with its mineral fuels and oil exports in 2025, you can also access our detailed US Exporters database and records. The top 10 US exporter companies according to the US Suppliers data, based on their export volume in 2025 include:',
    unit: 'TEU',
    totalLabel: 'Top 10 combined',
    totalNote: 'Shipment volume of the ten largest US exporters in 2025',
    items: [
      {
        name: 'Exxon Mobil Corporation',
        industry: 'Mineral fuels',
        value: '316500',
        logo: '',
      },
      {
        name: 'Chevron Corporation',
        industry: 'Oil, gas',
        value: '302850',
        logo: '',
      },
      {
        name: 'Koch Industries',
        industry: 'Petroleum and chemicals',
        value: '200832',
        logo: '',
      },
      {
        name: 'Apple',
        industry: 'Electronics',
        value: '185000',
        logo: '',
      },
      {
        name: 'Cargill',
        industry: 'Food products',
        value: '182960',
        logo: '',
      },
      {
        name: 'Dow Chemical',
        industry: 'Chemicals',
        value: '151000',
        logo: '',
      },
      {
        name: 'DeLong',
        industry: 'Animal fodder',
        value: '127078',
        logo: '',
      },
      {
        name: 'Louis Dreyfus Company',
        industry: 'Cotton',
        value: '102698',
        logo: '',
      },
      {
        name: 'CellMark Group',
        industry: 'Paper and packaging',
        value: '91029',
        logo: '',
      },
      {
        name: 'International Paper',
        industry: 'Paper and packaging',
        value: '90367',
        logo: '',
      },
    ],
  },
  five_year: {
    title: 'Statistical comparison of US Export data in the last 5 years',
    table:
      '<table><tbody><tr><th>Export Partners</th><th>2021</th><th>2022</th><th>2023</th><th>2024</th><th>2025</th></tr><tr><td>Canada</td><td>292.82</td><td>255.39</td><td>307.75</td><td>354.99</td><td>352.84</td></tr><tr><td>Mexico</td><td>256.31</td><td>211.48</td><td>276.49</td><td>324.37</td><td>323.22</td></tr><tr><td>China</td><td>106.44</td><td>124.48</td><td>151.44</td><td>153.83</td><td>147.80</td></tr><tr><td>Netherlands</td><td>50.99</td><td>45.30</td><td>53.08</td><td>72.88</td><td>82.18</td></tr><tr><td>Germany</td><td>60.06</td><td>57.43</td><td>65.33</td><td>72.92</td><td>76.69</td></tr><tr><td>Japan</td><td>74.49</td><td>63.75</td><td>74.56</td><td>80.31</td><td>76.16</td></tr><tr><td>UK</td><td>69.06</td><td>58.42</td><td>61.42</td><td>77.30</td><td>74.08</td></tr><tr><td>South Korea</td><td>56.50</td><td>50.96</td><td>65.94</td><td>71.47</td><td>64.83</td></tr><tr><td>France</td><td>38.41</td><td>28.20</td><td>30.59</td><td>46.94</td><td>45.25</td></tr><tr><td>Brazil</td><td>42.86</td><td>34.59</td><td>46.93</td><td>53.57</td><td>44.80</td></tr><tr><td>Total exports</td><td>1.75</td><td>2.06</td><td>2.01</td><td>2.06</td><td>2.17</td></tr></tbody></table>',
  },
  benefits: {
    title: 'Benefits of the USA Export Data',
    image: '',
    items: [
      {
        icon: 'performance',
        text: 'Assess the current status and export performance of the US economy.',
      },
      {
        icon: 'leads',
        text: 'Generate authentic leads from the US export sector.',
      },
      {
        icon: 'demand',
        text: 'Learn what the most recent product demand in the US is.',
      },
      {
        icon: 'competitors',
        text: 'Monitor your competitors in the US and outperform them.',
      },
      {
        icon: 'strategy',
        text: 'Develop your marketing strategy using US export database.',
      },
    ],
  },
  faq: {
    badge: 'FAQ',
    heading: 'Frequently Asked',
    highlight: 'Questions',
    paragraph:
      'Common questions about US export data. Can’t find your answer? Our team is happy to help.',
    image: '',
    imageAlt: 'FAQ',
  },
  hero: {
    crumb: 'US Export Data',
    eyebrow: 'U.S. Export Data & Shipment Records',
    titleTop: 'US',
    titleAccent: 'Export Data',
    titleBottom: 'Every shipment leaving the USA.',
    text: 'Explore detailed US export records, including exporter and consignee details, HS codes, product descriptions, quantity, ports and shipment dates, so you can find overseas buyers and benchmark US exporters.',
    primaryLabel: 'Request A Quote',
    primaryLink: '/contact-us',
    secondaryLabel: 'View Sample Data',
    secondaryLink: '/data-sample',
    stats: [
      {
        value: '38',
        suffix: 'M+',
        label: 'Export Records',
      },
      {
        value: '190',
        suffix: '+',
        label: 'Destination Countries',
      },
      {
        value: '10',
        suffix: 'K+',
        label: 'HS Codes',
      },
      {
        value: '300',
        suffix: '+',
        label: 'US Ports',
      },
    ],
    floatCards: [
      {
        label: 'Top Destination',
        value: 'Canada',
        sub: '+2.7% vs last month',
      },
      {
        label: 'Top HS Chapter',
        value: '27 · Mineral Fuels',
        sub: '960K shipments',
      },
      {
        label: 'Live Feed',
        value: 'Updated daily',
        sub: 'New export records added',
      },
    ],
    legend: 'Exports from the U.S.',
  },
  overview: {
    title: 'US Export Data Overview',
    text: "<p>As the best US export data provider, our detailed US Export Database and US Bill of Lading data reports showcase that the USA is a powerhouse in global export trade, with 13.35% of the total world’s export share. Despite being a global powerhouse, the United States of America has a sizable percentage of its territory in North America. The US is composed of 50 states and one federal district. The United States is the second-largest country in North America by land area.</p><p>In today's global economy, acquiring export data of the US is crucial for understanding the trade trends of the US. Monitoring real-time US export activities with USimportdata helps you identify business growth opportunities and is an easy way to find profitable US exporters and suppliers with our frequently updated US Exporters and Suppliers Database list.</p><p>According to our latest US export records and US export shipment data, the US exported goods worth $2.17 trillion in 2025, with an increase of 6% from the previous year. As per our extensive US Export trade data by product and US export database by HS code reports of 2025, the top US top exports include mineral fuels and oils ($308.91 billion), Nuclear reactors and machinery ($283.61 billion), Electrical machinery and equipment ($226.04 billion), Aircraft, spacecraft, and parts thereof ($164.32 billion), and Precious stones and metals ($149.33 billion).</p><p>According to our US export data by country records, the top US export partners in 2025 are Canada ($348.50 billion), Mexico ($334.04 billion), China ($143.54 billion), the Netherlands ($89.64 billion), and the United Kingdom ($79.94 billion). Our B/L database reports on the US export trade statistics provide valuable and accurate information on US active exports. We will now delve into the US export database for 2025, highlighting the top US exports, USA export partners, and US export trends.</p>",
    cards: [
      {
        icon: 'rank',
        count: '2',
        suffix: '',
        country: '',
        value: '',
        text: 'The US has been ranked 2nd in global exports, showing a strong position in the global trade arena.',
      },
      {
        icon: 'share',
        count: '8.8',
        suffix: '%',
        country: '',
        value: '',
        text: 'The US has a 8.8% market share in the global export market, which makes its presence increasingly significant.',
      },
      {
        icon: 'flag',
        count: '',
        suffix: '',
        country: 'CA',
        value: 'Canada',
        text: 'Canada is the biggest export partner of the USA for goods exports in 2025.',
      },
      {
        icon: 'product',
        count: '',
        suffix: '',
        country: '',
        value: 'Mineral Fuels and Mineral Oils',
        text: 'Mineral Fuels and mineral oils are the biggest US exports in 2025, playing a huge role in the country’s economy.',
      },
    ],
  },
  major_info: {
    title: 'Major Information Included in the US Export Data',
    items: [
      {
        icon: 'date',
        label: 'Consignment Date',
      },
      {
        icon: 'company',
        label: 'Name and Address of the exporter',
      },
      {
        icon: 'hs',
        label: 'HS Codes',
      },
      {
        icon: 'package',
        label: 'PKG Unit',
      },
      {
        icon: 'tag',
        label: 'Name of the commodity',
      },
      {
        icon: 'description',
        label: 'Detailed product descriptions.',
      },
      {
        icon: 'weight',
        label: 'Weight and Quantity',
      },
      {
        icon: 'codes',
        label: 'POD codes, trunk POL codes, etc.',
      },
      {
        icon: 'route',
        label: 'Port of origin and destination.',
      },
      {
        icon: 'country',
        label: 'Destination country.',
      },
    ],
  },
  top_hs: {
    title: 'Top 10 US Exports in 2025',
    subtitle: 'USA Export Data by HS Code',
    intro:
      'The US is known for its vast export products around the world. Based on our US export trade statistics HS code, The year 2025 was a great year for the US in terms of its export trade. Mineral Fuels and oils are the biggest US exports with a total export value of $308.91 billion in 2025 as per the USA Maritime trade data for the goods going out of the country. The top 10 exports of the US in 2025 according to the US trade data and US Export shipment data include:',
    totalLabel: 'of all US exports',
    totalValueLabel: 'Top 10 total value',
    shareLabel: 'Combined share',
    items: [
      {
        name: 'Mineral fuels and oils',
        hs: '27',
        value: '308.91',
        pct: '14.18',
      },
      {
        name: 'Nuclear reactors and machinery',
        hs: '84',
        value: '283.61',
        pct: '13.02',
      },
      {
        name: 'Electrical machinery and equipment',
        hs: '85',
        value: '226.04',
        pct: '10.38',
      },
      {
        name: 'Aircraft, spacecraft, and parts thereof',
        hs: '88',
        value: '164.32',
        pct: '7.54',
      },
      {
        name: 'Precious stones and metals, pearls',
        hs: '71',
        value: '149.33',
        pct: '6.85',
      },
      {
        name: 'Vehicles',
        hs: '87',
        value: '131.44',
        pct: '6.03',
      },
      {
        name: 'Optical, medical, or surgical instruments',
        hs: '90',
        value: '106.32',
        pct: '4.88',
      },
      {
        name: 'Pharmaceutical products',
        hs: '30',
        value: '97.82',
        pct: '4.49',
      },
      {
        name: 'Plastics and articles thereof',
        hs: '39',
        value: '77.66',
        pct: '3.57',
      },
      {
        name: 'Special combined nomenclature commodities',
        hs: '99',
        value: '71.79',
        pct: '3.3',
      },
    ],
  },
  top_partners: {
    title: 'Top 10 US Export Partners',
    subtitle: 'USA Export Data by Country',
    intro:
      'The US exports are famous for their high-quality goods and services all around the world. According to US export trade statistics by country records, there are several export destinations for the US to export its goods. Canada is the biggest export destination of the US followed by Mexico and China. Canada imported goods worth $352.84 billion from the US in 2025. The top 10 US export partners in 2025 according to US trade records and US export records include:',
    valueLabel: 'Trade value, 2025',
    shareLabel: 'Share of total',
    items: [
      {
        name: 'Canada',
        country: 'CA',
        value: '348.5',
        pct: '16.9',
        note: 'Vehicles are the biggest US exports to Canada worth $57.72 billion in 2025.',
      },
      {
        name: 'Mexico',
        country: 'MX',
        value: '334.04',
        pct: '16.2',
        note: 'Electrical machinery and equipment are the biggest US exports to Mexico worth $51.60 billion in 2025.',
      },
      {
        name: 'China',
        country: 'CN',
        value: '143.54',
        pct: '7',
        note: 'Mineral fuels and mineral oils are the biggest US exports to China worth $19.73 billion in 2025.',
      },
      {
        name: 'Netherlands',
        country: 'NL',
        value: '89.64',
        pct: '4.3',
        note: 'Mineral fuels and mineral oils are the biggest US exports to the Netherlands worth $30.55 billion in 2025.',
      },
      {
        name: 'The United Kingdom',
        country: 'GB',
        value: '79.94',
        pct: '3.9',
        note: 'Mineral fuels and mineral oils are the biggest US exports to the United Kingdom worth $13.33 billion in 2025.',
      },
      {
        name: 'Japan',
        country: 'JP',
        value: '79.94',
        pct: '3.9',
        note: 'Mineral fuels and mineral oils are the biggest US exports to Japan worth $12.06 billion in 2025.',
      },
      {
        name: 'Germany',
        country: 'DE',
        value: '75.61',
        pct: '3.7',
        note: 'Vehicles are the biggest US exports to Germany worth $10.41 billion in 2025.',
      },
      {
        name: 'South Korea',
        country: 'KR',
        value: '65.54',
        pct: '3.2',
        note: 'Mineral fuels and mineral oils are the biggest US exports to South Korea worth $17.21 billion in 2025.',
      },
      {
        name: 'Brazil',
        country: 'BR',
        value: '49.66',
        pct: '2.4',
        note: 'Mineral fuels and mineral oils are the biggest US exports to Brazil worth $11.11 billion in 2025.',
      },
      {
        name: 'Singapore',
        country: 'SG',
        value: '46.03',
        pct: '2.2',
        note: 'Mineral fuels and mineral oils are the biggest US exports to Singapore worth $8.56 billion in 2025.',
      },
    ],
  },
});

const FAQ_PAGE: PageDef = {
  key: 'faqs',
  title: 'FAQ Page',
  locked: ['hero'],
  sections: [
    {
      key: 'hero',
      label: 'Hero',
      description:
        'The top of the FAQ page. The four round buttons jump to the four question blocks below, so keep them in this order.',
      fields: [
        text('crumb', 'Breadcrumb name', { max: 40 }),
        text('titleTop', 'Heading, first part', { max: 60, required: true }),
        text('titleAccent', 'Heading, highlighted part', { max: 60 }),
        text('titleBottom', 'Heading, last part', { max: 100 }),
        area('text', 'Text', { max: 700 }),
        text('buttonLabel', 'Button text', { max: 30 }),
        link('buttonLink', 'Button link'),
        {
          type: 'list',
          name: 'chips',
          label: 'Four round buttons',
          itemLabel: 'Button',
          max: 4,
          fixed: true,
          hint: 'In order: About, US trade data, Business, Pricing. Each jumps to its block.',
          fields: [text('label', 'Text', { max: 30, required: true })],
        },
        {
          type: 'list',
          name: 'orb',
          label: 'Labels around the round picture',
          itemLabel: 'Label',
          max: 4,
          fixed: true,
          hint: 'In order: top, right, bottom, left.',
          fields: [text('label', 'Text', { max: 20, required: true })],
        },
      ],
      defaults: {
        crumb: 'FAQs',
        titleTop: 'We have',
        titleAccent: 'answers',
        titleBottom: 'to the most of your questions!',
        text: 'Below mentioned are some of the most common and repeated questions with their answers which are asked from us about US Trade Data. Get answers to your queries below. If still you have any doubts or need clarification, feel free to contact us through email or call. Our support team will surely guide you with your problem and provide you with the best solution.',
        buttonLabel: 'Contact us',
        buttonLink: '/contact-us',
        chips: [
          { label: 'About us' },
          { label: 'US trade data' },
          { label: 'Business in US' },
          { label: 'Pricing' },
        ],
        orb: [{ label: 'Email' }, { label: 'Call' }, { label: 'Chat' }, { label: 'Guidance' }],
      },
    },
    {
      key: 'about',
      label: 'About us',
      description:
        'Heading words of the "About" question block. The questions come from CMS -> FAQs, in the tab "FAQ page · About us". Only the heading words are edited here.',
      fields: [
        text('heading', 'Heading', { max: 100, hint: 'Can be empty.' }),
        text('highlight', 'Highlighted part of the heading', {
          max: 100,
          hint: 'Shown in colour after the heading.',
        }),
      ],
      defaults: { heading: 'About USimportdata -', highlight: 'US Trade data provide' },
    },
    {
      key: 'trade_data',
      label: 'US trade data',
      description:
        'The "US Trade Data" question block. The questions come from CMS -> FAQs, in the tab "FAQ page · US trade data". Only the heading words are edited here.',
      fields: [
        text('heading', 'Heading', { max: 100, hint: 'Can be empty.' }),
        text('highlight', 'Highlighted part of the heading', {
          max: 100,
          hint: 'Shown in colour after the heading.',
        }),
      ],
      defaults: { heading: 'US Trade Data/', highlight: 'US Import-Export Data' },
    },
    {
      key: 'business',
      label: 'Business in the US',
      description:
        'The "Business in the US" question block. The questions come from CMS -> FAQs, in the tab "FAQ page · Business in the US". Only the heading words are edited here.',
      fields: [
        text('heading', 'Heading', { max: 100, hint: 'Can be empty.' }),
        text('highlight', 'Highlighted part of the heading', {
          max: 100,
          hint: 'Shown in colour after the heading.',
        }),
      ],
      defaults: { heading: 'Business in ', highlight: 'the US' },
    },
    {
      key: 'pricing',
      label: 'Pricing',
      description:
        'The "Pricing" question block. The questions come from CMS -> FAQs, in the tab "FAQ page · Pricing". Only the heading words are edited here.',
      fields: [
        text('heading', 'Heading', { max: 100, hint: 'Can be empty.' }),
        text('highlight', 'Highlighted part of the heading', {
          max: 100,
          hint: 'Shown in colour after the heading.',
        }),
      ],
      defaults: { heading: '', highlight: 'Pricing' },
    },
  ],
};

export const PAGE_DEFINITIONS: Record<string, PageDef> = {
  home: HOME,
  about: ABOUT,
  clients: CLIENTS,
  faqs: FAQ_PAGE,
  'as-featured': AS_FEATURED,
  'ai-search': AI_SEARCH_PAGE,
  'search-live-data': SEARCH_LIVE_PAGE,
  shared: SHARED,
  import: IMPORT_PAGE,
  export: EXPORT_PAGE,
  'contact-us': CONTACT_PAGE,
  'terms-of-use': TERMS_OF_USE,
  'privacy-policy': PRIVACY_POLICY,
  disclaimer: DISCLAIMER,
};

/* ---------- helpers ---------- */
type Stored = Record<string, unknown> | null | undefined;

// plain text (from before the editor existed, or from the built-in defaults) becomes paragraphs
const BLOCK_START = /^\s*<(p|h[1-4]|ul|ol|blockquote|table|hr)[\s>/]/i;
const escapeHtml = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function asHtml(value: unknown): string {
  const text = typeof value === 'string' ? value : '';
  if (text.trim() === '') return '';
  if (BLOCK_START.test(text)) return text;
  return text
    .split(/\n{2,}/)
    .map((part) => `<p>${escapeHtml(part.trim())}</p>`)
    .join('');
}

// the editor fields inside list items are turned into HTML too
function normalizeRich(fields: FieldDef[], row: Record<string, unknown>): Record<string, unknown> {
  const out = { ...row };
  for (const sub of fields) {
    if (sub.type === 'richtext') out[sub.name] = asHtml(out[sub.name]);
    else if (sub.type === 'list' && Array.isArray(out[sub.name])) {
      out[sub.name] = (out[sub.name] as Record<string, unknown>[]).map((r) =>
        normalizeRich(sub.fields, r),
      );
    }
  }
  return out;
}

function mergeField(f: FieldDef, stored: unknown, fallback: unknown): unknown {
  if (f.type === 'list') {
    const s = Array.isArray(stored) ? (stored as Record<string, unknown>[]) : undefined;
    const d = Array.isArray(fallback) ? (fallback as Record<string, unknown>[]) : [];
    if (f.fixed)
      return Array.from({ length: f.max }, (_, i) =>
        normalizeRich(f.fields, { ...(d[i] ?? {}), ...(s?.[i] ?? {}) }),
      );
    return (s ?? d).map((row) => normalizeRich(f.fields, row));
  }
  if (f.type === 'richtext') return asHtml(stored ?? fallback);
  return stored ?? fallback ?? '';
}

// the values a form shows: what is saved, and the built-in wording for anything missing
export function mergeValues(section: SectionDef, stored: Stored): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of section.fields)
    out[f.name] = mergeField(f, stored?.[f.name], section.defaults[f.name]);
  return out;
}

export const defaultValuesFor = (section: SectionDef) => mergeValues(section, null);

export type LayoutItem = { key: string; visible: boolean };

// the saved order and visibility, repaired against the definition
export function resolveLayout(def: PageDef, stored: unknown): LayoutItem[] {
  const saved = Array.isArray(stored) ? (stored as Partial<LayoutItem>[]) : [];
  const known = new Set(def.sections.map((s) => s.key));
  const result: LayoutItem[] = [];
  for (const k of def.locked) result.push({ key: k, visible: true });
  for (const item of saved) {
    if (item?.key && known.has(item.key) && !result.some((r) => r.key === item.key)) {
      result.push({ key: item.key, visible: item.visible !== false });
    }
  }
  for (const s of def.sections)
    if (!result.some((r) => r.key === s.key)) result.push({ key: s.key, visible: true });
  return result;
}
