import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MediaCard } from '@/components/MediaCard';
import { ProviderSetupCard } from '@/components/ProviderSetupCard';
import {
  enrichArchiveItemsWithOfficialArt,
  enrichYoutubeAnimeWithOfficialArt,
} from '@/lib/artwork';
import { getDynamicGenres, getProviderStatus } from '@/lib/catalog';
import { discoverAnime } from '@/lib/providers/anilist';
import { type ArchiveCollection, getFreeArchiveMovies } from '@/lib/providers/archive';
import { discoverTmdb } from '@/lib/providers/tmdb';
import { getOfficialAnimePlaylists } from '@/lib/providers/youtube';
import type { GenreOption, MediaItem } from '@/lib/types';

interface BrowsePageProps {
  params: Promise<{ category: string }>;
  searchParams: Promise<{
    genre?: string;
    sort?: string;
    year?: string;
    page?: string;
    free?: string;
    collection?: string;
  }>;
}

const VALID_CATEGORIES = new Set(['free', 'anime', 'movies', 'tv']);

export async function generateMetadata({ params }: BrowsePageProps): Promise<Metadata> {
  const { category } = await params;
  const labels: Record<string, string> = {
    free: 'Watch free in-app',
    anime: 'Anime catalog',
    movies: 'Movies',
    tv: 'TV shows',
  };
  return {
    title: labels[category] ?? 'Browse',
  };
}

