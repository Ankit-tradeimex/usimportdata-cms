'use client';

import { useEffect } from 'react';
import { proveDevice } from '@/lib/device-client';

/*
  Keeps the proof cookie fresh while a CMS page is open, so saving never fails because the proof ran out.
  It asks for a new proof every 15 seconds, and when the tab comes back to the front.
  These requests do NOT count as activity for the idle limit (only real page loads and actions do).
  If the browser can no longer prove it holds the key, it goes to the /device page, which explains what to do.
*/
const EVERY_MS = 15 * 1000;

export default function ProofKeeper() {
  useEffect(() => {
    let busy = false;

    async function refresh() {
      if (busy) return;
      busy = true;
      try {
        const result = await proveDevice();
        if (result === 'ok' || result === 'offline') return; // offline: simply try again next time
        const here = window.location.pathname + window.location.search;
        window.location.assign(`/device?next=${encodeURIComponent(here)}`);
      } finally {
        busy = false;
      }
    }

    const timer = window.setInterval(refresh, EVERY_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    const onFocus = () => void refresh();

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onFocus);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onFocus);
    };
  }, []);

  return null;
}
