import Link from 'next/link';
import { Plus } from 'lucide-react';
import { db } from '@/lib/db';
import { requireOwner } from '@/lib/owner';
import { LocalTime } from './UserForms';

const badge = 'rounded-full px-2.5 py-1 text-xs font-semibold';

export default async function UsersPage() {
  const me = await requireOwner(); // owner only (a 404 for everybody else)

  const users = await db.user.findMany({
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      name: true,
      email: true,
      active: true,
      isOwner: true,
      mustChangePassword: true,
      lastLogin: true,
    },
  });

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Users</h1>
          <p className="mt-1 text-sm text-slate-500">
            People who can log in to this CMS. Users are never deleted, only deactivated.
          </p>
        </div>
        <Link
          href="/users/new"
          className="flex h-11 items-center gap-2 rounded-xl bg-linear-to-r from-brand-red to-brand-navy px-5 text-sm font-semibold text-white shadow-lg transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add user
        </Link>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3 font-semibold">Name</th>
              <th className="px-5 py-3 font-semibold">Email</th>
              <th className="px-5 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 font-semibold">Last login</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className={u.active ? '' : 'bg-slate-50/60 text-slate-500'}>
                <td className="px-5 py-3.5 font-medium text-slate-900">
                  {u.name}
                  {u.id === me.id && (
                    <span className="ml-2 text-xs font-normal text-slate-400">(you)</span>
                  )}
                </td>
                <td className="px-5 py-3.5">{u.email}</td>
                <td className="px-5 py-3.5">
                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={`${badge} ${u.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}
                    >
                      {u.active ? 'Active' : 'Inactive'}
                    </span>
                    {u.isOwner === true && (
                      <span className={`${badge} bg-brand-navy/10 text-brand-navy`}>Owner</span>
                    )}
                    {u.mustChangePassword && (
                      <span className={`${badge} bg-amber-50 text-amber-700`}>
                        Must change password
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-5 py-3.5 text-slate-600">
                  <LocalTime iso={u.lastLogin ? u.lastLogin.toISOString() : null} />
                </td>
                <td className="px-5 py-3.5 text-right">
                  <Link
                    href={`/users/${u.id}`}
                    className="font-semibold text-brand-navy hover:text-brand-red"
                  >
                    Manage
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
