'use client';

import EditorForm from '@/components/forms/EditorForms';
import MediaField from '@/components/forms/MediaField';
import { SelectField, SwitchField, TextAreaField, TextField } from '@/components/forms/Fields';
import type { Locale } from '@/lib/locale';
import { CLIENT_LOGO_RULES, type PickerImage } from '@/lib/media-rules';
import { saveClientAction } from './action';

export type ClientValues = {
  id: string;
  name: string;
  logoId: string;
  website: string;
  personName: string;
  showOnHome: boolean;
  showAsTestimonial: boolean;
  rating: string;
  published: boolean;
  quote: string;
  personRole: string;
};

type Props = {
  locale: Locale;
  languageSlot?: React.ReactNode;
  values: ClientValues;
  images: PickerImage[];
  lastEdited: { name: string; at: string } | null;
};

export default function ClientForm({ locale, languageSlot, values, images, lastEdited }: Props) {
  return (
    <EditorForm
      direct
      submitLabel="Save"
      status="published"
      action={saveClientAction}
      languageSlot={languageSlot}
      lastEdited={lastEdited}
      tabs={[
        {
          key: 'details',
          label: 'Details',
          names: ['name', 'logoId', 'website', 'personName', 'rating'],
          content: (
            <>
              <input type="hidden" name="id" value={values.id} />
              <input type="hidden" name="locale" value={locale} />

              <TextField
                name="name"
                label="Company name"
                required
                maxLength={80}
                hint="Shown with the logo and used as its alt text."
                defaultValue={values.name}
              />
              <MediaField
                name="logoId"
                label="Logo"
                hint="SVG, PNG, WebP or JPG, at least 320 px wide, up to 300 KB. Shown on a white tile, so don't use white or very light logos."
                images={images}
                rules={CLIENT_LOGO_RULES}
                defaultValue={values.logoId}
              />
              <TextField
                name="website"
                label="Website"
                type="url"
                placeholder="https://"
                defaultValue={values.website}
              />
              <TextField
                name="personName"
                label="Person's name"
                maxLength={120}
                hint="Who gave the comment. Optional."
                defaultValue={values.personName}
              />
              <SelectField
                name="rating"
                label="Rating"
                hint="Stars shown on the testimonial. Choose one only if the customer gave this rating."
                placeholder="No stars"
                options={[1, 2, 3, 4, 5].map((n) => ({
                  value: String(n),
                  label: n === 1 ? '1 star' : `${n} stars`,
                }))}
                defaultValue={values.rating}
              />

              <SwitchField
                name="showOnHome"
                label="Show on the home page"
                defaultChecked={values.showOnHome}
              />
              <SwitchField
                name="showAsTestimonial"
                label="Show as a testimonial"
                hint="Shows the comment, name and role in the Testimonials section. The comment (Text tab) is needed."
                defaultChecked={values.showAsTestimonial}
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
          names: ['quote', 'personRole'],
          content: (
            <>
              <TextAreaField
                name="quote"
                label="Comment"
                rows={4}
                maxLength={300}
                hint="A short customer comment, in plain text. Optional."
                defaultValue={values.quote}
              />
              <TextField
                name="personRole"
                label="Person's role"
                maxLength={120}
                hint="For example: Head of Sourcing. Optional."
                defaultValue={values.personRole}
              />
            </>
          ),
        },
      ]}
    />
  );
}
