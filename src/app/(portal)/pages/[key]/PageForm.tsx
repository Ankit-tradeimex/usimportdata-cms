'use client';

import EditorForm from '@/components/forms/EditorForms';
import type { Locale } from '@/lib/locale';
import type { PickerImage } from '@/lib/media-rules';
import type { PageDef } from '@/lib/page-definitions';
import { savePageAction } from './action';
import SectionFields from './SectionFields';

type Props = {
  def: PageDef;
  locale: Locale;
  values: Record<string, Record<string, unknown>>; // by section key
  images: PickerImage[];
  status: 'draft' | 'published';
  hasDraft: boolean;
  lastEdited: { name: string; at: string } | null;
  languageSlot?: React.ReactNode;
};

export default function PageForm({
  def,
  locale,
  values,
  images,
  status,
  hasDraft,
  lastEdited,
  languageSlot,
}: Props) {
  return (
    <EditorForm
      action={savePageAction}
      status={status}
      hasDraft={hasDraft}
      lastEdited={lastEdited}
      languageSlot={languageSlot}
      tabs={def.sections.map((s, i) => ({
        key: s.key,
        label: s.label,
        names: [s.key],
        content: (
          <>
            {i === 0 && (
              <>
                <input type="hidden" name="pageKey" value={def.key} />
                <input type="hidden" name="locale" value={locale} />
              </>
            )}
            {s.description && (
              <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                {s.description}
              </p>
            )}
            <SectionFields
              fields={s.fields}
              prefix={s.key}
              values={values[s.key] ?? {}}
              images={images}
            />
          </>
        ),
      }))}
    />
  );
}
