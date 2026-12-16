import Link from 'next/link';
import { db } from '@/lib/db';
import TrashActions from './TrashActions';

type TrashType = 'faqs' | 'featured' | 'clients' | 'media';

const TABS: { key: TrashType; label: string }[] = [
  { key: 'faqs', label: 'FAQs' },
  { key: 'featured', label: 'As Featured' },
  { key: 'clients', label: 'Happy Clients' },
  { key: 'media', label: 'Media' },
];

const DAY = 86_400_000;
const LIMIT = 100;

// how long a trashed item is kept: TRASH_RETENTION_DAYS from .env, default 30
const retentionDays = () => {
  const raw = process.env.TRASH_RETENTION_DAYS;
  const n = raw ? Number(raw) : Number.NaN;
  return Number.isFinite(n) && n >= 0 ? n : 30;
};

type Row = { id: number; title: string; sub: string; image: string | null; deletedAt: Date };

async function loadRows(type: TrashType): Promise<Row[]> {
  if (type === 'faqs') {
    const rows = await db.faq.findMany({
      where: { deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
      take: LIMIT,
      select: { id: true, question: true, locale: true, deletedAt: true },
    });
    return rows.map((r) => ({
      id: r.id,
      title: r.question,
      sub: `FAQ · ${r.locale.toUpperCase()}`,
      image: null,
      deletedAt: r.deletedAt as Date,
    }));
  }

  if (type === 'featured') {
    const rows = await db.featured.findMany({
      where: { deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
      take: LIMIT,
      select: {
        id: true,
        name: true,
        slug: true,
        deletedAt: true,
        logo: { select: { url: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      title: r.name,
      sub: `/as-featured/${r.slug}`,
      image: r.logo?.url ?? null,
      deletedAt: r.deletedAt as Date,
    }));
  }

  if (type === 'clients') {
    const rows = await db.client.findMany({
      where: { deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
      take: LIMIT,
      select: { id: true, name: true, deletedAt: true, logo: { select: { url: true } } },
    });
    return rows.map((r) => ({
      id: r.id,
      title: r.name,
      sub: 'Happy Clients',
      image: r.logo?.url ?? null,
      deletedAt: r.deletedAt as Date,
    }));
  }

  const rows = await db.media.findMany({
    where: { deletedAt: { not: null } },
    orderBy: { deletedAt: 'desc' },
    take: LIMIT,
    select: { id: true, fileName: true, url: true, deletedAt: true, folder: true },
  });
  return rows.map((r) => ({
    id: r.id,
    title: r.fileName,
    sub: `Media · ${r.folder ?? 'general'}`,
    image: r.url,
    deletedAt: r.deletedAt as Date,
  }));
}

export default async function TrashPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const active: TrashType = TABS.some((t) => t.key === type) ? (type as TrashType) : 'faqs';
  const retention = retentionDays();

  const [rows, faqCount, featuredCount, clientCount, mediaCount] = await Promise.all([
    loadRows(active),
    db.faq.count({ where: { deletedAt: { not: null } } }),
    db.featured.count({ where: { deletedAt: { not: null } } }),
    db.client.count({ where: { deletedAt: { not: null } } }),
    db.media.count({ where: { deletedAt: { not: null } } }),
  ]);
  const counts: Record<TrashType, number> = {
    faqs: faqCount,
    featured: featuredCount,
    clients: clientCount,
    media: mediaCount,
  };

  return (
    <div className="max-w-full space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Trash</h1>
        <p className="mt-1 text-sm text-slate-500">
          Removed items are kept for {retention} days, then deleted automatically. Restore brings an
          item back where it was. Who did what is in Activity.
        </p>
      </div>

      <nav aria-label="Trash types" className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const on = t.key === active;
          return (
            <Link
              key={t.key}
              href={`/trash?type=${t.key}`}
              aria-current={on ? 'page' : undefined}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                on
                  ? 'bg-linear-to-r from-brand-red to-brand-navy text-white shadow'
                  : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label} <span className="tabular-nums opacity-80">({counts[t.key]})</span>
            </Link>
          );
        })}
      </nav>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 px-4 py-10 text-center text-sm text-slate-500">
          Nothing in the Trash here.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Item</th>
                <th className="px-5 py-3 font-semibold">Removed</th>
                <th className="px-5 py-3 font-semibold">Days left</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => {
                const ageDays = (Date.now() - r.deletedAt.getTime()) / DAY;
                const left = Math.max(0, Math.ceil(retention - ageDays));
                return (
                  <tr key={r.id} className="align-middle">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        {r.image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={r.image}
                            alt=""
                            className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-white object-contain"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900" title={r.title}>
                            {r.title}
                          </p>
                          <p className="truncate text-xs text-slate-500">{r.sub}</p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {r.deletedAt.toLocaleString('en-GB', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {left === 0 ? 'Today' : `${left} day${left === 1 ? '' : 's'}`}
                    </td>
                    <td className="px-5 py-3">
                      <TrashActions type={active} id={r.id} name={r.title} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
