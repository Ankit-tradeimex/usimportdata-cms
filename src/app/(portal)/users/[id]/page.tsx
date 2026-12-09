import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { requireOwner } from '@/lib/owner';
import { EditUserForm, LocalTime, ResetPasswordForm, UserStatusForm } from '../UserForms';

const card = 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm';
const badge = 'rounded-full px-2.5 py-1 text-xs font-semibold';

export default async function ManageUserPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner(); // owner only (a 404 for everybody else)

  const { id: raw } = await params;
  if (!/^\d+$/.test(raw)) notFound();

  const user = await db.user.findUnique({
    where: { id: Number(raw) },
    select: {
      id: true,
      name: true,
      email: true,
      active: true,
      isOwner: true,
      mustChangePassword: true,
      lastLogin: true,
      createdAt: true,
    },
  });
  if (!user) notFound();
  const isOwner = user.isOwner === true;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link href="/users" className="text-sm font-medium text-brand-navy hover:text-brand-red">
          ← All users
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">{user.name}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <span
            className={`${badge} ${user.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}
          >
            {user.active ? 'Active' : 'Inactive'}
          </span>
          {isOwner && <span className={`${badge} bg-brand-navy/10 text-brand-navy`}>Owner</span>}
          {user.mustChangePassword && (
            <span className={`${badge} bg-amber-50 text-amber-700`}>Must change password</span>
          )}
          <span>
            Last login: <LocalTime iso={user.lastLogin ? user.lastLogin.toISOString() : null} />
          </span>
        </div>
      </div>

      <section className={card}>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Details</h2>
        <EditUserForm id={user.id} name={user.name} email={user.email} />
      </section>

      <section className={card}>
        <h2 className="mb-1 text-lg font-semibold text-slate-900">Reset password</h2>
        {isOwner ? (
          <p className="text-sm text-slate-500">
            The owner changes their own password on the &quot;Change my password&quot; page. If it
            is ever lost, use the{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
              npm run owner:reset-password
            </code>{' '}
            command on the server.
          </p>
        ) : (
          <>
            <p className="mb-4 text-sm text-slate-500">
              Use this when the user forgot their password.
            </p>
            <ResetPasswordForm id={user.id} />
          </>
        )}
      </section>

      <section className={card}>
        <h2 className="mb-1 text-lg font-semibold text-slate-900">Access</h2>
        {isOwner ? (
          <p className="text-sm text-slate-500">The owner cannot be deactivated.</p>
        ) : (
          <>
            <p className="mb-4 text-sm text-slate-500">
              {user.active
                ? 'Deactivating logs this user out at once and blocks the login. Nothing is deleted.'
                : 'This user cannot log in. Reactivate them to give access back.'}
            </p>
            <UserStatusForm id={user.id} active={user.active} />
          </>
        )}
      </section>
    </div>
  );
}
