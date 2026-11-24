'use client';

import { createContext, startTransition, useActionState, useContext } from 'react';
import { CheckCircle2, Loader2, TriangleAlert } from 'lucide-react';
import type { FormState } from '@/types/form';

type FormContextValue = { errors: Record<string, string>; pending: boolean; markDirty: () => void };
export const FormContext = createContext<FormContextValue>({
  errors: {},
  pending: false,
  markDirty: () => {},
});
export const useFormContext = () => useContext(FormContext);

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  children: React.ReactNode;
  submitLabel?: string;
  className?: string;
};

export default function Form({ action, children, submitLabel = 'Save', className }: Props) {
  const [state, formAction, pending] = useActionState(action, {} as FormState);

  return (
    <FormContext.Provider value={{ errors: state.fieldErrors ?? {}, pending, markDirty: () => {} }}>
      {' '}
      <form
        noValidate // our own messages replace the browser's pop-ups
        className={className ?? 'space-y-5'}
        onSubmit={(event) => {
          // sent by hand so the boxes keep what you typed (React would reset them after a form action)
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          startTransition(() => formAction(data));
        }}
      >
        {children}

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            type="submit"
            disabled={pending}
            className="flex h-11 items-center gap-2 rounded-xl bg-linear-to-r from-brand-red to-brand-navy px-6 text-sm font-semibold text-white shadow-lg transition hover:brightness-110 disabled:opacity-70"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {pending ? 'Saving…' : submitLabel}
          </button>

          {state.message && !pending && (
            <p
              role={state.ok ? 'status' : 'alert'}
              className={`flex items-center gap-2 text-sm font-medium ${state.ok ? 'text-emerald-600' : 'text-brand-red'}`}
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
      </form>
    </FormContext.Provider>
  );
}
