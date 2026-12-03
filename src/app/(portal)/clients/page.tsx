import Link from 'next/link';
import { Plus } from 'lucide-react';
import { db } from '@/lib/db';
import ClientList from './ClientList';

export default async function ClientsPage() {
  const clients = await db.client.findMany({
    where: { deletedAt: null },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    include: { logo: { select: { url: true } } },
  });

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Happy Clients</h1>
          <p className="mt-1 text-sm text-slate-500">
            Client logos and comments for the home page and the Clients page. Drag to change the
            order.
          </p>
        </div>
        <Link
          href="/clients/new"
          className="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-linear-to-r from-brand-red to-brand-navy px-5 text-sm font-semibold text-white shadow-lg hover:brightness-110"
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> New
        </Link>
      </div>

      <ClientList
        key={clients.map((c) => c.id).join('-')}
        items={clients.map((c) => ({
          id: c.id,
          name: c.name,
          personName: c.personName,
          logoUrl: c.logo?.url ?? null,
          published: c.status === 'published',
          showOnHome: c.showOnHome,
        }))}
      />
    </div>
  );
}
