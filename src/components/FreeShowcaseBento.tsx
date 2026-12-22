import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { MediaArtwork } from '@/components/MediaArtwork';
import type { MediaItem } from '@/lib/types';

export function FreeShowcaseBento({ items }: { items: MediaItem[] }) {
  if (!items || items.length === 0) return null;

  const topRow = items.slice(0, 2);
  const bottomRow = items.slice(2, 5);

  return (
    <section
      id="free-tonight"
      className="mx-auto max-w-7xl border-t border-hairline px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-free uppercase">
            ● Playable in-app · $0
          </p>
          <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-ink sm:text-3xl">
            Streaming free tonight
          </h2>
        </div>

        <Link
          href="/browse/free"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary transition-[color] duration-150 hover:text-ink"
        >
          <span>All free streams</span>
          <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
        </Link>
      </div>

      {/* 2-up Wide Cinema Stills */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {topRow.map((item) => (
          <Link
            key={`${item.source}-${item.id}`}
            href={item.watchHref || item.href}
            className="group block"
          >
            <div className="relative aspect-video w-full overflow-hidden rounded-[6px] bg-surface outline-1 -outline-offset-1 outline-white/10">
              <MediaArtwork
                src={item.backdropUrl || item.posterUrl}
                alt={item.title}
                sizes="(max-width: 768px) 100vw, 50vw"
                variant="backdrop"
                className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            </div>

            <div className="mt-3">
              <h3 className="truncate text-lg font-medium tracking-[-0.015em] text-ink transition-[color] duration-150 group-hover:text-ink-secondary">
                {item.title}
              </h3>
              <p className="mt-1 font-mono text-xs text-ink-muted uppercase tabular-nums">
                <span className="text-free">● Free</span>
                {' · '}
                {item.mediaType}
                {item.releaseYear ? ` · ${item.releaseYear}` : ''}
                {item.runtimeLabel ? ` · ${item.runtimeLabel}` : ''}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* 3-up Supporting Cinema Stills */}
      {bottomRow.length > 0 && (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {bottomRow.map((item) => (
            <Link
              key={`${item.source}-${item.id}`}
              href={item.watchHref || item.href}
              className="group block"
            >
              <div className="relative aspect-video w-full overflow-hidden rounded-[6px] bg-surface outline-1 -outline-offset-1 outline-white/10">
                <MediaArtwork
                  src={item.backdropUrl || item.posterUrl}
                  alt={item.title}
                  sizes="(max-width: 640px) 100vw, 33vw"
                  variant="backdrop"
                  className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </div>

              <div className="mt-2.5">
                <h3 className="truncate text-base font-medium tracking-[-0.01em] text-ink transition-[color] duration-150 group-hover:text-ink-secondary">
                  {item.title}
                </h3>
                <p className="mt-1 font-mono text-[11px] text-ink-muted uppercase tabular-nums">
                  <span className="text-free">● Free</span>
                  {' · '}
                  {item.mediaType}
                  {item.runtimeLabel ? ` · ${item.runtimeLabel}` : ''}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
