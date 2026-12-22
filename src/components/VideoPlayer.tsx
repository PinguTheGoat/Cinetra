'use client';

import '@videojs/react/video/skin.css';
import { HlsVideo } from '@videojs/react/media/hls-video';
import { Video, VideoPlayer as VjsPlayer, VideoSkin } from '@videojs/react/video';
import { AlertCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePreferences } from '@/components/PreferencesProvider';
import type { MediaType, SubtitleTrack } from '@/lib/types';

interface VideoPlayerProps {
  id: string;
  title: string;
  mediaType: MediaType;
  posterUrl: string | null;
  hlsUrl?: string;
  mp4Url?: string;
  subtitles: SubtitleTrack[];
}

export function VideoPlayer({
  id,
  title,
  mediaType,
  posterUrl,
  hlsUrl,
  mp4Url,
  subtitles,
}: VideoPlayerProps) {
  const { subtitlesByDefault, continueWatching, upsertContinueWatching } = usePreferences();
  const [useFallbackMp4, setUseFallbackMp4] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const mediaElRef = useRef<HTMLVideoElement | null>(null);
  const restoredRef = useRef(false);
  const lastSavedRef = useRef(0);

  const watchKey = `archive:${id}`;
  const savedEntry = useMemo(
    () => continueWatching.find((entry) => entry.key === watchKey),
    [continueWatching, watchKey]
  );

  const activeHls = !useFallbackMp4 && Boolean(hlsUrl);
  const streamSrc = activeHls ? hlsUrl : mp4Url;

  const handleLoadedMetadata = useCallback(() => {
    const el = mediaElRef.current;
    if (!el || restoredRef.current) return;
    if (savedEntry && savedEntry.progressSeconds > 5 && savedEntry.progressSeconds < el.duration - 10) {
      el.currentTime = savedEntry.progressSeconds;
    }
    restoredRef.current = true;
  }, [savedEntry]);

  const handleTimeUpdate = useCallback(() => {
    const el = mediaElRef.current;
    if (!el || !el.duration || Number.isNaN(el.duration)) return;
    const now = Date.now();
    if (now - lastSavedRef.current < 5000) return;
    lastSavedRef.current = now;

    upsertContinueWatching({
      key: watchKey,
      source: 'archive',
      mediaType,
      id,
      title,
      posterUrl,
      watchHref: `/watch/archive/${encodeURIComponent(id)}`,
      progressSeconds: Math.floor(el.currentTime),
      durationSeconds: Math.floor(el.duration),
    });
  }, [id, mediaType, posterUrl, title, upsertContinueWatching, watchKey]);

  useEffect(() => {
    restoredRef.current = false;
  }, [id]);

  // Theater keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A') {
        return;
      }

      const el = mediaElRef.current;
      if (!el) return;
      const key = e.key.toLowerCase();

      if (e.code === 'Space' || key === 'k') {
        e.preventDefault();
        if (el.paused) void el.play();
        else el.pause();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        el.currentTime = Math.max(0, el.currentTime - 10);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const maxTime = Number.isFinite(el.duration) ? el.duration : el.currentTime + 10;
        el.currentTime = Math.min(maxTime, el.currentTime + 10);
      } else if (key === 'm') {
        e.preventDefault();
        el.muted = !el.muted;
      } else if (key === 'f') {
        e.preventDefault();
        if (document.fullscreenElement) {
          void document.exitFullscreen();
        } else {
          void containerRef.current?.requestFullscreen();
        }
      } else if (key === 'c' && el.textTracks && el.textTracks.length > 0) {
        e.preventDefault();
        const firstTrack = el.textTracks[0];
        firstTrack.mode = firstTrack.mode === 'showing' ? 'hidden' : 'showing';
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!streamSrc) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-[8px] border border-hairline bg-surface p-6 text-center">
        <AlertCircle className="h-10 w-10 text-ink-secondary" strokeWidth={1.75} />
        <p className="mt-3 text-xl font-medium text-ink">
          Stream unavailable for this title
        </p>
        <p className="mt-1 text-sm text-ink-secondary">
          This Internet Archive item does not have a playable MP4 or HLS derivative yet.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div
        ref={containerRef}
        className="overflow-hidden rounded-[8px] border border-hairline bg-black shadow-elevation"
      >
        <VjsPlayer title={title} poster={posterUrl ?? undefined}>
          <VideoSkin className="aspect-video w-full">
            {activeHls ? (
              <HlsVideo
                ref={mediaElRef}
                src={streamSrc}
                playsInline
                crossOrigin="anonymous"
                onLoadedMetadata={handleLoadedMetadata}
                onTimeUpdate={handleTimeUpdate}
                onError={() => {
                  if (mp4Url) setUseFallbackMp4(true);
                }}
              >
                {subtitles.map((sub, idx) => (
                  <track
                    key={`${sub.src}-${idx}`}
                    kind="subtitles"
                    label={sub.label}
                    srcLang={sub.lang}
                    src={sub.src}
                    default={subtitlesByDefault && idx === 0}
                  />
                ))}
              </HlsVideo>
            ) : (
              <Video
                ref={mediaElRef}
                src={streamSrc}
                playsInline
                crossOrigin="anonymous"
                onLoadedMetadata={handleLoadedMetadata}
                onTimeUpdate={handleTimeUpdate}
              >
                {subtitles.map((sub, idx) => (
                  <track
                    key={`${sub.src}-${idx}`}
                    kind="subtitles"
                    label={sub.label}
                    srcLang={sub.lang}
                    src={sub.src}
                    default={subtitlesByDefault && idx === 0}
                  />
                ))}
              </Video>
            )}
          </VideoSkin>
        </VjsPlayer>
      </div>

      <p className="mt-2.5 font-mono text-[11px] text-ink-muted">
        Shortcuts: Space/K Play/Pause · ←/→ Seek 10s · M Mute · F Fullscreen · C Subtitles
      </p>
    </div>
  );
}
