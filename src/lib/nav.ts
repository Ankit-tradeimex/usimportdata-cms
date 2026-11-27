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
  LayoutDashboard,
  LayoutTemplate,
  ListTree,
  Phone,
  Search,
  Settings,
  Trash2,
  Type,
  Users,
  type LucideIcon,
} from 'lucide-react';

export type NavItem = { label: string; href: string; icon: LucideIcon; ready?: boolean };
export type NavGroup = { title?: string; items: NavItem[] };

// ready: true once the page exists. The others show as "Soon" and can't be clicked.
export const NAV: NavGroup[] = [
  { items: [{ label: 'Dashboard', href: '/', icon: LayoutDashboard, ready: true }] },
  {
    title: 'Pages',
    items: [
      { label: 'Home Page', href: '/pages/home', icon: LayoutTemplate },
      { label: 'About', href: '/pages/about', icon: Info },
      { label: 'Clients', href: '/pages/clients', icon: Building2 },
      { label: 'Contact', href: '/pages/contact', icon: Phone },
      { label: 'Import Page', href: '/pages/import', icon: ArrowDownToLine },
      { label: 'Export Page', href: '/pages/export', icon: ArrowUpFromLine },
      { label: 'Search Live', href: '/pages/search-live', icon: Search },
    ],
  },
  {
    title: 'Content',
    items: [
      { label: 'FAQs', href: '/faqs', icon: CircleHelp, ready: true },
      { label: 'Directories', href: '/directories', icon: FolderTree },
      { label: 'Data Page Text', href: '/data-text', icon: Type },
    ],
  },
  {
    title: 'SEO & Site',
    items: [
      { label: 'SEO', href: '/seo', icon: Globe, ready: true },
      { label: 'Redirects', href: '/redirects', icon: ArrowRightLeft },
      { label: 'Navigation', href: '/navigation', icon: ListTree, ready: true },
      { label: 'Site Settings', href: '/settings', icon: Settings, ready: true },
    ],
  },
  {
    title: 'Inbox',
    items: [{ label: 'Submissions', href: '/submissions', icon: Inbox }],
  },
  {
    title: 'System',
    items: [
      { label: 'Media', href: '/media', icon: ImageIcon, ready: true },
      { label: 'Activity', href: '/activity', icon: Activity },
      { label: 'Trash', href: '/trash', icon: Trash2 },
      { label: 'Users', href: '/users', icon: Users },
    ],
  },
];
