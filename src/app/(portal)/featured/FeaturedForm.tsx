'use client';

import EditorForm from '@/components/forms/EditorForms';
import MediaField from '@/components/forms/MediaField';
import { SwitchField, TextAreaField, TextField } from '@/components/forms/Fields';
import type { Locale } from '@/lib/locale';
import { FEATURED_IMAGE_RULES, FEATURED_LOGO_RULES, type PickerImage } from '@/lib/media-rules';
import { saveFeaturedAction } from './action';

export type FeaturedValues = {
  id: string;
  slug: string;
  slugLocked: boolean;
  name: string;
  logoId: string;
  imageId: string;
  url: string;
  showOnHome: boolean;
  published: boolean;
  title: string;
  summary: string;
  description: string;
  metaTitle: string;
};

type Props = {
  locale: Locale;
  languageSlot?: React.ReactNode;
  values: FeaturedValues;
  images: PickerImage[];
  lastEdited: { name: string; at: string } | null;
};

export default function FeaturedForm({ locale, languageSlot, values, images, lastEdited }: Props) {
  return (
    <EditorForm
      direct
      submitLabel="Save"
      status="published"
      action={saveFeaturedAction}
      languageSlot={languageSlot}
      lastEdited={lastEdited}
      tabs={[
        {
          key: 'details',
          label: 'Details',
          names: ['slug', 'name', 'logoId', 'imageId', 'url'],
          content: (
            <>
              <input type="hidden" name="id" value={values.id} />
              <input type="hidden" name="locale" value={locale} />

              {values.slugLocked ? (
                <div>
                  <input type="hidden" name="slug" value={values.slug} />
                  <p className="text-sm font-medium text-slate-700">Slug</p>
                  <p className="mt-1.5 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                    {values.slug}{' '}
                    <span className="text-slate-400">
                      · locked, because this entry has been published
                    </span>
                  </p>
                </div>
              ) : (
                <TextField
                  name="slug"
                  label="Slug"
                  required
                  maxLength={80}
                  hint="Becomes the address /as-featured/<slug>. Lowercase letters, digits and hyphens. It locks after publishing."
                  defaultValue={values.slug}
                />
              )}

              <TextField
                name="name"
                label="Publication name"
                required
                maxLength={80}
                hint="Shown on cards and as the logo's alt text."
                defaultValue={values.name}
              />

              <MediaField
                name="logoId"
                label="Logo"
                hint="SVG, PNG, WebP or JPG, at least 320 px wide, up to 300 KB. It sits on a white tile, so don't use white or very light logos."
                images={images}
                rules={FEATURED_LOGO_RULES}
                defaultValue={values.logoId}
              />
              <MediaField
                name="imageId"
                label="Screenshot"
                hint="A screenshot of the page where USImportdata was featured (a tall full-page screenshot is fine). PNG, JPG or WebP, at least 1200 px wide, up to 3 MB. Add it last."
                images={images}
                rules={FEATURED_IMAGE_RULES}
                defaultValue={values.imageId}
              />

              <TextField
                name="url"
                label="Article link"
                type="url"
                placeholder="https://"
                hint="The original article. Empty hides the 'Read the Original Article' button."
                defaultValue={values.url}
              />

              <SwitchField
                name="showOnHome"
                label="Show on the home page"
                defaultChecked={values.showOnHome}
              />
              <SwitchField
                name="published"
                label="Published"
                hint="Off keeps it hidden on the website. A logo is needed to publish."
                defaultChecked={values.published}
              />
            </>
          ),
        },
        {
          key: 'text',
          label: 'Text',
          names: ['title', 'summary', 'description', 'metaTitle'],
          content: (
            <>
              <TextField
                name="title"
                label="Title"
                maxLength={120}
                hint="The heading of the detail page. Empty uses the publication name."
                defaultValue={values.title}
              />
              <TextAreaField
                name="summary"
                label="Summary"
                rows={3}
                maxLength={400}
                hint="Plain text, no formatting. Shown on the list card."
                defaultValue={values.summary}
              />
              <TextAreaField
                name="description"
                label="Description"
                rows={4}
                maxLength={700}
                hint="Plain text. The intro on the detail page. Empty uses the summary."
                defaultValue={values.description}
              />
              <TextField
                name="metaTitle"
                label="Meta title"
                maxLength={70}
                hint="The browser tab title. Empty uses '<name> Coverage'."
                defaultValue={values.metaTitle}
              />
            </>
          ),
        },
      ]}
    />
  );
}
