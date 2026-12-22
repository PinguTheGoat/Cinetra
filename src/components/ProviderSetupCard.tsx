import Link from 'next/link';
import { ArrowRight, KeyRound } from 'lucide-react';

interface ProviderSetupCardProps {
  title: string;
  provider: 'tmdb' | 'youtube';
}

export function ProviderSetupCard({ title, provider }: ProviderSetupCardProps) {
  const isTmdb = provider === 'tmdb';
  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-4 rounded-[20px] border border-hairline bg-surface p-6 shadow-elevation sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-accent/30 bg-accent/15 text-accent">
            <KeyRound className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-lg font-medium text-ink">{title}</h2>
            <p className="mt-1 max-w-[65ch] text-sm text-ink-secondary">
              {isTmdb
                ? 'Add a free TMDB_READ_ACCESS_TOKEN to .env.local to unlock live Movies, TV Shows, regional Free-with-Ads providers, and cast.'
                : 'Add a free YOUTUBE_API_KEY to .env.local to auto-sync official 1080p subbed anime playlists.'}
            </p>
          </div>
        </div>
        <Link
          href="/setup"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-control-border bg-elevated px-4 py-2.5 text-sm font-medium text-ink transition-[background-color] duration-150 hover:bg-hover-surface"
        >
          <span>Configure key</span>
          <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
        </Link>
      </div>
    </section>
  );
}
