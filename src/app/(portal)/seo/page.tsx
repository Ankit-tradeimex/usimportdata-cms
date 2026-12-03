import Link from 'next/link';
import LanguageSwitcher from '@/components/forms/LanguageSwitcher';
import { db } from '@/lib/db';
import { LOCALES, LOCALE_LABELS, parseLocale, type Locale } from '@/lib/locale';
import SeoForm, { type SeoValues } from './SeoForm';
import { getPickerImages } from '@/lib/media-picker';

const EMPTY: SeoValues = {
  title: '',
  description: '',
  keywords: '',
  canonical: '',
  noindex: false,
  ogTitle: '',
  ogDescription: '',
  ogImageId: '',
};

type Row = {
  title: string;
  description: string;
  keywords: string | null;
  canonical: string | null;
  noindex: boolean;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImageId: number | null;
  draft: unknown;
};

// the draft if there is one, otherwise the live columns
const effective = (r: Row): SeoValues => ({
  title: r.title,
  description: r.description,
  keywords: r.keywords ?? '',
  canonical: r.canonical ?? '',
  noindex: r.noindex,
  ogTitle: r.ogTitle ?? '',
  ogDescription: r.ogDescription ?? '',
  ogImageId: r.ogImageId ? String(r.ogImageId) : '',
  ...(r.draft as Partial<SeoValues> | null),
});

const labelOf = (key: string) => key.replace(/[-_]/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

export default async function SeoPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const locale = parseLocale(sp.lang);

  const pages = await db.page.findMany({ orderBy: { id: 'asc' } });
  const current = pages.find((p) => p.key === sp.page) ?? pages[0];
  if (!current)
    return (
      <p className="text-sm text-slate-600">
        No pages found. Run <code>npm run db:seed</code>.
      </p>
    );

  const [rows, filledPaths, languagesOfPage, lastLog, images] = await Promise.all([
    db.seo.findMany({ where: { path: current.path, locale: { in: [locale, 'en'] } } }),
    db.seo.findMany({ where: { locale }, select: { path: true } }),
    db.seo.findMany({ where: { path: current.path }, select: { locale: true } }),
    db.auditLog.findFirst({
      where: { entity: 'seo', entityId: `${current.key}:${locale}` },
      orderBy: { createdAt: 'desc' },
    }),
    getPickerImages(),
  ]);

  const own = rows.find((r) => r.locale === locale);
  const english = rows.find((r) => r.locale === 'en');

  // a language with no entry yet starts from English
  const copying = !own && locale !== 'en' && Boolean(english);
  const values = own ? effective(own) : english ? effective(english) : EMPTY;

  const translated = Object.fromEntries(
    LOCALES.map((l) => [l, languagesOfPage.some((s) => s.locale === l)]),
  ) as Record<Locale, boolean>;
  const filled = new Set(filledPaths.map((f) => f.path));

  const lastEdited =
    own?.draft && own.draftUpdatedAt
      ? { name: own.draftUserName ?? 'Unknown', at: own.draftUpdatedAt.toISOString() }
      : lastLog
        ? { name: lastLog.userName, at: lastLog.createdAt.toISOString() }
        : null;

  return (
    <div className="max-w-full space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">SEO</h1>
        <p className="mt-1 text-sm text-slate-500">
          How each page appears in search results and when it is shared.
        </p>
      </div>

      <nav aria-label="Pages" className="flex flex-wrap gap-2">
        {pages.map((p) => (
          <Link
            key={p.key}
            href={`/seo?page=${p.key}&lang=${locale}`}
            aria-current={p.key === current.key ? 'page' : undefined}
            className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition ${
              p.key === current.key
                ? 'border-brand-navy bg-brand-navy text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${filled.has(p.path) ? 'bg-emerald-400' : 'bg-amber-400'}`}
              title={filled.has(p.path) ? 'Has SEO' : 'No SEO yet'}
            />
            {labelOf(p.key)}
          </Link>
        ))}
      </nav>

      {copying && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          There is no {LOCALE_LABELS[locale]} SEO for this page yet. The English values are filled
          in. Translate them, then press Save draft.
        </p>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-lg font-semibold text-slate-900">
          {labelOf(current.key)}{' '}
          <span className="ml-1 text-sm font-normal text-slate-400">{current.path}</span>
        </h2>
        <SeoForm
          key={`${current.key}-${locale}`}
          locale={locale}
          pageKey={current.key}
          images={images}
          languageSlot={
            <LanguageSwitcher
              basePath={`/seo?page=${current.key}`}
              current={locale}
              translated={translated}
            />
          }
          values={values}
          status={own?.status ?? 'draft'}
          hasDraft={Boolean(own?.draft)}
          lastEdited={lastEdited}
        />
      </div>
    </div>
  );
}
