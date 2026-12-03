'use client';

import { startTransition, useActionState, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, TriangleAlert } from 'lucide-react';
import type { FormState } from '@/types/form';
import { FormContext } from './Form';

export type EditorTab = {
  key: string;
  label: string;
  names: string[]; // field names inside this tab, e.g. ["hero", "partners"]. Used to find which tab has errors.
  content: React.ReactNode;
};

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  tabs: EditorTab[];
  languageSlot?: React.ReactNode;
  status: 'draft' | 'published';
  lastEdited?: { name: string; at: string } | null; // at = ISO date text
  canPublish?: boolean;
  hasDraft?: boolean;
  submitLabel?: string;
  direct?: boolean;
};

export default function EditorForm({
  action,
  tabs,
  languageSlot,
  status,
  lastEdited,
  canPublish = true,
  hasDraft,
  submitLabel,
  direct,
}: Props) {
  const [active, setActive] = useState(tabs[0].key);
  const [edits, setEdits] = useState(0); // goes up with every change
  const [savedEdits, setSavedEdits] = useState(0); // the value of `edits` at the last successful save
  const sending = useRef(0);

  const [state, formAction, pending] = useActionState(
    async (prev: FormState, formData: FormData): Promise<FormState> => {
      const result = await action(prev, formData);
      if (result.ok) {
        setSavedEdits(sending.current);
      } else if (result.fieldErrors) {
        // jump to the first tab that has an error
        const bad = tabs.find((t) =>
          Object.keys(result.fieldErrors!).some((k) =>
            t.names.some((n) => k === n || k.startsWith(`${n}.`)),
          ),
        );
        if (bad) setActive(bad.key);
      }
      return result;
    },
    {} as FormState,
  );

  const dirty = edits !== savedEdits;
  const errors = state.fieldErrors ?? {};
  const tabHasError = (t: EditorTab) =>
    Object.keys(errors).some((k) => t.names.some((n) => k === n || k.startsWith(`${n}.`)));

  // warn before closing the browser tab with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const markDirty = () => setEdits((n) => n + 1);

  return (
    <FormContext.Provider value={{ errors, pending, markDirty }}>
      <form
        noValidate
        onInput={markDirty}
        onSubmit={(event) => {
          event.preventDefault();
          const submitter = (event.nativeEvent as SubmitEvent)
            .submitter as HTMLButtonElement | null;
          const data = new FormData(event.currentTarget);
          data.set('intent', submitter?.value === 'publish' ? 'publish' : 'save');
          sending.current = edits;
          startTransition(() => formAction(data));
        }}
      >
        {/* top bar: status, labels, buttons */}
        <div className="-mx-1 mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur">
          {languageSlot && (
            <div
              onClickCapture={(e) => {
                // a language link leaves the page, so unsaved work would be lost
                if (dirty && !window.confirm('You have unsaved changes. Leave without saving?')) {
                  e.preventDefault();
                  e.stopPropagation();
                }
              }}
            >
              {languageSlot}
            </div>
          )}
          {!direct && (
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                status === 'published' && !hasDraft
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {status === 'published'
                ? hasDraft
                  ? 'Published · unpublished changes'
                  : 'Published'
                : 'Draft'}
            </span>
          )}

          <div className="min-w-0 text-xs text-slate-500">
            {dirty && <p className="font-semibold text-amber-600">Unsaved changes</p>}
            {lastEdited && (
              <p suppressHydrationWarning>
                Last edited by {lastEdited.name} ·{' '}
                {new Date(lastEdited.at).toLocaleString('en-GB', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </p>
            )}
          </div>

          <div className="ml-auto flex items-center gap-2">
            {!direct && (
              <button
                type="submit"
                name="submitter"
                value="save"
                disabled={pending}
                className="flex h-10 cursor-pointer items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              >
                Save draft
              </button>
            )}

            {canPublish && (
              <button
                type="submit"
                name="submitter"
                value="publish"
                disabled={pending}
                className="flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-linear-to-r from-brand-red to-brand-navy px-5 text-sm font-semibold text-white shadow-lg transition hover:brightness-110 disabled:opacity-70"
              >
                {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {pending ? 'Saving…' : direct ? (submitLabel ?? 'Save and publish') : 'Publish'}
              </button>
            )}
          </div>

          {state.message && !pending && (
            <p
              role={state.ok ? 'status' : 'alert'}
              className={`flex basis-full items-center gap-2 text-sm font-medium ${state.ok ? 'text-emerald-600' : 'text-brand-red'}`}
            >
              {state.ok ? (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <TriangleAlert className="h-4 w-4" aria-hidden="true" />
              )}
              {state.message}
            </p>
          )}
        </div>

        {/* tabs */}
        <div
          role="tablist"
          aria-label="Sections"
          className="mb-5 flex no-scrollbar gap-1 overflow-x-auto border-b border-slate-200"
        >
          {tabs.map((t) => {
            const selected = t.key === active;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                id={`tab-${t.key}`}
                aria-selected={selected}
                aria-controls={`panel-${t.key}`}
                onClick={() => setActive(t.key)}
                className={`relative -mb-px cursor-pointer flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                  selected
                    ? 'border-brand-red text-brand-red'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {t.label}
                {tabHasError(t) && (
                  <span className="h-2 w-2 rounded-full bg-brand-red" aria-label="has errors" />
                )}
              </button>
            );
          })}
        </div>

        {/* every panel stays in the page, only the active one is visible, so one Save sends everything */}
        {tabs.map((t) => (
          <div
            key={t.key}
            role="tabpanel"
            id={`panel-${t.key}`}
            aria-labelledby={`tab-${t.key}`}
            hidden={t.key !== active}
            className="space-y-5"
          >
            {t.content}
          </div>
        ))}
      </form>
    </FormContext.Provider>
  );
}
