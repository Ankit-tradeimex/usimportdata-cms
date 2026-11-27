'use client';

/* eslint-disable @next/next/no-img-element */
import { useActionState, useState } from 'react';
import type { FormState } from '@/types/form';
import { formatBytes } from '@/lib/media';
import { deleteMediaAction, updateMediaAction } from './manage';

export type MediaItem = {
  id: number;
  url: string;
  fileName: string;
  altText: string | null;
  size: number;
  width: number | null;
  height: number | null;
  folder: string | null;
};

type Props = { item: MediaItem; folders: { value: string; label: string }[]; usedIn: string[] };

export default function MediaCard({ item, folders, usedIn }: Props) {
  const [editing, setEditing] = useState(false);
  const [updateState, update, updating] = useActionState(updateMediaAction, {} as FormState);
  const [deleteState, remove, deleting] = useActionState(deleteMediaAction, {} as FormState);

  const error = deleteState.ok === false ? deleteState.message : undefined;

  return (
    <li className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="grid h-36 place-items-center bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#fff_0%_50%)] bg-[length:16px_16px]">
        <img
          src={item.url}
          alt={item.altText ?? ''}
          className="max-h-36 max-w-full object-contain"
        />
      </div>

      <div className="space-y-1 p-3">
        <p className="truncate text-sm font-semibold text-slate-800" title={item.fileName}>
          {item.fileName}
        </p>
        <p className="line-clamp-2 text-xs text-slate-500">{item.altText}</p>
        <p className="text-xs tabular-nums text-slate-400">
          {item.width && item.height ? `${item.width}×${item.height} · ` : ''}
          {formatBytes(item.size)}
        </p>
        {usedIn.length > 0 && (
          <p className="text-xs font-medium text-emerald-700">Used in: {usedIn.join(', ')}</p>
        )}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {editing ? 'Close' : 'Edit'}
          </button>
          <form
            action={remove}
            onSubmit={(e) => {
              if (!window.confirm(`Move "${item.fileName}" to the Trash?`)) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={item.id} />
            <button
              disabled={deleting}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-brand-red hover:bg-brand-red/10 disabled:opacity-60"
            >
              Delete
            </button>
          </form>
        </div>
        {error && (
          <p role="alert" className="text-xs text-brand-red">
            {error}
          </p>
        )}

        {editing && (
          <form action={update} className="space-y-2 border-t border-slate-100 pt-3">
            <input type="hidden" name="id" value={item.id} />
            <label className="block text-xs font-medium text-slate-600">
              Alt text
              <input
                name="altText"
                defaultValue={item.altText ?? ''}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-sm outline-none focus:border-brand-red/50"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600">
              Folder
              <select
                name="folder"
                defaultValue={item.folder ?? 'general'}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm"
              >
                {folders.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>
            {updateState.message && !updating && (
              <p
                role={updateState.ok ? 'status' : 'alert'}
                className={`text-xs ${updateState.ok ? 'text-emerald-600' : 'text-brand-red'}`}
              >
                {updateState.ok
                  ? updateState.message
                  : (updateState.fieldErrors?.altText ?? updateState.message)}
              </p>
            )}
            <button
              disabled={updating}
              className="h-9 rounded-lg bg-brand-navy px-3 text-xs font-semibold text-white disabled:opacity-60"
            >
              {updating ? 'Saving…' : 'Save'}
            </button>
          </form>
        )}
      </div>
    </li>
  );
}
