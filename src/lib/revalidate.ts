type Result = { ok: boolean; error?: string };

// Asks the public site to refresh the pages that use these tags. Never throws:
// a failed refresh must not undo a save that already succeeded.
export async function revalidatePublicSite(tagList: string[]): Promise<Result> {
  const base = process.env.PUBLIC_SITE_URL;
  const secret = process.env.REVALIDATE_SECRET;
  if (!base || !secret) return { ok: false, error: 'site refresh is not configured' };

  try {
    const res = await fetch(new URL('/api/revalidate', base), {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-revalidate-secret': secret },
      body: JSON.stringify({ tags: tagList }),
      signal: AbortSignal.timeout(5000), // never wait more than 5 seconds
      cache: 'no-store',
    });
    if (!res.ok) return { ok: false, error: `the site answered ${res.status}` };
    return { ok: true };
  } catch {
    return { ok: false, error: 'the site could not be reached' };
  }
}
