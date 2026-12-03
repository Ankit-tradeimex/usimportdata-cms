import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { db } from '@/lib/db';
import { LOCALES, type Locale } from '@/lib/locale';
import { PAGE_DEFINITIONS } from '@/lib/page-definitions';

type Badge = { text: string; className: string };

const BADGES: Record<'none' | 'draft' | 'changes' | 'live', Badge> = {
  none: { text: 'Not translated', className: 'bg-slate-100 text-slate-500' },
  draft: { text: 'Draft', className: 'bg-amber-50 text-amber-700' },
  changes: { text: 'Unpublished changes', className: 'bg-amber-50 text-amber-700' },
  live: { text: 'Published', className: 'bg-emerald-50 text-emerald-700' },
};

export default async function PagesPage() {
  const [pages, sections] = await Promise.all([
    db.page.findMany({ orderBy: { id: 'asc' } }),
    db.section.findMany({
      where: { deletedAt: null },
      select: { pageId: true, locale: true, status: true, draft: true },
    }),
  ]);

  const stateOf = (pageId: number, locale: Locale): keyof typeof BADGES => {
    const rows = sections.filter((s) => s.pageId === pageId && s.locale === locale);
    if (rows.length === 0) return 'none';
    if (rows.some((r) => r.draft !== null))
      return rows.every((r) => r.status === 'published') ? 'changes' : 'draft';
    return rows.every((r) => r.status === 'published') ? 'live' : 'draft';
  };

  return (
    <div className="max-w-full space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Pages</h1>
        <p className="mt-1 text-sm text-slate-500">
          The text, pictures and order of the website pages. Each language is saved and published on
          its own.
        </p>
      </div>

      <ul className="space-y-3">
        {pages.map((page) => {
          const def = PAGE_DEFINITIONS[page.key];
          return (
            <li
              key={page.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-800">{def?.title ?? page.key}</p>
                  <p className="truncate text-xs text-slate-500">{page.path}</p>
                </div>
                {def ? (
                  <Link
                    href={`/pages/${page.key}`}
                    className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
                  </Link>
                ) : (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                    Coming soon
                  </span>
                )}
              </div>

              {def && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {LOCALES.map((locale) => {
                    const badge = BADGES[stateOf(page.id, locale)];
                    return (
                      <Link
                        key={locale}
                        href={`/pages/${page.key}?lang=${locale}`}
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badge.className}`}
                      >
                        {locale.toUpperCase()} · {badge.text}
                      </Link>
                    );
                  })}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
