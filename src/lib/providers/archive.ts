import type { MediaDetail, MediaItem, MediaType, SubtitleTrack } from '@/lib/types';
import { formatSecondsToDuration, parseYear, stripHtml } from '@/lib/utils';

const ARCHIVE_SEARCH_URL = 'https://archive.org/advancedsearch.php';
const ARCHIVE_METADATA_URL = 'https://archive.org/metadata';

interface ArchiveSearchDoc {
  identifier: string;
  title?: string | string[];
  description?: string | string[];
  year?: string | number;
  date?: string;
  creator?: string | string[];
  subject?: string | string[];
  downloads?: number;
  collection?: string | string[];
}

interface ArchiveFileEntry {
  name: string;
  format?: string;
  height?: string | number;
  width?: string | number;
  length?: string | number;
  source?: string;
}

interface ArchiveMetadataResponse {
  server?: string;
  dir?: string;
  metadata?: {
    identifier?: string;
    title?: string | string[];
    description?: string | string[];
    year?: string | number;
    date?: string;
    creator?: string | string[];
    subject?: string | string[];
    runtime?: string;
    collection?: string | string[];
  };
  files?: ArchiveFileEntry[];
}

function asString(val: string | string[] | undefined): string {
  if (!val) return '';
  return Array.isArray(val) ? val.join(', ') : val;
}

function asArray(val: string | string[] | undefined): string[] {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => v.trim()).filter(Boolean);
  return val
    .split(/[,;]/)
    .map((v) => v.trim())
    .filter(Boolean);
}

function detectMediaType(collection: string | string[] | undefined): MediaType {
  const cols = asArray(collection).map((c) => c.toLowerCase());
  if (cols.some((c) => c.includes('tv') || c.includes('television'))) return 'tv';
  return 'movie';
}

function normalizeArchiveSearchDoc(doc: ArchiveSearchDoc): MediaItem {
  const title = asString(doc.title) || doc.identifier;
  const mediaType = detectMediaType(doc.collection);
  const subjects = asArray(doc.subject).slice(0, 3);

  return {
    id: doc.identifier,
    source: 'archive',
    mediaType,
    title,
    overview: stripHtml(asString(doc.description)),
    posterUrl: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
    backdropUrl: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
    releaseYear: parseYear(doc.year ?? doc.date),
    rating: null,
    runtimeLabel: null,
    genres: subjects,
    qualityBadge: 'FREE',
    hasSubtitles: false,
    playableInApp: true,
    href: `/title/archive/${mediaType}/${encodeURIComponent(doc.identifier)}`,
    watchHref: `/watch/archive/${encodeURIComponent(doc.identifier)}`,
  };
}

export type ArchiveCollection =
  | 'feature_films'
  | 'sci_fi_horror'
  | 'classic_tv'
  | 'animationandcartoons'
  | 'documentary'
  | 'all';

