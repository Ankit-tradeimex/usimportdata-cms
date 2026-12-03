'use client';

/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { ImageIcon, X } from 'lucide-react';
import { formatBytes } from '@/lib/media';
import { mediaProblem, type MediaRules, type PickerImage } from '@/lib/media-rules';
import { useFormContext } from './Form';

type Props = {
  name: string;
  label: string;
  hint?: string;
  images: PickerImage[];
  defaultValue?: string; // the chosen image's id, or empty
  rules?: MediaRules;
  required?: boolean;
};

const checker = 'bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#fff_0%_50%)] bg-[length:16px_16px]';

export default function MediaField({
  name,
  label,
  hint,
  images,
  defaultValue,
  rules,
  required,
}: Props) {
  const { errors, markDirty } = useFormContext();
  const [value, setValue] = useState(defaultValue ?? '');
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [folder, setFolder] = useState('');

  const selected = images.find((i) => String(i.id) === value);
  const folders = [...new Set(images.map((i) => i.folder).filter(Boolean))] as string[];
  const visible = images.filter(
    (i) =>
      (!folder || i.folder === folder) &&
      (!query || `${i.fileName} ${i.altText ?? ''}`.toLowerCase().includes(query.toLowerCase())),
  );
  const error = errors[name];

  const choose = (id: number) => {
    setValue(String(id));
    markDirty();
    setOpen(false);
  };
  const remove = () => {
    setValue('');
    markDirty();
  };

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-brand-red"> *</span>}
      </p>

      <div
        className={`flex items-center gap-4 rounded-xl border bg-white p-3 ${error ? 'border-brand-red' : 'border-slate-200'}`}
      >
        <div
          className={`grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-lg ${checker}`}
        >
          {selected ? (
            <img
              src={selected.url}
              alt={selected.altText ?? ''}
              className="max-h-16 max-w-full object-contain"
            />
          ) : (
            <ImageIcon className="h-6 w-6 text-slate-300" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1 text-sm">
          {selected ? (
            <>
              <p className="truncate font-medium text-slate-800">{selected.fileName}</p>
              <p className="truncate text-xs text-slate-500">{selected.altText}</p>
            </>
          ) : value ? (
            <p className="text-slate-500">Image #{value}</p>
          ) : (
            <p className="text-slate-500">No image chosen</p>
          )}
        </div>

        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="h-9 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {value ? 'Change' : 'Choose image'}
          </button>
          {value && (
            <button
              type="button"
              onClick={remove}
              className="h-9 rounded-lg px-3 text-sm font-medium text-brand-red hover:bg-brand-red/10"
            >
              Remove
            </button>
          )}
        </div>
      </div>

      <input type="hidden" name={name} value={value} />

      {error ? (
        <p role="alert" className="mt-1.5 text-sm text-brand-red">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}

      {open &&
        createPortal(
          <dialog
            ref={(el) => {
              if (el && !el.open) el.showModal();
            }}
            onClose={() => setOpen(false)}
            onInput={(e) => e.stopPropagation()} // typing in the search box must not count as a form edit
            aria-label={`Choose an image for ${label}`}
            className="m-auto w-[min(56rem,calc(100vw-2rem))] rounded-2xl p-0 shadow-2xl backdrop:bg-slate-900/50"
          >
            <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4">
              <h2 className="mr-auto text-lg font-semibold text-slate-900">Choose an image</h2>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search…"
                aria-label="Search images"
                className="h-10 w-44 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand-red/50"
              />
              <select
                value={folder}
                onChange={(e) => setFolder(e.target.value)}
                aria-label="Folder"
                className="h-10 rounded-xl border border-slate-200 bg-white px-2 text-sm"
              >
                <option value="">All folders</option>
                {folders.map((f) => (
                  <option key={f} value={f}>
                    {f.replace(/-/g, ' ')}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label="Close"
                onClick={(e) => e.currentTarget.closest('dialog')?.close()}
                className="grid h-10 w-10 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {visible.length === 0 ? (
              <p className="p-10 text-center text-sm text-slate-500">
                No images found. Upload some in the Media page first.
              </p>
            ) : (
              <ul className="grid max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto p-4 sm:grid-cols-3 md:grid-cols-4">
                {visible.map((img) => {
                  const problem = mediaProblem(img, rules);
                  return (
                    <li key={img.id}>
                      <button
                        type="button"
                        disabled={Boolean(problem)}
                        onClick={() => choose(img.id)}
                        className={`w-full overflow-hidden rounded-xl border text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${
                          String(img.id) === value
                            ? 'border-brand-red ring-2 ring-brand-red/30'
                            : 'border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        <span className={`grid h-24 place-items-center ${checker}`}>
                          <img
                            src={img.url}
                            alt={img.altText ?? ''}
                            className="max-h-24 max-w-full object-contain"
                          />
                        </span>
                        <span className="block space-y-0.5 p-2">
                          <span className="block truncate text-xs font-semibold text-slate-800">
                            {img.fileName}
                          </span>
                          <span className="block text-[11px] tabular-nums text-slate-400">
                            {img.width && img.height ? `${img.width}×${img.height} · ` : ''}
                            {formatBytes(img.size)}
                          </span>
                          {problem && (
                            <span className="block text-[11px] font-medium text-brand-red">
                              {problem}
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </dialog>,
          document.body,
        )}
    </div>
  );
}
