import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import ChangePasswordForm from './ChangePasswordForm';

export const metadata: Metadata = {
  title: 'Change password | USImportdata CMS',
};

export default function ChangePasswordPage() {
  return (
    <Suspense fallback={<ChangePasswordFallback />}>
      <ChangePasswordContent />
    </Suspense>
  );
}

// the page needs a login (the proxy checks the cookie, this checks the session itself)
async function ChangePasswordContent() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return <ChangePasswordForm forced={user.mustChangePassword} name={user.name} />;
}

function ChangePasswordFallback() {
  return (
    <div className="min-h-screen animate-pulse">
      <div className="mx-auto flex min-h-screen max-w-md items-center justify-center px-6">
        <div className="w-full space-y-4">
          <div className="mx-auto h-7 w-56 rounded bg-slate-200" />
          <div className="h-12 rounded-lg bg-slate-200" />
          <div className="h-12 rounded-lg bg-slate-200" />
          <div className="h-12 rounded-lg bg-slate-200" />
        </div>
      </div>
    </div>
  );
}
