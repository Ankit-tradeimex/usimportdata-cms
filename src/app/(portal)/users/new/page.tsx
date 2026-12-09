import Link from 'next/link';
import { requireOwner } from '@/lib/owner';
import { NewUserForm } from '../UserForms';

export default async function NewUserPage() {
  await requireOwner(); // owner only (a 404 for everybody else)

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link href="/users" className="text-sm font-medium text-brand-navy hover:text-brand-red">
          ← All users
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Add user</h1>
        <p className="mt-1 text-sm text-slate-500">
          The new user logs in with the temporary password and must choose their own password at
          once.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <NewUserForm />
      </div>
    </div>
  );
}
