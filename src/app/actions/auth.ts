'use server';

import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { PROOF_COOKIE, SESSION_COOKIE, clearCookie } from '@/lib/constants';
import { db } from '@/lib/db';
import { writeAudit } from '@/lib/audit';
import { createSession, destroySession, getCurrentUser } from '@/lib/session';
import type { LoginState } from '@/types/auth';

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

// used when the email does not exist, so the answer takes the same time as a real check
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

const schema = z.object({
  email: z.email().max(190),
  password: z.string().min(1).max(200),
});

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({
    email: String(formData.get('email') ?? '')
      .trim()
      .toLowerCase(),
    password: String(formData.get('password') ?? ''),
  });
  const typedEmail = String(formData.get('email') ?? '')
    .trim()
    .toLowerCase()
    .slice(0, 190);

  if (!parsed.success) return { error: 'Enter a valid email and password.', email: typedEmail };
  const { email, password } = parsed.data;

  const user = await db.user.findUnique({ where: { email } });

  // 5 failed tries within 15 minutes block the login. A good login clears the count.
  const since = new Date(Math.max(Date.now() - WINDOW_MS, user?.lastLogin?.getTime() ?? 0));
  const failures = await db.auditLog.count({
    where: { action: 'login_failed', userEmail: email, createdAt: { gte: since } },
  });
  if (failures >= MAX_FAILURES) {
    return { error: 'Too many failed attempts. Try again in 15 minutes.', email };
  }

  const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !user.active || !passwordOk) {
    await writeAudit({
      userId: user?.id ?? null,
      userName: user?.name ?? 'Unknown',
      userEmail: email,
      action: 'login_failed',
      entity: 'user',
      entityId: user ? String(user.id) : null,
      location: 'Login page',
      changes: { reason: !user ? 'unknown_email' : !user.active ? 'inactive' : 'wrong_password' },
    });
    // same message for every case, so nobody can learn which emails exist
    return { error: 'Invalid email or password.', email };
  }

  await createSession(user.id);
  await db.user.update({ where: { id: user.id }, data: { lastLogin: new Date() } });
  await writeAudit({
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    action: 'login',
    entity: 'user',
    entityId: String(user.id),
    location: 'Login page',
  });

  // the browser now makes its secret key and proves it (src/app/device), then continues to the portal
  redirect('/device');
}

export async function logoutAction() {
  const user = await getCurrentUser();
  await destroySession();
  if (user) {
    await writeAudit({
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      action: 'logout',
      entity: 'user',
      entityId: String(user.id),
    });
  }
  redirect('/login');
}

/*
  "Back to login" on the /device page. It only forgets the cookies in THIS browser and does NOT end the session
  in the database. Otherwise anyone holding a copy of the cookie could log the real user out by pressing it.
*/
export async function leaveAction() {
  const jar = await cookies();
  clearCookie(jar, SESSION_COOKIE);
  clearCookie(jar, PROOF_COOKIE);
  redirect('/login');
}
