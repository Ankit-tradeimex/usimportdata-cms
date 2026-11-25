import LanguageSwitcher from '@/components/forms/LanguageSwitcher';
import { parseLocale } from '@/lib/locale';
import PlaygroundForm from './PlaygroundForm';

export default async function Playground({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const locale = parseLocale((await searchParams).lang);
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold text-slate-900">Form playground</h1>
      <p className="mt-1 text-sm text-slate-500">
        A temporary page to test the editor. Delete it at the end of the foundation steps.
      </p>
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        {/* key makes the form start fresh when the language changes */}
        <PlaygroundForm
          key={locale}
          locale={locale}
          languageSlot={
            <LanguageSwitcher
              basePath="/playground"
              current={locale}
              translated={{ en: true, es: true, pt: false }}
            />
          }
        />
      </div>
    </div>
  );
}
