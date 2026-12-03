'use client';

import Form from '@/components/forms/Form';
import ListField from '@/components/forms/ListFields';
import { SelectField, SwitchField, TextAreaField, TextField } from '@/components/forms/Fields';
import { SOCIAL_KEYS, SOCIAL_LABELS } from '@/lib/social';
import { saveGeneralAction } from './action';
import MediaField from '@/components/forms/MediaField';
import { LOGO_RULES, SHARE_IMAGE_RULES, type PickerImage } from '@/lib/media-rules';

type Social = { platform: string; url: string; active: boolean };
type Item = { value: string };

export type GeneralValues = {
  contactEmail: string;
  emails: Item[];
  phones: Item[];
  address: string;
  dashboardLoginUrl: string;
  dashboardSignupUrl: string;
  blogUrl: string;
  analyticsId: string;
  social: Social[];
  logoLightId: string;
  logoDarkId: string;
  defaultOgImageId: string;
};

const platformOptions = SOCIAL_KEYS.map((k) => ({ value: k, label: SOCIAL_LABELS[k] }));
const heading = 'text-sm font-semibold uppercase tracking-wide text-slate-500';

export default function GeneralForm({
  values,
  images,
}: {
  values: GeneralValues;
  images: PickerImage[];
}) {
  return (
    <Form action={saveGeneralAction} submitLabel="Save and publish" className="space-y-8">
      <section className="space-y-5">
        <h3 className={heading}>Branding</h3>
        <MediaField
          name="logoLightId"
          label="Logo (for light backgrounds)"
          hint="SVG, PNG, WebP or JPG, at least 320 px wide, up to 300 KB. It sits on a white tile, so don't use white or very light logos."
          images={images}
          rules={LOGO_RULES}
          defaultValue={values.logoLightId}
        />
        <MediaField
          name="logoDarkId"
          label="Logo (for dark backgrounds)"
          hint="SVG, PNG or WebP."
          images={images}
          rules={LOGO_RULES}
          defaultValue={values.logoDarkId}
        />
        <MediaField
          name="defaultOgImageId"
          label="Default share image"
          hint="Used when a page has no share image of its own. 1200 × 630 pixels. JPG, PNG or WebP."
          images={images}
          rules={SHARE_IMAGE_RULES}
          defaultValue={values.defaultOgImageId}
        />
      </section>
      <section className="space-y-5">
        <h3 className={heading}>Contact</h3>
        <TextField
          name="contactEmail"
          label="Contact form email"
          type="email"
          required
          hint="Contact form messages are sent here. Not shown to visitors."
          defaultValue={values.contactEmail}
        />

        <ListField<Item>
          name="emails"
          label="Public emails"
          hint="Shown on the contact page and footer. The first one is the main one."
          itemLabel="Email"
          addLabel="Add email"
          emptyItem={{ value: '' }}
          defaultValue={values.emails}
          max={5}
        >
          {({ field, item }) => (
            <TextField
              name={field('value')}
              label="Email"
              type="email"
              required
              defaultValue={item.value}
            />
          )}
        </ListField>

        <ListField<Item>
          name="phones"
          label="Phone numbers"
          hint="Include the country code. The first one is the main one."
          itemLabel="Number"
          addLabel="Add number"
          emptyItem={{ value: '' }}
          defaultValue={values.phones}
          max={5}
        >
          {({ field, item }) => (
            <TextField
              name={field('value')}
              label="Phone number"
              required
              placeholder="+91 93196 46667"
              defaultValue={item.value}
            />
          )}
        </ListField>

        <TextAreaField
          name="address"
          label="Address"
          rows={3}
          maxLength={500}
          hint="Shown in the Visit us card."
          defaultValue={values.address}
        />
      </section>

      <section className="space-y-4">
        <h3 className={heading}>Links</h3>
        <TextField
          name="dashboardLoginUrl"
          label="Dashboard login link"
          type="url"
          required
          defaultValue={values.dashboardLoginUrl}
        />
        <TextField
          name="dashboardSignupUrl"
          label="Dashboard signup link"
          type="url"
          required
          defaultValue={values.dashboardSignupUrl}
        />
        <TextField
          name="blogUrl"
          label="Blog link"
          type="url"
          hint="Leave empty to hide the blog link."
          defaultValue={values.blogUrl}
        />
      </section>

      <section className="space-y-4">
        <h3 className={heading}>Social links</h3>
        <ListField<Social>
          name="social"
          label="Social media"
          hint="Drag to change the order. Switch off to hide a link without deleting it."
          itemLabel="Link"
          addLabel="Add social link"
          emptyItem={{ platform: '', url: '', active: true }}
          defaultValue={values.social}
          max={10}
        >
          {({ field, item }) => (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField
                  name={field('platform')}
                  label="Platform"
                  required
                  placeholder="Choose..."
                  options={platformOptions}
                  defaultValue={item.platform}
                />
                <TextField
                  name={field('url')}
                  label="Link"
                  type="url"
                  required
                  placeholder="https://"
                  defaultValue={item.url}
                />
              </div>
              <SwitchField
                name={field('active')}
                label="Active"
                hint="Shown on the website when on."
                defaultChecked={item.active}
              />
            </>
          )}
        </ListField>
      </section>

      <section className="space-y-4">
        <h3 className={heading}>Analytics</h3>
        <TextField
          name="analyticsId"
          label="Analytics ID"
          maxLength={60}
          defaultValue={values.analyticsId}
        />
      </section>
    </Form>
  );
}
