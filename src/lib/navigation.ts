// the menu places, in tab order. `dropdowns` = items may have sub-links
export const NAV_LOCATIONS = [
  { key: 'header', label: 'Header', dropdowns: true },
  { key: 'footer_company', label: 'Footer: Company', dropdowns: false },
  { key: 'footer_data', label: 'Footer: Data', dropdowns: false },
  { key: 'footer_top_imports', label: 'Footer: Top imports', dropdowns: false },
  { key: 'footer_top_exports', label: 'Footer: Top exports', dropdowns: false },
  { key: 'footer_legal', label: 'Footer: Legal', dropdowns: false },
] as const;

export type NavKey = (typeof NAV_LOCATIONS)[number]['key'];

export type NavLink = { label: string; url: string; newTab: boolean; visible: boolean };
export type NavTopLink = NavLink & { children: NavLink[] };
export type NavValues = Record<NavKey, NavTopLink[]>;
