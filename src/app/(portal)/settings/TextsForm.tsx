'use client';

import EditorForm from '@/components/forms/EditorForms';
import { TextAreaField, TextField } from '@/components/forms/Fields';
import type { Locale } from '@/lib/locale';
import { saveTextsAction } from './action';

export type TextValues = {
  siteName: string;
  defaultMetaTitle: string;
  defaultMetaDescription: string;
  footerText: string;
  copyrightText: string;
};

type Props = {
  locale: Locale;
  languageSlot: React.ReactNode;
  values: TextValues;
  status: 'draft' | 'published';
  hasDraft: boolean;
  lastEdited: { name: string; at: string } | null;
};

export default function TextsForm({
  locale,
  languageSlot,
  values,
  status,
  hasDraft,
  lastEdited,
}: Props) {
  return (
    <EditorForm
      action={saveTextsAction}
      languageSlot={languageSlot}
      status={status}
      hasDraft={hasDraft}
      lastEdited={lastEdited}
      tabs={[
        {
          key: 'site',
          label: 'Site name & SEO',
          names: ['siteName', 'defaultMetaTitle', 'defaultMetaDescription'],
          content: (
            <>
              <input type="hidden" name="locale" value={locale} />
              <TextField
                name="siteName"
                label="Site name"
                required
                maxLength={120}
                defaultValue={values.siteName}
              />
              <TextField
                name="defaultMetaTitle"
                label="Default meta title"
                required
                maxLength={70}
                hint="Used when a page has no title of its own. About 60 to 70 characters is best."
                defaultValue={values.defaultMetaTitle}
              />
              <TextAreaField
                name="defaultMetaDescription"
                label="Default meta description"
                required
                maxLength={160}
                rows={3}
                hint="About 150 to 160 characters is best."
                defaultValue={values.defaultMetaDescription}
              />
            </>
          ),
        },
        {
          key: 'footer',
          label: 'Footer',
          names: ['footerText', 'copyrightText'],
          content: (
            <>
              <TextAreaField
                name="footerText"
                label="Footer text"
                maxLength={2000}
                rows={4}
                defaultValue={values.footerText}
              />
              <TextField
                name="copyrightText"
                label="Copyright text"
                maxLength={255}
                defaultValue={values.copyrightText}
              />
            </>
          ),
        },
      ]}
    />
  );
}
