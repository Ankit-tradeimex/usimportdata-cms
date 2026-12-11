import { db } from '@/lib/db';
import { isChallengeValid, normalizePublicKey, verifySignature } from '@/lib/device';
import { reply, sameOrigin, setProofCookie } from '@/lib/device-http';
import { getActiveSession } from '@/lib/session';

// a session can only get its key right after login. Later, it would let a copied cookie claim the session.
const REGISTER_WINDOW_MS = 10 * 60 * 1000;

// POST /api/device/register { publicKey, challenge, signature }
// The browser sends the public half of its new key and proves it holds the private half by signing the challenge.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ ok: false, error: 'forbidden' }, 403);

  const active = await getActiveSession();
  if (!active) return reply({ ok: false, error: 'not_logged_in' }, 401);
  const { session, tokenHash } = active;

  if (session.devicePublicKey) return reply({ ok: false, error: 'already_registered' }, 409);
  if (Date.now() - session.createdAt.getTime() > REGISTER_WINDOW_MS) {
    return reply({ ok: false, error: 'login_again' }, 403);
  }

  const body = (await request.json().catch(() => null)) as {
    publicKey?: unknown;
    challenge?: unknown;
    signature?: unknown;
  } | null;
  const publicKey = normalizePublicKey(body?.publicKey);
  const challenge = typeof body?.challenge === 'string' ? body.challenge : '';
  const signature = typeof body?.signature === 'string' ? body.signature : '';

  if (
    !publicKey ||
    !isChallengeValid(challenge, tokenHash) ||
    !verifySignature(publicKey, challenge, signature)
  ) {
    return reply({ ok: false, error: 'invalid' }, 400);
  }

  // only the first key wins: the update succeeds only while no key is saved
  const bound = await db.session.updateMany({
    where: { id: session.id, devicePublicKey: null },
    data: { devicePublicKey: publicKey, deviceBoundAt: new Date() },
  });
  if (bound.count !== 1) return reply({ ok: false, error: 'already_registered' }, 409);

  await setProofCookie(tokenHash);
  return reply({ ok: true });
}
