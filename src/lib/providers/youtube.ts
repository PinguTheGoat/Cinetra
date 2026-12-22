import type { EpisodeItem, MediaDetail, MediaItem } from '@/lib/types';
import { parseYear } from '@/lib/utils';

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

interface YouTubePlaylistRaw {
  id: string;
  snippet?: {
    title?: string;
    description?: string;
    channelTitle?: string;
    publishedAt?: string;
    thumbnails?: {
      maxres?: { url: string };
      high?: { url: string };
      medium?: { url: string };
    };
  };
  contentDetails?: {
    itemCount?: number;
  };
}

interface YouTubePlaylistItemRaw {
  id: string;
  snippet?: {
    title?: string;
    description?: string;
    position?: number;
    publishedAt?: string;
    channelTitle?: string;
    resourceId?: {
      videoId?: string;
    };
    thumbnails?: {
      maxres?: { url: string };
      high?: { url: string };
      medium?: { url: string };
    };
  };
}

export function isYoutubeConfigured(): boolean {
  return Boolean(process.env.YOUTUBE_API_KEY?.trim());
}

function getConfiguredChannelIds(): string[] {
  const raw = process.env.YOUTUBE_ANIME_CHANNEL_IDS ?? '';
  return raw
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
}

function pickThumb(thumbs?: {
  maxres?: { url: string };
  high?: { url: string };
  medium?: { url: string };
}): string | null {
  return thumbs?.maxres?.url || thumbs?.high?.url || thumbs?.medium?.url || null;
}

const PROMO_TITLE_REGEX = /\b(pv|teaser|trailer|shorts|opening|ending|ost|music video)\b/i;

export async function getOfficialAnimePlaylists(
  options: { maxPagesPerChannel?: number } = {}
): Promise<MediaItem[]> {
  const key = process.env.YOUTUBE_API_KEY?.trim();
  const channelIds = getConfiguredChannelIds();
  if (!key || channelIds.length === 0) return [];

  const maxPages = Math.max(1, options.maxPagesPerChannel ?? 2);

  const perChannelResults = await Promise.all(
    channelIds.map(async (channelId) => {
      const collected: MediaItem[] = [];
      let pageToken: string | undefined;

      for (let page = 0; page < maxPages; page++) {
        try {
          const params = new URLSearchParams({
            part: 'snippet,contentDetails',
            channelId,
            maxResults: '50',
            key,
          });
          if (pageToken) params.set('pageToken', pageToken);

          const res = await fetch(`${YOUTUBE_API_BASE}/playlists?${params.toString()}`, {
            next: { revalidate: 3600 },
          });
          if (!res.ok) break;

          const json = (await res.json()) as {
            nextPageToken?: string;
            items?: YouTubePlaylistRaw[];
          };

          for (const p of json.items ?? []) {
            const count = p.contentDetails?.itemCount ?? 0;
            const title = p.snippet?.title || 'Official Anime Series';
            if (count === 0) continue;
            if (count < 3 && PROMO_TITLE_REGEX.test(title)) continue;

            const thumb = pickThumb(p.snippet?.thumbnails);
            collected.push({
              id: p.id,
              source: 'youtube',
              mediaType: 'anime',
              title,
              overview: p.snippet?.description ?? '',
              posterUrl: thumb,
              backdropUrl: thumb,
              releaseYear: parseYear(p.snippet?.publishedAt),
              rating: null,
              runtimeLabel: count > 0 ? `${count} ep` : null,
              genres: p.snippet?.channelTitle ? [p.snippet.channelTitle] : [],
              qualityBadge: '1080p FREE',
              hasSubtitles: true,
              playableInApp: true,
              href: `/title/youtube/anime/${encodeURIComponent(p.id)}`,
              watchHref: `/watch/youtube/${encodeURIComponent(p.id)}`,
            });
          }

          pageToken = json.nextPageToken;
          if (!pageToken) break;
        } catch {
          break;
        }
      }

      return collected;
    })
  );

  // Deduplicate by playlist ID
  const seen = new Set<string>();
  const deduped: MediaItem[] = [];
  for (const item of perChannelResults.flat()) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    deduped.push(item);
  }
  return deduped;
}

