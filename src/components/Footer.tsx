import Link from 'next/link';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-hairline bg-canvas py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div>
            <Link
              href="/"
              className="text-sm font-semibold tracking-[0.22em] text-ink uppercase"
            >
              CINETRA
            </Link>
            <p className="mt-3 max-w-[34ch] text-sm leading-[1.55] text-ink-muted">
              Free-first cinema, series, and official anime discovery — without paywalls or static
              catalogs.
            </p>
          </div>

          <div>
            <h3 className="font-mono text-[11px] font-medium tracking-[0.08em] text-ink-muted uppercase">
              Catalog
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-ink-secondary">
              <li>
                <Link href="/browse/free" className="hover:text-ink">
                  Watch free in-app
                </Link>
              </li>
              <li>
                <Link href="/browse/anime" className="hover:text-ink">
                  Anime catalog
                </Link>
              </li>
              <li>
                <Link href="/browse/movies" className="hover:text-ink">
                  Movies
                </Link>
              </li>
              <li>
                <Link href="/browse/tv" className="hover:text-ink">
                  TV shows
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-mono text-[11px] font-medium tracking-[0.08em] text-ink-muted uppercase">
              Tools
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-ink-secondary">
              <li>
                <Link href="/schedule" className="hover:text-ink">
                  Anime airing schedule
                </Link>
              </li>
              <li>
                <Link href="/library" className="hover:text-ink">
                  Watchlist &amp; backup
                </Link>
              </li>
              <li>
                <Link href="/settings" className="hover:text-ink">
                  Settings
                </Link>
              </li>
              <li>
                <Link href="/search" className="hover:text-ink">
                  Unified search
                </Link>
              </li>
              <li>
                <Link href="/setup" className="hover:text-ink">
                  API integrations
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-mono text-[11px] font-medium tracking-[0.08em] text-ink-muted uppercase">
              Live sources
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-[1.55] text-ink-muted">
              <li>Anime metadata &amp; schedules via AniList</li>
              <li>Public-domain films via Internet Archive</li>
              <li>Official anime playlists via YouTube</li>
              <li>Movies, TV &amp; watch providers via TMDB</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-hairline pt-6 font-mono text-xs text-ink-muted tabular-nums">
          © {year} CINETRA. Legal, subscription-free cinema and anime discovery.
        </div>
      </div>
    </footer>
  );
}
