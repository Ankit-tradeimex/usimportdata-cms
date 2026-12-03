import LanguageSwitcher from '@/components/forms/LanguageSwitcher';
import { db } from '@/lib/db';
import { LOCALES, LOCALE_LABELS, parseLocale, type Locale } from '@/lib/locale';
import type { SocialLink } from '@/lib/social';
import GeneralForm from './GeneralForm';
import TextsForm, { type TextValues } from './TextsForm';
import { getPickerImages } from '@/lib/media-picker';

const EMPTY: TextValues = {
  siteName: '',
  defaultMetaTitle: '',
  defaultMetaDescription: '',
  footerText: '',
  copyrightText: '',
};

type TextRow = {
  siteName: string;
  defaultMetaTitle: string;
  defaultMetaDescription: string;
  footerText: string | null;
  copyrightText: string | null;
};
const live = (r: TextRow): TextValues => ({
  siteName: r.siteName,
  defaultMetaTitle: r.defaultMetaTitle,
  defaultMetaDescription: r.defaultMetaDescription,
  footerText: r.footerText ?? '',
  copyrightText: r.copyrightText ?? '',
});
const toItems = (v: unknown) => (Array.isArray(v) ? v : []).map((x) => ({ value: String(x) }));
export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const locale = parseLocale((await searchParams).lang);

  const [setting, rows, lastLog, images] = await Promise.all([
    db.setting.findUnique({ where: { id: 1 } }),
    db.settingText.findMany(),
    db.auditLog.findFirst({
      where: { entity: 'setting_text', entityId: locale },
      orderBy: { createdAt: 'desc' },
    }),
    getPickerImages(),
  ]);

  if (!setting)
    return (
      <p className="text-sm text-slate-600">
        The settings row is missing. Run <code>npm run db:seed</code>.
      </p>
    );

  const row = rows.find((r) => r.locale === locale);
  const english = rows.find((r) => r.locale === 'en');

  // what the form starts with: the draft if there is one, else the live text, else English as a starting point
  const values: TextValues = row
    ? { ...live(row), ...(row.draft as Partial<TextValues> | null) }
    : english
      ? live(english)
      : EMPTY;

  const lastEdited =
    row?.draft && row.draftUpdatedAt
      ? { name: row.draftUserName ?? 'Unknown', at: row.draftUpdatedAt.toISOString() }
      : lastLog
        ? { name: lastLog.userName, at: lastLog.createdAt.toISOString() }
        : null;

  const translated = Object.fromEntries(
    LOCALES.map((l) => [l, rows.some((r) => r.locale === l)]),
  ) as Record<Locale, boolean>;

  const social = ((setting.social as SocialLink[] | null) ?? [])
    .slice()
    .sort((a, b) => a.order - b.order)
    .map(({ platform, url, active }) => ({ platform, url, active }));

  return (
    <div className="w-full space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Site Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Site-wide texts, contact details, links and social media.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-1 text-lg font-semibold text-slate-900">Texts by language</h2>
        <p className="mb-5 text-sm text-slate-500">
          Each language has its own draft and its own Publish.
        </p>

        {!row && (
          <p className="mb-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
            There is no {LOCALE_LABELS[locale]} version yet. The fields are filled from English.
            Translate them, then press Save draft.
          </p>
        )}

        <TextsForm
          key={locale}
          locale={locale}
          languageSlot={
            <LanguageSwitcher basePath="/settings" current={locale} translated={translated} />
          }
          values={values}
          status={row?.status ?? 'draft'}
          hasDraft={Boolean(row?.draft)}
          lastEdited={lastEdited}
        />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-1 text-lg font-semibold text-slate-900">General (all languages)</h2>
        <p className="mb-5 text-sm text-slate-500">
          These are the same in every language. Saving puts them live right away.
        </p>

        <GeneralForm
          images={images}
          values={{
            logoLightId: setting.logoLightId ? String(setting.logoLightId) : '',
            logoDarkId: setting.logoDarkId ? String(setting.logoDarkId) : '',
            defaultOgImageId: setting.defaultOgImageId ? String(setting.defaultOgImageId) : '',
            contactEmail: setting.contactEmail,
            emails: toItems(setting.emails),
            phones: toItems(setting.phones),
            address: setting.address ?? '',
            dashboardLoginUrl: setting.dashboardLoginUrl,
            dashboardSignupUrl: setting.dashboardSignupUrl,
            blogUrl: setting.blogUrl ?? '',
            analyticsId: setting.analyticsId ?? '',
            social,
          }}
        />
      </section>
    </div>
  );
}
