'use client';

import { Search } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { MediaCard } from '@/components/MediaCard';
import { usePreferences } from '@/components/PreferencesProvider';
import type { MediaItem } from '@/lib/types';

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'free', label: 'Watch free in-app' },
  { id: 'anime', label: 'Anime' },
  { id: 'movie', label: 'Movies' },
  { id: 'tv', label: 'TV shows' },
] as const;

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { region, language } = usePreferences();

  const initialQ = searchParams.get('q') ?? '';
  const initialType = searchParams.get('type') ?? 'all';

  const [query, setQuery] = useState(initialQ);
  const [type, setType] = useState(initialType);
  const [results, setResults] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setQuery(searchParams.get('q') ?? '');
    setType(searchParams.get('type') ?? 'all');
  }, [searchParams]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams({
        q: trimmed,
        type,
        region,
        language,
      });
      fetch(`/api/search?${params.toString()}`)
        .then((r) => r.json())
        .then((data: { results?: MediaItem[] }) => {
          setResults(data.results ?? []);
        })
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [query, type, region, language]);

  const updateUrl = (nextQ: string, nextType: string) => {
    const params = new URLSearchParams();
    if (nextQ.trim()) params.set('q', nextQ.trim());
    if (nextType !== 'all') params.set('type', nextType);
    const qs = params.toString();
    router.replace(`/search${qs ? `?${qs}` : ''}`, { scroll: false });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-display text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
          Search Cinetra
        </h1>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Search live across AniList, Internet Archive free films, and connected providers.
        </p>

        <div className="relative mt-6">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-ink-muted"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <label htmlFor="page-search-input" className="sr-only">
            Search anime, movies, or TV shows
          </label>
          <input
            id="page-search-input"
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              updateUrl(e.target.value, type);
            }}
            placeholder="Cowboy Bebop, Metropolis, Night of the Living Dead…"
            autoFocus
            className="w-full rounded-2xl border border-control-border bg-surface py-3.5 pr-4 pl-12 text-base text-ink placeholder-ink-muted sm:text-sm"
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setType(tab.id);
                updateUrl(query, tab.id);
              }}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-[color,background-color,border-color] duration-150 ${
                type === tab.id
                  ? 'border-accent bg-accent text-on-accent'
                  : 'border-hairline bg-surface text-ink-secondary hover:border-control-border hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stable live region for result count */}
      <div role="status" className="sr-only">
        {!loading && query.trim() ? `${results.length} results for ${query.trim()}` : ''}
      </div>

      <div className="mt-10">
        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 12 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[2/3] animate-pulse rounded-[16px] bg-surface"
              />
            ))}
          </div>
        ) : !query.trim() ? (
          <div className="rounded-[20px] border border-hairline bg-surface p-10 text-center text-sm text-ink-secondary">
            Enter a title above to search live across all connected catalogs.
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-[20px] border border-hairline bg-surface p-10 text-center">
            <p className="font-display text-xl font-medium text-ink">
              No results for &ldquo;{query.trim()}&rdquo;
            </p>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Try a shorter title or clear your active category filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setType('all');
                updateUrl(query, 'all');
              }}
              className="mt-5 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {results.map((item) => (
              <MediaCard key={`${item.source}-${item.mediaType}-${item.id}`} item={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 pt-24 pb-12 text-ink-secondary">
          Loading search…
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
