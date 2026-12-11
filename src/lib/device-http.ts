import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { PROOF_COOKIE } from '@/lib/constants';
import { makeProof } from '@/lib/device';

// answers of the /api/device/* endpoints are never cached
export function reply(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

// a POST must come from this same website (a second guard next to SameSite)
export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return true; // some browsers leave it out on same-site requests
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

// the three-minute proof cookie
export async function setProofCookie(tokenHash: string) {
  const proof = makeProof(tokenHash);
  (await cookies()).set(PROOF_COOKIE, proof.value, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: proof.maxAge,
  });
}