export async function getYoutubePlaylistEpisodes(playlistId: string): Promise<{
  title: string;
  description: string;
  channelTitle: string | null;
  posterUrl: string | null;
  episodes: EpisodeItem[];
} | null> {
  const key = process.env.YOUTUBE_API_KEY?.trim();
  if (!key || !playlistId) return null;

  try {
    const playlistRes = await fetch(
      `${YOUTUBE_API_BASE}/playlists?${new URLSearchParams({
        part: 'snippet',
        id: playlistId,
        key,
      }).toString()}`,
      { next: { revalidate: 3600 } }
    );

    const playlistJson = playlistRes.ok
      ? ((await playlistRes.json()) as { items?: YouTubePlaylistRaw[] })
      : { items: [] };
    const meta = playlistJson.items?.[0]?.snippet;

    const rawItems: YouTubePlaylistItemRaw[] = [];
    let pageToken: string | undefined;

    for (let page = 0; page < 2; page++) {
      const params = new URLSearchParams({
        part: 'snippet',
        playlistId,
        maxResults: '50',
        key,
      });
      if (pageToken) params.set('pageToken', pageToken);

      const itemsRes = await fetch(`${YOUTUBE_API_BASE}/playlistItems?${params.toString()}`, {
        next: { revalidate: 3600 },
      });
      if (!itemsRes.ok) break;

      const itemsJson = (await itemsRes.json()) as {
        nextPageToken?: string;
        items?: YouTubePlaylistItemRaw[];
      };
      rawItems.push(...(itemsJson.items ?? []));
      pageToken = itemsJson.nextPageToken;
      if (!pageToken) break;
    }

    const episodes: EpisodeItem[] = rawItems
      .filter((item) => {
        const title = item.snippet?.title ?? '';
        const videoId = item.snippet?.resourceId?.videoId;
        return Boolean(videoId) && title !== 'Private video' && title !== 'Deleted video';
      })
      .map((item, idx) => ({
        id: item.snippet?.resourceId?.videoId ?? item.id,
        number: (item.snippet?.position ?? idx) + 1,
        title: item.snippet?.title ?? `Episode ${idx + 1}`,
        overview: item.snippet?.description,
        thumbnailUrl: pickThumb(item.snippet?.thumbnails),
        videoId: item.snippet?.resourceId?.videoId,
        airDate: item.snippet?.publishedAt,
      }));

    if (episodes.length === 0) return null;

    return {
      title: meta?.title || episodes[0].title,
      description: meta?.description || '',
      channelTitle: meta?.channelTitle || null,
      posterUrl: pickThumb(meta?.thumbnails) || episodes[0].thumbnailUrl,
      episodes,
    };
  } catch {
    return null;
  }
}

export async function getYoutubePlaylistDetail(playlistId: string): Promise<MediaDetail | null> {
  const data = await getYoutubePlaylistEpisodes(playlistId);
  if (!data) return null;

  return {
    id: playlistId,
    source: 'youtube',
    mediaType: 'anime',
    title: data.title,
    overview: data.description,
    posterUrl: data.posterUrl,
    backdropUrl: data.posterUrl,
    releaseYear: parseYear(data.episodes[0]?.airDate),
    rating: null,
    runtimeLabel: `${data.episodes.length} ep`,
    genres: data.channelTitle ? [data.channelTitle, 'Official Free Stream'] : ['Official Free Stream'],
    qualityBadge: '1080p FREE',
    hasSubtitles: true,
    playableInApp: true,
    href: `/title/youtube/anime/${encodeURIComponent(playlistId)}`,
    watchHref: `/watch/youtube/${encodeURIComponent(playlistId)}`,
    tagline: data.channelTitle ? `Official stream by ${data.channelTitle}` : null,
    status: 'Available Free In-App',
    studiosOrCreators: data.channelTitle ? [data.channelTitle] : [],
    cast: [],
    episodes: data.episodes,
    seasons: [],
    trailerYoutubeKey: data.episodes[0]?.videoId ?? null,
    playback: {
      kind: 'youtube_playlist',
      playlistId,
      videoId: data.episodes[0]?.videoId,
      episodes: data.episodes,
    },
    similar: [],
  };
}

export function extractYoutubePlaylistId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    const isYoutubeHost =
      host === 'youtube.com' ||
      host.endsWith('.youtube.com') ||
      host === 'youtu.be';
    if (!isYoutubeHost) return null;
    const listId = parsed.searchParams.get('list');
    if (listId && listId.startsWith('PL')) return listId;
    return null;
  } catch {
    return null;
  }
}

export function normalizeAnimeTitle(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/【[^】]*】/g, ' ')
    .replace(/\b(muse asia|ani-one|anione|english sub|eng sub|subbed|full episodes?|official)\b/gi, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreTitleMatch(normA: string, normB: string): number {
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const shorter = normA.length <= normB.length ? normA : normB;
  const longer = normA.length <= normB.length ? normB : normA;
  if (shorter.length >= 6 && longer.includes(shorter)) {
    return 0.85;
  }

  const tokensA = new Set(normA.split(' ').filter((w) => w.length >= 2));
  const tokensB = new Set(normB.split(' ').filter((w) => w.length >= 2));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let matches = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) matches++;
  }
  if (matches < 2) return 0;

  const overlapRatio = matches / Math.min(tokensA.size, tokensB.size);
  const jaccard = matches / (tokensA.size + tokensB.size - matches);
  const score = Math.max(jaccard, overlapRatio * 0.9);
  return score >= 0.75 ? score : 0;
}

export async function findMatchingYoutubePlaylist(
  titleVariants: string[]
): Promise<MediaItem | null> {
  const normalizedVariants = titleVariants
    .map((v) => normalizeAnimeTitle(v))
    .filter((v) => v.length >= 2);
  if (normalizedVariants.length === 0) return null;

  const playlists = await getOfficialAnimePlaylists({ maxPagesPerChannel: 2 });
  if (playlists.length === 0) return null;

  let bestItem: MediaItem | null = null;
  let bestScore = 0;

  for (const playlist of playlists) {
    const normPlaylist = normalizeAnimeTitle(playlist.title);
    if (!normPlaylist) continue;

    for (const variant of normalizedVariants) {
      const score = scoreTitleMatch(variant, normPlaylist);
      if (score > bestScore) {
        bestScore = score;
        bestItem = playlist;
      }
    }
  }

  return bestScore >= 0.75 ? bestItem : null;
}
