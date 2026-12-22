'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Play, Search, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { MediaArtwork } from '@/components/MediaArtwork';
import { usePreferences } from '@/components/PreferencesProvider';
import type { MediaItem } from '@/lib/types';

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
}

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'free', label: 'Free in-app' },
  { id: 'anime', label: 'Anime' },
  { id: 'movie', label: 'Movies' },
  { id: 'tv', label: 'TV shows' },
] as const;

export function CommandSearchModal({ open, onClose }: CommandSearchModalProps) {
  const router = useRouter();
  const { region, language } = usePreferences();
  const prefersReducedMotion = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const [query, setQuery] = useState('');
  const [type, setType] = useState<string>('all');
  const [results, setResults] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      const timer = setTimeout(() => inputRef.current?.focus(), 20);
      return () => clearTimeout(timer);
    }
    previousFocusRef.current?.focus?.();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams({ q: trimmed, type, region, language });
      fetch(`/api/search?${params.toString()}`)
        .then((r) => r.json())
        .then((data: { results?: MediaItem[] }) => setResults((data.results ?? []).slice(0, 12)))
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 260);

    return () => clearTimeout(timer);
  }, [open, query, type, region, language]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onClose();
    router.push(
      `/search?q=${encodeURIComponent(query.trim())}${type !== 'all' ? `&type=${type}` : ''}`
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Search Cinetra catalog"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-16 backdrop-blur-md sm:pt-24"
        >
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: -8 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.99, y: -6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-[20px] border border-control-border bg-surface shadow-elevation"
          >
            <form onSubmit={handleSubmit} className="flex items-center gap-3 border-b border-hairline px-4 py-3.5">
              <Search className="h-5 w-5 shrink-0 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
              <label htmlFor="command-search-input" className="sr-only">
                Search anime, movies, and TV shows
              </label>
              <input
                ref={inputRef}
                id="command-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search anime, films, series…"
                className="min-w-0 flex-1 bg-transparent text-base text-ink placeholder-ink-muted focus:outline-none sm:text-sm"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-[color,background-color] duration-150 hover:bg-hover-surface hover:text-ink"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5 border-b border-hairline px-4 py-2.5">
              {FILTER_TABS.map((tab) => {
                const active = type === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setType(tab.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-[color,background-color] duration-150 ${
                      active
                        ? 'bg-accent text-on-accent'
                        : 'bg-elevated text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="max-h-[58vh] overflow-y-auto overscroll-contain p-3">
              {loading ? (
                <div className="space-y-2 p-2">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div key={idx} className="h-16 animate-pulse rounded-xl bg-elevated" />
                  ))}
                </div>
              ) : !query.trim() ? (
                <div className="px-3 py-8 text-center text-sm text-ink-muted">
                  Type a title or keyword. Press <kbd className="rounded border border-hairline bg-elevated px-1.5 py-0.5 text-xs text-ink-secondary">Enter</kbd> to see all results.
                </div>
              ) : results.length === 0 ? (
                <div className="px-3 py-8 text-center text-sm text-ink-muted">
                  No matches for &ldquo;{query.trim()}&rdquo;. Try another title or switch filters.
                </div>
              ) : (
                <ul className="space-y-1.5">
                  {results.map((item) => (
                    <li key={`${item.source}-${item.mediaType}-${item.id}`}>
                      <Link
                        href={item.watchHref || item.href}
                        onClick={onClose}
                        className="flex items-center gap-3.5 rounded-xl p-2 transition-[background-color] duration-150 hover:bg-elevated"
                      >
                        <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded-lg bg-canvas outline-1 -outline-offset-1 outline-white/10">
                          <MediaArtwork src={item.posterUrl} alt={item.title} sizes="48px" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink">{item.title}</p>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-ink-muted tabular-nums">
                            <span className="capitalize">{item.mediaType}</span>
                            {item.releaseYear && <span>· {item.releaseYear}</span>}
                            {item.playableInApp && (
                              <span className="inline-flex items-center gap-1 rounded bg-free-soft px-1.5 py-0.5 text-[10px] font-semibold text-free">
                                <Play className="h-2.5 w-2.5 fill-current" />
                                Free in-app
                              </span>
                            )}
                          </div>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
