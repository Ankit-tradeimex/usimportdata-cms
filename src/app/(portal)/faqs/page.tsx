import LanguageSwitcher from '@/components/forms/LanguageSwitcher';
import { db } from '@/lib/db';
import { FAQ_GROUPS, type FaqKey, type FaqValues } from '@/lib/faq';
import { LOCALES, LOCALE_LABELS, parseLocale, type Locale } from '@/lib/locale';
import FaqForm from './FaqForm';

export default async function FaqsPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const locale = parseLocale((await searchParams).lang);
  const order = [{ group: 'asc' as const }, { order: 'asc' as const }];

  const [own, present, lastLog] = await Promise.all([
    db.faq.findMany({ where: { locale, deletedAt: null }, orderBy: order }),
    db.faq.groupBy({ by: ['locale'], where: { deletedAt: null } }),
    db.auditLog.findFirst({
      where: { entity: 'faqs', entityId: locale },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  // a language with no FAQs yet starts from English (as new questions, so no ids)
  const copying = own.length === 0 && locale !== 'en';
  const rows = copying
    ? await db.faq.findMany({ where: { locale: 'en', deletedAt: null }, orderBy: order })
    : own;

  const values = Object.fromEntries(FAQ_GROUPS.map((g) => [g.key, []])) as unknown as FaqValues;
  for (const r of rows) {
    if (r.group in values) {
      values[r.group as FaqKey].push({
        id: copying ? '' : String(r.id),
        question: r.question,
        answer: r.answer,
        published: r.status === 'published',
      });
    }
  }

  const translated = Object.fromEntries(
    LOCALES.map((l) => [l, present.some((p) => p.locale === l)]),
  ) as Record<Locale, boolean>;
  const lastEdited = lastLog
    ? { name: lastLog.userName, at: lastLog.createdAt.toISOString() }
    : null;

  return (
    <div className="max-w-full space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">FAQs</h1>
        <p className="mt-1 text-sm text-slate-500">
          Questions and answers for each page, in every language.
        </p>
      </div>

      {copying && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          There are no {LOCALE_LABELS[locale]} FAQs yet. The English ones are copied here. Translate
          them, then press Save and publish.
        </p>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <FaqForm
          key={locale}
          locale={locale}
          languageSlot={
            <LanguageSwitcher basePath="/faqs" current={locale} translated={translated} />
          }
          values={values}
          lastEdited={lastEdited}
        />
      </div>
    </div>
  );
}
