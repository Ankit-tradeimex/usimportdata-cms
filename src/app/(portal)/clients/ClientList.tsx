'use client';

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { startTransition, useActionState, useId, useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Pencil, Trash2 } from 'lucide-react';
import type { FormState } from '@/types/form';
import { deleteClientAction, reorderClientsAction } from './list-action';

export type ClientRow = {
  id: number;
  name: string;
  personName: string | null;
  logoUrl: string | null;
  published: boolean;
  showOnHome: boolean;
};

function Row({ item }: { item: ClientRow }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });
  const [state, remove, removing] = useActionState(deleteClientAction, {} as FormState);

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-2xl border bg-white shadow-sm ${isDragging ? 'relative z-10 border-brand-red/40 shadow-xl' : 'border-slate-200'}`}
    >
      <div className="flex items-center gap-3 p-3">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Drag to move ${item.name}`}
          className="grid h-9 w-9 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-slate-400 hover:bg-slate-100 active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="grid h-12 w-20 shrink-0 place-items-center rounded-lg border border-slate-100 bg-white">
          {item.logoUrl ? (
            <img src={item.logoUrl} alt="" className="max-h-10 max-w-[4.5rem] object-contain" />
          ) : (
            <span className="text-[10px] text-slate-300">no logo</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-800">{item.name}</p>
          {item.personName && <p className="truncate text-xs text-slate-500">{item.personName}</p>}
        </div>

        <span
          className={`hidden rounded-full px-2.5 py-1 text-xs font-semibold sm:inline ${item.published ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}
        >
          {item.published ? 'Published' : 'Draft'}
        </span>
        {item.showOnHome && (
          <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 md:inline">
            On home
          </span>
        )}

        <Link
          href={`/clients/${item.id}`}
          aria-label={`Edit ${item.name}`}
          className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </Link>
        <form
          action={remove}
          onSubmit={(e) => {
            if (!window.confirm(`Move "${item.name}" to the Trash?`)) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={item.id} />
          <button
            disabled={removing}
            aria-label={`Delete ${item.name}`}
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-brand-red/10 hover:text-brand-red disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
      {state.ok === false && (
        <p role="alert" className="px-4 pb-3 text-sm text-brand-red">
          {state.message}
        </p>
      )}
    </li>
  );
}

export default function ClientList({ items: initial }: { items: ClientRow[] }) {
  const [items, setItems] = useState(initial);
  const [result, setResult] = useState<FormState | null>(null);
  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const next = arrayMove(
      items,
      items.findIndex((i) => i.id === active.id),
      items.findIndex((i) => i.id === over.id),
    );
    setItems(next);
    startTransition(async () => setResult(await reorderClientsAction(next.map((i) => i.id))));
  };

  if (items.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 px-4 py-10 text-center text-sm text-slate-500">
        No clients yet. Press New to add the first one.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
      >
        <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
          <ul className="space-y-3">
            {items.map((item) => (
              <Row key={item.id} item={item} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      {result?.message && (
        <p
          role={result.ok ? 'status' : 'alert'}
          className={`text-sm font-medium ${result.ok ? 'text-emerald-600' : 'text-brand-red'}`}
        >
          {result.message}
        </p>
      )}
    </div>
  );
}
