'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Sprout, User, X } from 'lucide-react';

interface SiteHeaderProps {
  isAuthenticated?: boolean;
}

const NAV_LINKS = [
  { href: '/explore', label: 'Explore' },
  { href: '/app/diagnose', label: 'Diagnostics' },
  { href: '/app/assistant', label: 'Assistant' },
  { href: '/app/voice', label: 'Voice' },
];

export function SiteHeader({ isAuthenticated = false }: SiteHeaderProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#182b2a]/[0.07] bg-[#f5f4ee]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-5 py-4 sm:px-8">
        {/* Zone 1: Single-line brand mark */}
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 font-semibold tracking-tight text-[#182b2a] text-[17px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2d7a56]"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#182b2a]/15 bg-white/80 text-[#2d7a56]">
            <Sprout className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>Plant Scientist</span>
        </Link>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap shrink-0 text-[14px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2d7a56] ${
                  active
                    ? 'text-[#182b2a] underline decoration-[#2d7a56] decoration-2 underline-offset-8'
                    : 'text-[#4c5e5a] hover:text-[#182b2a]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="hidden md:flex items-center shrink-0">
          <Link
            href={isAuthenticated ? '/app' : '/login'}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-full bg-[#2d7a56] px-5 py-2.5 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#236244] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2d7a56]"
          >
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAuthenticated ? 'Workspace' : 'Sign in'}</span>
          </Link>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#182b2a]/12 bg-white/80 text-[#182b2a] md:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Compact mobile nav drawer */}
      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#182b2a]/8 bg-[#f5f4ee] px-5 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-[15px] font-medium text-[#182b2a] hover:bg-[#182b2a]/5"
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-3">
              <Link
                href={isAuthenticated ? '/app' : '/login'}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#2d7a56] px-5 text-[14px] font-medium text-white"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                <span>{isAuthenticated ? 'Open Workspace' : 'Sign in with Email'}</span>
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
