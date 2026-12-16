'use client';

import { useActionState } from 'react';
import type { FormState } from '@/types/form';
import { deleteForeverAction, restoreTrashAction } from './action';

// the two buttons for one trashed item. Restore is direct; delete forever asks first.
export default function TrashActions({
  type,
  id,
  name,
}: {
  type: string;
  id: number;
  name: string;
}) {
  const [restoreState, restore, restoring] = useActionState(restoreTrashAction, {} as FormState);
  const [deleteState, remove, removing] = useActionState(deleteForeverAction, {} as FormState);
  const message = restoreState.message ?? deleteState.message;
  const ok = restoreState.message ? restoreState.ok : deleteState.ok;

  return (
    <div className="space-y-1">
      <div className="flex justify-end gap-2">
        <form action={restore}>
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="id" value={id} />
          <button
            disabled={restoring || removing}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {restoring ? 'Restoring…' : 'Restore'}
          </button>
        </form>
        <form
          action={remove}
          onSubmit={(e) => {
            if (!window.confirm(`Delete "${name}" forever? This cannot be undone.`)) {
              e.preventDefault();
            }
          }}
        >
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="id" value={id} />
          <button
            disabled={restoring || removing}
            className="rounded-lg px-3 py-1.5 text-xs font-semibold text-brand-red hover:bg-brand-red/10 disabled:opacity-60"
          >
            {removing ? 'Deleting…' : 'Delete forever'}
          </button>
        </form>
      </div>
      {message && !restoring && !removing && (
        <p
          role={ok ? 'status' : 'alert'}
          className={`text-right text-xs ${ok ? 'text-emerald-600' : 'text-brand-red'}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
