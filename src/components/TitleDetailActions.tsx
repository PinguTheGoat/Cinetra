'use client';

import Link from 'next/link';
import { Bookmark, Check, Film, Play } from 'lucide-react';
import { useState } from 'react';
import { usePreferences } from '@/components/PreferencesProvider';
import { useToast } from '@/components/ToastProvider';
import { TrailerModal } from '@/components/TrailerModal';
import type { MediaDetail } from '@/lib/types';

export function TitleDetailActions({ detail }: { detail: MediaDetail }) {
  const { isInMyList, toggleMyList, restoreToMyList } = usePreferences();
  const { showToast } = useToast();
  const [trailerOpen, setTrailerOpen] = useState(false);
  const saved = isInMyList(detail.source, detail.id);

  const handleToggleSave = () => {
    const added = toggleMyList(detail);
    if (added) {
      showToast({ message: `Saved "${detail.title}" to Watchlist` });
    } else {
      showToast({
        message: `Removed "${detail.title}" from Watchlist`,
        actionLabel: 'Undo',
        onAction: () => restoreToMyList(detail),
      });
    }
  };

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {detail.watchHref && (
          <Link
            href={detail.watchHref}
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-on-accent transition-[background-color,transform] duration-150 ease-out hover:bg-accent-hover active:scale-[0.96]"
          >
            <Play className="h-4 w-4 translate-x-[0.5px] fill-current" strokeWidth={1.75} />
            <span>Watch free now</span>
          </Link>
        )}

        {detail.trailerYoutubeKey && (
          <button
            type="button"
            onClick={() => setTrailerOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-control-border bg-surface/85 px-5 py-3 text-sm font-medium text-ink backdrop-blur-md transition-[background-color,transform] duration-150 ease-out hover:bg-elevated active:scale-[0.96]"
          >
            <Film className="h-4 w-4" strokeWidth={1.75} />
            <span>Watch trailer</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleToggleSave}
          className="inline-flex items-center gap-2 rounded-xl border border-control-border bg-surface/85 px-5 py-3 text-sm font-medium text-ink transition-[background-color,transform] duration-150 ease-out hover:bg-elevated active:scale-[0.96]"
        >
          {saved ? (
            <Check className="h-4 w-4 text-free" strokeWidth={2} />
          ) : (
            <Bookmark className="h-4 w-4" strokeWidth={1.75} />
          )}
          <span>{saved ? 'Saved in watchlist' : 'Save to watchlist'}</span>
        </button>
      </div>

      <TrailerModal
        youtubeKey={trailerOpen ? detail.trailerYoutubeKey : null}
        title={detail.title}
        onClose={() => setTrailerOpen(false)}
      />
    </>
  );
}
