import { writeAudit } from '@/lib/audit';
import { isChallengeValid, verifySignature } from '@/lib/device';
import { reply, sameOrigin, setProofCookie } from '@/lib/device-http';
import { getActiveSession } from '@/lib/session';

// POST /api/device/prove { challenge, signature }
// The browser signs the challenge with the secret key it made at login. If the signature is right,
// it gets a one-minute proof cookie. A copied session cookie has no key, so it can never get one.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ ok: false, error: 'forbidden' }, 403);

  const active = await getActiveSession();
  if (!active) return reply({ ok: false, error: 'not_logged_in' }, 401);
  const { session, tokenHash } = active;

  if (!session.devicePublicKey) return reply({ ok: false, error: 'not_registered' }, 409);

  const body = (await request.json().catch(() => null)) as {
    challenge?: unknown;
    signature?: unknown;
  } | null;
  const challenge = typeof body?.challenge === 'string' ? body.challenge : '';
  const signature = typeof body?.signature === 'string' ? body.signature : '';

  // an old or invalid challenge is not an attack, the browser just asks for a new one
  if (!isChallengeValid(challenge, tokenHash))
    return reply({ ok: false, error: 'challenge_expired' }, 400);

  if (!verifySignature(session.devicePublicKey, challenge, signature)) {
    // someone has this session's cookie but not its key
    await writeAudit({
      userId: session.user.id,
      userName: session.user.name,
      userEmail: session.user.email,
      action: 'device_rejected',
      entity: 'session',
      entityId: String(session.id),
      location: 'Device check',
      changes: { reason: 'bad_signature' },
    });
    return reply({ ok: false, error: 'invalid' }, 401);
  }

  await setProofCookie(tokenHash);
  return reply({ ok: true });
}
