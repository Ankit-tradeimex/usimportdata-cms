import type { cookies } from 'next/headers';

/*
  Cookie names and flags.
  In production the names start with "__Host-". The browser then only accepts such a cookie when it is
  Secure, has Path=/ and has no Domain, so another site or subdomain can neither set nor overwrite it.
  Locally (plain http) the names stay short, because "__Host-" needs https.
*/
const PRODUCTION = process.env.NODE_ENV === 'production';

export const SESSION_COOKIE = PRODUCTION ? '__Host-cms_session' : 'cms_session';
// short-lived cookie that is only given to a browser that proved it holds its secret key
export const PROOF_COOKIE = PRODUCTION ? '__Host-cms_proof' : 'cms_proof';

// the flags every login cookie gets (no "domain" on purpose: a __Host- cookie must not have one)
export const COOKIE_FLAGS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: PRODUCTION,
  path: '/',
};

type CookieJar = Awaited<ReturnType<typeof cookies>>;

/*
  Removes a cookie. cookies().delete() sends no "Secure" flag, and a browser ignores the removal of a
  "__Host-" cookie without it, so the cookie is overwritten with an empty, already expired one instead.
*/
export function clearCookie(jar: CookieJar, name: string) {
  jar.set(name, '', { ...COOKIE_FLAGS, maxAge: 0 });
}
