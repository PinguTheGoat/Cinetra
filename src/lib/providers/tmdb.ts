import type {
  CastMember,
  EpisodeItem,
  GenreOption,
  MediaDetail,
  MediaItem,
  SeasonSummary,
  WatchProvider,
} from '@/lib/types';
import { formatRuntimeMinutes, parseYear } from '@/lib/utils';

const TMDB_BASE = 'https://api.themoviedb.org/3';

interface TmdbConfigResponse {
  images?: {
    secure_base_url?: string;
    poster_sizes?: string[];
    backdrop_sizes?: string[];
    profile_sizes?: string[];
    logo_sizes?: string[];
  };
}

interface TmdbMediaRaw {
  id: number;
  media_type?: 'movie' | 'tv' | 'person';
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  genre_ids?: number[];
  genres?: Array<{ id: number; name: string }>;
  runtime?: number | null;
  episode_run_time?: number[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  tagline?: string | null;
  status?: string | null;
  production_companies?: Array<{ id: number; name: string }>;
  seasons?: Array<{
    season_number: number;
    name: string;
    episode_count: number;
    air_date?: string;
    poster_path?: string | null;
  }>;
  videos?: {
    results?: Array<{
      key: string;
      site: string;
      type: string;
      official?: boolean;
    }>;
  };
  credits?: {
    cast?: Array<{
      id: number;
      name: string;
      character?: string;
      profile_path?: string | null;
    }>;
  };
  'watch/providers'?: {
    results?: Record<
      string,
      {
        link?: string;
        free?: Array<{ provider_name: string; logo_path: string | null }>;
        ads?: Array<{ provider_name: string; logo_path: string | null }>;
        flatrate?: Array<{ provider_name: string; logo_path: string | null }>;
      }
    >;
  };
  recommendations?: {
    results?: TmdbMediaRaw[];
  };
}

export function isTmdbConfigured(): boolean {
  return Boolean(process.env.TMDB_READ_ACCESS_TOKEN?.trim());
}

async function tmdbFetch<T>(path: string, revalidate = 1800): Promise<T | null> {
  const token = process.env.TMDB_READ_ACCESS_TOKEN?.trim();
  if (!token) return null;

  try {
    const res = await fetch(`${TMDB_BASE}${path}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      next: { revalidate },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

interface ResolvedImageConfig {
  baseUrl: string;
  posterSize: string;
  backdropSize: string;
  profileSize: string;
  logoSize: string;
}

async function getTmdbImageConfig(): Promise<ResolvedImageConfig | null> {
  const data = await tmdbFetch<TmdbConfigResponse>('/configuration', 86400);
  const img = data?.images;
  if (!img?.secure_base_url) return null;

  const pickSize = (sizes: string[] | undefined, preferred: string[]) => {
    if (!sizes || sizes.length === 0) return 'original';
    for (const p of preferred) {
      if (sizes.includes(p)) return p;
    }
    return sizes[sizes.length - 1];
  };

  return {
    baseUrl: img.secure_base_url,
    posterSize: pickSize(img.poster_sizes, ['w500', 'w342', 'original']),
    backdropSize: pickSize(img.backdrop_sizes, ['w1280', 'w780', 'original']),
    profileSize: pickSize(img.profile_sizes, ['w185', 'h632', 'original']),
    logoSize: pickSize(img.logo_sizes, ['w92', 'w154', 'original']),
  };
}

function buildImgUrl(
  cfg: ResolvedImageConfig | null,
  path: string | null | undefined,
  kind: 'poster' | 'backdrop' | 'profile' | 'logo'
): string | null {
  if (!cfg || !path) return null;
  const size =
    kind === 'poster'
      ? cfg.posterSize
      : kind === 'backdrop'
        ? cfg.backdropSize
        : kind === 'profile'
          ? cfg.profileSize
          : cfg.logoSize;
  return `${cfg.baseUrl}${size}${path}`;
}

function normalizeTmdbItem(
  raw: TmdbMediaRaw,
  mediaType: 'movie' | 'tv',
  cfg: ResolvedImageConfig | null,
  genreMap?: Map<number, string>
): MediaItem {
  const title = raw.title || raw.name || 'Untitled';
  const releaseYear = parseYear(raw.release_date || raw.first_air_date);
  const rating = raw.vote_average && raw.vote_average > 0 ? Number(raw.vote_average.toFixed(1)) : null;

  const genres =
    raw.genres?.map((g) => g.name) ??
    (raw.genre_ids ?? []).map((id) => genreMap?.get(id)).filter((g): g is string => Boolean(g));

  let runtimeLabel: string | null = null;
  if (mediaType === 'movie') {
    runtimeLabel = formatRuntimeMinutes(raw.runtime);
  } else if (raw.number_of_seasons) {
    runtimeLabel = `${raw.number_of_seasons} Season${raw.number_of_seasons > 1 ? 's' : ''}`;
  }

  return {
    id: String(raw.id),
    source: 'tmdb',
    mediaType,
    title,
    overview: raw.overview ?? '',
    posterUrl: buildImgUrl(cfg, raw.poster_path, 'poster'),
    backdropUrl: buildImgUrl(cfg, raw.backdrop_path, 'backdrop'),
    releaseYear,
    rating,
    runtimeLabel,
    genres,
    qualityBadge: null,
    hasSubtitles: false,
    playableInApp: false,
    href: `/title/tmdb/${mediaType}/${raw.id}`,
    watchHref: null,
  };
}

export async function getTmdbGenres(
  mediaType: 'movie' | 'tv',
  language = 'en-US'
): Promise<GenreOption[]> {
  if (!isTmdbConfigured()) return [];
  const data = await tmdbFetch<{ genres?: Array<{ id: number; name: string }> }>(
    `/genre/${mediaType}/list?language=${encodeURIComponent(language)}`,
    86400
  );
  return (data?.genres ?? []).map((g) => ({ id: String(g.id), name: g.name }));
}

async function getGenreMap(mediaType: 'movie' | 'tv', language: string): Promise<Map<number, string>> {
  const genres = await getTmdbGenres(mediaType, language);
  return new Map(genres.map((g) => [Number(g.id), g.name]));
}

export async function getTmdbTrending(
  mediaType: 'movie' | 'tv' | 'all' = 'all',
  language = 'en-US'
): Promise<MediaItem[]> {
  if (!isTmdbConfigured()) return [];
  const [data, cfg, movieGenres, tvGenres] = await Promise.all([
    tmdbFetch<{ results?: TmdbMediaRaw[] }>(
      `/trending/${mediaType}/day?language=${encodeURIComponent(language)}`
    ),
    getTmdbImageConfig(),
    getGenreMap('movie', language),
    getGenreMap('tv', language),
  ]);

  return (data?.results ?? [])
    .filter((r) => r.media_type !== 'person')
    .map((r) => {
      const type = r.media_type === 'tv' || mediaType === 'tv' ? 'tv' : 'movie';
      return normalizeTmdbItem(r, type, cfg, type === 'tv' ? tvGenres : movieGenres);
    });
}

export async function getTmdbPopular(
  mediaType: 'movie' | 'tv',
  page = 1,
  language = 'en-US'
): Promise<MediaItem[]> {
  if (!isTmdbConfigured()) return [];
  const [data, cfg, genreMap] = await Promise.all([
    tmdbFetch<{ results?: TmdbMediaRaw[] }>(
      `/${mediaType}/popular?language=${encodeURIComponent(language)}&page=${page}`
    ),
    getTmdbImageConfig(),
    getGenreMap(mediaType, language),
  ]);
  return (data?.results ?? []).map((r) => normalizeTmdbItem(r, mediaType, cfg, genreMap));
}

export async function getTmdbTopRated(
  mediaType: 'movie' | 'tv',
  page = 1,
  language = 'en-US'
): Promise<MediaItem[]> {
  if (!isTmdbConfigured()) return [];
  const [data, cfg, genreMap] = await Promise.all([
    tmdbFetch<{ results?: TmdbMediaRaw[] }>(
      `/${mediaType}/top_rated?language=${encodeURIComponent(language)}&page=${page}`
    ),
    getTmdbImageConfig(),
    getGenreMap(mediaType, language),
  ]);
  return (data?.results ?? []).map((r) => normalizeTmdbItem(r, mediaType, cfg, genreMap));
}

export async function findTmdbArtworkByTitle(
  rawTitle: string,
  mediaType: 'movie' | 'tv',
  year?: number | null
): Promise<{
  posterUrl: string | null;
  backdropUrl: string | null;
  rating: number | null;
  releaseYear: number | null;
} | null> {
  if (!isTmdbConfigured() || !rawTitle.trim()) return null;

  const params = new URLSearchParams({
    query: rawTitle.trim(),
    include_adult: 'false',
    language: 'en-US',
    page: '1',
  });
  if (year) {
    params.set(mediaType === 'movie' ? 'year' : 'first_air_date_year', String(year));
  }

  const [data, cfg] = await Promise.all([
    tmdbFetch<{ results?: TmdbMediaRaw[] }>(`/search/${mediaType}?${params.toString()}`, 86400),
    getTmdbImageConfig(),
  ]);

  const results = data?.results ?? [];
  const cleanTokens = rawTitle
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  const match = results.find((r) => {
    if (!r.poster_path) return false;
    const cand = (r.title || r.name || '').toLowerCase();
    if (cleanTokens.length === 0) return true;
    return cleanTokens.some((tok) => cand.includes(tok));
  });

  if (!match) return null;

  return {
    posterUrl: buildImgUrl(cfg, match.poster_path, 'poster'),
    backdropUrl: buildImgUrl(cfg, match.backdrop_path, 'backdrop'),
    rating: match.vote_average && match.vote_average > 0 ? Number(match.vote_average.toFixed(1)) : null,
    releaseYear: parseYear(match.release_date || match.first_air_date),
  };
}

export async function getTmdbFreeWithAds(
  mediaType: 'movie' | 'tv',
  region = 'US',
  page = 1,
  language = 'en-US'
): Promise<MediaItem[]> {
  if (!isTmdbConfigured()) return [];
  const params = new URLSearchParams({
    include_adult: 'false',
    language,
    watch_region: region,
    with_watch_monetization_types: 'free|ads',
    sort_by: 'popularity.desc',
    page: String(page),
  });
  const [data, cfg, genreMap] = await Promise.all([
    tmdbFetch<{ results?: TmdbMediaRaw[] }>(`/discover/${mediaType}?${params.toString()}`),
    getTmdbImageConfig(),
    getGenreMap(mediaType, language),
  ]);
  return (data?.results ?? []).map((r) => ({
    ...normalizeTmdbItem(r, mediaType, cfg, genreMap),
    qualityBadge: 'FREE / ADS',
  }));
}

export async function discoverTmdb(
  mediaType: 'movie' | 'tv',
  options: {
    genreId?: string;
    year?: number;
    sort?: string;
    freeOnly?: boolean;
    region?: string;
    language?: string;
    page?: number;
  }
): Promise<{ items: MediaItem[]; totalPages: number }> {
  if (!isTmdbConfigured()) return { items: [], totalPages: 0 };
  const {
    genreId,
    year,
    sort = 'popularity.desc',
    freeOnly = false,
    region = 'US',
    language = 'en-US',
    page = 1,
  } = options;

  const params = new URLSearchParams({
    include_adult: 'false',
    language,
    sort_by: sort,
    page: String(page),
  });
  if (genreId) params.set('with_genres', genreId);
  if (year) {
    params.set(mediaType === 'movie' ? 'primary_release_year' : 'first_air_date_year', String(year));
  }
  if (freeOnly) {
    params.set('watch_region', region);
    params.set('with_watch_monetization_types', 'free|ads');
  }

  const [data, cfg, genreMap] = await Promise.all([
    tmdbFetch<{ results?: TmdbMediaRaw[]; total_pages?: number }>(
      `/discover/${mediaType}?${params.toString()}`
    ),
    getTmdbImageConfig(),
    getGenreMap(mediaType, language),
  ]);

  return {
    items: (data?.results ?? []).map((r) => ({
      ...normalizeTmdbItem(r, mediaType, cfg, genreMap),
      qualityBadge: freeOnly ? 'FREE / ADS' : null,
    })),
    totalPages: Math.min(data?.total_pages ?? 1, 500),
  };
}

export async function searchTmdb(
  query: string,
  page = 1,
  language = 'en-US'
): Promise<MediaItem[]> {
  if (!isTmdbConfigured() || !query.trim()) return [];
  const params = new URLSearchParams({
    query: query.trim(),
    include_adult: 'false',
    language,
    page: String(page),
  });
  const [data, cfg, movieGenres, tvGenres] = await Promise.all([
    tmdbFetch<{ results?: TmdbMediaRaw[] }>(`/search/multi?${params.toString()}`, 600),
    getTmdbImageConfig(),
    getGenreMap('movie', language),
    getGenreMap('tv', language),
  ]);

  return (data?.results ?? [])
    .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
    .map((r) => {
      const type = r.media_type === 'tv' ? 'tv' : 'movie';
      return normalizeTmdbItem(r, type, cfg, type === 'tv' ? tvGenres : movieGenres);
    });
}

export async function getTmdbDetail(
  mediaType: 'movie' | 'tv',
  id: string,
  region = 'US',
  language = 'en-US'
): Promise<MediaDetail | null> {
  if (!isTmdbConfigured()) return null;
  const [raw, cfg] = await Promise.all([
    tmdbFetch<TmdbMediaRaw>(
      `/${mediaType}/${encodeURIComponent(id)}?language=${encodeURIComponent(
        language
      )}&append_to_response=videos,credits,watch/providers,recommendations`,
      3600
    ),
    getTmdbImageConfig(),
  ]);
  if (!raw) return null;

  const base = normalizeTmdbItem(raw, mediaType, cfg);
  const videos = raw.videos?.results ?? [];
  const trailer =
    videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ??
    videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ??
    videos.find((v) => v.site === 'YouTube');
  const trailerKey = trailer?.key ?? null;

  const regionWatch = raw['watch/providers']?.results?.[region.toUpperCase()];
  const providerLink = regionWatch?.link ?? `https://www.themoviedb.org/${mediaType}/${id}/watch`;
  const providers: WatchProvider[] = [];

  for (const p of regionWatch?.free ?? []) {
    providers.push({
      name: p.provider_name,
      logoUrl: buildImgUrl(cfg, p.logo_path, 'logo'),
      type: 'free',
      link: providerLink,
    });
  }
  for (const p of regionWatch?.ads ?? []) {
    if (!providers.some((existing) => existing.name === p.provider_name)) {
      providers.push({
        name: p.provider_name,
        logoUrl: buildImgUrl(cfg, p.logo_path, 'logo'),
        type: 'ads',
        link: providerLink,
      });
    }
  }
  for (const p of regionWatch?.flatrate ?? []) {
    if (!providers.some((existing) => existing.name === p.provider_name)) {
      providers.push({
        name: p.provider_name,
        logoUrl: buildImgUrl(cfg, p.logo_path, 'logo'),
        type: 'flatrate',
        link: providerLink,
      });
    }
  }

  const cast: CastMember[] = (raw.credits?.cast ?? []).slice(0, 14).map((c) => ({
    id: String(c.id),
    name: c.name,
    character: c.character,
    profileUrl: buildImgUrl(cfg, c.profile_path, 'profile'),
  }));

  const seasons: SeasonSummary[] = (raw.seasons ?? [])
    .filter((s) => s.season_number > 0)
    .map((s) => ({
      seasonNumber: s.season_number,
      name: s.name,
      episodeCount: s.episode_count,
      airDate: s.air_date,
      posterUrl: buildImgUrl(cfg, s.poster_path, 'poster'),
    }));

  const similar = (raw.recommendations?.results ?? [])
    .slice(0, 12)
    .map((r) => normalizeTmdbItem(r, mediaType, cfg));

  return {
    ...base,
    tagline: raw.tagline || null,
    status: raw.status || null,
    studiosOrCreators: (raw.production_companies ?? []).map((c) => c.name),
    cast,
    episodes: [],
    seasons,
    trailerYoutubeKey: trailerKey,
    playback:
      providers.length > 0
        ? {
            kind: 'external_free',
            providers,
            trailerYoutubeKey: trailerKey ?? undefined,
          }
        : {
            kind: 'trailer_only',
            trailerYoutubeKey: trailerKey ?? undefined,
          },
    similar,
  };
}

export async function getTmdbTvSeasonEpisodes(
  tvId: string,
  seasonNumber: number,
  language = 'en-US'
): Promise<EpisodeItem[]> {
  if (!isTmdbConfigured()) return [];
  const [data, cfg] = await Promise.all([
    tmdbFetch<{
      episodes?: Array<{
        id: number;
        episode_number: number;
        name: string;
        overview?: string;
        still_path?: string | null;
        runtime?: number | null;
        air_date?: string;
      }>;
    }>(`/tv/${encodeURIComponent(tvId)}/season/${seasonNumber}?language=${encodeURIComponent(language)}`),
    getTmdbImageConfig(),
  ]);

  return (data?.episodes ?? []).map((ep) => ({
    id: String(ep.id),
    number: ep.episode_number,
    title: ep.name || `Episode ${ep.episode_number}`,
    overview: ep.overview,
    thumbnailUrl: buildImgUrl(cfg, ep.still_path, 'backdrop'),
    runtimeLabel: formatRuntimeMinutes(ep.runtime) ?? undefined,
    airDate: ep.air_date,
  }));
}
