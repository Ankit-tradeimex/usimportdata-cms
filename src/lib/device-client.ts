/*
  Browser side of the device proof. Only call these functions from client components.

  The private key is made with the browser's own crypto and marked NOT exportable, so nothing (not even
  this site's own code, and not the developer tools) can read it out. It is kept in this browser's IndexedDB.
*/

const DB_NAME = 'cms-device';
const STORE = 'keys';
const KEY_ID = 'session-key';
const SIGN = { name: 'ECDSA', hash: 'SHA-256' } as const;

export type DeviceResult =
  | 'ok'
  | 'unsupported' // this browser cannot keep a secret key (or the page is not https / localhost)
  | 'login_again' // not logged in, or too late to give this session a key
  | 'no_key' // the session has a key, but this browser does not have it
  | 'invalid' // the server refused the proof
  | 'offline'; // could not reach the server (try again later)

export function deviceSupported() {
  return (
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    Boolean(window.crypto?.subtle) &&
    typeof window.indexedDB !== 'undefined'
  );
}

/* ---------- IndexedDB (one small store holding the private key) ---------- */
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveKey(key: CryptoKey) {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(key, KEY_ID);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function readKey(): Promise<CryptoKey | null> {
  const db = await openDb();
  try {
    return await new Promise<CryptoKey | null>((resolve, reject) => {
      const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(KEY_ID);
      request.onsuccess = () => resolve((request.result as CryptoKey | undefined) ?? null);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

/* ---------- helpers ---------- */
const toBase64Url = (buffer: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

async function sign(privateKey: CryptoKey, text: string) {
  return toBase64Url(await crypto.subtle.sign(SIGN, privateKey, new TextEncoder().encode(text)));
}

async function call(url: string, body?: unknown) {
  const response = await fetch(url, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
    credentials: 'same-origin',
  });
  const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  return { status: response.status, data };
}

/*
  Gets (or refreshes) the proof cookie.
    - first time for this login: makes the key, saves it here, registers its public half with the server
    - every other time: signs a fresh challenge with the saved key
*/
export async function proveDevice(): Promise<DeviceResult> {
  if (!deviceSupported()) return 'unsupported';

  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const first = await call('/api/device/challenge');
      if (first.status === 401) return 'login_again';
      const challenge = typeof first.data?.challenge === 'string' ? first.data.challenge : '';
      if (first.status !== 200 || !challenge) return 'invalid';

      /* a new login: make the key and register it */
      if (first.data?.registered === false) {
        const pair = await crypto.subtle.generateKey(
          { name: 'ECDSA', namedCurve: 'P-256' },
          false,
          ['sign', 'verify'],
        );
        const jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
        await saveKey(pair.privateKey); // saved BEFORE the server learns about it, so a session never has a key nobody holds
        const done = await call('/api/device/register', {
          publicKey: { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y },
          challenge,
          signature: await sign(pair.privateKey, challenge),
        });
        if (done.status === 200) return 'ok';
        if (done.status === 401 || done.status === 403) return 'login_again';
        if (done.status === 400 && attempt === 0) continue; // the challenge was too old: ask again
        return 'invalid';
      }

      /* every other time: prove it still holds the key */
      const key = await readKey();
      if (!key) return 'no_key';
      const done = await call('/api/device/prove', {
        challenge,
        signature: await sign(key, challenge),
      });
      if (done.status === 200) return 'ok';
      if (done.status === 400 && attempt === 0) continue; // the challenge was too old: ask again
      if (done.status === 401)
        return done.data?.error === 'not_logged_in' ? 'login_again' : 'invalid';
      return 'invalid';
    }
    return 'invalid';
  } catch {
    return 'offline';
  }
}
