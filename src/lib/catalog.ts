import {
  enrichArchiveItemsWithOfficialArt,
  enrichYoutubeAnimeWithOfficialArt,
} from '@/lib/artwork';
import {
  getAiringSchedule,
  getAnimeDetail,
  getAnimeGenres,
  getPopularAnime,
  getTopRatedAnime,
  getTrendingAnime,
  searchAnime,
} from '@/lib/providers/anilist';
import { getArchiveDetailAndStream, getFreeArchiveMovies } from '@/lib/providers/archive';
import {
  getTmdbDetail,
  getTmdbFreeWithAds,
  getTmdbGenres,
  getTmdbPopular,
  getTmdbTopRated,
  getTmdbTrending,
  isTmdbConfigured,
  searchTmdb,
} from '@/lib/providers/tmdb';
import { getWatchmodeDirectProviders, isWatchmodeConfigured } from '@/lib/providers/watchmode';
import {
  extractYoutubePlaylistId,
  findMatchingYoutubePlaylist,
  getOfficialAnimePlaylists,
  getYoutubePlaylistDetail,
  getYoutubePlaylistEpisodes,
  isYoutubeConfigured,
  normalizeAnimeTitle,
} from '@/lib/providers/youtube';
import type {
  AiringScheduleItem,
  CatalogSection,
  GenreOption,
  MediaDetail,
  MediaItem,
  MediaSource,
  MediaType,
  ProviderStatus,
} from '@/lib/types';

export function getProviderStatus(): ProviderStatus {
  return {
    anilist: true,
    archive: true,
    tmdb: isTmdbConfigured(),
    youtube: isYoutubeConfigured(),
  };
}

