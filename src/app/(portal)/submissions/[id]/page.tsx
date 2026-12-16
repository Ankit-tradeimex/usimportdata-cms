import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import SubmissionForm from '../SubmissionForm';

const card = 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm';

export default async function SubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  if (!/^\d+$/.test(raw)) notFound();

  const s = await db.submission.findUnique({ where: { id: Number(raw) } });
  if (!s) notFound();

  const received = new Date(s.createdAt).toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <Link
          href="/submissions"
          className="text-sm font-medium text-brand-navy hover:text-brand-red"
        >
          ← All submissions
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">{s.name}</h1>
        <p className="mt-1 text-sm text-slate-500">Received {received}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6">
          <section className={card}>
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Details</h2>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">Email</dt>
                <dd className="mt-1">
                  <a
                    href={`mailto:${s.email}`}
                    className="font-medium text-brand-navy hover:text-brand-red"
                  >
                    {s.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">Phone</dt>
                <dd className="mt-1 text-slate-800">{s.phone || '-'}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">Company</dt>
                <dd className="mt-1 text-slate-800">{s.company || '-'}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">Trade type</dt>
                <dd className="mt-1 capitalize text-slate-800">{s.tradeType ?? '-'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wider text-slate-500">Sent from</dt>
                <dd className="mt-1 text-slate-800">{s.sourcePage || '-'}</dd>
              </div>
            </dl>
          </section>

          <section className={card}>
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Message</h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
              {s.requirement || '-'}
            </p>
          </section>
        </div>

        <section className={card}>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Status and notes</h2>
          <SubmissionForm id={s.id} status={s.status} notes={s.notes ?? ''} />
          <a
            href={`mailto:${s.email}?subject=${encodeURIComponent('Re: your enquiry to USImportdata')}`}
            className="mt-6 inline-block text-sm font-semibold text-brand-navy hover:text-brand-red"
          >
            Reply by email →
          </a>
        </section>
      </div>
    </div>
  );
}
