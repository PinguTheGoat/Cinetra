export type MediaSource = 'tmdb' | 'anilist' | 'archive' | 'youtube';

export type MediaType = 'movie' | 'tv' | 'anime';

export interface SubtitleTrack {
  label: string;
  lang: string;
  src: string;
  format: 'vtt' | 'srt';
}

export interface WatchProvider {
  name: string;
  logoUrl: string | null;
  type: 'free' | 'ads' | 'flatrate';
  link: string;
}

export interface EpisodeItem {
  id: string;
  number: number;
  title: string;
  overview?: string;
  thumbnailUrl: string | null;
  runtimeLabel?: string;
  videoId?: string;
  airDate?: string;
}

export interface SeasonSummary {
  seasonNumber: number;
  name: string;
  episodeCount: number;
  airDate?: string;
  posterUrl: string | null;
}

export interface CastMember {
  id: string;
  name: string;
  character?: string;
  profileUrl: string | null;
}

export type PlaybackInfo =
  | {
      kind: 'stream';
      hlsUrl?: string;
      mp4Url?: string;
      qualityLabel?: string;
      hasSubtitles: boolean;
      subtitles: SubtitleTrack[];
    }
  | {
      kind: 'youtube_playlist';
      playlistId: string;
      videoId?: string;
      episodes: EpisodeItem[];
    }
  | {
      kind: 'external_free';
      providers: WatchProvider[];
      trailerYoutubeKey?: string;
    }
  | {
      kind: 'trailer_only';
      trailerYoutubeKey?: string;
    };

export interface MediaItem {
  id: string;
  source: MediaSource;
  mediaType: MediaType;
  title: string;
  overview: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  releaseYear: number | null;
  rating: number | null;
  runtimeLabel: string | null;
  genres: string[];
  qualityBadge: string | null;
  hasSubtitles: boolean;
  playableInApp: boolean;
  href: string;
  watchHref: string | null;
  trailerYoutubeKey?: string | null;
}

export interface ExternalEpisode {
  title: string;
  thumbnailUrl: string | null;
  url: string;
  site: string;
}

export interface MediaDetail extends MediaItem {
  tagline: string | null;
  status: string | null;
  studiosOrCreators: string[];
  cast: CastMember[];
  episodes: EpisodeItem[];
  seasons: SeasonSummary[];
  trailerYoutubeKey: string | null;
  playback: PlaybackInfo;
  similar: MediaItem[];
  titleVariants?: string[];
  externalProviders?: WatchProvider[];
  externalEpisodes?: ExternalEpisode[];
}

export interface ProviderStatus {
  anilist: boolean;
  archive: boolean;
  tmdb: boolean;
  youtube: boolean;
}

export interface GenreOption {
  id: string;
  name: string;
}

export interface CatalogSection {
  id: string;
  title: string;
  subtitle?: string;
  items: MediaItem[];
  viewAllHref?: string;
  requiresKey?: 'tmdb' | 'youtube';
}

export interface AiringScheduleItem {
  id: number;
  episode: number;
  airingAt: number;
  timeUntilAiring: number;
  media: MediaItem;
}

export type WatchedEpisodeMap = Record<string, number[]>;

export interface ContinueWatchingEntry {
  key: string;
  source: MediaSource;
  mediaType: MediaType;
  id: string;
  title: string;
  posterUrl: string | null;
  watchHref: string;
  progressSeconds: number;
  durationSeconds: number;
  episodeNumber?: number;
  episodeTitle?: string;
  updatedAt: number;
}
