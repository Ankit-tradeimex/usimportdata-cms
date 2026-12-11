import bcrypt from 'bcryptjs';
import { writeAudit } from '@/lib/audit';
import { db } from '@/lib/db';

/*
  "Enter your own password to confirm": used before dangerous actions (creating, resetting and deactivating users).
  A valid login is not enough for these, so a copied cookie cannot take over accounts.
  After 5 wrong tries in 15 minutes it stops, so a stolen session cannot guess the password.
*/
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const FAILED_ENTITY = 'password_confirm_failed';

type Who = { id: number; name: string; email: string };

export async function confirmOwnPassword(
  user: Who,
  password: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!password) return { ok: false, message: 'Enter your password to confirm.' };

  const failures = await db.auditLog.count({
    where: {
      userId: user.id,
      entity: FAILED_ENTITY,
      createdAt: { gte: new Date(Date.now() - WINDOW_MS) },
    },
  });
  if (failures >= MAX_FAILURES)
    return { ok: false, message: 'Too many wrong attempts. Try again in 15 minutes.' };

  const row = await db.user.findUnique({ where: { id: user.id }, select: { passwordHash: true } });
  if (row && (await bcrypt.compare(password, row.passwordHash))) return { ok: true };

  await writeAudit({
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    action: 'password_change',
    entity: FAILED_ENTITY,
    entityId: String(user.id),
    location: 'Password confirmation',
    changes: { reason: 'wrong_password' },
  });
  return { ok: false, message: 'Your password is not correct.' };
}
