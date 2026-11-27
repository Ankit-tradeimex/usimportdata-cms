import Link from 'next/link';
import { db } from '@/lib/db';
import { getMediaUsage } from '@/lib/media-usage';
import FolderManager from './FolderManager';
import MediaCard from './MediaCard';
import UploadForm from './UploadForm';

export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<{ folder?: string; q?: string }>;
}) {
  const { folder, q } = await searchParams;
  const search = q?.trim();

  const [folderRows, counts] = await Promise.all([
    db.mediaFolder.findMany({ orderBy: { name: 'asc' } }),
    db.media.groupBy({ by: ['folder'], where: { deletedAt: null }, _count: { _all: true } }),
  ]);
  const countOf = (slug: string) => counts.find((c) => c.folder === slug)?._count._all ?? 0;
  const activeFolder = folderRows.find((f) => f.slug === folder)?.slug;

  const items = await db.media.findMany({
    where: {
      deletedAt: null,
      ...(activeFolder ? { folder: activeFolder } : {}),
      ...(search
        ? { OR: [{ fileName: { contains: search } }, { altText: { contains: search } }] }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 60,
  });
  const usage = await getMediaUsage(items.map((m) => m.id));

  const folderOptions = folderRows.map((f) => ({ value: f.slug, label: f.name }));
  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1.5 text-sm font-medium transition ${
      active
        ? 'border-brand-navy bg-brand-navy text-white'
        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
    }`;

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Media</h1>
        <p className="mt-1 text-sm text-slate-500">
          Images used across the website. Every image needs alt text.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Upload an image</h2>
          <UploadForm folders={folderOptions} />
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Folders</h2>
          <FolderManager
            folders={folderRows.map((f) => ({
              id: f.id,
              name: f.name,
              slug: f.slug,
              count: countOf(f.slug),
            }))}
          />
        </section>
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/media" className={chip(!activeFolder)}>
            All
          </Link>
          {folderRows.map((f) => (
            <Link
              key={f.id}
              href={`/media?folder=${f.slug}`}
              className={chip(activeFolder === f.slug)}
            >
              {f.name}
            </Link>
          ))}
          <form action="/media" className="ml-auto">
            {activeFolder && <input type="hidden" name="folder" value={activeFolder} />}
            <input
              name="q"
              defaultValue={search}
              placeholder="Search name or alt text…"
              className="h-10 w-56 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-brand-red/50"
            />
          </form>
        </div>

        {items.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 px-4 py-10 text-center text-sm text-slate-500">
            No images here yet.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((m) => (
              <MediaCard
                key={m.id}
                item={{
                  id: m.id,
                  url: m.url,
                  fileName: m.fileName,
                  altText: m.altText,
                  size: m.size,
                  width: m.width,
                  height: m.height,
                  folder: m.folder,
                }}
                folders={folderOptions}
                usedIn={usage.get(m.id) ?? []}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
