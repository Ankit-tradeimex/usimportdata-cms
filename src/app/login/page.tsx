import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import LoginForm from './login-form';

export const metadata: Metadata = {
  title: 'Log in | USImportdata CMS',
};

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginContent />
    </Suspense>
  );
}

async function LoginContent() {
  const user = await getCurrentUser();

  if (user) {
    redirect('/');
  }

  return <LoginForm />;
}

function LoginFallback() {
  return (
    <div className="min-h-screen animate-pulse bg-white dark:bg-slate-950">
      <div className="mx-auto flex min-h-screen max-w-md items-center justify-center px-6">
        <div className="w-full space-y-4">
          <div className="mx-auto h-10 w-10 rounded-xl bg-gray-200 dark:bg-slate-800" />
          <div className="mx-auto h-7 w-48 rounded bg-gray-200 dark:bg-slate-800" />
          <div className="h-12 rounded-lg bg-gray-200 dark:bg-slate-800" />
          <div className="h-12 rounded-lg bg-gray-200 dark:bg-slate-800" />
          <div className="h-12 rounded-lg bg-gray-200 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  );
}
