'use client';

import Link from 'next/link';
import { Play, X } from 'lucide-react';
import { MediaArtwork } from '@/components/MediaArtwork';
import { usePreferences } from '@/components/PreferencesProvider';
import { useToast } from '@/components/ToastProvider';

export function ContinueWatchingRail() {
  const { hydrated, continueWatching, removeContinueWatching, restoreContinueWatching } =
    usePreferences();
  const { showToast } = useToast();

  if (!hydrated || continueWatching.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl">
          Continue watching
        </h2>
        <Link
          href="/library"
          className="text-xs font-medium tracking-[0.04em] text-ink-secondary uppercase transition-[color] duration-150 hover:text-ink"
        >
          Manage library
        </Link>
      </div>

      <div className="scroll-hide flex gap-4 overflow-x-auto pr-8 pb-2">
        {continueWatching.map((entry) => {
          const pct =
            entry.durationSeconds > 0
              ? Math.min(100, Math.max(4, Math.round((entry.progressSeconds / entry.durationSeconds) * 100)))
              : 0;

          return (
            <div key={entry.key} className="group relative w-64 shrink-0">
              <Link
                href={entry.watchHref}
                className="relative block aspect-video w-full overflow-hidden rounded-[6px] bg-surface outline-1 -outline-offset-1 outline-white/10"
              >
                <MediaArtwork
                  src={entry.posterUrl}
                  alt={entry.title}
                  variant="backdrop"
                  className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 flex h-9 w-9 items-center justify-center rounded-full bg-accent text-on-accent transition-transform duration-200 ease-out group-hover:scale-105">
                  <Play className="h-3.5 w-3.5 translate-x-[0.5px] fill-current" />
                </div>

                {pct > 0 && (
                  <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/20">
                    <div className="h-full bg-ink" style={{ width: `${pct}%` }} />
                  </div>
                )}
              </Link>

              <button
                type="button"
                onClick={() => {
                  removeContinueWatching(entry.key);
                  showToast({
                    message: `Removed "${entry.title}" from history`,
                    actionLabel: 'Undo',
                    onAction: () => restoreContinueWatching(entry),
                  });
                }}
                aria-label={`Remove ${entry.title} from Continue Watching`}
                className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-ink-secondary opacity-0 backdrop-blur-sm transition-[opacity,color] duration-150 group-hover:opacity-100 focus-visible:opacity-100 hover:text-ink"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>

              <Link href={entry.watchHref} className="mt-2 block min-w-0">
                <p className="truncate text-sm font-medium text-ink">{entry.title}</p>
                <p className="mt-0.5 truncate font-mono text-[11px] text-ink-muted tabular-nums">
                  {entry.episodeTitle
                    ? `EP ${entry.episodeNumber} · ${entry.episodeTitle}`
                    : entry.mediaType.toUpperCase()}
                </p>
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