export async function getFreeArchiveMovies(options: {
  page?: number;
  rows?: number;
  sort?: string;
  query?: string;
  collection?: ArchiveCollection;
} = {}): Promise<{ items: MediaItem[]; total: number }> {
  const {
    page = 1,
    rows = 18,
    sort = 'downloads desc',
    query,
    collection = 'feature_films',
  } = options;

  const collectionFilter =
    collection === 'all'
      ? '(collection:(feature_films) OR collection:(classic_tv) OR collection:(animationandcartoons) OR collection:(sci_fi_horror))'
      : collection === 'documentary'
        ? 'collection:(feature_films) AND subject:(documentary)'
        : `collection:(${collection})`;

  const safeQuery = query?.trim()
    ? `mediatype:movies AND ${collectionFilter} AND (${query.trim().replace(/[()"]/g, ' ')})`
    : `mediatype:movies AND ${collectionFilter}`;

  const params = new URLSearchParams({
    q: safeQuery,
    output: 'json',
    rows: String(rows),
    page: String(page),
    sort: sort,
  });
  for (const field of ['identifier', 'title', 'description', 'year', 'date', 'creator', 'subject', 'downloads', 'collection']) {
    params.append('fl[]', field);
  }

  try {
    const res = await fetch(`${ARCHIVE_SEARCH_URL}?${params.toString()}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return { items: [], total: 0 };
    const json = (await res.json()) as {
      response?: { numFound?: number; docs?: ArchiveSearchDoc[] };
    };
    const docs = json.response?.docs ?? [];
    return {
      items: docs.map(normalizeArchiveSearchDoc),
      total: json.response?.numFound ?? docs.length,
    };
  } catch {
    return { items: [], total: 0 };
  }
}

function qualityFromHeight(heightVal: string | number | undefined): string | null {
  const h = typeof heightVal === 'string' ? parseInt(heightVal, 10) : heightVal;
  if (!h || Number.isNaN(h)) return null;
  if (h >= 1080) return '1080p';
  if (h >= 720) return '720p';
  if (h >= 480) return '480p';
  return `${h}p`;
}

export async function getArchiveDetailAndStream(identifier: string): Promise<MediaDetail | null> {
  if (!identifier) return null;

  try {
    const res = await fetch(`${ARCHIVE_METADATA_URL}/${encodeURIComponent(identifier)}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;

    const data = (await res.json()) as ArchiveMetadataResponse;
    if (!data.server || !data.dir || !data.files) return null;

    const meta = data.metadata ?? {};
    const baseUrl = `https://${data.server}${data.dir}`;
    const encodeFile = (name: string) =>
      `${baseUrl}/${name
        .split('/')
        .map((seg) => encodeURIComponent(seg))
        .join('/')}`;

    // Pick best HLS (.m3u8) stream if generated
    const hlsFile = data.files.find((f) => f.name.toLowerCase().endsWith('.m3u8'));

    // Pick highest-resolution H.264 / MPEG4 .mp4 derivative
    const mp4Candidates = data.files
      .filter((f) => f.name.toLowerCase().endsWith('.mp4'))
      .sort((a, b) => {
        const ha = Number(a.height ?? 0);
        const hb = Number(b.height ?? 0);
        if (hb !== ha) return hb - ha;
        const isH264A = (a.format ?? '').toLowerCase().includes('h.264') ? 1 : 0;
        const isH264B = (b.format ?? '').toLowerCase().includes('h.264') ? 1 : 0;
        return isH264B - isH264A;
      });

    const bestMp4 = mp4Candidates[0];
    const hlsUrl = hlsFile ? encodeFile(hlsFile.name) : undefined;
    const mp4Url = bestMp4 ? encodeFile(bestMp4.name) : undefined;
    const qualityLabel = qualityFromHeight(bestMp4?.height);

    // Discover subtitle tracks (.vtt or .srt)
    const subtitleFiles = data.files.filter((f) => {
      const lower = f.name.toLowerCase();
      return lower.endsWith('.vtt') || lower.endsWith('.srt');
    });

    const subtitles: SubtitleTrack[] = subtitleFiles.map((f, index) => {
      const lower = f.name.toLowerCase();
      const format: 'vtt' | 'srt' = lower.endsWith('.vtt') ? 'vtt' : 'srt';
      const rawUrl = encodeFile(f.name);
      const langMatch = f.name.match(/\.([a-z]{2,3})\.(vtt|srt)$/i);
      const lang = langMatch ? langMatch[1].toLowerCase() : 'en';
      return {
        label: langMatch ? `${lang.toUpperCase()} (${format.toUpperCase()})` : `Subtitles ${index + 1}`,
        lang,
        src: `/api/subtitles?url=${encodeURIComponent(rawUrl)}`,
        format,
      };
    });

    const durationSec = bestMp4?.length ?? meta.runtime;
    const runtimeLabel = formatSecondsToDuration(durationSec);
    const title = asString(meta.title) || identifier;
    const mediaType = detectMediaType(meta.collection);
    const posterUrl = `https://archive.org/services/img/${encodeURIComponent(identifier)}`;
    const subjects = asArray(meta.subject).slice(0, 6);
    const creators = asArray(meta.creator);

    return {
      id: identifier,
      source: 'archive',
      mediaType,
      title,
      overview: stripHtml(asString(meta.description)),
      posterUrl,
      backdropUrl: posterUrl,
      releaseYear: parseYear(meta.year ?? meta.date),
      rating: null,
      runtimeLabel,
      genres: subjects,
      qualityBadge: qualityLabel ?? 'FREE',
      hasSubtitles: subtitles.length > 0,
      playableInApp: Boolean(hlsUrl || mp4Url),
      href: `/title/archive/${mediaType}/${encodeURIComponent(identifier)}`,
      watchHref: hlsUrl || mp4Url ? `/watch/archive/${encodeURIComponent(identifier)}` : null,
      tagline: null,
      status: 'Public Domain / Open Access',
      studiosOrCreators: creators,
      cast: [],
      episodes: [],
      seasons: [],
      trailerYoutubeKey: null,
      playback: {
        kind: 'stream',
        hlsUrl,
        mp4Url,
        qualityLabel: qualityLabel ?? undefined,
        hasSubtitles: subtitles.length > 0,
        subtitles,
      },
      similar: [],
    };
  } catch {
    return null;
  }
}
