'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { KeyRound, LogOut, Menu, X } from 'lucide-react';
import { logoutAction } from '@/app/actions/auth';
import { navFor } from '@/lib/nav';
import { cn } from '@/lib/utils';

type Props = {
  user: { name: string; email: string; isOwner?: boolean };
  children: React.ReactNode;
};
export default function PortalShell({ user, children }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false); // mobile menu
  const nav = navFor(user.isOwner === true); // owner-only links are hidden for everybody else

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
  const initials = user.name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <div className="min-h-screen lg:pl-72">
      {/* dark overlay behind the mobile menu */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-brand-navy text-white transition-transform duration-300 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-6">
          <span className="text-lg font-bold tracking-wide">USIMPORTDATA</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav
          aria-label="Portal"
          className="flex-1 space-y-6 overflow-y-auto px-3 pb-6 pt-2 no-scrollbar"
        >
          {nav.map((group, i) => (
            <div key={group.title ?? i}>
              {group.title && (
                <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-white/40">
                  {group.title}
                </p>
              )}
              <ul className="space-y-1">
                {group.items.map(({ label, href, icon: Icon, ready }) => {
                  const base =
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition';
                  if (!ready) {
                    return (
                      <li key={href}>
                        <span
                          aria-disabled="true"
                          className={cn(base, 'cursor-not-allowed text-white/35')}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                          {label}
                          <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase">
                            Soon
                          </span>
                        </span>
                      </li>
                    );
                  }
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        onClick={() => setOpen(false)}
                        aria-current={isActive(href) ? 'page' : undefined}
                        className={cn(
                          base,
                          isActive(href)
                            ? 'bg-white/15 text-white'
                            : 'text-white/75 hover:bg-white/10 hover:text-white',
                        )}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-xl sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-600 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <p className="text-sm font-semibold text-brand-navy">
            Enhancing US Trade Data &amp; Opportunities
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold leading-tight text-slate-900">{user.name}</p>
            <p className="text-xs text-slate-500">{user.email}</p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-full bg-linear-to-br from-brand-red to-brand-navy text-sm font-bold text-white">
            {initials}
          </span>
          <Link
            href="/change-password"
            className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-700 transition hover:border-brand-red/40 hover:text-brand-red"
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Password</span>
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-700 transition hover:border-brand-red/40 hover:text-brand-red"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
