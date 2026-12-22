'use client';

import Link from 'next/link';
import { Bookmark, Check, Film, Pause, Play } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { MediaArtwork } from '@/components/MediaArtwork';
import { usePreferences } from '@/components/PreferencesProvider';
import { useToast } from '@/components/ToastProvider';
import { TrailerModal } from '@/components/TrailerModal';
import type { MediaItem } from '@/lib/types';

interface HeroSpotlightProps {
  items: MediaItem[];
}

export function HeroSpotlight({ items }: HeroSpotlightProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const { autoRotateHero, isInMyList, toggleMyList, restoreToMyList } = usePreferences();
  const { showToast } = useToast();

  useEffect(() => {
    if (items.length <= 1 || trailerKey || paused || !autoRotateHero || prefersReducedMotion) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 8500);
    return () => clearInterval(timer);
  }, [items.length, trailerKey, paused, autoRotateHero, prefersReducedMotion]);

  if (!items || items.length === 0) return null;

  const current = items[activeIndex % items.length];
  const saved = isInMyList(current.source, current.id);

  const handleToggleSave = () => {
    const added = toggleMyList(current);
    if (added) {
      showToast({ message: `Saved "${current.title}" to Watchlist` });
    } else {
      showToast({
        message: `Removed "${current.title}" from Watchlist`,
        actionLabel: 'Undo',
        onAction: () => restoreToMyList(current),
      });
    }
  };

  return (
    <>
      <section className="relative flex min-h-[92svh] w-full flex-col justify-end overflow-hidden bg-canvas">
        {/* Full-bleed vivid cinema photography */}
        <div className="absolute inset-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${current.source}-${current.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.9 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className="absolute inset-0"
            >
              <MediaArtwork
                src={current.backdropUrl || current.posterUrl}
                alt=""
                sizes="100vw"
                priority
                variant="backdrop"
              />
            </motion.div>
          </AnimatePresence>

          {/* Feathered bottom-left & tall smooth top vignette (zero seam at navbar) */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/65 via-black/25 to-transparent" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-canvas via-canvas/35 to-transparent" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-canvas/90 via-canvas/35 to-transparent" />
        </div>

        {/* Bottom Editorial Lockup + Filmstrip Switcher */}
        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col justify-between gap-8 px-4 pt-32 pb-12 sm:px-6 lg:flex-row lg:items-end lg:px-8 lg:pb-14">
          <div className="max-w-2xl">
            <p className="font-mono text-xs tracking-[0.08em] text-ink-secondary uppercase tabular-nums">
              {String(activeIndex + 1).padStart(2, '0')} /{' '}
              {String(items.length).padStart(2, '0')}
              {' · '}
              {current.mediaType.toUpperCase()}
              {current.releaseYear ? ` · ${current.releaseYear}` : ''}
              {current.rating ? ` · ★ ${current.rating.toFixed(1)}` : ''}
              {current.playableInApp ? ' · FREE IN-APP' : ''}
            </p>

            <h1 className="mt-3 text-4xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance text-ink sm:text-6xl lg:text-[68px]">
              {current.title}
            </h1>

            {current.overview && (
              <p className="mt-4 line-clamp-2 max-w-[48ch] text-sm leading-[1.55] text-pretty text-ink-secondary sm:text-base">
                {current.overview}
              </p>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={current.watchHref || current.href}
                className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-on-accent transition-[background-color,transform] duration-150 ease-out hover:bg-accent-hover active:scale-[0.96]"
              >
                <Play className="h-4 w-4 translate-x-[0.5px] fill-current" strokeWidth={1.75} />
                <span>{current.watchHref ? 'Play free' : 'Explore title'}</span>
              </Link>

              {current.trailerYoutubeKey && (
                <button
                  type="button"
                  onClick={() => setTrailerKey(current.trailerYoutubeKey ?? null)}
                  className="inline-flex items-center gap-2 rounded-full border border-control-border bg-black/50 px-5 py-3 text-sm font-medium text-ink backdrop-blur-md transition-[background-color,transform] duration-150 ease-out hover:bg-elevated active:scale-[0.96]"
                >
                  <Film className="h-4 w-4" strokeWidth={1.75} />
                  <span>Trailer</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleSave}
                className="inline-flex items-center gap-2 rounded-full border border-control-border bg-black/50 px-5 py-3 text-sm font-medium text-ink backdrop-blur-md transition-[background-color,transform] duration-150 ease-out hover:bg-elevated active:scale-[0.96]"
              >
                {saved ? (
                  <Check className="h-4 w-4 text-free" strokeWidth={2} />
                ) : (
                  <Bookmark className="h-4 w-4" strokeWidth={1.75} />
                )}
                <span>{saved ? 'Saved' : 'Watchlist'}</span>
              </button>
            </div>
          </div>

          {/* Minimal Filmstrip Switcher */}
          {items.length > 1 && (
            <div className="flex items-center gap-3 self-start lg:self-end">
              <div className="flex items-center gap-1.5" role="group" aria-label="Spotlight titles">
                {items.map((slide, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={`${slide.source}-${slide.id}`}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      title={slide.title}
                      aria-label={`Show ${slide.title} (${idx + 1} of ${items.length})`}
                      aria-pressed={isActive}
                      className="group py-2"
                    >
                      <span
                        className={`block h-[3px] rounded-full transition-[width,background-color] duration-200 ${
                          isActive
                            ? 'w-9 bg-ink'
                            : 'w-5 bg-white/30 group-hover:bg-white/60'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-pressed={paused}
                aria-label={paused ? 'Resume spotlight rotation' : 'Pause spotlight rotation'}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-control-border bg-black/50 text-ink-secondary backdrop-blur-md transition-[color,background-color] duration-150 hover:bg-elevated hover:text-ink"
              >
                {paused ? (
                  <Play className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
              </button>
            </div>
          )}
        </div>
      </section>

      <TrailerModal
        youtubeKey={trailerKey}
        title={current.title}
        onClose={() => setTrailerKey(null)}
      />
    </>
  );
}
