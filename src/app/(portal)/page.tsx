import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';

const when = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

export default async function Dashboard() {
  const user = await getCurrentUser();

  const [pages, faqs, newSubmissions, recent] = await Promise.all([
    db.page.count(),
    db.faq.count({ where: { deletedAt: null } }),
    db.submission.count({ where: { status: 'new' } }),
    db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 8 }),
  ]);

  const stats = [
    { label: 'Pages', value: pages },
    { label: 'FAQs', value: faqs },
    { label: 'New submissions', value: newSubmissions },
  ];

  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-900">
        Welcome back, {user?.name.split(' ')[0]}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Here is what is happening on the website content.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-red">{s.label}</p>
            <p className="mt-2 text-3xl font-semibold text-brand-navy">{s.value}</p>
          </div>
        ))}
      </div>

      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Recent activity</h2>
        <ul className="mt-4 divide-y divide-slate-100">
          {recent.map((r) => (
            <li
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
            >
              <span>
                <span className="font-semibold text-slate-900">{r.userName}</span>{' '}
                <span className="text-slate-600">{r.action.replace('_', ' ')}</span>{' '}
                <span className="text-slate-500">{r.location ?? r.entity}</span>
              </span>
              <span className="text-xs text-slate-400">{when.format(r.createdAt)}</span>
            </li>
          ))}
          {recent.length === 0 && <li className="py-3 text-sm text-slate-500">Nothing yet.</li>}
        </ul>
      </section>
    </div>
  );
}
