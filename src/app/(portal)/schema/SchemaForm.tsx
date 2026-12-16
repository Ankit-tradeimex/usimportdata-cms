'use client';

import EditorForm from '@/components/forms/EditorForms';
import ListField from '@/components/forms/ListFields';
import { useFormContext } from '@/components/forms/Form';
import { SelectField, SwitchField, TextAreaField, TextField } from '@/components/forms/Fields';
import { saveSchemasAction } from './action';

export type SchemaItem = {
  id: string;
  name: string;
  code: string;
  scope: 'all' | 'only' | 'except';
  pages: string[]; // the paths of the ticked pages
  active: boolean;
};
export type PageChoice = { path: string; label: string };

const empty: SchemaItem = { id: '', name: '', code: '', scope: 'all', pages: [], active: true };

const SCOPES = [
  { value: 'all', label: 'All pages' },
  { value: 'only', label: 'Only the pages I tick below' },
  { value: 'except', label: 'All pages except the ones I tick below' },
];

// the ticked pages are sent as repeated fields with the same name
function PageChecks({
  name,
  choices,
  defaultValue,
}: {
  name: string;
  choices: PageChoice[];
  defaultValue: string[];
}) {
  const { errors } = useFormContext();
  const error = errors[name];
  return (
    <fieldset>
      <legend className="text-sm font-medium text-slate-700">Pages</legend>
      <p className="mb-2 text-xs text-slate-500">
        Used only when the choice above is "Only" or "All except". It is ignored for "All pages".
      </p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {choices.map((c) => (
          <label
            key={c.path}
            className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <input
              type="checkbox"
              name={name}
              value={c.path}
              defaultChecked={defaultValue.includes(c.path)}
              className="h-4 w-4 accent-[#0A3161]"
            />
            <span>
              {c.label} <span className="text-xs text-slate-400">{c.path}</span>
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-brand-red">
          {error}
        </p>
      )}
    </fieldset>
  );
}

type Props = {
  values: SchemaItem[];
  choices: PageChoice[];
  lastEdited: { name: string; at: string } | null;
};

export default function SchemaForm({ values, choices, lastEdited }: Props) {
  return (
    <EditorForm
      direct
      status="published"
      action={saveSchemasAction}
      lastEdited={lastEdited}
      tabs={[
        {
          key: 'schemas',
          label: `Schemas (${values.length})`,
          names: ['schemas'],
          content: (
            <ListField<SchemaItem>
              name="schemas"
              label="Schema markup (JSON-LD)"
              hint="Each schema is added to the head of the pages you choose. Do not paste a FAQPage schema: the FAQ sections already make their own."
              itemLabel="Schema"
              addLabel="Add schema"
              emptyItem={empty}
              defaultValue={values}
              max={20}
            >
              {({ field, item }) => (
                <>
                  <input type="hidden" name={field('id')} value={item.id} />
                  <TextField
                    name={field('name')}
                    label="Name"
                    required
                    maxLength={120}
                    hint="Only for you, for example Organization or Contact page."
                    defaultValue={item.name}
                  />
                  <TextAreaField
                    name={field('code')}
                    label="JSON-LD code"
                    required
                    rows={12}
                    maxLength={20000}
                    hint='Paste the code. It must contain "@context": "https://schema.org" and a "@type". A script tag around it is removed for you.'
                    defaultValue={item.code}
                  />
                  <SelectField
                    name={field('scope')}
                    label="Where it shows"
                    options={SCOPES}
                    defaultValue={item.scope}
                  />
                  <PageChecks name={field('pages')} choices={choices} defaultValue={item.pages} />
                  <SwitchField
                    name={field('active')}
                    label="Active"
                    hint="Off keeps it saved but hides it on the website."
                    defaultChecked={item.active}
                  />
                </>
              )}
            </ListField>
          ),
        },
      ]}
    />
  );
}
