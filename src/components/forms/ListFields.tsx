'use client';

import { useId, useRef, useState } from 'react';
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
import { GripVertical, Plus, Trash2 } from 'lucide-react';
import { useFormContext } from './Form';

// what the function inside <ListField> receives for each row
export type RowApi<T> = {
  index: number;
  item: T; // the starting values of this row
  field: (key: string) => string; // field("country") -> "partners.0.country"
};

type Row<T> = { id: string; item: T };

type Props<T> = {
  name: string; // the list's name in the schema, e.g. "partners"
  label: string;
  hint?: string;
  itemLabel: string; // "Partner" -> "Partner 1", "Partner 2"
  addLabel?: string;
  defaultValue?: T[];
  emptyItem: T; // the values of a new row
  max?: number;
  children: (row: RowApi<T>) => React.ReactNode;
};

function SortableRow({
  id,
  title,
  onRemove,
  children,
}: {
  id: string;
  title: string;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-2xl border bg-white shadow-sm ${isDragging ? 'relative z-10 border-brand-red/40 shadow-xl' : 'border-slate-200'}`}
    >
      <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Drag to move ${title}`}
          className="grid h-8 w-8 cursor-grab touch-none place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" aria-hidden="true" />
        </button>
        <span className="text-sm font-semibold text-slate-700">{title}</span>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Delete ${title}`}
          className="ml-auto grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-brand-red/10 hover:text-brand-red"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="space-y-4 p-4">{children}</div>
    </li>
  );
}

export default function ListField<T extends Record<string, unknown>>({
  name,
  label,
  hint,
  itemLabel,
  addLabel,
  defaultValue = [],
  emptyItem,
  max,
  children,
}: Props<T>) {
  const { errors, markDirty } = useFormContext();
  const nextId = useRef(defaultValue.length);
  const [rows, setRows] = useState<Row<T>[]>(() =>
    defaultValue.map((item, i) => ({ id: `r${i}`, item })),
  );
  const dndId = useId(); // keeps the drag library's ids the same on the server and in the browser

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), // a small move starts a drag, a click doesn't
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    setRows((current) => {
      const from = current.findIndex((r) => r.id === active.id);
      const to = current.findIndex((r) => r.id === over.id);
      return arrayMove(current, from, to);
    });
  };

  const add = () => {
    markDirty();
    setRows((current) => [...current, { id: `r${nextId.current++}`, item: { ...emptyItem } }]);
  };
  const remove = (id: string) => {
    markDirty();
    setRows((current) => current.filter((r) => r.id !== id));
  };

  const listError = errors[name];
  const full = max !== undefined && rows.length >= max;

  return (
    <div>
      <div className="mb-2 flex items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-700">{label}</p>
          {hint && <p className="text-xs text-slate-500">{hint}</p>}
        </div>
        <span className="text-xs tabular-nums text-slate-400">
          {rows.length}
          {max ? `/${max}` : ''} {rows.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
          No items yet.
        </p>
      ) : (
        <DndContext
          id={dndId}
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <SortableContext items={rows.map((r) => r.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-3">
              {rows.map((row, index) => (
                <SortableRow
                  key={row.id}
                  id={row.id}
                  title={`${itemLabel} ${index + 1}`}
                  onRemove={() => remove(row.id)}
                >
                  {children({ index, item: row.item, field: (key) => `${name}.${index}.${key}` })}
                </SortableRow>
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      {listError && (
        <p role="alert" className="mt-2 text-sm text-brand-red">
          {listError}
        </p>
      )}

      <button
        type="button"
        onClick={add}
        disabled={full}
        className="mt-3 flex h-11 items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 text-sm font-semibold text-brand-navy transition hover:border-brand-red/40 hover:text-brand-red disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        {addLabel ?? `Add ${itemLabel.toLowerCase()}`}
      </button>
    </div>
  );
}
