import {
  Activity,
  ArrowDownToLine,
  ArrowRightLeft,
  ArrowUpFromLine,
  Building2,
  CircleHelp,
  FolderTree,
  Globe,
  ImageIcon,
  Inbox,
  Info,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  ListTree,
  Phone,
  Scale,
  ScrollText,
  Braces,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Type,
  Newspaper,
  Users,
  type LucideIcon,
  Smile,
  Sparkles,
} from 'lucide-react';

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  ready?: boolean;
  ownerOnly?: boolean; // shown only to the owner
};
export type NavGroup = { title?: string; items: NavItem[] };

// ready: true once the page exists. The others show as "Soon" and can't be clicked.
export const NAV: NavGroup[] = [
  { items: [{ label: 'Dashboard', href: '/', icon: LayoutDashboard, ready: true }] },
  {
    title: 'Pages',
    items: [
      { label: 'Home Page', href: '/pages/home', icon: LayoutTemplate, ready: true },
      { label: 'About', href: '/pages/about', icon: Info, ready: true },
      { label: 'Clients', href: '/pages/clients', icon: Building2, ready: true },
      { label: 'Contact', href: '/pages/contact-us', icon: Phone, ready: true },
      { label: 'Import Page', href: '/pages/import', icon: ArrowDownToLine, ready: true },
      { label: 'Export Page', href: '/pages/export', icon: ArrowUpFromLine, ready: true },
      { label: 'As Featured Page', href: '/pages/as-featured', icon: Newspaper, ready: true },
      { label: 'FAQ Page', href: '/pages/faqs', icon: CircleHelp, ready: true },
      { label: 'AI Search', href: '/pages/ai-search', icon: Sparkles, ready: true },
      { label: 'Search Live Data', href: '/pages/search-live-data', icon: Search, ready: true },
      { label: 'Terms of Use', href: '/pages/terms-of-use', icon: ScrollText, ready: true },
      { label: 'Privacy Policy', href: '/pages/privacy-policy', icon: ShieldCheck, ready: true },
      { label: 'Disclaimer', href: '/pages/disclaimer', icon: Scale, ready: true },
      { label: 'Shared Content', href: '/pages/shared', icon: Layers, ready: true },
    ],
  },
  {
    title: 'Content',
    items: [
      { label: 'FAQs', href: '/faqs', icon: CircleHelp, ready: true },
      { label: 'As Featured', href: '/featured', icon: Newspaper, ready: true },
      { label: 'Happy Clients', href: '/clients', icon: Smile, ready: true },

      // { label: 'Directories', href: '/directories', icon: FolderTree },
      // { label: 'Data Page Text', href: '/data-text', icon: Type },
    ],
  },
  {
    title: 'SEO & Site',
    items: [
      { label: 'SEO', href: '/seo', icon: Globe, ready: true },
      // { label: 'Redirects', href: '/redirects', icon: ArrowRightLeft },
      { label: 'Navigation', href: '/navigation', icon: ListTree, ready: true },
      { label: 'Schema', href: '/schema', icon: Braces, ready: true },
      { label: 'Site Settings', href: '/settings', icon: Settings, ready: true },
    ],
  },
  {
    title: 'Inbox',
    items: [{ label: 'Submissions', href: '/submissions', icon: Inbox, ready: true }],
  },
  {
    title: 'System',
    items: [
      { label: 'Media', href: '/media', icon: ImageIcon, ready: true },
      { label: 'Activity', href: '/activity', icon: Activity, ready: true },
      { label: 'Trash', href: '/trash', icon: Trash2, ready: true },
      { label: 'Users', href: '/users', icon: Users, ready: true, ownerOnly: true },
    ],
  },
];

// the menu for one user: owner-only links are removed for everybody else.
// This only HIDES the link. The users pages and actions check the owner again on the server.
export function navFor(isOwner: boolean): NavGroup[] {
  return NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.ownerOnly || isOwner),
  })).filter((group) => group.items.length > 0);
}