export async function getHomeCatalog(options: {
  region?: string;
  language?: string;
} = {}): Promise<{
  status: ProviderStatus;
  heroItems: MediaItem[];
  featuredPlayable: MediaItem[];
  airingToday: AiringScheduleItem[];
  sections: CatalogSection[];
}> {
  const region = (options.region || process.env.DEFAULT_WATCH_REGION || 'US').toUpperCase();
  const language = options.language || 'en-US';
  const status = getProviderStatus();

  const [
    trendingAnime,
    popularAnime,
    topAnime,
    freeArchive,
    youtubeAnime,
    airingToday,
    tmdbTrending,
    tmdbFreeMovies,
    tmdbPopularMovies,
    tmdbTopMovies,
    tmdbPopularTv,
    tmdbTopTv,
  ] = await Promise.all([
    getTrendingAnime(1, 18),
    getPopularAnime(1, 18),
    getTopRatedAnime(1, 18),
    getFreeArchiveMovies({ page: 1, rows: 18, collection: 'feature_films' }),
    status.youtube ? getOfficialAnimePlaylists({ maxPagesPerChannel: 2 }) : Promise.resolve([]),
    getAiringSchedule({ daysAhead: 2, perPage: 14 }),
    status.tmdb ? getTmdbTrending('all', language) : Promise.resolve([]),
    status.tmdb ? getTmdbFreeWithAds('movie', region, 1, language) : Promise.resolve([]),
    status.tmdb ? getTmdbPopular('movie', 1, language) : Promise.resolve([]),
    status.tmdb ? getTmdbTopRated('movie', 1, language) : Promise.resolve([]),
    status.tmdb ? getTmdbPopular('tv', 1, language) : Promise.resolve([]),
    status.tmdb ? getTmdbTopRated('tv', 1, language) : Promise.resolve([]),
  ]);

  const [enrichedYoutubeAnime, enrichedArchiveItems] = await Promise.all([
    enrichYoutubeAnimeWithOfficialArt(youtubeAnime.slice(0, 24)),
    enrichArchiveItemsWithOfficialArt(freeArchive.items),
  ]);

  // Build Hero Spotlight from live trending items (TMDB + AniList, preferring items with backdrops)
  const heroCandidates = [...tmdbTrending.slice(0, 4), ...trendingAnime.slice(0, 4)].filter(
    (item) => Boolean(item.backdropUrl || item.posterUrl)
  );
  const heroItems = heroCandidates.slice(0, 5);

  // Curated mix of playable-in-app free titles with official key art
  const featuredPlayable: MediaItem[] = [];
  if (enrichedYoutubeAnime[0]) featuredPlayable.push(enrichedYoutubeAnime[0]);
  if (enrichedArchiveItems[0]) featuredPlayable.push(enrichedArchiveItems[0]);
  if (enrichedYoutubeAnime[1]) featuredPlayable.push(enrichedYoutubeAnime[1]);
  if (enrichedArchiveItems[1]) featuredPlayable.push(enrichedArchiveItems[1]);
  if (enrichedYoutubeAnime[2]) featuredPlayable.push(enrichedYoutubeAnime[2]);
  else if (enrichedArchiveItems[2]) featuredPlayable.push(enrichedArchiveItems[2]);

  const officialAnimeSection: CatalogSection = {
    id: 'official-anime-streams',
    title: 'Watch Free In-App — Official 1080p Anime',
    subtitle: 'Licensed full-season playlists with official English subtitles',
    items: enrichedYoutubeAnime,
    viewAllHref: '/browse/anime?free=1',
    requiresKey: status.youtube ? undefined : 'youtube',
  };

  const freeMoviesSection: CatalogSection = {
    id: 'free-in-app-movies',
    title: 'Watch Free In-App — Movies & Classics',
    subtitle: 'Public domain & open-license streams playable directly in Cinetra',
    items: enrichedArchiveItems,
    viewAllHref: '/browse/free',
  };

  const sections: CatalogSection[] = [
    ...(status.youtube && enrichedYoutubeAnime.length > 0
      ? [officialAnimeSection, freeMoviesSection]
      : [freeMoviesSection, officialAnimeSection]),
    {
      id: 'trending-anime',
      title: 'Trending Anime',
      subtitle: 'Live from AniList',
      items: trendingAnime,
      viewAllHref: '/browse/anime',
    },
    {
      id: 'popular-anime',
      title: 'Most Popular Anime',
      subtitle: 'All-time fan favorites',
      items: popularAnime,
      viewAllHref: '/browse/anime?sort=POPULARITY_DESC',
    },
    {
      id: 'top-rated-anime',
      title: 'Top Rated Anime',
      subtitle: 'Highest community scores',
      items: topAnime,
      viewAllHref: '/browse/anime?sort=SCORE_DESC',
    },
    {
      id: 'tmdb-free-ads',
      title: `Free with Ads in ${region}`,
      subtitle: 'Legal ad-supported movies & shows on Tubi, Plex, Pluto TV & more',
      items: tmdbFreeMovies,
      viewAllHref: '/browse/movies?free=1',
      requiresKey: status.tmdb ? undefined : 'tmdb',
    },
    {
      id: 'tmdb-popular-movies',
      title: 'Popular Movies',
      subtitle: 'Global trending cinema',
      items: tmdbPopularMovies,
      viewAllHref: '/browse/movies',
      requiresKey: status.tmdb ? undefined : 'tmdb',
    },
    {
      id: 'tmdb-top-movies',
      title: 'Top Rated Movies of All Time',
      subtitle: 'Critically acclaimed cinema',
      items: tmdbTopMovies,
      viewAllHref: '/browse/movies?sort=vote_average.desc',
      requiresKey: status.tmdb ? undefined : 'tmdb',
    },
    {
      id: 'tmdb-popular-tv',
      title: 'Popular TV Shows',
      subtitle: 'Top series worldwide',
      items: tmdbPopularTv,
      viewAllHref: '/browse/tv',
      requiresKey: status.tmdb ? undefined : 'tmdb',
    },
    {
      id: 'tmdb-top-tv',
      title: 'Top Rated TV Shows of All Time',
      subtitle: 'Iconic series including Breaking Bad & Chernobyl',
      items: tmdbTopTv,
      viewAllHref: '/browse/tv?sort=vote_average.desc',
      requiresKey: status.tmdb ? undefined : 'tmdb',
    },
  ];

  return { status, heroItems, featuredPlayable, airingToday, sections };
}

