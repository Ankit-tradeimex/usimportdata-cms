import Link from 'next/link';
import { db } from '@/lib/db';
import { ACTIONS, buildWhere, parseFilters } from '@/lib/activity';

const PAGE_SIZE = 50;
const field =
  'h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-brand-red/50';

// the changes column: a short preview, the full text on hover
const preview = (changes: unknown) =>
  changes == null ? '-' : JSON.stringify(changes).slice(0, 140);

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const filters = parseFilters(sp);
  const where = buildWhere(filters);
  const page = Math.max(1, Number.parseInt(sp.page ?? '1', 10) || 1);

  const [total, rows] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        createdAt: true,
        userName: true,
        userEmail: true,
        action: true,
        entity: true,
        entityId: true,
        location: true,
        changes: true,
      },
    }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // keeps the filters when moving between pages or downloading
  const query = (p?: number) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) if (v) u.set(k, v);
    if (p && p > 1) u.set('page', String(p));
    const s = u.toString();
    return s ? `?${s}` : '';
  };

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Activity</h1>
          <p className="mt-1 text-sm text-slate-500">
            Everything done in the CMS, newest first. {total.toLocaleString('en-GB')} entries match.
          </p>
        </div>
        <a
          href={`/activity/export${query()}`}
          className="flex h-11 items-center rounded-xl bg-linear-to-r from-brand-red to-brand-navy px-5 text-sm font-semibold text-white shadow-lg transition hover:brightness-110"
        >
          Download CSV
        </a>
      </div>

      <form
        method="get"
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6"
      >
        <input
          name="user"
          defaultValue={filters.user}
          placeholder="User name or email"
          aria-label="User"
          className={field}
        />
        <select name="action" defaultValue={filters.action} aria-label="Action" className={field}>
          <option value="">All actions</option>
          {ACTIONS.map((a) => (
            <option key={a} value={a}>
              {a.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
        <input
          name="entity"
          defaultValue={filters.entity}
          placeholder="Entity, e.g. faqs"
          aria-label="Entity"
          className={field}
        />
        <input
          type="date"
          name="from"
          defaultValue={filters.from}
          aria-label="From date"
          className={field}
        />
        <input
          type="date"
          name="to"
          defaultValue={filters.to}
          aria-label="To date"
          className={field}
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="h-10 flex-1 rounded-xl bg-brand-navy px-4 text-sm font-semibold text-white"
          >
            Filter
          </button>
          <Link
            href="/activity"
            className="flex h-10 items-center rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Clear
          </Link>
        </div>
      </form>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 px-4 py-10 text-center text-sm text-slate-500">
          No activity matches these filters.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">When</th>
                <th className="px-5 py-3 font-semibold">User</th>
                <th className="px-5 py-3 font-semibold">Action</th>
                <th className="px-5 py-3 font-semibold">Entity</th>
                <th className="px-5 py-3 font-semibold">Location</th>
                <th className="px-5 py-3 font-semibold">Changes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                    {new Date(r.createdAt).toLocaleString('en-GB', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-slate-900">{r.userName}</p>
                    <p className="text-xs text-slate-500">{r.userEmail}</p>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 capitalize text-slate-700">
                    {r.action.replace(/_/g, ' ')}
                  </td>
                  <td className="px-5 py-3 text-slate-600">
                    {r.entity}
                    {r.entityId ? <span className="text-slate-400"> #{r.entityId}</span> : null}
                  </td>
                  <td className="px-5 py-3 text-slate-600">{r.location || '-'}</td>
                  <td
                    className="max-w-xs break-all px-5 py-3 font-mono text-xs text-slate-500"
                    title={JSON.stringify(r.changes ?? null)}
                  >
                    {preview(r.changes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <nav aria-label="Pages" className="flex items-center justify-between text-sm">
        {page > 1 ? (
          <Link
            href={`/activity${query(page - 1)}`}
            className="font-semibold text-brand-navy hover:text-brand-red"
          >
            ← Previous
          </Link>
        ) : (
          <span />
        )}
        <span className="text-slate-500">
          Page {page} of {pages}
        </span>
        {page < pages ? (
          <Link
            href={`/activity${query(page + 1)}`}
            className="font-semibold text-brand-navy hover:text-brand-red"
          >
            Next →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
