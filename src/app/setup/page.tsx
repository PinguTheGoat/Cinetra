import type { Metadata } from 'next';
import { CheckCircle2, CircleDashed } from 'lucide-react';
import { getProviderStatus } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Integrations & API Status',
};

export default function SetupPage() {
  const status = getProviderStatus();

  const integrations = [
    {
      name: 'AniList GraphQL API',
      active: status.anilist,
      keyRequired: 'None (Works out of the box)',
      description:
        'Powers live trending, seasonal, and top-rated anime metadata, airing schedules, and trailers.',
    },
    {
      name: 'Internet Archive API',
      active: status.archive,
      keyRequired: 'None (Works out of the box)',
      description:
        'Powers free in-app public-domain cinema, classic TV, HLS/MP4 streams, and WebVTT/SRT subtitles.',
    },
    {
      name: 'TMDB API v3 (Read Access Token)',
      active: status.tmdb,
      keyRequired: 'TMDB_READ_ACCESS_TOKEN',
      description:
        'Unlocks global Movies & TV Shows, cast, episode guides, trailers, and regional Free-with-Ads providers.',
    },
    {
      name: 'YouTube Data API v3',
      active: status.youtube,
      keyRequired: 'YOUTUBE_API_KEY',
      description:
        'Unlocks auto-synced 1080p official free anime playlists from channels configured in YOUTUBE_ANIME_CHANNEL_IDS.',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
        Integrations &amp; live API status
      </h1>
      <p className="mt-1.5 text-sm text-ink-secondary">
        Cinetra never uses hardcoded catalog data. Check which live providers are currently active
        below.
      </p>

      <div className="mt-8 space-y-4">
        {integrations.map((item) => (
          <div
            key={item.name}
            className="flex flex-col justify-between gap-4 rounded-[20px] border border-hairline bg-surface p-5 shadow-elevation sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3.5">
              {item.active ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-free" strokeWidth={1.75} />
              ) : (
                <CircleDashed className="mt-0.5 h-5 w-5 shrink-0 text-accent" strokeWidth={1.75} />
              )}
              <div className="min-w-0">
                <h2 className="font-display text-lg font-medium text-ink">{item.name}</h2>
                <p className="mt-1 text-sm text-ink-secondary">{item.description}</p>
                <p className="mt-2 text-xs text-ink-muted">
                  Env variable:{' '}
                  <code className="rounded bg-canvas px-1.5 py-0.5 text-ink-secondary">
                    {item.keyRequired}
                  </code>
                </p>
              </div>
            </div>

            <span
              className={`shrink-0 self-start rounded-full px-3 py-1 text-xs font-semibold sm:self-center ${
                item.active ? 'bg-free-soft text-free' : 'bg-elevated text-accent'
              }`}
            >
              {item.active ? 'Connected' : 'Not configured'}
            </span>
          </div>
        ))}
      </div>

      <section className="mt-10 rounded-[20px] border border-hairline bg-surface p-6 shadow-elevation">
        <h2 className="font-display text-xl font-medium text-ink">
          How to activate optional free keys
        </h2>
        <ol className="mt-3 list-inside list-decimal space-y-2 text-sm text-ink-secondary">
          <li>
            Copy <code className="rounded bg-canvas px-1.5 py-0.5 text-ink">.env.example</code> to{' '}
            <code className="rounded bg-canvas px-1.5 py-0.5 text-ink">.env.local</code> in the
            project root.
          </li>
          <li>
            Get a free <strong>API Read Access Token (v4)</strong> from{' '}
            <code className="rounded bg-canvas px-1.5 py-0.5 text-ink">
              themoviedb.org/settings/api
            </code>{' '}
            and paste it into{' '}
            <code className="rounded bg-canvas px-1.5 py-0.5 text-ink">
              TMDB_READ_ACCESS_TOKEN
            </code>
            .
          </li>
          <li>
            Enable <strong>YouTube Data API v3</strong> in Google Cloud Console, create an API key,
            and paste it into{' '}
            <code className="rounded bg-canvas px-1.5 py-0.5 text-ink">YOUTUBE_API_KEY</code>.
          </li>
          <li>Restart the Next.js server — all TMDB &amp; YouTube sections light up automatically.</li>
        </ol>
      </section>
    </div>
  );
}
