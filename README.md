# Cinetra

**Cinetra** is an all-in-one, zero-hardcoded-data streaming & discovery platform for **Anime, Movies, and TV Shows**, built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Video.js 10**, **Motion**, and **Lenis**.

## Architecture & Legal Free Sources

1. **AniList GraphQL (No API Key Required)** — Live trending, popular, and top-rated anime catalog, dynamic genres, 7-day airing schedule, and official cover/banner enrichment for playable YouTube anime.
2. **Internet Archive API (No API Key Required)** — Public-domain & open-license feature films, sci-fi/cult classics, documentaries, classic TV, and animation with in-app **Video.js 10** adaptive HLS (`.m3u8`) / `.mp4` playback and WebVTT/SRT subtitle support.
3. **TMDB API v3 *(Optional Free Key)*** — Global Movies & TV Shows (including Top Rated All-Time), dynamic `/configuration` artwork, season/episode guides, regional watch providers (Free / Free with Ads / Streaming), and official poster enrichment for Internet Archive titles.
4. **YouTube Data API v3 *(Optional Free Key)*** — Quota-efficient playlist sync (`playlists.list` + `playlistItems.list`) for official licensed free 1080p subbed anime channels (configured via `YOUTUBE_ANIME_CHANNEL_IDS`) with YouTube IFrame Player API resume, watched tracking, and 5-second Up Next autoplay.
5. **Watchmode API *(Optional Free Key)*** — Direct 1-click deep links into Tubi, Pluto TV, Plex, Crunchyroll, Netflix, and other regional platforms.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and add your free keys:
   ```bash
   cp .env.example .env.local
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000`.

## Deploying to Vercel (Free)

1. Push this repository to GitHub (`.env.local` is ignored by `.gitignore`).
2. Import the repository at [vercel.com](https://vercel.com) — Next.js is auto-detected.
3. Add these Environment Variables in **Vercel → Project → Settings → Environment Variables**:
   - `TMDB_READ_ACCESS_TOKEN`
   - `YOUTUBE_API_KEY`
   - `YOUTUBE_ANIME_CHANNEL_IDS`
   - `DEFAULT_WATCH_REGION` (e.g. `PH` or `US`)
   - `NEXT_PUBLIC_SITE_URL` (e.g. `https://your-project.vercel.app`)
   - *(Optional)* `WATCHMODE_API_KEY`
4. Click **Deploy**. (`images.unoptimized: true` is preconfigured in `next.config.ts` so Vercel Hobby's image optimization quota will not throttle external posters.)
