import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Play } from 'lucide-react';
import { MediaArtwork } from '@/components/MediaArtwork';
import { getAiringSchedule } from '@/lib/providers/anilist';
import type { AiringScheduleItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Anime Airing Schedule',
  description: 'Live 7-day anime episode airing schedule and countdowns.',
};

function formatCountdown(seconds: number): string {
  if (seconds <= 0) return 'AIRED';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `IN ${days}D ${String(hours).padStart(2, '0')}H`;
  if (hours > 0) return `IN ${String(hours).padStart(2, '0')}H ${String(mins).padStart(2, '0')}M`;
  return `IN ${String(mins).padStart(2, '0')}M`;
}

export default async function SchedulePage() {
  const schedule = await getAiringSchedule({ daysAhead: 7, perPage: 50 });

  const dayFormatter = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
  const timeFormatter = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  const grouped = new Map<string, AiringScheduleItem[]>();
  for (const item of schedule) {
    const date = new Date(item.airingAt * 1000);
    const label = dayFormatter.format(date);
    const list = grouped.get(label) ?? [];
    list.push(item);
    grouped.set(label, list);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-6">
        <div>
          <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-ink-muted uppercase">
            Broadcast timetable
          </p>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
            Weekly anime schedule
          </h1>
          <p className="mt-1.5 max-w-[56ch] text-sm text-ink-secondary">
            Upcoming episode drops across the next 7 days, synced live from AniList.
          </p>
        </div>

        <Link
          href="/browse/anime?free=1"
          className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-semibold text-on-accent transition-[background-color,transform] duration-150 ease-out hover:bg-accent-hover active:scale-[0.96]"
        >
          <Play className="h-3.5 w-3.5 fill-current" strokeWidth={1.75} />
          <span>Watch free 1080p anime</span>
        </Link>
      </div>

      {grouped.size === 0 ? (
        <div className="mt-10 border-y border-hairline py-12 text-center">
          <p className="text-lg font-medium text-ink">
            Unable to load airing schedule right now
          </p>
          <p className="mt-1.5 text-sm text-ink-secondary">
            AniList may be rate-limited temporarily. Browse our playable anime library in the
            meantime.
          </p>
          <Link
            href="/browse/anime?free=1"
            className="mt-5 inline-flex rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent"
          >
            Browse playable anime
          </Link>
        </div>
      ) : (
        <div className="mt-10 space-y-12">
          {Array.from(grouped.entries()).map(([dayLabel, entries]) => (
            <section key={dayLabel}>
              <h2 className="mb-3 font-mono text-xs font-semibold tracking-[0.08em] text-ink-secondary uppercase">
                {dayLabel}
              </h2>
              <div className="divide-y divide-hairline border-y border-hairline">
                {entries.map((entry) => (
                  <Link
                    key={entry.id}
                    href={entry.media.href}
                    className="group flex items-center gap-4 py-3 transition-[background-color] duration-150 hover:bg-surface/60 sm:px-2"
                  >
                    <span className="w-20 shrink-0 font-mono text-xs text-ink-secondary tabular-nums">
                      {timeFormatter.format(new Date(entry.airingAt * 1000))}
                    </span>

                    <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded-[4px] bg-surface outline-1 -outline-offset-1 outline-white/10">
                      <MediaArtwork
                        src={entry.media.posterUrl}
                        alt={entry.media.title}
                        sizes="48px"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink transition-[color] duration-150 group-hover:text-ink-secondary">
                        {entry.media.title}
                      </p>
                    </div>

                    <span className="hidden shrink-0 font-mono text-xs text-ink-muted tabular-nums sm:inline">
                      {formatCountdown(entry.timeUntilAiring)}
                    </span>

                    <span className="shrink-0 font-mono text-xs font-medium text-ink tabular-nums">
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
          ))}
        </div>
      )}
    </div>
  );
}
