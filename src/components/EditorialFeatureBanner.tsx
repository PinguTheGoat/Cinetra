import Link from 'next/link';
import { Play } from 'lucide-react';
import { MediaArtwork } from '@/components/MediaArtwork';
import type { MediaItem } from '@/lib/types';

export function EditorialFeatureBanner({ item }: { item: MediaItem | undefined }) {
  if (!item) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="relative min-h-[420px] overflow-hidden rounded-[8px] bg-surface outline-1 -outline-offset-1 outline-white/10">
        <MediaArtwork
          src={item.backdropUrl || item.posterUrl}
          alt=""
          sizes="100vw"
          variant="backdrop"
          className="opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-canvas via-canvas/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-canvas/85 via-transparent to-transparent" />

        <div className="relative z-10 flex min-h-[420px] max-w-xl flex-col justify-end p-6 sm:p-10">
          <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-free uppercase">
            ● Curated free screening
          </p>
          <h2 className="mt-2.5 text-3xl leading-[1.06] font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl">
            {item.title}
          </h2>
          {item.overview && (
            <p className="mt-3 line-clamp-2 max-w-[46ch] text-sm leading-[1.55] text-pretty text-ink-secondary">
              {item.overview}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={item.watchHref || item.href}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent transition-[background-color,transform] duration-150 ease-out hover:bg-accent-hover active:scale-[0.96]"
            >
              <Play className="h-3.5 w-3.5 translate-x-[0.5px] fill-current" />
              <span>{item.watchHref ? 'Watch free' : 'Explore'}</span>
            </Link>
            <Link
              href={item.href}
              className="inline-flex items-center rounded-full border border-control-border bg-black/45 px-5 py-2.5 text-sm font-medium text-ink backdrop-blur-md transition-[background-color] duration-150 hover:bg-elevated"
            >
              Details
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
