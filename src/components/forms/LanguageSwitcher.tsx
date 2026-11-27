import Link from 'next/link';
import { LOCALES, LOCALE_LABELS, type Locale } from '@/lib/locale';

type Props = {
  basePath: string; // the page's own address, e.g. "/pages/home"
  current: Locale;
  translated: Record<Locale, boolean>; // is there a saved version in this language?
};

// each language is a link (?lang=es). The page reads it and loads that language's content.
export default function LanguageSwitcher({ basePath, current, translated }: Props) {
  return (
    <nav aria-label="Language" className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
      {LOCALES.map((l) => (
        <Link
          key={l}
          href={`${basePath}${basePath.includes('?') ? '&' : '?'}lang=${l}`}
          aria-current={l === current ? 'true' : undefined}
          title={LOCALE_LABELS[l]}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold uppercase transition ${
            l === current
              ? 'bg-white text-brand-navy shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          {l}
          {!translated[l] && (
            <span
              className="h-1.5 w-1.5 rounded-full bg-amber-400"
              title="Not translated yet"
              aria-label="Not translated yet"
            />
          )}
        </Link>
      ))}
    </nav>
  );
}
