import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink, Play, Star, Subtitles, Tv } from 'lucide-react';
import { MediaArtwork } from '@/components/MediaArtwork';
import { MediaRail } from '@/components/MediaRail';
import { SeasonBrowser } from '@/components/SeasonBrowser';
import { TitleDetailActions } from '@/components/TitleDetailActions';
import { getTitleDetail } from '@/lib/catalog';
import type { MediaSource, MediaType } from '@/lib/types';

interface TitlePageProps {
  params: Promise<{
    source: string;
    mediaType: string;
    id: string;
  }>;
}

const VALID_SOURCES = new Set(['tmdb', 'anilist', 'archive', 'youtube']);
const VALID_TYPES = new Set(['movie', 'tv', 'anime']);

export async function generateMetadata({ params }: TitlePageProps): Promise<Metadata> {
  const { source, mediaType, id } = await params;
  if (!VALID_SOURCES.has(source) || !VALID_TYPES.has(mediaType)) {
    return { title: 'Title not found' };
  }
  const detail = await getTitleDetail({
    source: source as MediaSource,
    mediaType: mediaType as MediaType,
    id: decodeURIComponent(id),
  });
  const title = detail?.title ?? 'Title details';
  const description = detail?.overview?.slice(0, 155) ?? undefined;
  const ogImage = detail?.backdropUrl || detail?.posterUrl || undefined;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
  };
}

