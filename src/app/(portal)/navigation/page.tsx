import LanguageSwitcher from '@/components/forms/LanguageSwitcher';
import { db } from '@/lib/db';
import { LOCALES, LOCALE_LABELS, parseLocale, type Locale } from '@/lib/locale';
import { NAV_LOCATIONS, type NavValues } from '@/lib/navigation';
import NavForm from './NavForm';

export default async function NavigationPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const locale = parseLocale((await searchParams).lang);
  const order = [{ location: 'asc' as const }, { order: 'asc' as const }];

  const [own, present, lastLog] = await Promise.all([
    db.navItem.findMany({ where: { locale }, orderBy: order }),
    db.navItem.groupBy({ by: ['locale'] }),
    db.auditLog.findFirst({
      where: { entity: 'navigation', entityId: locale },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  // a language with no menu yet starts from English
  const hasOwn = own.length > 0;
  const rows =
    hasOwn || locale === 'en'
      ? own
      : await db.navItem.findMany({ where: { locale: 'en' }, orderBy: order });

  // flat rows -> a tree per place
  const values = Object.fromEntries(NAV_LOCATIONS.map((l) => [l.key, []])) as unknown as NavValues;
  for (const top of rows.filter((r) => r.parentId === null)) {
    values[top.location].push({
      label: top.label,
      url: top.url,
      newTab: top.newTab,
      visible: top.visible,
      children: rows
        .filter((c) => c.parentId === top.id)
        .map((c) => ({ label: c.label, url: c.url, newTab: c.newTab, visible: c.visible })),
    });
  }

  const translated = Object.fromEntries(
    LOCALES.map((l) => [l, present.some((p) => p.locale === l)]),
  ) as Record<Locale, boolean>;
  const lastEdited = lastLog
    ? { name: lastLog.userName, at: lastLog.createdAt.toISOString() }
    : null;

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Navigation</h1>
        <p className="mt-1 text-sm text-slate-500">
          The header menu and the footer links, for each language.
        </p>
      </div>

      {!hasOwn && locale !== 'en' && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          There is no {LOCALE_LABELS[locale]} menu yet. The links are copied from English. Translate
          the labels, then press Save and publish.
        </p>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <NavForm
          key={locale}
          locale={locale}
          languageSlot={
            <LanguageSwitcher basePath="/navigation" current={locale} translated={translated} />
          }
          values={values}
          lastEdited={lastEdited}
        />
      </div>
    </div>
  );
}
