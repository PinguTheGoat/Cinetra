'use client';

import { CheckCircle2, ChevronLeft, ChevronRight, Circle, Play, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MediaArtwork } from '@/components/MediaArtwork';
import { usePreferences } from '@/components/PreferencesProvider';
import type { EpisodeItem } from '@/lib/types';

interface YTPlayerInstance {
  destroy: () => void;
  playVideo: () => void;
  pauseVideo: () => void;
  getPlayerState: () => number;
  getCurrentTime: () => number;
  getDuration: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  isMuted: () => boolean;
  mute: () => void;
  unMute: () => void;
}

interface YTNamespace {
  Player: new (
    el: HTMLElement | string,
    opts: {
      host?: string;
      videoId: string;
      playerVars?: Record<string, number | string>;
      events?: {
        onStateChange?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYoutubeIframeApi(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('No window'));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTNamespace>((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      if (window.YT) resolve(window.YT);
    };
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

interface YoutubeEpisodePlayerProps {
  playlistId: string;
  title: string;
  posterUrl: string | null;
  episodes: EpisodeItem[];
  initialEpisodeNumber?: number;
}

export function YoutubeEpisodePlayer({
  playlistId,
  title,
  posterUrl,
  episodes,
  initialEpisodeNumber = 1,
}: YoutubeEpisodePlayerProps) {
  const {
    autoplayNext,
    continueWatching,
    upsertContinueWatching,
    isEpisodeWatched,
    toggleEpisodeWatched,
    markEpisodeWatched,
  } = usePreferences();

  const initialIdx = Math.max(
    0,
    episodes.findIndex((ep) => ep.number === initialEpisodeNumber)
  );
  const [activeIndex, setActiveIndex] = useState(initialIdx);
  const [upNextSeconds, setUpNextSeconds] = useState<number | null>(null);

  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const current = episodes[activeIndex] ?? episodes[0];
  const nextEpisode = activeIndex < episodes.length - 1 ? episodes[activeIndex + 1] : null;
  const watchKey = `youtube:${playlistId}`;

  const savedEntry = useMemo(
    () => continueWatching.find((e) => e.key === watchKey),
    [continueWatching, watchKey]
  );

  const saveProgress = useCallback(
    (ep: EpisodeItem, progressSec: number, durationSec: number) => {
      upsertContinueWatching({
        key: watchKey,
        source: 'youtube',
        mediaType: 'anime',
        id: playlistId,
        title,
        posterUrl: ep.thumbnailUrl || posterUrl,
        watchHref: `/watch/youtube/${encodeURIComponent(playlistId)}?ep=${ep.number}`,
        progressSeconds: Math.floor(progressSec),
        durationSeconds: Math.floor(durationSec),
        episodeNumber: ep.number,
        episodeTitle: ep.title,
      });
    },
    [playlistId, posterUrl, title, upsertContinueWatching, watchKey]
  );

  // Mount & manage YT.Player lifecycle per episode
  useEffect(() => {
    if (!current?.videoId || !hostRef.current) return;
    let cancelled = false;
    setUpNextSeconds(null);

    const startAt =
      savedEntry &&
      savedEntry.episodeNumber === current.number &&
      savedEntry.progressSeconds > 5 &&
      (savedEntry.durationSeconds === 0 || savedEntry.progressSeconds < savedEntry.durationSeconds - 10)
        ? savedEntry.progressSeconds
        : 0;

    saveProgress(current, startAt, savedEntry?.episodeNumber === current.number ? savedEntry.durationSeconds : 0);

    loadYoutubeIframeApi()
      .then((YT) => {
        if (cancelled || !hostRef.current || !current.videoId) return;

        // Provide a fresh inner mount element so YT.Player can replace it cleanly
        hostRef.current.innerHTML = '';
        const target = document.createElement('div');
        target.className = 'h-full w-full';
        hostRef.current.appendChild(target);

        const player = new YT.Player(target, {
          host: 'https://www.youtube-nocookie.com',
          videoId: current.videoId,
          playerVars: {
            autoplay: 1,
            rel: 0,
            modestbranding: 1,
            start: startAt,
          },
          events: {
            onStateChange: (event) => {
              if (cancelled) return;

              if (progressTimerRef.current) {
                clearInterval(progressTimerRef.current);
                progressTimerRef.current = null;
              }

              if (event.data === YT.PlayerState.PLAYING) {
                progressTimerRef.current = setInterval(() => {
                  const p = playerRef.current;
                  if (!p) return;
                  const t = p.getCurrentTime?.() ?? 0;
                  const d = p.getDuration?.() ?? 0;
                  if (d > 0) saveProgress(current, t, d);
                }, 5000);
              } else if (event.data === YT.PlayerState.PAUSED) {
                const t = player.getCurrentTime?.() ?? 0;
                const d = player.getDuration?.() ?? 0;
                if (d > 0) saveProgress(current, t, d);
              } else if (event.data === YT.PlayerState.ENDED) {
                markEpisodeWatched(watchKey, current.number);
                if (autoplayNext && activeIndex < episodes.length - 1) {
                  setUpNextSeconds(5);
                }
              }
            },
          },
        });

        playerRef.current = player;
      })
      .catch(() => {
        // Fallback handled gracefully if script blocked
      });

    return () => {
      cancelled = true;
      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
        progressTimerRef.current = null;
      }
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.videoId, current?.number, watchKey]);

  // 5-second Up Next countdown timer
  useEffect(() => {
    if (upNextSeconds === null) return;
    if (upNextSeconds <= 0) {
      setUpNextSeconds(null);
      setActiveIndex((i) => Math.min(episodes.length - 1, i + 1));
      return;
    }
    const timer = setTimeout(() => {
      setUpNextSeconds((s) => (s !== null ? s - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [upNextSeconds, episodes.length]);

  // Theater keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A') {
        return;
      }

      const player = playerRef.current;
      const key = e.key.toLowerCase();

      if (key === 'k' && player) {
        e.preventDefault();
        const state = player.getPlayerState?.();
        if (state === window.YT?.PlayerState.PLAYING) player.pauseVideo();
        else player.playVideo();
      } else if (key === 'm' && player) {
        e.preventDefault();
        if (player.isMuted?.()) player.unMute();
        else player.mute();
      } else if (e.key === 'ArrowLeft' && player) {
        e.preventDefault();
        const t = player.getCurrentTime?.() ?? 0;
        player.seekTo(Math.max(0, t - 10), true);
      } else if (e.key === 'ArrowRight' && player) {
        e.preventDefault();
        const t = player.getCurrentTime?.() ?? 0;
        const d = player.getDuration?.() ?? t + 10;
        player.seekTo(Math.min(d, t + 10), true);
      } else if (key === 'n' && activeIndex < episodes.length - 1) {
        e.preventDefault();
        setActiveIndex((i) => Math.min(episodes.length - 1, i + 1));
      } else if (key === 'p' && activeIndex > 0) {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, episodes.length]);

  if (!current?.videoId) return null;

  const currentWatched = isEpisodeWatched(watchKey, current.number);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <div className="relative aspect-video w-full overflow-hidden rounded-[8px] border border-hairline bg-black shadow-elevation">
          <div ref={hostRef} className="h-full w-full" />

          {upNextSeconds !== null && nextEpisode && (
            <div className="absolute right-4 bottom-4 left-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-control-border bg-canvas/95 px-4 py-3 backdrop-blur-xl shadow-elevation sm:left-auto sm:min-w-[320px]">
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-semibold text-ink-muted uppercase tabular-nums">
                  Up next in {upNextSeconds}s
                </p>
                <p className="truncate text-sm font-medium text-ink">
                  Ep {nextEpisode.number} · {nextEpisode.title}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setUpNextSeconds(null)}
                  aria-label="Cancel autoplay"
                  className="rounded-lg border border-control-border bg-surface p-1.5 text-ink-secondary hover:bg-elevated hover:text-ink"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUpNextSeconds(null);
                    setActiveIndex((i) => Math.min(episodes.length - 1, i + 1));
                  }}
                  className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent hover:bg-accent-hover"
                >
                  Play now
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-hairline bg-surface px-4 py-3.5">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] font-semibold tracking-[0.06em] text-ink-muted uppercase tabular-nums">
              Episode {current.number}
            </p>
            <h2 className="truncate text-base font-medium text-ink">{current.title}</h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => toggleEpisodeWatched(watchKey, current.number)}
              aria-pressed={currentWatched}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-[color,background-color,border-color] duration-150 ${
                currentWatched
                  ? 'border-free/50 bg-free-soft text-free'
                  : 'border-control-border bg-elevated text-ink-secondary hover:text-ink'
              }`}
            >
              {currentWatched ? (
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <Circle className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              <span>{currentWatched ? 'Watched' : 'Mark watched'}</span>
            </button>

            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-control-border bg-elevated px-3 py-2 text-xs font-semibold text-ink transition-[background-color,transform] duration-150 enabled:active:scale-[0.96] hover:bg-hover-surface disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={activeIndex >= episodes.length - 1}
              onClick={() => setActiveIndex((i) => Math.min(episodes.length - 1, i + 1))}
              className="inline-flex items-center gap-1 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-on-accent transition-[background-color,transform] duration-150 enabled:active:scale-[0.96] hover:bg-accent-hover disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <p className="mt-2.5 font-mono text-[11px] text-ink-muted">
          Shortcuts: K Play/Pause · ←/→ Seek 10s · M Mute · N/P Next or Previous episode
        </p>
      </div>

      <div className="flex max-h-[560px] flex-col overflow-hidden rounded-xl border border-hairline bg-surface">
        <div className="border-b border-hairline px-4 py-3.5">
          <h3 className="font-mono text-xs font-semibold tracking-[0.06em] text-ink-secondary uppercase tabular-nums">
            Episodes ({episodes.length})
          </h3>
        </div>
        <div className="flex-1 space-y-1.5 overflow-y-auto overscroll-contain p-2.5">
          {episodes.map((ep, idx) => {
            const isActive = idx === activeIndex;
            const watched = isEpisodeWatched(watchKey, ep.number);
            return (
              <button
                key={ep.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`flex w-full items-center gap-3 rounded-lg p-2 text-left transition-[background-color,border-color] duration-150 ${
                  isActive
                    ? 'border border-ink/40 bg-elevated'
                    : 'border border-transparent hover:bg-elevated/60'
                }`}
              >
                <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-[4px] bg-canvas outline-1 -outline-offset-1 outline-white/10">
                  <MediaArtwork
                    src={ep.thumbnailUrl || posterUrl}
                    alt={ep.title}
                    variant="backdrop"
                  />
                  {isActive && (
                    <div className="absolute inset-0 flex items-center justify-center bg-canvas/60">
                      <Play className="h-4 w-4 fill-current text-ink" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-[11px] font-medium text-ink-muted tabular-nums">
                      EP {String(ep.number).padStart(2, '0')}
                    </p>
                    {watched && (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-free" strokeWidth={1.75} />
                    )}
                  </div>
                  <p className="line-clamp-2 text-xs font-medium text-ink">{ep.title}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
