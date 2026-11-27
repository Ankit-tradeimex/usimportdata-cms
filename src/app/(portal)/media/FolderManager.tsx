'use client';

import { useActionState } from 'react';
import { Trash2 } from 'lucide-react';
import type { FormState } from '@/types/form';
import { createFolderAction, deleteFolderAction, renameFolderAction } from './manage';

export type FolderInfo = { id: number; name: string; slug: string; count: number };

const field =
  'h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-brand-red/50';
const button =
  'h-10 rounded-xl bg-brand-navy px-4 text-sm font-semibold text-white disabled:opacity-60';

const problem = (s: FormState) => (s.ok === false ? (s.fieldErrors?.name ?? s.message) : undefined);

function NewFolder() {
  const [state, action, pending] = useActionState(createFolderAction, {} as FormState);
  return (
    <form action={action} className="space-y-1">
      <div className="flex gap-2">
        <input
          name="name"
          placeholder="New folder name"
          aria-label="New folder name"
          className={`${field} flex-1`}
        />
        <button disabled={pending} className={button}>
          Add folder
        </button>
      </div>
      {problem(state) && (
        <p role="alert" className="text-sm text-brand-red">
          {problem(state)}
        </p>
      )}
    </form>
  );
}

function FolderRow({ folder }: { folder: FolderInfo }) {
  const [renameState, rename, renaming] = useActionState(renameFolderAction, {} as FormState);
  const [deleteState, remove, removing] = useActionState(deleteFolderAction, {} as FormState);
  const error = problem(renameState) ?? problem(deleteState);

  return (
    <li className="space-y-1 py-2">
      <div className="flex items-center gap-2">
        <form action={rename} className="flex flex-1 items-center gap-2">
          <input type="hidden" name="id" value={folder.id} />
          <input
            name="name"
            defaultValue={folder.name}
            aria-label={`Name of ${folder.name}`}
            className={`${field} flex-1`}
          />
          <button
            disabled={renaming}
            className="h-10 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Rename
          </button>
        </form>
        <span className="w-16 text-right text-xs tabular-nums text-slate-400">
          {folder.count} {folder.count === 1 ? 'image' : 'images'}
        </span>
        <form
          action={remove}
          onSubmit={(e) => {
            if (!window.confirm(`Delete the folder "${folder.name}"?`)) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={folder.id} />
          <button
            disabled={removing || folder.slug === 'general'}
            aria-label={`Delete ${folder.name}`}
            title={
              folder.slug === 'general' ? 'The General folder cannot be deleted' : 'Delete folder'
            }
            className="grid h-10 w-10 place-items-center rounded-xl text-slate-400 hover:bg-brand-red/10 hover:text-brand-red disabled:opacity-30"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
      {error && (
        <p role="alert" className="text-sm text-brand-red">
          {error}
        </p>
      )}
    </li>
  );
}

export default function FolderManager({ folders }: { folders: FolderInfo[] }) {
  return (
    <div className="space-y-4">
      <NewFolder />
      <ul className="divide-y divide-slate-100">
        {folders.map((f) => (
          <FolderRow key={f.id} folder={f} />
        ))}
      </ul>
    </div>
  );
}
