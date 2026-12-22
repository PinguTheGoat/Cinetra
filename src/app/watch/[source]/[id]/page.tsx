import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Subtitles } from 'lucide-react';
import { MediaRail } from '@/components/MediaRail';
import { VideoPlayer } from '@/components/VideoPlayer';
import { YoutubeEpisodePlayer } from '@/components/YoutubeEpisodePlayer';
import { getArchiveDetailAndStream, getFreeArchiveMovies } from '@/lib/providers/archive';
import { getYoutubePlaylistDetail } from '@/lib/providers/youtube';

interface WatchPageProps {
  params: Promise<{ source: string; id: string }>;
  searchParams: Promise<{ ep?: string }>;
}

export async function generateMetadata({ params }: WatchPageProps): Promise<Metadata> {
  const { source, id } = await params;
  const decodedId = decodeURIComponent(id);
  if (source === 'archive') {
    const detail = await getArchiveDetailAndStream(decodedId);
    return { title: detail ? `Watch ${detail.title}` : 'Watch' };
  }
  if (source === 'youtube') {
    const detail = await getYoutubePlaylistDetail(decodedId);
    return { title: detail ? `Watch ${detail.title}` : 'Watch anime' };
  }
  return { title: 'Watch' };
}

export default async function WatchPage({ params, searchParams }: WatchPageProps) {
  const { source, id } = await params;
  const sp = await searchParams;
  const decodedId = decodeURIComponent(id);

  if (source !== 'archive' && source !== 'youtube') {
    notFound();
  }

  if (source === 'archive') {
    const [detail, related] = await Promise.all([
      getArchiveDetailAndStream(decodedId),
      getFreeArchiveMovies({ page: 1, rows: 12, collection: 'feature_films' }),
    ]);

    if (!detail || detail.playback.kind !== 'stream') {
      notFound();
    }

    const playback = detail.playback;

    return (
      <div className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <Link
            href={detail.href}
            className="inline-flex items-center gap-2 text-sm font-medium text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            <span>Back to title details</span>
          </Link>

          <div className="flex items-center gap-2 text-xs">
            {playback.qualityLabel && (
              <span className="rounded-md bg-free-soft px-2.5 py-1 font-semibold text-free tabular-nums">
                {playback.qualityLabel}
              </span>
            )}
            {playback.hasSubtitles && (
              <span className="inline-flex items-center gap-1 rounded-md border border-hairline bg-surface px-2.5 py-1 text-ink-secondary tabular-nums">
                <Subtitles className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{playback.subtitles.length} subtitle track(s)</span>
              </span>
            )}
          </div>
        </div>

        <VideoPlayer
          id={detail.id}
          title={detail.title}
          mediaType={detail.mediaType}
          posterUrl={detail.posterUrl}
          hlsUrl={playback.hlsUrl}
          mp4Url={playback.mp4Url}
          subtitles={playback.subtitles}
        />

        <div className="mt-6 rounded-[20px] border border-hairline bg-surface p-6 shadow-elevation">
          <h1 className="font-display text-2xl font-medium text-ink sm:text-3xl">{detail.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-ink-muted tabular-nums">
            {detail.releaseYear && <span>{detail.releaseYear}</span>}
            {detail.runtimeLabel && <span>· {detail.runtimeLabel}</span>}
            {detail.studiosOrCreators.length > 0 && (
              <span>· By {detail.studiosOrCreators.join(', ')}</span>
            )}
          </div>
          {detail.overview && (
            <p className="mt-4 max-w-[65ch] text-sm leading-[1.6] text-ink-secondary">
              {detail.overview}
            </p>
          )}
        </div>

        {related.items.length > 0 && (
          <div className="mt-8">
            <MediaRail
              title="More free cinema on Cinetra"
              items={related.items.filter((i) => i.id !== detail.id)}
              viewAllHref="/browse/free"
            />
          </div>
        )}
      </div>
    );
  }

  const detail = await getYoutubePlaylistDetail(decodedId);
  if (!detail || detail.playback.kind !== 'youtube_playlist') {
    notFound();
  }

  const initialEp = Math.max(1, Number(sp.ep ?? '1') || 1);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <Link
          href={detail.href}
          className="inline-flex items-center gap-2 text-sm font-medium text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          <span>Back to series details</span>
        </Link>

        <span className="rounded-md bg-free-soft px-2.5 py-1 text-xs font-semibold text-free">
          Official free 1080p stream
        </span>
      </div>

      <YoutubeEpisodePlayer
        playlistId={detail.id}
        title={detail.title}
        posterUrl={detail.posterUrl}
        episodes={detail.playback.episodes}
        initialEpisodeNumber={initialEp}
      />

      <div className="mt-6 rounded-[20px] border border-hairline bg-surface p-6 shadow-elevation">
        <h1 className="font-display text-2xl font-medium text-ink sm:text-3xl">{detail.title}</h1>
        {detail.tagline && <p className="mt-1 text-xs text-ink-muted">{detail.tagline}</p>}
        {detail.overview && (
          <p className="mt-3 max-w-[65ch] text-sm leading-[1.6] text-ink-secondary">
            {detail.overview}
          </p>
        )}
      </div>
    </div>
  );
}
