'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, ShieldAlert } from 'lucide-react';
import { leaveAction } from '@/app/actions/auth';
import { proveDevice, type DeviceResult } from '@/lib/device-client';

const MESSAGES: Record<Exclude<DeviceResult, 'ok'>, string> = {
  unsupported:
    "This browser can't create the secure key the portal needs. Use a current version of Chrome, Edge, Firefox or Safari, on https (or localhost).",
  login_again: 'Your login could not be secured. Please log in again.',
  no_key: "This browser doesn't hold the key for this login. Please log in again.",
  invalid: 'Your session could not be verified. Please log in again.',
  offline: "Can't reach the server. Check your connection and try again.",
};

// only a path inside this site, never another address and never this page itself
function safeNext() {
  const next = new URLSearchParams(window.location.search).get('next') || '/';
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/';
  if (next === '/device' || next.startsWith('/device?') || next.startsWith('/device/')) return '/';
  return next;
}

export default function DeviceCheck() {
  const [problem, setProblem] = useState<Exclude<DeviceResult, 'ok'> | null>(null);
  const started = useRef(false);

  async function run() {
    setProblem(null);
    const result = await proveDevice();
    if (result === 'ok') {
      window.location.replace(safeNext());
      return;
    }
    // tell the server, so a pasted cookie shows up in the audit log
    if (result === 'no_key')
      void fetch('/api/device/report', { method: 'POST', credentials: 'same-origin' }).catch(
        () => {},
      );
    setProblem(result);
  }

  useEffect(() => {
    if (started.current) return; // React runs effects twice in development
    started.current = true;
    void run();
  }, []);

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl sm:p-10">
        {problem === null ? (
          <>
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand-navy" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-semibold text-slate-900">Securing your session…</h1>
            <p className="mt-2 text-sm text-slate-500">This takes a moment.</p>
          </>
        ) : (
          <>
            <ShieldAlert className="mx-auto h-8 w-8 text-brand-red" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-semibold text-slate-900">
              Could not secure your session
            </h1>
            <p role="alert" className="mt-2 text-sm text-slate-600">
              {MESSAGES[problem]}
            </p>
            <div className="mt-6 flex flex-col gap-3">
              {problem === 'offline' && (
                <button
                  type="button"
                  onClick={() => void run()}
                  className="h-11 rounded-xl bg-linear-to-r from-brand-red to-brand-navy text-sm font-semibold text-white"
                >
                  Try again
                </button>
              )}
              {/* forgets the cookies in this browser only (see leaveAction), then goes to the login page */}
              <form action={leaveAction}>
                <button
                  type="submit"
                  className="h-11 w-full rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Back to login
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
