'use client';

import Form, { useFormContext } from '@/components/forms/Form';
import { SelectField, TextField } from '@/components/forms/Fields';
import { inputClass } from '@/components/forms/styles';
import { uploadMediaAction } from './action';

function FileInput() {
  const { errors } = useFormContext();
  const error = errors.file;
  return (
    <div>
      <label htmlFor="file" className="mb-1.5 block text-sm font-medium text-slate-700">
        Image <span className="text-brand-red">*</span>
      </label>
      <input
        id="file"
        name="file"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/svg+xml"
        aria-invalid={!!error}
        className={`${inputClass} py-3 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium`}
      />
      {error ? (
        <p role="alert" className="mt-1.5 text-sm text-brand-red">
          {error}
        </p>
      ) : (
        <p className="mt-1.5 text-xs text-slate-500">JPG, PNG, WebP or SVG, up to 5 MB.</p>
      )}
    </div>
  );
}

export default function UploadForm({ folders }: { folders: { value: string; label: string }[] }) {
  return (
    <Form action={uploadMediaAction} submitLabel="Upload">
      <FileInput />
      <TextField
        name="altText"
        label="Alt text"
        required
        maxLength={255}
        hint="Describe the image for people who can't see it. Search engines use it too."
      />
      <SelectField name="folder" label="Folder" defaultValue="general" options={folders} />
    </Form>
  );
}
