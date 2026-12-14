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

export const PAGE_DEFINITIONS: Record<string, PageDef> = {
  home: HOME,
  about: ABOUT,
  clients: CLIENTS,
  'as-featured': AS_FEATURED,
  shared: SHARED,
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
