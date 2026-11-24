'use client';

import EditorForm from '@/components/forms/EditorForms';
import ListField from '@/components/forms/ListFields';
import { TextField } from '@/components/forms/Fields';
import { demoAction } from './actions';
import RichTextField from '@/components/forms/RichTextField';

type Partner = { country: string; share: string };

export default function PlaygroundForm() {
  return (
    <EditorForm
      action={demoAction}
      status="draft"
      lastEdited={{ name: 'Ankit', at: new Date().toISOString() }}
      tabs={[
        {
          key: 'hero',
          label: 'Hero',
          names: ['heading', 'subheading'],
          content: (
            <>
              <TextField
                name="heading"
                label="Heading"
                required
                maxLength={120}
                defaultValue="Top 10 US Import Partners"
              />
              <TextField name="subheading" label="Subheading" maxLength={200} />
            </>
          ),
        },
        {
          key: 'partners',
          label: 'Partners',
          names: ['partners'],
          content: (
            <ListField<Partner>
              name="partners"
              label="Top partners"
              itemLabel="Partner"
              emptyItem={{ country: '', share: '' }}
              max={10}
              defaultValue={[{ country: 'Mexico', share: '15.4' }]}
            >
              {({ field, item }) => (
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    name={field('country')}
                    label="Country"
                    required
                    defaultValue={item.country}
                  />
                  <TextField
                    name={field('share')}
                    label="Share (%)"
                    type="number"
                    required
                    defaultValue={item.share}
                  />
                </div>
              )}
            </ListField>
          ),
        },
        {
          key: 'content',
          label: 'Content',
          names: ['body'],
          content: (
            <RichTextField
              name="body"
              label="Body"
              hint="Terms, About text and similar long content."
              defaultValue="<h2>Sample</h2><p>Hello <strong>world</strong>.</p>"
            />
          ),
        },
      ]}
    />
  );
}
