import { createHash, randomBytes } from 'node:crypto';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { db } from '@/lib/db';
import { getRequestMeta } from '@/lib/audit';

import { SESSION_COOKIE } from '@/lib/constants';
const SESSION_HOURS = Number(process.env.SESSION_HOURS) || 12;
const SLIDE_AFTER_MS = 5 * 60 * 1000; // extend the session at most once every 5 minutes

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
const expiryFromNow = () => new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);

// the browser gets a random token, the database keeps only its hash
export async function createSession(userId: number) {
  const token = randomBytes(32).toString('base64url');
  const meta = await getRequestMeta();

  await db.session.create({
    data: { tokenHash: hashToken(token), userId, expiresAt: expiryFromNow(), ...meta },
  });

  // the real expiry lives in the database; the cookie only has to outlive it
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

// the logged-in user, or null. Cached for the length of one request.
export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt < new Date() || !session.user.active) return null;

  // while the person is active, keep the session going
  if (Date.now() - session.lastSeenAt.getTime() > SLIDE_AFTER_MS) {
    await db.session.update({
      where: { id: session.id },
      data: { lastSeenAt: new Date(), expiresAt: expiryFromNow() },
    });
  }

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    // read from the database on every request, never from the cookie. Only a real `true` counts as owner.
    isOwner: session.user.isOwner === true,
    mustChangePassword: session.user.mustChangePassword,
  };
});

// the hash of the session cookie of THIS browser, or null. Used to end every other session of a user.
export async function getCurrentTokenHash() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? hashToken(token) : null;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.delete(SESSION_COOKIE);
}
