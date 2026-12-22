'use client';

import Link from 'next/link';
import { Bookmark, Check } from 'lucide-react';
import { MediaArtwork } from '@/components/MediaArtwork';
import { usePreferences } from '@/components/PreferencesProvider';
import { useToast } from '@/components/ToastProvider';
import type { MediaItem } from '@/lib/types';

interface MediaCardProps {
  item: MediaItem;
  className?: string;
}

export function MediaCard({ item, className = '' }: MediaCardProps) {
  const { isInMyList, toggleMyList, restoreToMyList } = usePreferences();
  const { showToast } = useToast();
  const saved = isInMyList(item.source, item.id);

  const handleToggleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleMyList(item);
    if (added) {
      showToast({ message: `Saved "${item.title}" to Watchlist` });
    } else {
      showToast({
        message: `Removed "${item.title}" from Watchlist`,
        actionLabel: 'Undo',
        onAction: () => restoreToMyList(item),
      });
    }
  };

  return (
    <article className={`group relative flex flex-col ${className}`}>
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[6px] bg-surface outline-1 -outline-offset-1 outline-white/10">
        <Link href={item.href} className="block h-full w-full">
          <MediaArtwork
            src={item.posterUrl}
            alt={item.title}
            className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
        </Link>

        {/* Minimal Save Action on Hover / Focus / Saved */}
        <button
          type="button"
          onClick={handleToggleSave}
          aria-label={saved ? `Remove ${item.title} from Watchlist` : `Save ${item.title} to Watchlist`}
          className={`absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-[opacity,background-color,transform] duration-150 ease-out active:scale-[0.96] ${
            saved
              ? 'bg-accent text-on-accent opacity-100'
              : 'bg-black/65 text-ink opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-black'
          }`}
        >
          <span className="relative flex h-3.5 w-3.5 items-center justify-center">
            <Bookmark
              strokeWidth={1.75}
              className={`absolute h-3.5 w-3.5 transition-[opacity,transform,filter] duration-300 ease-out ${
                saved ? 'scale-50 opacity-0 blur-[2px]' : 'scale-100 opacity-100 blur-none'
              }`}
            />
            <Check
              strokeWidth={2}
              className={`absolute h-3.5 w-3.5 transition-[opacity,transform,filter] duration-300 ease-out ${
                saved ? 'scale-100 opacity-100 blur-none' : 'scale-50 opacity-0 blur-[2px]'
              }`}
            />
          </span>
        </button>
      </div>

      <Link href={item.href} className="mt-2.5 block min-w-0">
        <h3 className="truncate text-sm font-medium text-ink transition-[color] duration-150 group-hover:text-ink-secondary">
          {item.title}
        </h3>
        <p className="mt-0.5 truncate font-mono text-[11px] text-ink-muted tabular-nums">
          {item.playableInApp && <span className="text-free">● FREE · </span>}
          {item.releaseYear ?? item.mediaType.toUpperCase()}
          {item.rating ? ` · ★ ${item.rating.toFixed(1)}` : ''}
          {!item.rating && item.runtimeLabel ? ` · ${item.runtimeLabel}` : ''}
        </p>
      </Link>
    </article>
  );
}
