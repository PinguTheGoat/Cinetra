'use client';

import Link from 'next/link';
import { Bookmark, Download, Play, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { MediaArtwork } from '@/components/MediaArtwork';
import { MediaCard } from '@/components/MediaCard';
import { usePreferences } from '@/components/PreferencesProvider';
import { useToast } from '@/components/ToastProvider';

export default function LibraryPage() {
  const {
    hydrated,
    myList,
    continueWatching,
    removeContinueWatching,
    restoreContinueWatching,
    clearContinueWatching,
    exportLibraryJson,
    importLibraryJson,
  } = usePreferences();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const handleExport = () => {
    const json = exportLibraryJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cinetra-library-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast({ message: 'Library backup downloaded as JSON' });
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const res = importLibraryJson(text);
    if (res.ok) {
      showToast({ message: `Imported ${res.count} items into your library` });
    } else {
      showToast({ message: res.error || 'Unable to import backup file' });
    }
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
        <div className="h-9 w-48 animate-pulse rounded-lg bg-surface" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-6">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
            My library
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Stored locally in your browser — export or restore your backup anytime with zero login.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl border border-control-border bg-surface px-4 py-2 text-xs font-semibold text-ink transition-[background-color,transform] duration-150 hover:bg-elevated active:scale-[0.96]"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-control-border bg-surface px-4 py-2 text-xs font-semibold text-ink transition-[background-color,transform] duration-150 hover:bg-elevated active:scale-[0.96]"
          >
            <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Import JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImport}
            aria-label="Import Cinetra library JSON"
            className="sr-only"
          />
        </div>
      </div>

      {/* Continue Watching */}
      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl font-medium text-ink tabular-nums">
            Continue watching ({continueWatching.length})
          </h2>
          {continueWatching.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-danger transition-[background-color] duration-150 hover:bg-danger-soft"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Clear watch history</span>
            </button>
          )}
        </div>

        {continueWatching.length === 0 ? (
          <div className="rounded-[20px] border border-hairline bg-surface p-8 text-center">
            <p className="font-display text-lg font-medium text-ink">No playback history yet</p>
            <p className="mt-1 text-sm text-ink-secondary">
              Start watching any free film or anime episode to resume it here anytime.
            </p>
            <Link
              href="/browse/free"
              className="mt-4 inline-flex rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-on-accent"
            >
              Watch free now
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {continueWatching.map((entry) => {
              const pct =
                entry.durationSeconds > 0
                  ? Math.min(
                      100,
                      Math.max(4, Math.round((entry.progressSeconds / entry.durationSeconds) * 100))
                    )
                  : 0;
              return (
                <div key={entry.key} className="group relative">
                  <Link
                    href={entry.watchHref}
                    className="relative block aspect-video w-full overflow-hidden rounded-[6px] bg-surface outline-1 -outline-offset-1 outline-white/10"
                  >
                    <MediaArtwork src={entry.posterUrl} alt={entry.title} variant="backdrop" />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                      <Play className="h-7 w-7 fill-current text-ink" />
                    </div>
                    {pct > 0 && (
                      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/20">
                        <div className="h-full bg-ink" style={{ width: `${pct}%` }} />
                      </div>
                    )}
                  </Link>
                  <div className="pt-2">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={entry.watchHref}
                        className="min-w-0 truncate text-sm font-medium text-ink"
                      >
                        {entry.title}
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
                        aria-label={`Remove ${entry.title} from history`}
                        className="shrink-0 rounded p-1 text-ink-muted hover:text-ink"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                    {entry.episodeTitle && (
                      <p className="mt-0.5 truncate font-mono text-[11px] text-ink-muted tabular-nums">
                        EP {entry.episodeNumber} · {entry.episodeTitle}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Watchlist */}
      <section className="mt-12">
        <h2 className="mb-4 font-display text-2xl font-medium text-ink tabular-nums">
          Watchlist ({myList.length})
        </h2>

        {myList.length === 0 ? (
          <div className="rounded-[20px] border border-hairline bg-surface p-10 text-center">
            <Bookmark className="mx-auto h-8 w-8 text-ink-muted" strokeWidth={1.75} />
            <p className="mt-3 font-display text-lg font-medium text-ink">
              Your watchlist is empty
            </p>
            <p className="mt-1 text-sm text-ink-secondary">
              Save any anime, movie, or series to keep track of what you want to watch next.
            </p>
            <Link
              href="/browse/free"
              className="mt-5 inline-flex rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent"
            >
              Browse free titles
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {myList.map((item) => (
              <MediaCard key={`${item.source}-${item.mediaType}-${item.id}`} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* Destructive Confirmation Dialog */}
      {confirmClearOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-history-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setConfirmClearOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[20px] border border-control-border bg-surface p-6 shadow-elevation"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="clear-history-title" className="font-display text-xl font-medium text-ink">
              Clear watch history
            </h3>
            <p className="mt-2 text-sm text-ink-secondary">
              This removes all {continueWatching.length} saved playback positions from your browser.
              This action cannot be undone unless you exported a JSON backup.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="rounded-xl border border-control-border bg-elevated px-4 py-2 text-sm font-medium text-ink hover:bg-hover-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  clearContinueWatching();
                  setConfirmClearOpen(false);
                  showToast({ message: 'Watch history cleared' });
                }}
                className="rounded-xl bg-danger px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
              >
                Clear watch history
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
