import { after } from 'next/server';
import { headers } from 'next/headers';
import { db } from '@/lib/db';
import { runCleanupIfDue } from '@/lib/cleanup';
import type { Prisma } from '@/generated/prisma/client';

type AuditAction = Prisma.AuditLogCreateInput['action'];

export type AuditEntry = {
  userId: number | null;
  userName: string;
  userEmail: string;
  action: AuditAction;
  entity: string;
  entityId?: string | null;
  location?: string;
  changes?: unknown;
};

// who is calling: IP address and browser, saved with every log row
export async function getRequestMeta() {
  const h = await headers();
  const forwarded = h.get('x-forwarded-for')?.split(',')[0]?.trim();
  return {
    ipAddress: (forwarded || h.get('x-real-ip') || '').slice(0, 64) || null,
    userAgent: (h.get('user-agent') || '').slice(0, 500) || null,
  };
}

// makes any value safe to store as JSON (dates become text) and hides secrets
const SECRET_KEYS = new Set(['password', 'passwordHash', 'token', 'tokenHash']);
function clean(value: unknown): Prisma.InputJsonValue | undefined {
  if (value === undefined) return undefined;
  return JSON.parse(JSON.stringify(value, (key, v) => (SECRET_KEYS.has(key) ? '[hidden]' : v)));
}

// after the response is sent, check whether today's cleanup is due (does nothing most of the time)
function scheduleCleanup() {
  try {
    after(() => runCleanupIfDue());
  } catch {
    // not inside a request (for example a script): nothing to schedule
  }
}

// pass a transaction client as `client` to save the log in the same transaction as the change
export async function writeAudit(
  entry: AuditEntry,
  client: Prisma.TransactionClient | typeof db = db,
) {
  const meta = await getRequestMeta();
  await client.auditLog.create({
    data: {
      userId: entry.userId,
      userName: entry.userName,
      userEmail: entry.userEmail,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId ?? null,
      location: entry.location,
      changes: clean(entry.changes),
      ...meta,
    },
  });
  scheduleCleanup();
}

// { field: { from, to } } for every field whose value changed
export function diffObjects(before: Record<string, unknown>, after: Record<string, unknown>) {
  const out: Record<string, { from: unknown; to: unknown }> = {};
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
      out[key] = { from: before[key] ?? null, to: after[key] ?? null };
    }
  }
  return out;
}

type AuditUser = { id: number; name: string; email: string };

type AuditOptions<T> = {
  user: AuditUser;
  action: AuditAction;
  entity: string;
  entityId?: string | ((result: T) => string);
  location?: string; // readable place, e.g. "Import Page > Top partners"
  changes?: object | ((result: T) => object);
};

/*
  Runs a database change and writes its audit row in ONE transaction.
  If either fails, both are rolled back.
*/
export async function withAudit<T>(
  run: (tx: Prisma.TransactionClient) => Promise<T>,
  options: AuditOptions<T>,
): Promise<T> {
  const meta = await getRequestMeta(); // read before the transaction starts

  const saved = await db.$transaction(
    async (tx) => {
      const result = await run(tx);

      const entityId =
        typeof options.entityId === 'function' ? options.entityId(result) : options.entityId;
      const changes =
        typeof options.changes === 'function'
          ? (options.changes as (r: T) => unknown)(result)
          : options.changes;

      await tx.auditLog.create({
        data: {
          userId: options.user.id,
          userName: options.user.name,
          userEmail: options.user.email,
          action: options.action,
          entity: options.entity,
          entityId: entityId ?? null,
          location: options.location,
          changes: clean(changes),
          ...meta,
        },
      });

      return result;
    },
    { maxWait: 10000, timeout: 60000 },
  );

  scheduleCleanup();
  return saved;
}
