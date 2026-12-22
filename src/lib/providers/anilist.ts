import type {
  AiringScheduleItem,
  ExternalEpisode,
  GenreOption,
  MediaDetail,
  MediaItem,
  WatchProvider,
} from '@/lib/types';
import { formatRuntimeMinutes, stripHtml } from '@/lib/utils';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';

interface AniListMediaNode {
  id: number;
  title: {
    english: string | null;
    romaji: string | null;
    native: string | null;
  };
  description: string | null;
  coverImage: {
    extraLarge: string | null;
    large: string | null;
  } | null;
  bannerImage: string | null;
  seasonYear: number | null;
  startDate: { year: number | null } | null;
  averageScore: number | null;
  episodes: number | null;
  duration: number | null;
  genres: string[] | null;
  format: string | null;
  status: string | null;
  trailer: {
    id: string | null;
    site: string | null;
  } | null;
  studios?: {
    nodes: Array<{ name: string }>;
  } | null;
  externalLinks?: Array<{
    id: number;
    url: string | null;
    site: string;
    type: string | null;
    icon: string | null;
  }> | null;
  streamingEpisodes?: Array<{
    title: string | null;
    thumbnail: string | null;
    url: string | null;
    site: string | null;
  }> | null;
  recommendations?: {
    nodes: Array<{
      mediaRecommendation: AniListMediaNode | null;
    }>;
  } | null;
}

const MEDIA_CARD_FIELDS = `
  id
  title {
    english
    romaji
    native
  }
  description(asHtml: false)
  coverImage {
    extraLarge
    large
  }
  bannerImage
  seasonYear
  startDate {
    year
  }
  averageScore
  episodes
  duration
  genres
  format
  status
  trailer {
    id
    site
  }
`;

async function queryAniList<T>(
  query: string,
  variables: Record<string, unknown> = {},
  revalidate = 1800
): Promise<T | null> {
  try {
    const res = await fetch(ANILIST_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ query, variables }),
      next: { revalidate },
    });

    if (!res.ok) {
      return null;
    }

    const json = (await res.json()) as { data?: T; errors?: unknown[] };
    if (!json.data || (json.errors && json.errors.length > 0)) {
      return null;
    }
    return json.data;
  } catch {
    return null;
  }
}

function normalizeAniListItem(node: AniListMediaNode): MediaItem {
  const title = node.title.english || node.title.romaji || node.title.native || 'Untitled Anime';
  const releaseYear = node.seasonYear || node.startDate?.year || null;
  const rating = node.averageScore ? Number((node.averageScore / 10).toFixed(1)) : null;
  const runtimeParts: string[] = [];
  if (node.episodes) runtimeParts.push(`${node.episodes} ep`);
  const dur = formatRuntimeMinutes(node.duration);
  if (dur) runtimeParts.push(dur);

  return {
    id: String(node.id),
    source: 'anilist',
    mediaType: 'anime',
    title,
    overview: stripHtml(node.description),
    posterUrl: node.coverImage?.extraLarge || node.coverImage?.large || null,
    backdropUrl: node.bannerImage || node.coverImage?.extraLarge || null,
    releaseYear,
    rating,
    runtimeLabel: runtimeParts.length > 0 ? runtimeParts.join(' · ') : null,
    genres: node.genres ?? [],
    qualityBadge: node.format ? node.format.replace(/_/g, ' ') : null,
    hasSubtitles: false,
    playableInApp: false,
    href: `/title/anilist/anime/${node.id}`,
    watchHref: null,
    trailerYoutubeKey: node.trailer?.site === 'youtube' ? node.trailer.id : null,
  };
}

export async function getTrendingAnime(page = 1, perPage = 18): Promise<MediaItem[]> {
  const data = await queryAniList<{ Page: { media: AniListMediaNode[] } }>(
    `
      query ($page: Int, $perPage: Int) {
        Page(page: $page, perPage: $perPage) {
          media(type: ANIME, sort: TRENDING_DESC, isAdult: false) {
            ${MEDIA_CARD_FIELDS}
          }
        }
      }
    `,
    { page, perPage }
  );
  return (data?.Page?.media ?? []).map(normalizeAniListItem);
}

