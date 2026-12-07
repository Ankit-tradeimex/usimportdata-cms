'use client';

import { SelectField, TextAreaField, TextField } from '@/components/forms/Fields';
import ListField from '@/components/forms/ListFields';
import MediaField from '@/components/forms/MediaField';
import RichTextField from '@/components/forms/RichTextField';
import { PAGE_IMAGE_RULES, type PickerImage } from '@/lib/media-rules';
import type { FieldDef } from '@/lib/page-definitions';

type Values = Record<string, unknown>;

const str = (v: unknown) => (v == null ? '' : String(v));

type FieldProps = { f: FieldDef; path: string; value: unknown; images: PickerImage[] };

// draws one field of the definition. `path` is the form name, e.g. "hero.words.0.text"
function Field({ f, path, value, images }: FieldProps) {
  switch (f.type) {
    case 'text':
    case 'link':
    case 'number':
      return (
        <TextField
          name={path}
          label={f.label}
          hint={f.hint}
          required={f.required}
          maxLength={f.max}
          defaultValue={str(value)}
        />
      );

    case 'textarea':
      return (
        <TextAreaField
          name={path}
          label={f.label}
          hint={f.hint}
          required={f.required}
          maxLength={f.max}
          rows={f.rows}
          defaultValue={str(value)}
        />
      );

    case 'richtext':
      return (
        <RichTextField
          name={path}
          label={f.label}
          hint={f.hint}
          required={f.required}
          defaultValue={str(value)}
        />
      );

    case 'select':
      return (
        <SelectField
          name={path}
          label={f.label}
          hint={f.hint}
          options={f.options}
          defaultValue={str(value)}
        />
      );

    case 'image':
      return (
        <MediaField
          name={path}
          label={f.label}
          hint={f.hint}
          images={images}
          rules={PAGE_IMAGE_RULES}
          defaultValue={str(value)}
        />
      );

    case 'list': {
      const rows = (Array.isArray(value) ? value : []) as Values[];

      // fixed list: the text is editable, but rows cannot be added, removed or moved
      if (f.fixed) {
        return (
          <div>
            <p className="text-sm font-medium text-slate-700">{f.label}</p>
            {f.hint && <p className="text-xs text-slate-500">{f.hint}</p>}
            <ul className="mt-2 space-y-3">
              {rows.map((row, i) => (
                <li key={i} className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <p className="border-b border-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
                    {f.itemLabel} {i + 1}
                  </p>
                  <div className="space-y-4 p-4">
                    {f.fields.map((sub) => (
                      <Field
                        key={sub.name}
                        f={sub}
                        path={`${path}.${i}.${sub.name}`}
                        value={row[sub.name]}
                        images={images}
                      />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      }

      const emptyItem: Values = Object.fromEntries(
        f.fields.map((sub) => [sub.name, sub.type === 'select' ? sub.options[0].value : '']),
      );
      return (
        <ListField<Values>
          name={path}
          label={f.label}
          hint={f.hint}
          itemLabel={f.itemLabel}
          max={f.max}
          defaultValue={rows}
          emptyItem={emptyItem}
        >
          {(row) => (
            <>
              {f.fields.map((sub) => (
                <Field
                  key={sub.name}
                  f={sub}
                  path={row.field(sub.name)}
                  value={row.item[sub.name]}
                  images={images}
                />
              ))}
            </>
          )}
        </ListField>
      );
    }
  }
}

export default function SectionFields({
  fields,
  prefix,
  values,
  images,
}: {
  fields: FieldDef[];
  prefix: string;
  values: Values;
  images: PickerImage[];
}) {
  return (
    <>
      {fields.map((f) => (
        <Field
          key={f.name}
          f={f}
          path={`${prefix}.${f.name}`}
          value={values[f.name]}
          images={images}
        />
      ))}
    </>
  );
}
