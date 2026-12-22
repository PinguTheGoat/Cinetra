import { findTmdbArtworkByTitle, isTmdbConfigured } from '@/lib/providers/tmdb';
import { normalizeAnimeTitle } from '@/lib/providers/youtube';
import type { MediaItem } from '@/lib/types';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';

interface AniListArtNode {
  title: {
    english: string | null;
    romaji: string | null;
  };
  coverImage: {
    extraLarge: string | null;
    large: string | null;
  } | null;
  bannerImage: string | null;
  averageScore: number | null;
  seasonYear: number | null;
  genres: string[] | null;
}

function hasReasonableTokenOverlap(queryTitle: string, candidateA: string | null, candidateB: string | null): boolean {
  const normQuery = normalizeAnimeTitle(queryTitle);
  const queryTokens = normQuery.split(' ').filter((w) => w.length >= 2);
  if (queryTokens.length === 0) return true;

  const candText = [candidateA, candidateB]
    .filter(Boolean)
    .map((c) => normalizeAnimeTitle(String(c)))
    .join(' ');
  if (!candText) return false;

  return queryTokens.some((tok) => candText.includes(tok));
}

async function fetchAniListArtBatch(cleanQueries: string[]): Promise<Array<AniListArtNode | null>> {
  if (cleanQueries.length === 0) return [];

  const varDefs = cleanQueries.map((_, i) => `$q${i}: String`).join(', ');
  const fields = cleanQueries
    .map(
      (_, i) => `
      m${i}: Page(page: 1, perPage: 1) {
        media(search: $q${i}, type: ANIME, sort: SEARCH_MATCH, isAdult: false) {
          title {
            english
            romaji
          }
          coverImage {
            extraLarge
            large
          }
          bannerImage
          averageScore
          seasonYear
          genres
        }
      }
    `
    )
    .join('\n');

  const variables: Record<string, string> = {};
  cleanQueries.forEach((q, i) => {
    variables[`q${i}`] = q;
  });

  try {
    const res = await fetch(ANILIST_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        query: `query (${varDefs}) { ${fields} }`,
        variables,
      }),
      next: { revalidate: 86400 },
    });

    if (!res.ok) return cleanQueries.map(() => null);
    const json = (await res.json()) as {
      data?: Record<string, { media?: AniListArtNode[] } | undefined>;
    };

    return cleanQueries.map((_, i) => json.data?.[`m${i}`]?.media?.[0] ?? null);
  } catch {
    return cleanQueries.map(() => null);
  }
}

export async function enrichYoutubeAnimeWithOfficialArt<T extends MediaItem>(
  items: T[]
): Promise<T[]> {
  if (items.length === 0) return items;

  const cleaned = items.map((item) => normalizeAnimeTitle(item.title) || item.title);
  const chunkSize = 10;
  const resolvedNodes: Array<AniListArtNode | null> = [];

  for (let i = 0; i < cleaned.length; i += chunkSize) {
    const chunk = cleaned.slice(i, i + chunkSize);
    const batchResult = await fetchAniListArtBatch(chunk);
    resolvedNodes.push(...batchResult);
  }

  return items.map((item, idx) => {
    const art = resolvedNodes[idx];
    if (!art) return item;
    if (!hasReasonableTokenOverlap(cleaned[idx], art.title.english, art.title.romaji)) {
      return item;
    }

    const officialPoster = art.coverImage?.extraLarge || art.coverImage?.large || item.posterUrl;
    const officialBackdrop = art.bannerImage || officialPoster || item.backdropUrl;
    const anilistRating =
      art.averageScore && !item.rating ? Number((art.averageScore / 10).toFixed(1)) : item.rating;

    return {
      ...item,
      posterUrl: officialPoster,
      backdropUrl: officialBackdrop,
      rating: anilistRating,
      releaseYear: item.releaseYear ?? art.seasonYear ?? null,
      genres: art.genres && art.genres.length > 0 ? art.genres.slice(0, 3) : item.genres,
    };
  });
}

function cleanArchiveTitle(raw: string): string {
  return raw
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b(full movie|public domain|restored|colorized|hd|1080p|720p)\b/gi, ' ')
    .replace(/\s*-\s*(19\d{2}|20\d{2})\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function enrichArchiveItemsWithOfficialArt<T extends MediaItem>(
  items: T[]
): Promise<T[]> {
  if (items.length === 0 || !isTmdbConfigured()) return items;

  const limit = Math.min(items.length, 18);
  const head = items.slice(0, limit);
  const tail = items.slice(limit);

  const enrichedHead = await Promise.all(
    head.map(async (item) => {
      const cleanTitle = cleanArchiveTitle(item.title);
      if (!cleanTitle) return item;

      const tmdbType = item.mediaType === 'tv' ? 'tv' : 'movie';
      const art = await findTmdbArtworkByTitle(cleanTitle, tmdbType, item.releaseYear);
      if (!art) return item;

      return {
        ...item,
        posterUrl: art.posterUrl || item.posterUrl,
        backdropUrl: art.backdropUrl || art.posterUrl || item.backdropUrl,
        rating: item.rating ?? art.rating,
        releaseYear: item.releaseYear ?? art.releaseYear,
      };
    })
  );

  return [...enrichedHead, ...tail];
}
