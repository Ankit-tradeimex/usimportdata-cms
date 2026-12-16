import type { Prisma } from '@/generated/prisma/client';

// every action the audit log can hold (matches the AuditAction enum in schema.prisma)
export const ACTIONS = [
  'create',
  'update',
  'delete',
  'publish',
  'unpublish',
  'restore',
  'login',
  'logout',
  'login_failed',
  'deactivate',
  'reactivate',
  'password_reset',
  'password_change',
] as const;

const DAY = 86_400_000;

// how many days of activity are shown: AUDIT_RETENTION_DAYS from .env, default 14
const retentionDays = () => {
  const raw = process.env.AUDIT_RETENTION_DAYS;
  const n = raw ? Number(raw) : Number.NaN;
  return Number.isFinite(n) && n >= 0 ? n : 14;
};

export type ActivityFilters = {
  action: string;
  entity: string;
  user: string;
  from: string; // YYYY-MM-DD or ''
  to: string; // YYYY-MM-DD or ''
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const cleanDate = (v?: string) =>
  v && DATE.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) ? v : '';

// reads the URL filters and drops anything that is not valid
export function parseFilters(sp: Record<string, string | undefined>): ActivityFilters {
  const action = sp.action && (ACTIONS as readonly string[]).includes(sp.action) ? sp.action : '';
  return {
    action,
    entity: (sp.entity ?? '').trim().slice(0, 60),
    user: (sp.user ?? '').trim().slice(0, 120),
    from: cleanDate(sp.from),
    to: cleanDate(sp.to),
  };
}

// the database condition: only the retention window, narrowed by the filters. `to` includes that whole day.
export function buildWhere(f: ActivityFilters): Prisma.AuditLogWhereInput {
  const where: Prisma.AuditLogWhereInput = {};
  if (f.action) where.action = f.action as (typeof ACTIONS)[number];
  if (f.entity) where.entity = f.entity;
  if (f.user) {
    where.OR = [{ userEmail: { contains: f.user } }, { userName: { contains: f.user } }];
  }

  const keepFrom = new Date(Date.now() - retentionDays() * DAY);
  const range: Prisma.DateTimeFilter = { gte: keepFrom };
  if (f.from) {
    const from = new Date(`${f.from}T00:00:00Z`);
    if (from > keepFrom) range.gte = from;
  }
  if (f.to) range.lt = new Date(new Date(`${f.to}T00:00:00Z`).getTime() + DAY);
  where.createdAt = range;

  return where;
}
