import { makeChallenge } from '@/lib/device';
import { reply } from '@/lib/device-http';
import { getActiveSession } from '@/lib/session';

// GET /api/device/challenge: a fresh challenge for the browser to sign
export async function GET() {
  const active = await getActiveSession();
  if (!active) return reply({ ok: false, error: 'not_logged_in' }, 401);

  return reply({
    ok: true,
    challenge: makeChallenge(active.tokenHash),
    registered: Boolean(active.session.devicePublicKey), // false = this session still needs its key
  });
}
