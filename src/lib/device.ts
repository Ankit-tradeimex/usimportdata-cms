import {
  createHash,
  createHmac,
  createPublicKey,
  randomBytes,
  timingSafeEqual,
  verify,
} from 'node:crypto';

/*
  Device proof: the building blocks (nothing here talks to the database or to cookies).

  How it works:
    - At login the browser makes a key pair. The private key can never leave the browser.
      The public key is saved with the session (sessions.devicePublicKey).
    - The server hands out a CHALLENGE (a signed, short-lived random text).
    - The browser signs the challenge with its private key. The server checks the signature with the saved public key.
    - If it is right, the server sets a PROOF cookie that lasts 45 seconds. A page that stays open asks for a
      new one every 15 seconds, so it never runs out while the real browser is in use.
    - A copied session cookie has no key behind it, so it can never get a proof cookie.

  Needs the environment variable SESSION_SECRET (at least 32 random characters).
*/

const PROOF_SECONDS = 45;
const CHALLENGE_SECONDS = 120;

// the hash of a session token (the database keeps only this, never the token)
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

/*
  Emergency switch. The proof check is ON unless the environment variable DEVICE_PROOF is exactly "off".
  Only use it if a mistake locks everybody out (set it, redeploy, fix the problem, remove it again).
*/
export const deviceProofRequired = () => process.env.DEVICE_PROOF !== 'off';

export const sessionSecretReady = () => (process.env.SESSION_SECRET ?? '').length >= 32;

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) {
    throw new Error('SESSION_SECRET is missing or too short (use at least 32 random characters).');
  }
  return value;
}

const mac = (...parts: (string | number)[]) =>
  createHmac('sha256', secret()).update(parts.join('|')).digest('base64url');

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/* ---------- the proof cookie (lasts 45 seconds, tied to one session) ---------- */
export function makeProof(tokenHash: string) {
  const expires = Date.now() + PROOF_SECONDS * 1000;
  return { value: `${expires}.${mac('proof', tokenHash, expires)}`, maxAge: PROOF_SECONDS };
}

export function isProofValid(value: string | null | undefined, tokenHash: string) {
  if (!value) return false;
  const [expiresText, signature] = value.split('.');
  const expires = Number(expiresText);
  if (!signature || !Number.isFinite(expires) || expires < Date.now()) return false;
  return same(signature, mac('proof', tokenHash, expires));
}

/* ---------- the challenge (stateless: it carries its own signature) ---------- */
export function makeChallenge(tokenHash: string) {
  const issued = Date.now();
  const nonce = randomBytes(16).toString('base64url');
  return `${issued}.${nonce}.${mac('challenge', tokenHash, issued, nonce)}`;
}

export function isChallengeValid(challenge: string | null | undefined, tokenHash: string) {
  if (!challenge) return false;
  const [issuedText, nonce, signature] = challenge.split('.');
  const issued = Number(issuedText);
  if (!nonce || !signature || !Number.isFinite(issued)) return false;
  if (Date.now() - issued > CHALLENGE_SECONDS * 1000 || issued > Date.now() + 5000) return false;
  return same(signature, mac('challenge', tokenHash, issued, nonce));
}

/* ---------- the browser's public key ---------- */
// accepts only an ECDSA P-256 public key. Returns the clean JSON text to save, or null.
export function normalizePublicKey(input: unknown): string | null {
  let jwk: unknown = input;
  if (typeof input === 'string') {
    try {
      jwk = JSON.parse(input);
    } catch {
      return null;
    }
  }
  if (!jwk || typeof jwk !== 'object') return null;
  const { kty, crv, x, y } = jwk as Record<string, unknown>;
  const coordinate = /^[A-Za-z0-9_-]{43}$/;
  if (kty !== 'EC' || crv !== 'P-256') return null;
  if (typeof x !== 'string' || typeof y !== 'string' || !coordinate.test(x) || !coordinate.test(y))
    return null;
  try {
    createPublicKey({ key: { kty, crv, x, y }, format: 'jwk' }); // must be a real point on the curve
  } catch {
    return null;
  }
  return JSON.stringify({ kty, crv, x, y });
}

// is `signature` (base64url) the browser's signature of `challenge`?
export function verifySignature(publicKeyJson: string, challenge: string, signature: string) {
  try {
    const key = createPublicKey({ key: JSON.parse(publicKeyJson), format: 'jwk' });
    const raw = Buffer.from(signature, 'base64url');
    if (raw.length !== 64) return false; // r and s, 32 bytes each (what the browser produces)
    return verify('sha256', Buffer.from(challenge), { key, dsaEncoding: 'ieee-p1363' }, raw);
  } catch {
    return false;
  }
}