export async function getPopularAnime(page = 1, perPage = 18): Promise<MediaItem[]> {
  const data = await queryAniList<{ Page: { media: AniListMediaNode[] } }>(
    `
      query ($page: Int, $perPage: Int) {
        Page(page: $page, perPage: $perPage) {
          media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
            ${MEDIA_CARD_FIELDS}
          }
        }
      }
    `,
    { page, perPage }
  );
  return (data?.Page?.media ?? []).map(normalizeAniListItem);
}

export async function getTopRatedAnime(page = 1, perPage = 18): Promise<MediaItem[]> {
  const data = await queryAniList<{ Page: { media: AniListMediaNode[] } }>(
    `
      query ($page: Int, $perPage: Int) {
        Page(page: $page, perPage: $perPage) {
          media(type: ANIME, sort: SCORE_DESC, isAdult: false) {
            ${MEDIA_CARD_FIELDS}
          }
        }
      }
    `,
    { page, perPage }
  );
  return (data?.Page?.media ?? []).map(normalizeAniListItem);
}

export async function getAnimeGenres(): Promise<GenreOption[]> {
  const data = await queryAniList<{ GenreCollection: string[] }>(
    `
      query {
        GenreCollection
      }
    `,
    {},
    86400
  );
  return (data?.GenreCollection ?? [])
    .filter((g) => g && g.toLowerCase() !== 'hentai')
    .map((g) => ({ id: g, name: g }));
}

export async function discoverAnime(options: {
  genre?: string;
  year?: number;
  sort?: 'TRENDING_DESC' | 'POPULARITY_DESC' | 'SCORE_DESC' | 'START_DATE_DESC';
  page?: number;
  perPage?: number;
}): Promise<{ items: MediaItem[]; hasNextPage: boolean }> {
  const { genre, year, sort = 'TRENDING_DESC', page = 1, perPage = 24 } = options;

  const data = await queryAniList<{
    Page: {
      pageInfo: { hasNextPage: boolean };
      media: AniListMediaNode[];
    };
  }>(
    `
      query ($page: Int, $perPage: Int, $genre: String, $year: Int, $sort: [MediaSort]) {
        Page(page: $page, perPage: $perPage) {
          pageInfo {
            hasNextPage
          }
          media(type: ANIME, genre: $genre, seasonYear: $year, sort: $sort, isAdult: false) {
            ${MEDIA_CARD_FIELDS}
          }
        }
      }
    `,
    {
      page,
      perPage,
      genre: genre || undefined,
      year: year || undefined,
      sort: [sort],
    }
  );

  return {
    items: (data?.Page?.media ?? []).map(normalizeAniListItem),
    hasNextPage: data?.Page?.pageInfo?.hasNextPage ?? false,
  };
}

export async function searchAnime(queryText: string, page = 1, perPage = 16): Promise<MediaItem[]> {
  if (!queryText.trim()) return [];
  const data = await queryAniList<{ Page: { media: AniListMediaNode[] } }>(
    `
      query ($search: String, $page: Int, $perPage: Int) {
        Page(page: $page, perPage: $perPage) {
          media(type: ANIME, search: $search, sort: SEARCH_MATCH, isAdult: false) {
            ${MEDIA_CARD_FIELDS}
          }
        }
      }
    `,
    { search: queryText.trim(), page, perPage },
    600
  );
  return (data?.Page?.media ?? []).map(normalizeAniListItem);
}

