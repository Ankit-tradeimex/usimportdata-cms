'use client';

import EditorForm from '@/components/forms/EditorForms';
import MediaField from '@/components/forms/MediaField';
import { SHARE_IMAGE_RULES, type PickerImage } from '@/lib/media-rules';
import { SwitchField, TextAreaField, TextField } from '@/components/forms/Fields';
import type { Locale } from '@/lib/locale';
import { saveSeoAction } from './action';

export type SeoValues = {
  title: string;
  description: string;
  keywords: string;
  canonical: string;
  noindex: boolean;
  ogImageId: string;
  ogTitle: string;
  ogDescription: string;
};

type Props = {
  locale: Locale;
  pageKey: string;
  languageSlot: React.ReactNode;
  values: SeoValues;
  images: PickerImage[];
  status: 'draft' | 'published';
  hasDraft: boolean;
  lastEdited: { name: string; at: string } | null;
};

export default function SeoForm({
  locale,
  pageKey,
  languageSlot,
  values,
  images,
  status,
  hasDraft,
  lastEdited,
}: Props) {
  return (
    <EditorForm
      action={saveSeoAction}
      languageSlot={languageSlot}
      status={status}
      hasDraft={hasDraft}
      lastEdited={lastEdited}
      tabs={[
        {
          key: 'search',
          label: 'Search results',
          names: ['title', 'description', 'keywords', 'canonical', 'noindex'],
          content: (
            <>
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="pageKey" value={pageKey} />
              <TextField
                name="title"
                label="Meta title"
                required
                maxLength={60}
                hint="The blue link in Google. About 50 to 60 characters is best."
                defaultValue={values.title}
              />
              <TextAreaField
                name="description"
                label="Meta description"
                required
                rows={3}
                maxLength={160}
                hint="The text under the link. About 150 to 160 characters is best."
                defaultValue={values.description}
              />
              <TextAreaField
                name="keywords"
                label="Meta keywords"
                rows={2}
                maxLength={500}
                hint="Optional. Separate the keywords with commas, for example: us import data, hs code, bill of lading."
                defaultValue={values.keywords}
              />
              <TextField
                name="canonical"
                label="Canonical address"
                type="url"
                placeholder="https://…"
                hint="Leave empty in most cases. Only set it when this page is a copy of another page's content."
                defaultValue={values.canonical}
              />
              <SwitchField
                name="noindex"
                label="Hide from search engines"
                hint="On adds noindex. Google stops showing this page in results."
                defaultChecked={values.noindex}
              />
            </>
          ),
        },
        {
          key: 'social',
          label: 'Social sharing',
          names: ['ogTitle', 'ogDescription', 'ogImageId'],
          content: (
            <>
              <TextField
                name="ogTitle"
                label="Share title"
                maxLength={95}
                hint="Shown when the page is shared on LinkedIn, WhatsApp, Facebook or X. Empty uses the meta title."
                defaultValue={values.ogTitle}
              />
              <TextAreaField
                name="ogDescription"
                label="Share description"
                rows={3}
                maxLength={200}
                hint="Empty uses the meta description."
                defaultValue={values.ogDescription}
              />
              <MediaField
                name="ogImageId"
                label="Share image"
                hint="Shown when the page is shared. 1200 × 630 pixels works best. JPG, PNG or WebP."
                images={images}
                rules={SHARE_IMAGE_RULES}
                defaultValue={values.ogImageId}
              />
            </>
          ),
        },
      ]}
    />
  );
}
