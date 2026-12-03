import Link from 'next/link';
import { Plus } from 'lucide-react';
import { db } from '@/lib/db';
import FeaturedList from './FeaturedList';

export default async function FeaturedPage() {
  const entries = await db.featured.findMany({
    where: { deletedAt: null },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    include: { logo: { select: { url: true } } },
  });

  return (
    <div className="max-w-full space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">As Featured</h1>
          <p className="mt-1 text-sm text-slate-500">
            Publications that covered USImportdata. Drag to change the order on the website.
          </p>
        </div>
        <Link
          href="/featured/new"
          className="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-linear-to-r from-brand-red to-brand-navy px-5 text-sm font-semibold text-white shadow-lg hover:brightness-110"
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> New
        </Link>
      </div>

      <FeaturedList
        key={entries.map((e) => e.id).join('-')}
        items={entries.map((e) => ({
          id: e.id,
          name: e.name,
          slug: e.slug,
          logoUrl: e.logo?.url ?? null,
          published: e.status === 'published',
          showOnHome: e.showOnHome,
        }))}
      />
    </div>
  );
}