export default async function BrowsePage({ params, searchParams }: BrowsePageProps) {
  const { category } = await params;
  if (!VALID_CATEGORIES.has(category)) notFound();

  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? '1') || 1);
  const genre = sp.genre ?? '';
  const sort = sp.sort ?? '';
  const yearParam = sp.year ?? '';
  const parsedYear =
    yearParam && Number.isFinite(Number(yearParam)) ? Number(yearParam) : undefined;
  const collection =
    (sp.collection as ArchiveCollection | 'official_anime') || 'feature_films';

  const cookieStore = await cookies();
  const region = cookieStore.get('cinetra_region')?.value || process.env.DEFAULT_WATCH_REGION || 'US';
  const language = cookieStore.get('cinetra_lang')?.value || 'en-US';
  const freeOnly =
    sp.free === '1'
      ? true
      : sp.free === '0'
        ? false
        : category === 'anime' || category === 'movies' || category === 'tv'
          ? cookieStore.get('cinetra_free_only')?.value === '1'
          : false;
  const status = getProviderStatus();

  const currentYear = new Date().getFullYear();
  const recentYears = Array.from({ length: 8 }, (_, i) => currentYear - i);

  const animeSortOptions = [
    { id: 'TRENDING_DESC', label: 'Trending' },
    { id: 'POPULARITY_DESC', label: 'Most popular' },
    { id: 'SCORE_DESC', label: 'Top rated' },
    { id: 'START_DATE_DESC', label: 'Newest' },
  ];

  const tmdbSortOptions = [
    { id: 'popularity.desc', label: 'Most popular' },
    { id: 'vote_average.desc', label: 'Top rated' },
    {
      id: category === 'movies' ? 'primary_release_date.desc' : 'first_air_date.desc',
      label: 'Newest',
    },
  ];

  let items: MediaItem[] = [];
  let genres: GenreOption[] = [];
  let hasNext = false;
  let needsTmdbKey = false;
  let needsYoutubeKey = false;

  if (category === 'free') {
    if (collection === 'official_anime') {
      if (!status.youtube) {
        needsYoutubeKey = true;
      } else {
        const allPlaylists = await getOfficialAnimePlaylists({ maxPagesPerChannel: 2 });
        const start = (page - 1) * 24;
        items = await enrichYoutubeAnimeWithOfficialArt(allPlaylists.slice(start, start + 24));
        hasNext = allPlaylists.length > start + 24;
      }
    } else {
      const [archiveRes, youtubeItems] = await Promise.all([
        getFreeArchiveMovies({ page, rows: 24, collection: collection as ArchiveCollection }),
        page === 1 && status.youtube && collection === 'feature_films'
          ? getOfficialAnimePlaylists({ maxPagesPerChannel: 1 }).then((list) => list.slice(0, 12))
          : Promise.resolve([]),
      ]);
      const [enrichedYt, enrichedArchive] = await Promise.all([
        enrichYoutubeAnimeWithOfficialArt(youtubeItems),
        enrichArchiveItemsWithOfficialArt(archiveRes.items),
      ]);
      items = [...enrichedYt, ...enrichedArchive];
      hasNext = archiveRes.total > page * 24;
    }
  } else if (category === 'anime') {
    if (freeOnly) {
      if (!status.youtube) {
        needsYoutubeKey = true;
      } else {
        const allPlaylists = await getOfficialAnimePlaylists({ maxPagesPerChannel: 2 });
        const start = (page - 1) * 24;
        items = await enrichYoutubeAnimeWithOfficialArt(allPlaylists.slice(start, start + 24));
        hasNext = allPlaylists.length > start + 24;
      }
    } else {
      const validSort =
        sort === 'POPULARITY_DESC' || sort === 'SCORE_DESC' || sort === 'START_DATE_DESC'
          ? sort
          : 'TRENDING_DESC';
      const [res, animeGenres] = await Promise.all([
        discoverAnime({
          genre: genre || undefined,
          year: parsedYear,
          sort: validSort,
          page,
          perPage: 24,
        }),
        getDynamicGenres({ type: 'anime' }),
      ]);
      items = res.items;
      hasNext = res.hasNextPage;
      genres = animeGenres;
    }
  } else if (category === 'movies' || category === 'tv') {
    if (!status.tmdb) {
      needsTmdbKey = true;
    } else {
      const tmdbType = category === 'movies' ? 'movie' : 'tv';
      const [res, tmdbGenres] = await Promise.all([
        discoverTmdb(tmdbType, {
          genreId: genre || undefined,
          year: parsedYear,
          sort: sort || 'popularity.desc',
          freeOnly,
          region,
          language,
          page,
        }),
        getDynamicGenres({ type: category, language }),
      ]);
      items = res.items;
      hasNext = page < res.totalPages;
      genres = tmdbGenres;
    }
  }

  const buildUrl = (overrides: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams();
    if (genre) next.set('genre', genre);
    if (sort) next.set('sort', sort);
    if (parsedYear) next.set('year', String(parsedYear));
    if (sp.free === '1' || sp.free === '0') next.set('free', sp.free);
    if (category === 'free' && collection !== 'feature_films') next.set('collection', collection);
    for (const [k, v] of Object.entries(overrides)) {
      if (v === undefined || v === '') next.delete(k);
      else next.set(k, String(v));
    }
    const qs = next.toString();
    return `/browse/${category}${qs ? `?${qs}` : ''}`;
  };

  const headings: Record<string, { title: string; desc: string }> = {
    free: {
      title: 'Watch free in-app',
      desc: 'Public-domain cinema, sci-fi & cult classics, documentaries, classic TV, and official 1080p anime.',
    },
    anime: {
      title: freeOnly ? 'Playable free anime (1080p)' : 'Anime catalog',
      desc: freeOnly
        ? 'Official licensed full-season anime streams playable directly inside Cinetra.'
        : 'Live trending, seasonal, and top-rated anime powered by AniList.',
    },
    movies: {
      title: freeOnly ? `Free-with-ads movies (${region})` : 'Movies',
      desc: 'Explore global cinema and discover legal free streaming availability.',
    },
    tv: {
      title: freeOnly ? `Free-with-ads TV shows (${region})` : 'TV shows',
      desc: 'Explore series, seasons, and legal free-to-watch platforms.',
    },
  };

  const heading = headings[category];

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-6">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
            {heading.title}
          </h1>
          <p className="mt-1.5 max-w-[65ch] text-sm text-ink-secondary">{heading.desc}</p>
        </div>

        {category === 'anime' && (
          <Link
            href={buildUrl({ free: freeOnly ? '0' : '1', genre: '', year: '', page: 1 })}
            className={`rounded-lg border px-4 py-2 text-xs font-semibold transition-[color,background-color,border-color] duration-150 ${
              freeOnly
                ? 'border-free bg-free-soft text-free'
                : 'border-control-border bg-surface text-ink-secondary hover:bg-elevated hover:text-ink'
            }`}
          >
            {freeOnly ? 'Showing playable free in-app' : 'Playable free in-app only'}
          </Link>
        )}

        {(category === 'movies' || category === 'tv') && status.tmdb && (
          <Link
            href={buildUrl({ free: freeOnly ? '0' : '1', page: 1 })}
            className={`rounded-lg border px-4 py-2 text-xs font-semibold transition-[color,background-color,border-color] duration-150 ${
              freeOnly
                ? 'border-free bg-free-soft text-free'
                : 'border-control-border bg-surface text-ink-secondary hover:bg-elevated hover:text-ink'
            }`}
          >
            {freeOnly ? 'Showing free / ads only' : `Filter free in ${region}`}
          </Link>
        )}
      </div>

      {category === 'free' && (
        <div className="mb-6 flex flex-wrap gap-2">
          {[
            { id: 'feature_films', label: 'Feature films' },
            { id: 'official_anime', label: 'Official 1080p anime' },
            { id: 'sci_fi_horror', label: 'Sci-fi & cult' },
            { id: 'classic_tv', label: 'Classic TV' },
            { id: 'animationandcartoons', label: 'Animation' },
            { id: 'documentary', label: 'Documentaries' },
            { id: 'all', label: 'All free archives' },
          ].map((tab) => (
            <Link
              key={tab.id}
              href={buildUrl({ collection: tab.id, page: 1 })}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-[color,background-color,border-color] duration-150 ${
                collection === tab.id
                  ? 'border-accent bg-accent text-on-accent'
                  : 'border-hairline bg-surface text-ink-secondary hover:border-control-border hover:text-ink'
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      )}

      {((category === 'anime' && !freeOnly) ||
        ((category === 'movies' || category === 'tv') && status.tmdb)) && (
        <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[11px] text-ink-muted uppercase">Sort:</span>
            {(category === 'anime' ? animeSortOptions : tmdbSortOptions).map((opt, idx) => {
              const isActive = sort ? sort === opt.id : idx === 0;
              return (
                <Link
                  key={opt.id}
                  href={buildUrl({ sort: opt.id, page: 1 })}
                  className={`rounded-lg border px-3 py-1 text-xs font-medium transition-[color,background-color,border-color] duration-150 ${
                    isActive
                      ? 'border-ink bg-ink text-canvas'
                      : 'border-hairline bg-surface text-ink-secondary hover:border-control-border hover:text-ink'
                  }`}
                >
                  {opt.label}
                </Link>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[11px] text-ink-muted uppercase">Year:</span>
            <Link
              href={buildUrl({ year: '', page: 1 })}
              className={`rounded-lg border px-2.5 py-1 font-mono text-xs transition-[color,background-color,border-color] duration-150 ${
                !parsedYear
                  ? 'border-ink bg-ink text-canvas'
                  : 'border-hairline bg-surface text-ink-secondary hover:border-control-border hover:text-ink'
              }`}
            >
              All
            </Link>
            {recentYears.map((yr) => (
              <Link
                key={yr}
                href={buildUrl({ year: yr, page: 1 })}
                className={`rounded-lg border px-2.5 py-1 font-mono text-xs tabular-nums transition-[color,background-color,border-color] duration-150 ${
                  parsedYear === yr
                    ? 'border-ink bg-ink text-canvas'
                    : 'border-hairline bg-surface text-ink-secondary hover:border-control-border hover:text-ink'
                }`}
              >
                {yr}
              </Link>
            ))}
          </div>
        </div>
      )}

      {genres.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          <Link
            href={buildUrl({ genre: '', page: 1 })}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-[color,background-color,border-color] duration-150 ${
              !genre
                ? 'border-accent bg-accent text-on-accent'
                : 'border-hairline bg-surface text-ink-secondary hover:border-control-border hover:text-ink'
            }`}
          >
            All genres
          </Link>
          {genres.slice(0, 18).map((g) => (
            <Link
              key={g.id}
              href={buildUrl({ genre: g.id, page: 1 })}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-[color,background-color,border-color] duration-150 ${
                genre === g.id
                  ? 'border-accent bg-accent text-on-accent'
                  : 'border-hairline bg-surface text-ink-secondary hover:border-control-border hover:text-ink'
              }`}
            >
              {g.name}
            </Link>
          ))}
        </div>
      )}

      {needsTmdbKey ? (
        <ProviderSetupCard title={heading.title} provider="tmdb" />
      ) : needsYoutubeKey ? (
        <ProviderSetupCard title={heading.title} provider="youtube" />
      ) : items.length === 0 ? (
        <div className="rounded-[20px] border border-hairline bg-surface p-10 text-center">
          <p className="font-display text-xl font-medium text-ink">No titles matched</p>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Clear your active genre or collection filter to see more titles.
          </p>
          <Link
            href={`/browse/${category}`}
            className="mt-5 inline-flex rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent"
          >
            Reset filters
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {items.map((item) => (
              <MediaCard key={`${item.source}-${item.mediaType}-${item.id}`} item={item} />
            ))}
          </div>

          <div className="mt-12 flex items-center justify-center gap-3">
            {page > 1 && (
              <Link
                href={buildUrl({ page: page - 1 })}
                className="rounded-xl border border-control-border bg-surface px-5 py-2.5 text-sm font-medium text-ink hover:bg-elevated"
              >
                Previous
              </Link>
            )}
            <span className="text-sm text-ink-muted tabular-nums">Page {page}</span>
            {hasNext && (
              <Link
                href={buildUrl({ page: page + 1 })}
                className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-hover"
              >
                Next page
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  );
}
