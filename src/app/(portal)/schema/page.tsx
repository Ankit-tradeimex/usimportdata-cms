import { db } from '@/lib/db';
import SchemaForm, { type PageChoice, type SchemaItem } from './SchemaForm';

const labelOf = (key: string) => key.replace(/[-_]/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

export default async function SchemaPage() {
  const [rows, pages, lastLog] = await Promise.all([
    db.schemaMarkup.findMany({
      where: { deletedAt: null },
      orderBy: [{ order: 'asc' }, { id: 'asc' }],
    }),
    // "shared" is not a real page, it only holds content used by other pages
    db.page.findMany({ where: { key: { not: 'shared' } }, orderBy: { id: 'asc' } }),
    db.auditLog.findFirst({
      where: { entity: 'schema', entityId: 'all' },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const values: SchemaItem[] = rows.map((r) => ({
    id: String(r.id),
    name: r.name,
    code: r.code,
    scope: r.scope as SchemaItem['scope'],
    pages: Array.isArray(r.paths) ? (r.paths as string[]) : [],
    active: r.active,
  }));
  const choices: PageChoice[] = pages.map((p) => ({ path: p.path, label: labelOf(p.key) }));
  const lastEdited = lastLog
    ? { name: lastLog.userName, at: lastLog.createdAt.toISOString() }
    : null;

  return (
    <div className="max-w-full space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Schema</h1>
        <p className="mt-1 text-sm text-slate-500">
          Schema markup (JSON-LD) that helps Google understand your pages. Choose which pages show
          each one.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <SchemaForm values={values} choices={choices} lastEdited={lastEdited} />
      </div>
    </div>
  );
}
