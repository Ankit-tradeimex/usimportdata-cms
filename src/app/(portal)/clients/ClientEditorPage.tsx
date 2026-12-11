import Link from 'next/link';
import { notFound } from 'next/navigation';
import LanguageSwitcher from '@/components/forms/LanguageSwitcher';
import { db } from '@/lib/db';
import { LOCALES, LOCALE_LABELS, parseLocale, type Locale } from '@/lib/locale';
import { getPickerImages } from '@/lib/media-picker';
import ClientForm, { type ClientValues } from './ClientForm';

export default async function ClientEditorPage({ id, lang }: { id?: number; lang?: string }) {
  const locale = parseLocale(lang);

  const client = id
    ? await db.client.findFirst({ where: { id, deletedAt: null }, include: { texts: true } })
    : null;
  if (id && !client) notFound();

  const own = client?.texts.find((t) => t.locale === locale);
  const english = client?.texts.find((t) => t.locale === 'en');
  const copying = Boolean(client) && !own && locale !== 'en' && Boolean(english);
  const text = own ?? (locale !== 'en' ? english : undefined);

  const [images, lastLog] = await Promise.all([
    getPickerImages(),
    client
      ? db.auditLog.findFirst({
          where: { entity: 'client', entityId: String(client.id) },
          orderBy: { createdAt: 'desc' },
        })
      : null,
  ]);

  const values: ClientValues = {
    id: client ? String(client.id) : '',
    name: client?.name ?? '',
    logoId: client?.logoId ? String(client.logoId) : '',
    website: client?.website ?? '',
    personName: client?.personName ?? '',
    showOnHome: client?.showOnHome ?? true,
    showAsTestimonial: client?.showAsTestimonial ?? false,
    rating: client?.rating ? String(client.rating) : '',
    published: client?.status === 'published',
    quote: text?.quote ?? '',
    personRole: text?.personRole ?? '',
  };

  const translated = Object.fromEntries(
    LOCALES.map((l) => [l, client?.texts.some((t) => t.locale === l) ?? false]),
  ) as Record<Locale, boolean>;
  const lastEdited = lastLog
    ? { name: lastLog.userName, at: lastLog.createdAt.toISOString() }
    : null;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <Link href="/clients" className="text-sm font-medium text-slate-500 hover:text-slate-800">
          ← Happy Clients
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">
          {client ? client.name : 'New client'}
        </h1>
      </div>

      {copying && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          There is no {LOCALE_LABELS[locale]} text yet. The English text is filled in. Translate it
          on the Text tab, then press Save.
        </p>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <ClientForm
          key={`${client?.id ?? 'new'}-${locale}`}
          locale={locale}
          languageSlot={
            client ? (
              <LanguageSwitcher
                basePath={`/clients/${client.id}`}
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
