import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { MediaArtwork } from '@/components/MediaArtwork';
import type { AiringScheduleItem } from '@/lib/types';

function formatCountdown(seconds: number): string {
  if (seconds <= 0) return 'AIRED TODAY';
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    return `IN ${days}D ${String(hours % 24).padStart(2, '0')}H`;
  }
  if (hours > 0) return `IN ${String(hours).padStart(2, '0')}H ${String(mins).padStart(2, '0')}M`;
  return `IN ${String(mins).padStart(2, '0')}M`;
}

export function AiringStrip({ items }: { items: AiringScheduleItem[] }) {
  if (!items || items.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-ink-muted uppercase">
            Broadcast timetable
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl">
            Airing today
          </h2>
        </div>

        <Link
          href="/schedule"
          className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.04em] text-ink-secondary uppercase transition-[color] duration-150 hover:text-ink"
        >
          <span>Full 7-day schedule</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </Link>
      </div>

      {/* Swiss Hairline Timetable */}
      <div className="divide-y divide-hairline border-y border-hairline">
        {items.slice(0, 6).map((entry) => (
          <Link
            key={entry.id}
            href={entry.media.href}
            className="group flex items-center gap-4 py-3.5 transition-[background-color] duration-150 hover:bg-surface/60 sm:px-2"
          >
            <span className="w-28 shrink-0 font-mono text-xs text-ink-muted tabular-nums">
              {formatCountdown(entry.timeUntilAiring)}
            </span>

            <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded-[4px] bg-surface outline-1 -outline-offset-1 outline-white/10">
              <MediaArtwork src={entry.media.posterUrl} alt={entry.media.title} sizes="48px" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink transition-[color] duration-150 group-hover:text-ink-secondary">
                {entry.media.title}
              </p>
            </div>

            <span className="shrink-0 font-mono text-xs text-ink-secondary tabular-nums">
              EP {String(entry.episode).padStart(2, '0')}
            </span>

            <ArrowRight
              className="h-4 w-4 shrink-0 text-ink-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-ink"
              strokeWidth={1.75}
            />
          </Link>
        ))}
      </div>
    </section>
  );
}
