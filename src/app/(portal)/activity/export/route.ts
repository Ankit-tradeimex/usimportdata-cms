import { db } from '@/lib/db';
import { buildWhere, parseFilters } from '@/lib/activity';
import { getCurrentUser } from '@/lib/session';

const MAX_ROWS = 10000;

// one CSV cell: quoted, and neutralised if a spreadsheet would read it as a formula
function csvCell(value: unknown): string {
  let text =
    value == null
      ? ''
      : value instanceof Date
        ? value.toISOString()
        : typeof value === 'object'
          ? JSON.stringify(value)
          : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

// same filters as the page, as a CSV file. Any logged-in user may download it.
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response('Please log in first.', { status: 401 });
  if (user.mustChangePassword) {
    return new Response('Please change your temporary password first.', { status: 403 });
  }

  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const rows = await db.auditLog.findMany({
    where: buildWhere(parseFilters(sp)),
    orderBy: { createdAt: 'desc' },
    take: MAX_ROWS,
    select: {
      createdAt: true,
      userName: true,
      userEmail: true,
      action: true,
      entity: true,
      entityId: true,
      location: true,
      changes: true,
      ipAddress: true,
      userAgent: true,
    },
  });

  const header = [
    'Date (UTC)',
    'User name',
    'User email',
    'Action',
    'Entity',
    'Entity ID',
    'Location',
    'Changes',
    'IP address',
    'User agent',
  ];
  const lines = [
    header.map(csvCell).join(','),
    ...rows.map((r) =>
      [
        r.createdAt,
        r.userName,
        r.userEmail,
        r.action,
        r.entity,
        r.entityId,
        r.location,
        r.changes,
        r.ipAddress,
        r.userAgent,
      ]
        .map(csvCell)
        .join(','),
    ),
  ];

  const day = new Date().toISOString().slice(0, 10);
  return new Response(`\uFEFF${lines.join('\r\n')}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="activity-${day}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