export async function getAnimeDetail(id: string): Promise<MediaDetail | null> {
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return null;

  const data = await queryAniList<{ Media: AniListMediaNode | null }>(
    `
      query ($id: Int) {
        Media(id: $id, type: ANIME, isAdult: false) {
          ${MEDIA_CARD_FIELDS}
          studios(isMain: true) {
            nodes {
              name
            }
          }
          externalLinks {
            id
            url
            site
            type
            icon
          }
          streamingEpisodes {
            title
            thumbnail
            url
            site
          }
          recommendations(sort: RATING_DESC, perPage: 12) {
            nodes {
              mediaRecommendation {
                ${MEDIA_CARD_FIELDS}
              }
            }
          }
        }
      }
    `,
    { id: numericId },
    3600
  );

  const media = data?.Media;
  if (!media) return null;

  const base = normalizeAniListItem(media);
  const trailerKey = media.trailer?.site === 'youtube' ? media.trailer.id : null;
  const similar = (media.recommendations?.nodes ?? [])
    .map((n) => n.mediaRecommendation)
    .filter((n): n is AniListMediaNode => Boolean(n))
    .map(normalizeAniListItem);

  const titleVariants = Array.from(
    new Set(
      [media.title.english, media.title.romaji, media.title.native].filter(
        (t): t is string => Boolean(t && t.trim())
      )
    )
  );

  const seenProviders = new Set<string>();
  const externalProviders: WatchProvider[] = [];
  for (const link of media.externalLinks ?? []) {
    if (link.type !== 'STREAMING' || !link.url || !link.url.startsWith('https://')) continue;
    const key = `${link.site}:${link.url}`;
    if (seenProviders.has(key)) continue;
    seenProviders.add(key);

    const siteLower = link.site.toLowerCase();
    const providerType: WatchProvider['type'] =
      siteLower.includes('youtube') ||
      siteLower.includes('muse') ||
      siteLower.includes('ani-one')
        ? 'free'
        : siteLower.includes('tubi') ||
            siteLower.includes('retrocrush') ||
            siteLower.includes('pluto') ||
            siteLower.includes('plex') ||
            siteLower.includes('freevee')
          ? 'ads'
          : 'flatrate';

    externalProviders.push({
      name: link.site,
      logoUrl: link.icon || null,
      type: providerType,
      link: link.url,
    });
  }

  const externalEpisodes: ExternalEpisode[] = (media.streamingEpisodes ?? [])
    .filter((ep): ep is { title: string | null; thumbnail: string | null; url: string; site: string | null } =>
      Boolean(ep.url && ep.url.startsWith('https://'))
    )
    .map((ep, idx) => ({
      title: ep.title || `Episode ${idx + 1}`,
      thumbnailUrl: ep.thumbnail || null,
      url: ep.url,
      site: ep.site || 'Official Stream',
    }));

  return {
    ...base,
    tagline: null,
    status: media.status ? media.status.replace(/_/g, ' ') : null,
    studiosOrCreators: (media.studios?.nodes ?? []).map((s) => s.name),
    cast: [],
    episodes: [],
    seasons: [],
    trailerYoutubeKey: trailerKey,
    playback:
      externalProviders.length > 0
        ? {
            kind: 'external_free',
            providers: externalProviders,
            trailerYoutubeKey: trailerKey ?? undefined,
          }
        : {
            kind: 'trailer_only',
            trailerYoutubeKey: trailerKey ?? undefined,
          },
    similar,
    titleVariants,
    externalProviders,
    externalEpisodes,
  };
}

interface AniListAiringNode {
  id: number;
  episode: number;
  airingAt: number;
  timeUntilAiring: number;
  media: (AniListMediaNode & { isAdult?: boolean }) | null;
}

export async function getAiringSchedule(options: {
  daysAhead?: number;
  perPage?: number;
} = {}): Promise<AiringScheduleItem[]> {
  const { daysAhead = 7, perPage = 45 } = options;
  const nowSec = Math.floor(Date.now() / 1000);
  const start = nowSec - 6 * 3600;
  const end = nowSec + daysAhead * 86400;

  const data = await queryAniList<{
    Page: {
      airingSchedules: AniListAiringNode[];
    };
  }>(
    `
      query ($start: Int, $end: Int, $perPage: Int) {
        Page(page: 1, perPage: $perPage) {
          airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, sort: TIME) {
            id
            episode
            airingAt
            timeUntilAiring
            media {
              ${MEDIA_CARD_FIELDS}
              isAdult
            }
          }
        }
      }
    `,
    { start, end, perPage },
    900
  );

  return (data?.Page?.airingSchedules ?? [])
    .filter((item): item is AniListAiringNode & { media: AniListMediaNode & { isAdult?: boolean } } =>
      Boolean(item.media && item.media.isAdult !== true)
    )
    .map((item) => ({
      id: item.id,
      episode: item.episode,
      airingAt: item.airingAt,
      timeUntilAiring: item.timeUntilAiring,
      media: normalizeAniListItem(item.media),
    }));
}
