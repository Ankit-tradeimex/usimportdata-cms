'use client';

import Link from 'next/link';
import { LogOut } from 'lucide-react';
import { logoutAction } from '@/app/actions/auth';
import Form from '@/components/forms/Form';
import ProofKeeper from '@/components/layout/ProofKeeper';
import PasswordField from '@/components/forms/PasswordField';
import { changePasswordAction } from './action';

// forced = the user still has a temporary password and cannot leave this page until it is changed
export default function ChangePasswordForm({ forced, name }: { forced: boolean; name: string }) {
  return (
    <>
      <ProofKeeper />
      <main className="relative grid min-h-screen place-items-center overflow-hidden px-4 py-10">
        {/* background, same style as the login page */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(10,49,97,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(10,49,97,0.06)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_70%_70%_at_50%_40%,black,transparent)]" />
          <div className="absolute -left-24 top-10 h-80 w-80 rounded-full bg-brand-red/10 blur-[110px]" />
          <div className="absolute -right-24 bottom-10 h-96 w-96 rounded-full bg-brand-navy/10 blur-[120px]" />
        </div>

        <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white/90 p-8 shadow-xl backdrop-blur-xl sm:p-10">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-red">
              USImportdata
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
              {forced ? 'Choose a new password' : 'Change my password'}
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              {forced
                ? `Hello ${name}. You are using a temporary password. Choose your own password to continue.`
                : 'Enter your current password, then choose a new one. Your logins on other devices will be ended.'}
            </p>
          </div>

          <div className="mt-8">
            <Form action={changePasswordAction} submitLabel="Change password">
              <PasswordField
                name="currentPassword"
                label="Current password"
                required
                autoComplete="current-password"
              />
              <PasswordField
                name="newPassword"
                label="New password"
                required
                hint="At least 10 characters."
              />
              <PasswordField name="confirmPassword" label="New password again" required />
            </Form>
          </div>

          <div className="mt-6 flex items-center justify-between text-sm">
            {forced ? (
              <span className="text-slate-400">You cannot use the portal until this is done.</span>
            ) : (
              <Link href="/" className="font-medium text-brand-navy hover:text-brand-red">
                ← Back to the portal
              </Link>
            )}
            <form action={logoutAction}>
              <button
                type="submit"
                className="flex items-center gap-1.5 font-medium text-slate-600 hover:text-brand-red"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Log out
              </button>
            </form>
          </div>
        </div>
      </main>
    </>
  );
}
