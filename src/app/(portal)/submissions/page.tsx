import Link from 'next/link';
import { db } from '@/lib/db';

type Status = 'new' | 'contacted' | 'closed';

const TABS: { key: 'all' | Status; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'new', label: 'New' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'closed', label: 'Closed' },
];

const BADGE: Record<Status, string> = {
  new: 'bg-brand-red/10 text-brand-red',
  contacted: 'bg-amber-50 text-amber-700',
  closed: 'bg-emerald-50 text-emerald-700',
};

export default async function SubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const filter: 'all' | Status =
    status === 'new' || status === 'contacted' || status === 'closed' ? status : 'all';

  const [rows, grouped] = await Promise.all([
    db.submission.findMany({
      where: filter === 'all' ? {} : { status: filter },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        name: true,
        company: true,
        email: true,
        tradeType: true,
        status: true,
        createdAt: true,
      },
    }),
    db.submission.groupBy({ by: ['status'], _count: { _all: true } }),
  ]);

  const counts: Record<string, number> = {};
  let total = 0;
  for (const g of grouped) {
    counts[g.status] = g._count._all;
    total += g._count._all;
  }

  return (
    <div className="max-w-full space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Submissions</h1>
        <p className="mt-1 text-sm text-slate-500">
          Enquiries sent through the contact form. Newest first.
        </p>
      </div>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const count = t.key === 'all' ? total : (counts[t.key] ?? 0);
          const on = t.key === filter;
          return (
            <Link
              key={t.key}
              href={t.key === 'all' ? '/submissions' : `/submissions?status=${t.key}`}
              aria-current={on ? 'page' : undefined}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                on
                  ? 'bg-linear-to-r from-brand-red to-brand-navy text-white shadow'
                  : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label} <span className="tabular-nums opacity-80">({count})</span>
            </Link>
          );
        })}
      </nav>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 px-4 py-10 text-center text-sm text-slate-500">
          No enquiries here yet.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Received</th>
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-5 py-3 font-semibold">Company</th>
                <th className="px-5 py-3 font-semibold">Email</th>
                <th className="px-5 py-3 font-semibold">Type</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-5 py-3.5 text-slate-600">
                    {new Date(r.createdAt).toLocaleString('en-GB', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </td>
                  <td className="px-5 py-3.5 font-medium text-slate-900">{r.name}</td>
                  <td className="px-5 py-3.5 text-slate-600">{r.company || '-'}</td>
                  <td className="px-5 py-3.5 text-slate-600">{r.email}</td>
                  <td className="px-5 py-3.5 capitalize text-slate-600">{r.tradeType ?? '-'}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${BADGE[r.status as Status]}`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/submissions/${r.id}`}
                      className="font-semibold text-brand-navy hover:text-brand-red"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