export default async function TitleDetailPage({ params }: TitlePageProps) {
  const { source, mediaType, id } = await params;
  if (!VALID_SOURCES.has(source) || !VALID_TYPES.has(mediaType)) notFound();

  const cookieStore = await cookies();
  const region = cookieStore.get('cinetra_region')?.value || process.env.DEFAULT_WATCH_REGION || 'US';
  const language = cookieStore.get('cinetra_lang')?.value || 'en-US';

  const detail = await getTitleDetail({
    source: source as MediaSource,
    mediaType: mediaType as MediaType,
    id: decodeURIComponent(id),
    region,
    language,
  });

  if (!detail) notFound();

  const providers =
    detail.externalProviders && detail.externalProviders.length > 0
      ? detail.externalProviders
      : detail.playback.kind === 'external_free'
        ? detail.playback.providers
        : [];

  return (
    <div className="pb-16">
      <section className="relative min-h-[58vh] w-full overflow-hidden border-b border-hairline pt-24">
        <div className="absolute inset-0">
          <MediaArtwork
            src={detail.backdropUrl || detail.posterUrl}
            alt=""
            sizes="100vw"
            priority
            variant="backdrop"
            className="opacity-40"
          />
          <div className="cinema-grain absolute inset-0" />
          <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/75 to-canvas/45" />
        </div>

        <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-8 px-4 pb-12 sm:px-6 md:flex-row md:items-end lg:px-8">
          <div className="relative aspect-[2/3] w-44 shrink-0 overflow-hidden rounded-[6px] bg-surface shadow-elevation outline-1 -outline-offset-1 outline-white/10 sm:w-56">
            <MediaArtwork src={detail.posterUrl} alt={detail.title} priority />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-[0.04em] uppercase">
              <span className="rounded-md bg-elevated px-2.5 py-1 text-ink-secondary">
                {detail.mediaType}
              </span>
              {detail.playableInApp && (
                <span className="inline-flex items-center gap-1 rounded-md bg-free-soft px-2.5 py-1 text-free">
                  <Play className="h-3 w-3 fill-current" />
                  Free in-app
                </span>
              )}
              {detail.qualityBadge && !detail.playableInApp && (
                <span className="rounded-md bg-free-soft px-2.5 py-1 text-free">
                  {detail.qualityBadge}
                </span>
              )}
              {detail.hasSubtitles && (
                <span className="inline-flex items-center gap-1 rounded-md border border-hairline bg-surface/80 px-2.5 py-1 text-ink-secondary">
                  <Subtitles className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Subtitles
                </span>
              )}
              {detail.releaseYear && (
                <span className="rounded-md border border-hairline bg-surface/80 px-2.5 py-1 text-ink-secondary tabular-nums">
                  {detail.releaseYear}
                </span>
              )}
              {detail.rating && (
                <span className="inline-flex items-center gap-1 rounded-md border border-hairline bg-surface/80 px-2.5 py-1 text-accent tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {detail.rating.toFixed(1)}
                </span>
              )}
              {detail.runtimeLabel && (
                <span className="rounded-md border border-hairline bg-surface/80 px-2.5 py-1 text-ink-secondary tabular-nums">
                  {detail.runtimeLabel}
                </span>
              )}
            </div>

            <h1 className="mt-3 text-3xl leading-[1.06] font-semibold tracking-[-0.03em] text-balance text-ink sm:text-5xl">
              {detail.title}
            </h1>

            {detail.tagline && (
              <p className="mt-2 font-display text-base italic text-ink-secondary">
                {detail.tagline}
              </p>
            )}

            {detail.genres.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {detail.genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-hairline bg-surface/90 px-3 py-1 text-xs text-ink-secondary"
                  >
                    {g}
                  </span>
                ))}
              </div>
            )}

            {detail.overview && (
              <p className="mt-4 max-w-[65ch] text-sm leading-[1.6] text-pretty text-ink-secondary sm:text-base">
                {detail.overview}
              </p>
            )}

            {detail.studiosOrCreators.length > 0 && (
              <p className="mt-3 text-xs text-ink-muted">
                <span className="font-semibold text-ink-secondary">Studio / Creator:</span>{' '}
                {detail.studiosOrCreators.join(', ')}
              </p>
            )}

            <TitleDetailActions detail={detail} />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {providers.length > 0 && (() => {
          const hasFreeOrAds = providers.some((p) => p.type === 'free' || p.type === 'ads');
          return (
            <section className="mt-10 rounded-[20px] border border-hairline bg-surface p-6 shadow-elevation">
              <div className="flex items-center gap-2.5">
                <Tv className="h-5 w-5 text-free" strokeWidth={1.75} />
                <h2 className="font-display text-xl font-medium text-ink">
                  {detail.source === 'tmdb'
                    ? hasFreeOrAds
                      ? `Where to watch free in ${region}`
                      : `Where to watch in ${region}`
                    : 'Where to watch (official platforms)'}
                </h2>
              </div>
              <p className="mt-1 text-xs text-ink-secondary">
                {detail.source === 'tmdb'
                  ? hasFreeOrAds
                    ? 'Verified legal free, ad-supported, and streaming platforms for your region.'
                    : 'Official streaming platforms carrying this title in your region.'
                  : 'Official licensed streaming platforms carrying this anime.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                {providers.map((p) => (
                  <a
                    key={`${p.name}-${p.type}-${p.link}`}
                    href={p.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-3 rounded-xl border border-control-border bg-elevated px-4 py-2.5 text-sm font-medium text-ink transition-[background-color,border-color] duration-150 hover:border-ink/40 hover:bg-hover-surface"
                  >
                    {p.logoUrl && (
                      <img
                        src={p.logoUrl}
                        alt=""
                        loading="lazy"
                        className="h-5 w-5 shrink-0 rounded"
                      />
                    )}
                    <span>{p.name}</span>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        p.type === 'flatrate'
                          ? 'bg-stream-soft text-stream'
                          : 'bg-free-soft text-free'
                      }`}
                    >
                      {p.type === 'flatrate' ? 'Stream' : p.type}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
                  </a>
                ))}
              </div>
            </section>
          );
        })()}

        {detail.playback.kind === 'youtube_playlist' && detail.episodes.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 text-xl font-semibold tracking-[-0.02em] text-ink tabular-nums">
              Play free in-app — Episodes ({detail.episodes.length})
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {detail.episodes.map((ep) => {
                const playlistId =
                  detail.playback.kind === 'youtube_playlist' ? detail.playback.playlistId : detail.id;
                return (
                  <Link
                    key={ep.id}
                    href={`/watch/youtube/${encodeURIComponent(playlistId)}?ep=${ep.number}`}
                    className="group flex gap-3.5 py-1.5"
                  >
                    <div className="relative h-20 w-36 shrink-0 overflow-hidden rounded-[6px] bg-surface outline-1 -outline-offset-1 outline-white/10">
                      <MediaArtwork
                        src={ep.thumbnailUrl || detail.posterUrl}
                        alt={ep.title}
                        variant="backdrop"
                        className="transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[11px] font-medium text-ink-muted tabular-nums">
                        EP {String(ep.number).padStart(2, '0')}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-sm font-medium text-ink group-hover:text-ink-secondary">
                        {ep.title}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {detail.episodes.length === 0 &&
          detail.externalEpisodes &&
          detail.externalEpisodes.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 font-display text-2xl font-medium text-ink tabular-nums">
                Official streaming episodes ({detail.externalEpisodes.length})
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {detail.externalEpisodes.map((ep, idx) => (
                  <a
                    key={`${ep.url}-${idx}`}
                    href={ep.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex gap-3 rounded-[16px] bg-surface p-2.5 shadow-elevation transition-[background-color] duration-150 hover:bg-elevated"
                  >
                    <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-[10px] bg-canvas outline-1 -outline-offset-1 outline-white/10">
                      {ep.thumbnailUrl ? (
                        <img
                          src={ep.thumbnailUrl}
                          alt={ep.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <MediaArtwork src={detail.posterUrl} alt={ep.title} variant="backdrop" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-stream">{ep.site}</p>
                      <p className="mt-0.5 line-clamp-2 text-sm font-medium text-ink">{ep.title}</p>
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}

        {detail.source === 'tmdb' && detail.seasons.length > 0 && (
          <SeasonBrowser tvId={detail.id} seasons={detail.seasons} />
        )}

        {detail.cast.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 text-xl font-semibold tracking-[-0.02em] text-ink">Top cast</h2>
            <div className="scroll-hide flex gap-4 overflow-x-auto pr-8 pb-2">
              {detail.cast.map((member) => (
                <div key={member.id} className="w-32 shrink-0">
                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[6px] bg-surface outline-1 -outline-offset-1 outline-white/10">
                    <MediaArtwork src={member.profileUrl} alt={member.name} />
                  </div>
                  <div className="pt-2">
                    <p className="truncate text-xs font-medium text-ink">{member.name}</p>
                    {member.character && (
                      <p className="truncate text-[11px] text-ink-muted">{member.character}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {detail.similar.length > 0 && (
        <div className="mt-8">
          <MediaRail title="More like this" items={detail.similar} />
        </div>
      )}
    </div>
  );
}
