import { randomBytes } from 'node:crypto';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { db } from '@/lib/db';
import { getRequestMeta } from '@/lib/audit';

import { PROOF_COOKIE, SESSION_COOKIE } from '@/lib/constants';
import { deviceProofRequired, hashToken, isProofValid } from '@/lib/device';

/*
  Session limits.
  A session ends when ANY of these happens:
    - SESSION_HOURS (default 12) have passed since login. This is a hard limit, activity does not extend it.
    - IDLE_HOURS (default 2) have passed with no activity.
    - the user is deactivated, or logs out.
  A request from a different kind of browser than the one that logged in (see browserSignature) is
  refused, but the session itself is left alone, so the real user stays logged in.
*/
const SESSION_HOURS = Number(process.env.SESSION_HOURS) || 12;
const IDLE_HOURS = Number(process.env.IDLE_HOURS) || 2;
const TOUCH_AFTER_MS = 5 * 60 * 1000; // "last seen" is saved at most once every 5 minutes

const HOUR_MS = 60 * 60 * 1000;

/*
  A short label for the browser and system, for example "chrome|windows".
  It is NOT a secure identity (anyone can copy a User-Agent), it only stops a cookie that is
  pasted into a different kind of browser or system. It ignores version numbers, so a browser
  update during the day does not log anyone out.
*/
export function browserSignature(userAgent: string | null | undefined) {
  const ua = userAgent ?? '';
  const family = /Edg\//.test(ua)
    ? 'edge'
    : /OPR\/|Opera/.test(ua)
      ? 'opera'
      : /Firefox\/|FxiOS\//.test(ua)
        ? 'firefox'
        : /Chrome\/|CriOS\//.test(ua)
          ? 'chrome'
          : /Safari\//.test(ua)
            ? 'safari'
            : 'other';
  const os = /Windows NT/.test(ua)
    ? 'windows'
    : /Android/.test(ua)
      ? 'android'
      : /iPhone|iPad|iPod/.test(ua)
        ? 'ios'
        : /Mac OS X|Macintosh/.test(ua)
          ? 'mac'
          : /CrOS/.test(ua)
            ? 'chromeos'
            : /Linux|X11/.test(ua)
              ? 'linux'
              : 'other';
  return `${family}|${os}`;
}

// the browser gets a random token, the database keeps only its hash
export async function createSession(userId: number) {
  const token = randomBytes(32).toString('base64url');
  const meta = await getRequestMeta();

  await db.session.create({
    data: {
      tokenHash: hashToken(token),
      userId,
      // the hard end of the session. It is never moved forward.
      expiresAt: new Date(Date.now() + SESSION_HOURS * HOUR_MS),
      ...meta,
    },
  });

  // the cookie ends together with the session
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_HOURS * 60 * 60,
  });
}

// The live session of this browser (with its user), or null. It applies every check above.
// Cached for the length of one request.
export const getActiveSession = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const tokenHash = hashToken(token);
  const session = await db.session.findUnique({
    where: { tokenHash },
    include: { user: true },
  });
  if (!session) return null;

  const now = Date.now();
  const hardEnd = Math.min(
    session.expiresAt.getTime(),
    session.createdAt.getTime() + SESSION_HOURS * HOUR_MS,
  );
  const idleEnd = session.lastSeenAt.getTime() + IDLE_HOURS * HOUR_MS;

  let reason: string | null = null;
  if (!session.user.active) reason = 'user_inactive';
  else if (now >= hardEnd) reason = 'expired';
  else if (now >= idleEnd) reason = 'idle';
  else if (session.userAgent) {
    // the session was created from this kind of browser, it may only be used from it
    const { userAgent } = await getRequestMeta();
    if (browserSignature(userAgent) !== browserSignature(session.userAgent))
      reason = 'browser_changed';
  }

  if (reason === 'browser_changed') {
    // refuse this request only. The session is NOT deleted: otherwise anyone holding a copy of the cookie
    // could log the real user out just by trying it.
    console.warn(
      `Refused a request for the session of user ${session.userId}: different browser or system.`,
    );
    return null;
  }

  if (reason) {
    // an ended session (expired, idle or deactivated user) is deleted, so it can never be used again
    await db.session.deleteMany({ where: { tokenHash } });
    return null;
  }

  return { session, tokenHash };
});

// the logged-in user, or null. Cached for the length of one request.
export const getCurrentUser = cache(async () => {
  const active = await getActiveSession();
  if (!active) return null;
  const { session, tokenHash } = active;
  const { user } = session;

  // The session cookie alone is not enough. This browser must also hold the secret key made at login:
  //   - the session must have a key, and
  //   - the browser must show a fresh proof (the cms_proof cookie), which it can only get by signing with that key.
  // A copied session cookie has neither, so it ends up at the login page.
  if (deviceProofRequired()) {
    if (!session.devicePublicKey) return null;
    const proof = (await cookies()).get(PROOF_COOKIE)?.value;
    if (!isProofValid(proof, tokenHash)) return null;
  }

  // Remember that the person is active (this only affects the idle limit, not the hard end).
  // It happens here, not in getActiveSession, so the quiet proof renewals of an open tab do not count as activity.
  if (Date.now() - session.lastSeenAt.getTime() > TOUCH_AFTER_MS) {
    await db.session.update({ where: { id: session.id }, data: { lastSeenAt: new Date() } });
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    // read from the database on every request, never from the cookie. Only a real `true` counts as owner.
    isOwner: user.isOwner === true,
    mustChangePassword: user.mustChangePassword,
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
  jar.delete(PROOF_COOKIE);
}
