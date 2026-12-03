import Link from 'next/link';
import { notFound } from 'next/navigation';
import LanguageSwitcher from '@/components/forms/LanguageSwitcher';
import { db } from '@/lib/db';
import { LOCALES, LOCALE_LABELS, parseLocale, type Locale } from '@/lib/locale';
import { getPickerImages } from '@/lib/media-picker';
import FeaturedForm, { type FeaturedValues } from './FeaturedForm';

export default async function FeaturedEditorPage({ id, lang }: { id?: number; lang?: string }) {
  const locale = parseLocale(lang);

  const entry = id
    ? await db.featured.findFirst({ where: { id, deletedAt: null }, include: { texts: true } })
    : null;
  if (id && !entry) notFound();

  const own = entry?.texts.find((t) => t.locale === locale);
  const english = entry?.texts.find((t) => t.locale === 'en');
  const copying = Boolean(entry) && !own && locale !== 'en' && Boolean(english);
  const text = own ?? (locale !== 'en' ? english : undefined);

  const [images, lastLog] = await Promise.all([
    getPickerImages(),
    entry
      ? db.auditLog.findFirst({
          where: { entity: 'featured', entityId: String(entry.id) },
          orderBy: { createdAt: 'desc' },
        })
      : null,
  ]);

  const values: FeaturedValues = {
    id: entry ? String(entry.id) : '',
    slug: entry?.slug ?? '',
    slugLocked: Boolean(entry?.publishedAt),
    name: entry?.name ?? '',
    logoId: entry?.logoId ? String(entry.logoId) : '',
    imageId: entry?.imageId ? String(entry.imageId) : '',
    url: entry?.url ?? '',
    showOnHome: entry?.showOnHome ?? true,
    published: entry?.status === 'published',
    title: text?.title ?? '',
    summary: text?.summary ?? '',
    description: text?.description ?? '',
    metaTitle: text?.metaTitle ?? '',
  };

  const translated = Object.fromEntries(
    LOCALES.map((l) => [l, entry?.texts.some((t) => t.locale === l) ?? false]),
  ) as Record<Locale, boolean>;
  const lastEdited = lastLog
    ? { name: lastLog.userName, at: lastLog.createdAt.toISOString() }
    : null;

  return (
    <div className="max-w-full space-y-6">
      <div>
        <Link href="/featured" className="text-sm font-medium text-slate-500 hover:text-slate-800">
          ← As Featured
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">
          {entry ? entry.name : 'New publication'}
        </h1>
      </div>

      {copying && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          There is no {LOCALE_LABELS[locale]} text yet. The English text is filled in. Translate it
          on the Text tab, then press Save.
        </p>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <FeaturedForm
          key={`${entry?.id ?? 'new'}-${locale}`}
          locale={locale}
          languageSlot={
            entry ? (
              <LanguageSwitcher
                basePath={`/featured/${entry.id}`}
                current={locale}
                translated={translated}
              />
            ) : undefined
          }
          values={values}
          images={images}
          lastEdited={lastEdited}
        />
      </div>
    </div>
  );
}
