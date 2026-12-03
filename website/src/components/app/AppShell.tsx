'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutGrid,
  LogOut,
  MessageSquare,
  ScanLine,
  Settings,
  Sprout,
} from 'lucide-react';
import { apiFetchJson } from '@/lib/apiClient';
import { BrandLogo } from '@/components/BrandLogo';
import type { AuthUser, ProfileResponse } from '@/lib/types';

interface AppShellProps {
  user: AuthUser;
  profile: ProfileResponse | null;
  children: React.ReactNode;
}

const PRIMARY_NAV = [
  { href: '/app', label: 'Dashboard', mobileLabel: 'Dashboard', icon: LayoutGrid, exact: true },
  { href: '/app/identify', label: 'Identify', mobileLabel: 'Identify', icon: ScanLine, exact: false },
  { href: '/app/assistant', label: 'AI Assistant', mobileLabel: 'AI', icon: MessageSquare, exact: false },
  { href: '/app/my-plants', label: 'My Plants', mobileLabel: 'My Plants', icon: Sprout, exact: false },
] as const;

const SECONDARY_NAV = [
  { href: '/app/settings', label: 'Settings', icon: Settings },
] as const;

function isRouteActive(pathname: string, href: string, exact = false): boolean {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function resolveMobileHeaderTitle(pathname: string): string {
  if (pathname === '/app') return 'Dashboard';
  if (pathname.startsWith('/app/identify') || pathname.startsWith('/app/diagnose')) return 'Identify';
  if (pathname.startsWith('/app/assistant')) return 'AI Assistant';
  if (pathname.startsWith('/app/my-plants') || pathname.startsWith('/app/crops')) return 'My Plants';
  if (pathname.startsWith('/app/settings') || pathname.startsWith('/app/profile')) return 'Settings';
  return 'Plant Scientist';
}

function getUserInitials(name: string, email: string): string {
  const source = name.trim() || email.trim();
  if (!source) return 'U';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AppShell({ user, profile, children }: AppShellProps) {
  const pathname = usePathname();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const displayName = profile?.full_name?.trim() || user.email.split('@')[0];
  const initials = getUserInitials(profile?.full_name || '', user.email);
  const mobileTitle = resolveMobileHeaderTitle(pathname);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [accountMenuOpen]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await apiFetchJson('/api/auth/logout', { method: 'POST' });
    } catch {
      // Cookie cleared server-side even if upstream logout fails
    } finally {
      window.location.assign('/login');
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F3] text-[#202B25]">
      {/* Fixed Desktop Sidebar (>=1024px) */}
      <aside
        aria-label="Primary sidebar"
        className="fixed inset-y-0 left-0 z-30 hidden w-[228px] flex-col justify-between border-r border-[#E5E8E3] bg-[#FFFFFF] lg:flex"
      >
        <div className="flex flex-col">
          {/* Crisp wordmark */}
          <div className="flex h-14 items-center border-b border-[#E5E8E3] px-4">
            <Link
              href="/app"
              className="inline-flex items-center gap-2.5 text-[12px] font-semibold tracking-[0.11em] text-[#202B25] uppercase transition-colors duration-150 hover:text-[#285B43] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43]"
            >
              <BrandLogo size={26} />
              <span>PLANT SCIENTIST</span>
            </Link>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Workspace navigation" className="flex flex-col gap-0.5 px-2.5 py-3">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(pathname, item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex h-9 items-center gap-2.5 rounded-md px-3 text-[14px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43] ${
                    active
                      ? 'bg-[#E9F0E9] text-[#285B43]'
                      : 'text-[#202B25] hover:bg-[#F1F4EF]'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-1.5 left-0 w-[2px] bg-[#285B43]"
                    />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? 'text-[#285B43]' : 'text-[#747D76]'}`}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Secondary Navigation, User Profile & Logout */}
        <div className="flex flex-col">
          <div className="mx-3 border-t border-[#E5E8E3]" />
          <nav aria-label="Account navigation" className="flex flex-col gap-0.5 px-2.5 py-3">
            {SECONDARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex h-9 items-center gap-2.5 rounded-md px-3 text-[14px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43] ${
                    active
                      ? 'bg-[#E9F0E9] text-[#285B43]'
                      : 'text-[#202B25] hover:bg-[#F1F4EF]'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-1.5 left-0 w-[2px] bg-[#285B43]"
                    />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? 'text-[#285B43]' : 'text-[#747D76]'}`}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Bottom User Profile & Logout */}
          <div className="border-t border-[#E5E8E3] p-3">
            <div className="flex items-center gap-2.5 px-1.5 py-1">
              <span
                aria-hidden="true"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#E5E8E3] bg-[#F7F7F3] text-[11px] font-semibold text-[#202B25]"
              >
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium leading-tight text-[#202B25]">
                  {displayName}
                </p>
                <p className="truncate text-[12px] leading-tight text-[#747D76]">{user.email}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="mt-2 flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium text-[#747D76] transition-colors duration-150 hover:bg-[#F1F4EF] hover:text-[#202B25] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43] disabled:opacity-60"
            >
              <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{loggingOut ? 'Signing out...' : 'Log out'}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Top Header (<1024px) */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E5E8E3] bg-[#FFFFFF] px-4 lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandLogo size={28} />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-[#747D76] uppercase">
              PLANT SCIENTIST
            </p>
            <p className="truncate text-[15px] font-semibold leading-tight text-[#202B25]">
              {mobileTitle}
            </p>
          </div>
        </div>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setAccountMenuOpen((prev) => !prev)}
            aria-expanded={accountMenuOpen}
            aria-haspopup="menu"
            aria-label="Account menu"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-2.5 text-[13px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43]"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#E9F0E9] text-[11px] font-semibold text-[#285B43]"
            >
              {initials}
            </span>
            <span className="max-w-[96px] truncate">{displayName}</span>
          </button>

          {accountMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-56 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] py-1.5 shadow-xs"
            >
              <div className="border-b border-[#E5E8E3] px-3 py-2">
                <p className="truncate text-[13px] font-medium text-[#202B25]">{displayName}</p>
                <p className="truncate text-[12px] text-[#747D76]">{user.email}</p>
              </div>
              <Link
                href="/app/settings"
                role="menuitem"
                onClick={() => setAccountMenuOpen(false)}
                className="flex min-h-[40px] items-center gap-2.5 px-3 text-[13px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF]"
              >
                <Settings className="h-4 w-4 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
                <span>Settings</span>
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex min-h-[40px] w-full items-center gap-2.5 px-3 text-left text-[13px] font-medium text-[#747D76] transition-colors duration-150 hover:bg-[#F1F4EF] hover:text-[#202B25] disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>{loggingOut ? 'Signing out...' : 'Log out'}</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="lg:pl-[228px]">
        <div className="mx-auto max-w-[1120px] px-6 py-6 pb-24 lg:px-8 lg:py-8 lg:pb-8">
          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation (<1024px) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E5E8E3] bg-[#FFFFFF] lg:hidden"
      >
        <div className="grid grid-cols-4">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(pathname, item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors duration-150 ${
                  active ? 'text-[#285B43]' : 'text-[#747D76] hover:text-[#202B25]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-4 top-0 h-[2px] bg-[#285B43]"
                  />
                )}
                <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span className="truncate">{item.mobileLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
