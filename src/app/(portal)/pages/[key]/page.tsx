import Link from 'next/link';
import { notFound } from 'next/navigation';
import LanguageSwitcher from '@/components/forms/LanguageSwitcher';
import { db } from '@/lib/db';
import { LOCALES, LOCALE_LABELS, parseLocale, type Locale } from '@/lib/locale';
import { getPickerImages } from '@/lib/media-picker';
import { PAGE_DEFINITIONS, mergeValues, resolveLayout } from '@/lib/page-definitions';
import LayoutEditor from './LayoutEditor';
import PageForm from './PageForm';

type Stored = Record<string, unknown> | null;

export default async function PageEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ key: string }>;
  searchParams: Promise<{ lang?: string; view?: string }>;
}) {
  const { key } = await params;
  const { lang, view } = await searchParams;

  const def = PAGE_DEFINITIONS[key];
  const page = def ? await db.page.findUnique({ where: { key } }) : null;
  if (!def || !page) notFound();

  const locale = parseLocale(lang);
  const ordering = view === 'order';
  const tab = (href: string, label: string, active: boolean) => (
    <Link
      href={href}
      className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${active ? 'bg-white text-brand-red shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
    >
      {label}
    </Link>
  );

  const header = (
    <div className="space-y-4">
      <div>
        <Link href="/pages" className="text-sm font-medium text-slate-500 hover:text-slate-800">
          ← Pages
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">{def.title}</h1>
      </div>
      <div className="inline-flex gap-1 rounded-xl bg-slate-100 p-1">
        {tab(`/pages/${key}?lang=${locale}`, 'Content', !ordering)}
        {tab(`/pages/${key}?view=order`, 'Order', ordering)}
      </div>
    </div>
  );

  /* ---------- order and Show/Hide ---------- */
  if (ordering) {
    const labels = new Map(def.sections.map((s) => [s.key, s.label]));
    const rows = resolveLayout(def, page.layout).map((item) => ({
      key: item.key,
      label: labels.get(item.key) ?? item.key,
      visible: item.visible,
      locked: def.locked.includes(item.key),
    }));
    return (
      <div className="max-w-full space-y-6">
        {header}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <LayoutEditor
            key={rows.map((r) => `${r.key}${r.visible}`).join('-')}
            pageKey={key}
            rows={rows}
          />
        </div>
      </div>
    );
  }

  /* ---------- content ---------- */
  const [rows, images, lastLog] = await Promise.all([
    db.section.findMany({ where: { pageId: page.id, deletedAt: null } }),
    getPickerImages(),
    db.auditLog.findFirst({
      where: { entity: 'page', entityId: `${key}:${locale}` },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const own = rows.filter((r) => r.locale === locale);
  const english = rows.filter((r) => r.locale === 'en');
  const copying = locale !== 'en' && own.length === 0 && english.length > 0;
  const source = own.length > 0 || locale === 'en' ? own : english;

  // the draft if there is one, otherwise the live content, otherwise the built-in wording
  const values = Object.fromEntries(
    def.sections.map((s) => {
      const row = source.find((r) => r.key === s.key);
      const stored = (row ? (row.draft ?? row.content) : null) as Stored;
      return [s.key, mergeValues(s, stored)];
    }),
  );

  const status = def.sections.every((s) => own.find((r) => r.key === s.key)?.status === 'published')
    ? 'published'
    : 'draft';
  const hasDraft = own.some((r) => r.draft !== null);
  const translated = Object.fromEntries(
    LOCALES.map((l) => [l, rows.some((r) => r.locale === l)]),
  ) as Record<Locale, boolean>;
  const lastEdited = lastLog
    ? { name: lastLog.userName, at: lastLog.createdAt.toISOString() }
    : null;

  return (
    <div className="max-w-full space-y-6">
      {header}

      {copying && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          There is no {LOCALE_LABELS[locale]} text yet. The English text is filled in. Translate
          each tab, then press Save draft or Publish. Until you publish, visitors see the English
          text.
        </p>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <PageForm
          key={`${key}-${locale}`}
          def={def}
          locale={locale}
          values={values}
          images={images}
          status={status}
          hasDraft={hasDraft}
          lastEdited={lastEdited}
          languageSlot={
            <LanguageSwitcher basePath={`/pages/${key}`} current={locale} translated={translated} />
          }
        />
      </div>
    </div>
  );
}
