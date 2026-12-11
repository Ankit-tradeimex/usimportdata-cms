'use client';

import { startTransition, useActionState, useEffect, useState } from 'react';
import { CheckCircle2, Loader2, TriangleAlert } from 'lucide-react';
import Form from '@/components/forms/Form';
import { TextField } from '@/components/forms/Fields';
import PasswordField from '@/components/forms/PasswordField';
import type { FormState } from '@/types/form';
import { createUserAction, resetPasswordAction, setActiveAction, updateUserAction } from './action';

/* a date and time in the visitor's own time zone */
export function LocalTime({ iso }: { iso: string | null }) {
  if (!iso) return <span className="text-slate-400">Never</span>;
  return (
    <time dateTime={iso} suppressHydrationWarning>
      {new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
    </time>
  );
}

/* add a user: the owner types a temporary password, the user must change it at the first login */
export function NewUserForm() {
  return (
    <Form action={createUserAction} submitLabel="Add user">
      <TextField name="name" label="Name" required maxLength={120} />
      <TextField name="email" label="Email" type="email" required maxLength={190} />
      <PasswordField
        name="password"
        label="Temporary password"
        required
        generate
        hint="At least 10 characters. Tell it to the user yourself. They must choose a new password at the first login."
      />
      <PasswordField
        name="confirmPassword"
        label="Your password"
        required
        autoComplete="current-password"
        hint="Enter your own password to confirm."
      />
    </Form>
  );
}

/* edit name and email */
export function EditUserForm({ id, name, email }: { id: number; name: string; email: string }) {
  return (
    <Form action={updateUserAction} submitLabel="Save changes">
      <input type="hidden" name="id" value={id} />
      <TextField name="name" label="Name" required maxLength={120} defaultValue={name} />
      <TextField
        name="email"
        label="Email"
        type="email"
        required
        maxLength={190}
        defaultValue={email}
      />
    </Form>
  );
}

/* reset password: clears the box after a successful reset, so the password is not left on the screen */
export function ResetPasswordForm({ id }: { id: number }) {
  const [round, setRound] = useState(0);
  const [done, setDone] = useState('');

  const action = async (prev: FormState, formData: FormData) => {
    const result = await resetPasswordAction(prev, formData);
    if (result.ok) {
      setDone(result.message ?? 'Password reset.');
      setRound((n) => n + 1); // new key = empty form
    } else {
      setDone('');
    }
    return result;
  };

  return (
    <div className="space-y-4">
      {done && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {done}
        </p>
      )}
      <Form key={round} action={action} submitLabel="Reset password">
        <input type="hidden" name="id" value={id} />
        <PasswordField
          name="password"
          label="New temporary password"
          required
          generate
          hint="All sessions of this user end at once, and they must choose a new password at the next login."
        />
        <PasswordField
          name="confirmPassword"
          label="Your password"
          required
          autoComplete="current-password"
          hint="Enter your own password to confirm."
        />
      </Form>
    </div>
  );
}

/* deactivate / reactivate */
export function UserStatusForm({ id, active }: { id: number; active: boolean }) {
  const [state, formAction, pending] = useActionState(setActiveAction, {} as FormState);
  const [password, setPassword] = useState('');
  const next = !active;

  // the password is cleared once the change went through, so it does not stay on the screen
  useEffect(() => {
    if (state.ok) setPassword('');
  }, [state]);

  const submit = () => {
    if (
      !next &&
      !window.confirm(
        'Deactivate this user? They are logged out at once and cannot log in until you reactivate them.',
      )
    ) {
      return;
    }
    const data = new FormData();
    data.set('id', String(id));
    data.set('active', String(next));
    data.set('confirmPassword', password);
    startTransition(() => formAction(data));
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="current-password"
        placeholder="Your password"
        aria-label="Your password, to confirm"
        className="h-11 w-56 rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-red/50 focus:ring-4 focus:ring-brand-red/10"
      />
      <button
        type="button"
        onClick={submit}
        disabled={pending}
        className={`flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-semibold transition disabled:opacity-70 ${
          next
            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
            : 'border border-brand-red/40 bg-white text-brand-red hover:bg-brand-red/5'
        }`}
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {next ? 'Reactivate user' : 'Deactivate user'}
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
          {state.fieldErrors?.confirmPassword ?? state.message}
        </p>
      )}
    </div>
  );
}
