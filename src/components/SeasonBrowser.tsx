'use client';

import { useEffect, useState } from 'react';
import { MediaArtwork } from '@/components/MediaArtwork';
import type { EpisodeItem, SeasonSummary } from '@/lib/types';

interface SeasonBrowserProps {
  tvId: string;
  seasons: SeasonSummary[];
}

export function SeasonBrowser({ tvId, seasons }: SeasonBrowserProps) {
  const [selectedSeason, setSelectedSeason] = useState(seasons[0]?.seasonNumber ?? 1);
  const [episodes, setEpisodes] = useState<EpisodeItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetch(`/api/tmdb/tv/${encodeURIComponent(tvId)}/season/${selectedSeason}`)
      .then((r) => r.json())
      .then((data: { episodes?: EpisodeItem[] }) => {
        if (!cancelled) setEpisodes(data.episodes ?? []);
      })
      .catch(() => {
        if (!cancelled) setEpisodes([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tvId, selectedSeason]);

  if (seasons.length === 0) return null;

  return (
    <section className="mt-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-2xl font-medium text-ink">Seasons &amp; episodes</h2>
        <select
          aria-label="Select season"
          value={selectedSeason}
          onChange={(e) => setSelectedSeason(Number(e.target.value))}
          className="rounded-xl border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink"
        >
          {seasons.map((s) => (
            <option key={s.seasonNumber} value={s.seasonNumber}>
              {s.name} ({s.episodeCount} ep)
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-[16px] border border-hairline bg-surface"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {episodes.map((ep) => (
            <div
              key={ep.id}
              className="flex gap-3 overflow-hidden rounded-[16px] border border-hairline bg-surface p-3"
            >
              <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-[10px] bg-canvas outline-1 -outline-offset-1 outline-white/10">
                <MediaArtwork src={ep.thumbnailUrl} alt={ep.title} variant="backdrop" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-accent tabular-nums">
                  Episode {ep.number}
                  {ep.runtimeLabel ? ` · ${ep.runtimeLabel}` : ''}
                </p>
                <h3 className="mt-0.5 truncate text-sm font-medium text-ink">{ep.title}</h3>
                {ep.overview && (
                  <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">{ep.overview}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