export async function searchAllCatalog(options: {
  query: string;
  type?: 'all' | 'free' | 'anime' | 'movie' | 'tv';
  region?: string;
  language?: string;
}): Promise<MediaItem[]> {
  const { query, type = 'all', language = 'en-US' } = options;
  const q = query.trim();
  if (!q) return [];

  const status = getProviderStatus();

  const priorityTasks: Promise<MediaItem[]>[] = [];
  const tasks: Promise<MediaItem[]>[] = [];

  if (status.youtube && (type === 'all' || type === 'free' || type === 'anime')) {
    const normQuery = normalizeAnimeTitle(q);
    priorityTasks.push(
      getOfficialAnimePlaylists({ maxPagesPerChannel: 2 }).then((playlists) =>
        playlists.filter((p) => {
          const lowerMatch = p.title.toLowerCase().includes(q.toLowerCase());
          const normMatch = normQuery ? normalizeAnimeTitle(p.title).includes(normQuery) : false;
          return lowerMatch || normMatch;
        })
      )
    );
  }
  if (type === 'all' || type === 'anime') {
    tasks.push(searchAnime(q, 1, 14));
  }
  if (type === 'all' || type === 'free' || type === 'movie') {
    tasks.push(
      getFreeArchiveMovies({ page: 1, rows: 12, query: q, collection: 'all' }).then((r) => r.items)
    );
  }
  if (status.tmdb && (type === 'all' || type === 'movie' || type === 'tv')) {
    tasks.push(
      searchTmdb(q, 1, language).then((items) =>
        type === 'movie' || type === 'tv' ? items.filter((i) => i.mediaType === type) : items
      )
    );
  }

  const [priorityResults, otherResults] = await Promise.all([
    Promise.all(priorityTasks),
    Promise.all(tasks),
  ]);
  return [...priorityResults.flat(), ...otherResults.flat()];
}

export async function getDynamicGenres(options: {
  type: 'anime' | 'movies' | 'tv';
  language?: string;
}): Promise<GenreOption[]> {
  const { type, language = 'en-US' } = options;
  if (type === 'anime') return getAnimeGenres();
  if (type === 'movies') return getTmdbGenres('movie', language);
  return getTmdbGenres('tv', language);
}

export async function getTitleDetail(options: {
  source: MediaSource;
  mediaType: MediaType;
  id: string;
  region?: string;
  language?: string;
}): Promise<MediaDetail | null> {
  const { source, mediaType, id, region = 'US', language = 'en-US' } = options;
  if (source === 'anilist') {
    const detail = await getAnimeDetail(id);
    if (!detail) return null;

    if (isYoutubeConfigured()) {
      let playlistId: string | null = null;
      for (const provider of detail.externalProviders ?? []) {
        const extracted = extractYoutubePlaylistId(provider.link);
        if (extracted) {
          playlistId = extracted;
          break;
        }
      }

      if (!playlistId) {
        const matched = await findMatchingYoutubePlaylist(
          detail.titleVariants ?? [detail.title]
        );
        if (matched) playlistId = matched.id;
      }

      if (playlistId) {
        const ytData = await getYoutubePlaylistEpisodes(playlistId);
        if (ytData && ytData.episodes.length > 0) {
          return {
            ...detail,
            playableInApp: true,
            watchHref: `/watch/youtube/${encodeURIComponent(playlistId)}`,
            qualityBadge: '1080p FREE',
            hasSubtitles: true,
            episodes: ytData.episodes,
            playback: {
              kind: 'youtube_playlist',
              playlistId,
              videoId: ytData.episodes[0]?.videoId,
              episodes: ytData.episodes,
            },
          };
        }
      }
    }

    return detail;
  }
  if (source === 'archive') {
    const detail = await getArchiveDetailAndStream(id);
    if (!detail) return null;
    const [enriched] = await enrichArchiveItemsWithOfficialArt([detail]);
    return enriched ?? detail;
  }
  if (source === 'youtube') {
    const detail = await getYoutubePlaylistDetail(id);
    if (!detail) return null;
    const [enriched] = await enrichYoutubeAnimeWithOfficialArt([detail]);
    return enriched ?? detail;
  }
  if (source === 'tmdb') {
    const tmdbType = mediaType === 'tv' ? 'tv' : 'movie';
    const [detail, watchmodeProviders] = await Promise.all([
      getTmdbDetail(tmdbType, id, region, language),
      isWatchmodeConfigured()
        ? getWatchmodeDirectProviders(tmdbType, id, region)
        : Promise.resolve([]),
    ]);
    if (!detail) return null;

    const existingProviders =
      detail.playback.kind === 'external_free' ? detail.playback.providers : [];
    const mergedProviders = [...existingProviders];

    for (const wp of watchmodeProviders) {
      const idx = mergedProviders.findIndex(
        (p) => p.name.toLowerCase() === wp.name.toLowerCase()
      );
      if (idx >= 0) {
        mergedProviders[idx] = { ...mergedProviders[idx], link: wp.link };
      } else {
        mergedProviders.push(wp);
      }
    }

    if (mergedProviders.length > 0) {
      return {
        ...detail,
        externalProviders: mergedProviders,
        playback: {
          kind: 'external_free',
          providers: mergedProviders,
          trailerYoutubeKey: detail.trailerYoutubeKey ?? undefined,
        },
      };
    }
    return detail;
  }
  return null;
}
