'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Check, ChevronDown, Globe, Menu, Search, Settings, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { CommandSearchModal } from '@/components/CommandSearchModal';
import { usePreferences } from '@/components/PreferencesProvider';
import type { ProviderStatus } from '@/lib/types';

const REGIONS = [
  { code: 'US', label: 'US', name: 'United States' },
  { code: 'PH', label: 'PH', name: 'Philippines' },
  { code: 'GB', label: 'UK', name: 'United Kingdom' },
  { code: 'CA', label: 'CA', name: 'Canada' },
  { code: 'JP', label: 'JP', name: 'Japan' },
  { code: 'AU', label: 'AU', name: 'Australia' },
];

const NAV_LINKS = [
  { href: '/', label: 'Discover' },
  { href: '/browse/free', label: 'Free' },
  { href: '/browse/anime', label: 'Anime' },
  { href: '/browse/movies', label: 'Movies' },
  { href: '/browse/tv', label: 'Series' },
  { href: '/schedule', label: 'Schedule' },
  { href: '/library', label: 'Library' },
];

export function Navbar({ status: _status }: { status: ProviderStatus }) {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const { region, setRegion } = usePreferences();

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [regionOpen, setRegionOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const regionRef = useRef<HTMLDivElement>(null);
  const regionButtonRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!regionOpen) return;

    const onPointerDown = (e: MouseEvent) => {
      if (regionRef.current && !regionRef.current.contains(e.target as Node)) {
        setRegionOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setRegionOpen(false);
        regionButtonRef.current?.focus();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const activeIdx = optionRefs.current.findIndex((el) => el === document.activeElement);
        const nextIdx =
          e.key === 'ArrowDown'
            ? (activeIdx + 1) % REGIONS.length
            : (activeIdx - 1 + REGIONS.length) % REGIONS.length;
        optionRefs.current[nextIdx]?.focus();
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [regionOpen]);

  const handleRegionSelect = (nextRegion: string) => {
    setRegion(nextRegion);
    setRegionOpen(false);
    regionButtonRef.current?.focus();
    router.refresh();
  };

  const activeRegion = REGIONS.find((r) => r.code === region) ?? REGIONS[0];

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-200 ease-out ${
          scrolled || mobileOpen
            ? 'border-b border-hairline bg-canvas/90 backdrop-blur-xl'
            : 'border-b border-transparent bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="text-sm font-semibold tracking-[0.22em] text-ink uppercase"
            >
              CINETRA
            </Link>

            <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
              {NAV_LINKS.map((link) => {
                const active =
                  link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`relative px-3 py-2 text-sm font-medium transition-[color] duration-150 ${
                      active ? 'text-ink' : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {link.label}
                    {active && (
                      <motion.span
                        layoutId="nav-active-indicator"
                        className="absolute inset-x-3 bottom-0 h-[2px] bg-ink"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {/* Search Button */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search catalog (Ctrl+K)"
              className="flex h-9 items-center gap-2 rounded-lg border border-control-border bg-black/50 px-3 text-xs font-medium text-ink-secondary backdrop-blur-md transition-[color,background-color,transform] duration-150 ease-out hover:bg-elevated hover:text-ink active:scale-[0.96]"
            >
              <Search className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden font-mono text-[10px] text-ink-muted md:inline">⌘K</kbd>
            </button>

            {/* Custom Region Dropdown */}
            <div ref={regionRef} className="relative hidden sm:block">
              <button
                ref={regionButtonRef}
                type="button"
                onClick={() => setRegionOpen((v) => !v)}
                aria-haspopup="listbox"
                aria-expanded={regionOpen}
                aria-label={`Watch region: ${activeRegion.name}`}
                className="flex h-9 items-center gap-2 rounded-lg border border-control-border bg-black/50 px-3 text-xs font-medium text-ink backdrop-blur-md transition-[color,background-color,transform] duration-150 ease-out hover:bg-elevated active:scale-[0.96]"
              >
                <Globe className="h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={1.75} />
                <span className="font-mono">{activeRegion.label}</span>
                <ChevronDown
                  strokeWidth={1.75}
                  className={`h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform duration-150 ${
                    regionOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {regionOpen && (
                  <motion.div
                    role="listbox"
                    aria-label="Select watch region"
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
                    animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -4 }}
                    transition={{ duration: 0.14, ease: 'easeOut' }}
                    style={{ transformOrigin: 'top right' }}
                    className="absolute right-0 z-50 mt-2 w-52 overflow-hidden overscroll-contain rounded-xl border border-control-border bg-surface/95 p-1.5 backdrop-blur-xl shadow-elevation"
                  >
                    {REGIONS.map((item, idx) => {
                      const selected = item.code === region;
                      return (
                        <button
                          key={item.code}
                          ref={(el) => {
                            optionRefs.current[idx] = el;
                          }}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => handleRegionSelect(item.code)}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-[background-color,color] duration-150 ${
                            selected
                              ? 'bg-elevated font-semibold text-ink'
                              : 'text-ink-secondary hover:bg-elevated/60 hover:text-ink'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="w-6 font-mono text-[11px] text-ink-muted">
                              {item.label}
                            </span>
                            <span>{item.name}</span>
                          </span>
                          {selected && <Check className="h-3.5 w-3.5 text-ink" strokeWidth={2} />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Settings Button */}
            <Link
              href="/settings"
              aria-label="Settings"
              title="Settings"
              className={`flex h-9 w-9 items-center justify-center rounded-lg border backdrop-blur-md transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.96] ${
                pathname === '/settings'
                  ? 'border-ink bg-elevated text-ink'
                  : 'border-control-border bg-black/50 text-ink-secondary hover:bg-elevated hover:text-ink'
              }`}
            >
              <Settings className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            </Link>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-control-border bg-black/50 text-ink-secondary backdrop-blur-md lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Menu className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="max-h-[70vh] overflow-y-auto overscroll-contain border-t border-hairline bg-canvas px-4 py-4 lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const active =
                  link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active ? 'bg-elevated text-ink' : 'text-ink-secondary hover:bg-surface hover:text-ink'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>

            <div className="mt-4 border-t border-hairline pt-4">
              <p className="mb-2 px-1 font-mono text-[11px] font-medium tracking-[0.06em] text-ink-muted uppercase">
                Watch region
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {REGIONS.map((item) => {
                  const selected = item.code === region;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        handleRegionSelect(item.code);
                        setMobileOpen(false);
                      }}
                      className={`rounded-lg border px-2.5 py-2 font-mono text-xs font-medium ${
                        selected
                          ? 'border-ink bg-ink text-canvas'
                          : 'border-control-border bg-surface text-ink-secondary'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>
        )}
      </header>

      <CommandSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
