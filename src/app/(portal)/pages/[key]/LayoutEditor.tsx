'use client';

import { startTransition, useId, useState } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Lock } from 'lucide-react';
import type { FormState } from '@/types/form';
import { saveLayoutAction } from './layout-actions';

export type LayoutRow = { key: string; label: string; visible: boolean; locked: boolean };

function Switch({ checked, label, onChange }: { checked: boolean; label: string; onChange: (value: boolean) => void }) {
  return (
    <label className="relative inline-flex shrink-0 cursor-pointer items-center gap-2 text-xs font-medium text-slate-500">
      <span className="hidden sm:inline">{checked ? 'Shown' : 'Hidden'}</span>
      <span className="relative inline-flex">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-label={label} className="peer sr-only" />
        <span className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-brand-navy peer-focus-visible:ring-4 peer-focus-visible:ring-brand-navy/20" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

function SortableItem({ row, onToggle }: { row: LayoutRow; onToggle: (value: boolean) => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: row.key });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-3 rounded-2xl border bg-white p-3 shadow-sm ${isDragging ? 'relative z-10 border-brand-red/40 shadow-xl' : 'border-slate-200'}`}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Drag to move ${row.label}`}
        className="grid h-9 w-9 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-slate-400 hover:bg-slate-100 active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" aria-hidden="true" />
      </button>
      <span className={`min-w-0 flex-1 truncate font-semibold ${row.visible ? 'text-slate-800' : 'text-slate-400 line-through'}`}>{row.label}</span>
      <Switch checked={row.visible} label={`Show ${row.label}`} onChange={onToggle} />
    </li>
  );
}

export default function LayoutEditor({ pageKey, rows }: { pageKey: string; rows: LayoutRow[] }) {
  const locked = rows.filter((r) => r.locked);
  const [movable, setMovable] = useState(rows.filter((r) => !r.locked));
  const [result, setResult] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);
  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const save = (next: LayoutRow[]) => {
    setMovable(next);
    setSaving(true);
    startTransition(async () => {
      setResult(await saveLayoutAction(pageKey, [...locked, ...next].map(({ key, visible }) => ({ key, visible }))));
      setSaving(false);
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    save(arrayMove(movable, movable.findIndex((r) => r.key === active.id), movable.findIndex((r) => r.key === over.id)));
  };

  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
        Drag a section to move it up or down. Use the switch to hide it without losing its text. This is saved at once, and it is the same for every language.
      </p>

      <ul className="space-y-3">
        {locked.map((row) => (
          <li key={row.key} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center text-slate-400">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1 truncate font-semibold text-slate-700">{row.label}</span>
            <span className="text-xs text-slate-400">Always first</span>
          </li>
        ))}
      </ul>

      <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={movable.map((r) => r.key)} strategy={verticalListSortingStrategy}>
          <ul className="space-y-3">
            {movable.map((row) => (
              <SortableItem key={row.key} row={row} onToggle={(value) => save(movable.map((r) => (r.key === row.key ? { ...r, visible: value } : r)))} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>

      <p role={result?.ok === false ? 'alert' : 'status'} className={`min-h-5 text-sm font-medium ${result?.ok === false ? 'text-brand-red' : 'text-emerald-600'}`}>
        {saving ? 'Saving…' : result?.message}
      </p>
    </div>
  );
}
