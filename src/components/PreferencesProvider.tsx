'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ContinueWatchingEntry, MediaItem, WatchedEpisodeMap } from '@/lib/types';

interface PreferencesContextValue {
  hydrated: boolean;
  region: string;
  language: string;
  freeOnlyMode: boolean;
  autoplayNext: boolean;
  subtitlesByDefault: boolean;
  autoRotateHero: boolean;
  myList: MediaItem[];
  continueWatching: ContinueWatchingEntry[];
  watchedEpisodes: WatchedEpisodeMap;
  setRegion: (region: string) => void;
  setLanguage: (language: string) => void;
  setFreeOnlyMode: (freeOnly: boolean) => void;
  setAutoplayNext: (value: boolean) => void;
  setSubtitlesByDefault: (value: boolean) => void;
  setAutoRotateHero: (value: boolean) => void;
  resetPreferences: () => void;
  isInMyList: (source: string, id: string) => boolean;
  toggleMyList: (item: MediaItem) => boolean;
  restoreToMyList: (item: MediaItem) => void;
  removeFromMyList: (source: string, id: string) => void;
  upsertContinueWatching: (entry: Omit<ContinueWatchingEntry, 'updatedAt'>) => void;
  restoreContinueWatching: (entry: ContinueWatchingEntry) => void;
  removeContinueWatching: (key: string) => void;
  clearContinueWatching: () => void;
  isEpisodeWatched: (key: string, epNum: number) => boolean;
  toggleEpisodeWatched: (key: string, epNum: number) => void;
  markEpisodeWatched: (key: string, epNum: number) => void;
  exportLibraryJson: () => string;
  importLibraryJson: (raw: string) => { ok: boolean; count: number; error?: string };
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

const STORAGE_KEYS = {
  region: 'cinetra:region',
  language: 'cinetra:language',
  freeOnly: 'cinetra:freeOnly',
  autoplayNext: 'cinetra:autoplayNext',
  subtitlesByDefault: 'cinetra:subtitlesByDefault',
  autoRotateHero: 'cinetra:autoRotateHero',
  myList: 'cinetra:myList',
  continueWatching: 'cinetra:continueWatching',
  watchedEpisodes: 'cinetra:watchedEpisodes',
};

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; SameSite=Lax`;
}

export function PreferencesProvider({
  children,
  initialRegion = 'US',
  initialLanguage = 'en-US',
  initialFreeOnly = false,
}: {
  children: React.ReactNode;
  initialRegion?: string;
  initialLanguage?: string;
  initialFreeOnly?: boolean;
}) {
  const [hydrated, setHydrated] = useState(false);
  const [region, setRegionState] = useState(initialRegion);
  const [language, setLanguageState] = useState(initialLanguage);
  const [freeOnlyMode, setFreeOnlyState] = useState(initialFreeOnly);
  const [autoplayNext, setAutoplayNextState] = useState(true);
  const [subtitlesByDefault, setSubtitlesByDefaultState] = useState(true);
  const [autoRotateHero, setAutoRotateHeroState] = useState(true);
  const [myList, setMyList] = useState<MediaItem[]>([]);
  const [continueWatching, setContinueWatching] = useState<ContinueWatchingEntry[]>([]);
  const [watchedEpisodes, setWatchedEpisodes] = useState<WatchedEpisodeMap>({});

  useEffect(() => {
    try {
      const savedRegion = localStorage.getItem(STORAGE_KEYS.region);
      const savedLanguage = localStorage.getItem(STORAGE_KEYS.language);
      const savedFreeOnly = localStorage.getItem(STORAGE_KEYS.freeOnly);
      const savedAutoplay = localStorage.getItem(STORAGE_KEYS.autoplayNext);
      const savedSubtitles = localStorage.getItem(STORAGE_KEYS.subtitlesByDefault);
      const savedAutoRotate = localStorage.getItem(STORAGE_KEYS.autoRotateHero);
      const savedList = localStorage.getItem(STORAGE_KEYS.myList);
      const savedContinue = localStorage.getItem(STORAGE_KEYS.continueWatching);
      const savedWatched = localStorage.getItem(STORAGE_KEYS.watchedEpisodes);

      if (savedRegion) setRegionState(savedRegion);
      if (savedLanguage) setLanguageState(savedLanguage);
      if (savedFreeOnly !== null) setFreeOnlyState(savedFreeOnly === '1');
      if (savedAutoplay !== null) setAutoplayNextState(savedAutoplay === '1');
      if (savedSubtitles !== null) setSubtitlesByDefaultState(savedSubtitles === '1');
      if (savedAutoRotate !== null) setAutoRotateHeroState(savedAutoRotate === '1');
      if (savedList) {
        const parsed = JSON.parse(savedList);
        if (Array.isArray(parsed)) setMyList(parsed);
      }
      if (savedContinue) {
        const parsed = JSON.parse(savedContinue);
        if (Array.isArray(parsed)) setContinueWatching(parsed);
      }
      if (savedWatched && typeof savedWatched === 'string') {
        const parsed = JSON.parse(savedWatched);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          setWatchedEpisodes(parsed as WatchedEpisodeMap);
        }
      }
    } catch {
      // Ignore malformed localStorage entries
    } finally {
      setHydrated(true);
    }
  }, []);

  const setRegion = useCallback((nextRegion: string) => {
    const normalized = nextRegion.toUpperCase();
    setRegionState(normalized);
    try {
      localStorage.setItem(STORAGE_KEYS.region, normalized);
      setCookie('cinetra_region', normalized);
    } catch {
      // ignore
    }
  }, []);

  const setLanguage = useCallback((nextLang: string) => {
    setLanguageState(nextLang);
    try {
      localStorage.setItem(STORAGE_KEYS.language, nextLang);
      setCookie('cinetra_lang', nextLang);
    } catch {
      // ignore
    }
  }, []);

  const setFreeOnlyMode = useCallback((nextFree: boolean) => {
    setFreeOnlyState(nextFree);
    try {
      localStorage.setItem(STORAGE_KEYS.freeOnly, nextFree ? '1' : '0');
      setCookie('cinetra_free_only', nextFree ? '1' : '0');
    } catch {
      // ignore
    }
  }, []);

  const setAutoplayNext = useCallback((value: boolean) => {
    setAutoplayNextState(value);
    try {
      localStorage.setItem(STORAGE_KEYS.autoplayNext, value ? '1' : '0');
    } catch {
      // ignore
    }
  }, []);

  const setSubtitlesByDefault = useCallback((value: boolean) => {
    setSubtitlesByDefaultState(value);
    try {
      localStorage.setItem(STORAGE_KEYS.subtitlesByDefault, value ? '1' : '0');
    } catch {
      // ignore
    }
  }, []);

  const setAutoRotateHero = useCallback((value: boolean) => {
    setAutoRotateHeroState(value);
    try {
      localStorage.setItem(STORAGE_KEYS.autoRotateHero, value ? '1' : '0');
    } catch {
      // ignore
    }
  }, []);

  const resetPreferences = useCallback(() => {
    setRegion('US');
    setLanguage('en-US');
    setFreeOnlyMode(false);
    setAutoplayNext(true);
    setSubtitlesByDefault(true);
    setAutoRotateHero(true);
  }, [setRegion, setLanguage, setFreeOnlyMode, setAutoplayNext, setSubtitlesByDefault, setAutoRotateHero]);

  const isInMyList = useCallback(
    (source: string, id: string) => myList.some((item) => item.source === source && item.id === id),
    [myList]
  );

  const toggleMyList = useCallback(
    (item: MediaItem) => {
      let added = false;
      setMyList((prev) => {
        const exists = prev.some((x) => x.source === item.source && x.id === item.id);
        added = !exists;
        const next = exists
          ? prev.filter((x) => !(x.source === item.source && x.id === item.id))
          : [item, ...prev];
        try {
          localStorage.setItem(STORAGE_KEYS.myList, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      return added;
    },
    []
  );

  const restoreToMyList = useCallback((item: MediaItem) => {
    setMyList((prev) => {
      if (prev.some((x) => x.source === item.source && x.id === item.id)) return prev;
      const next = [item, ...prev];
      try {
        localStorage.setItem(STORAGE_KEYS.myList, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const removeFromMyList = useCallback((source: string, id: string) => {
    setMyList((prev) => {
      const next = prev.filter((x) => !(x.source === source && x.id === id));
      try {
        localStorage.setItem(STORAGE_KEYS.myList, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const upsertContinueWatching = useCallback(
    (entry: Omit<ContinueWatchingEntry, 'updatedAt'>) => {
      setContinueWatching((prev) => {
        const filtered = prev.filter((item) => item.key !== entry.key);
        const next: ContinueWatchingEntry[] = [
          { ...entry, updatedAt: Date.now() },
          ...filtered,
        ].slice(0, 24);
        try {
          localStorage.setItem(STORAGE_KEYS.continueWatching, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const restoreContinueWatching = useCallback((entry: ContinueWatchingEntry) => {
    setContinueWatching((prev) => {
      if (prev.some((item) => item.key === entry.key)) return prev;
      const next = [entry, ...prev].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 24);
      try {
        localStorage.setItem(STORAGE_KEYS.continueWatching, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const removeContinueWatching = useCallback((key: string) => {
    setContinueWatching((prev) => {
      const next = prev.filter((item) => item.key !== key);
      try {
        localStorage.setItem(STORAGE_KEYS.continueWatching, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearContinueWatching = useCallback(() => {
    setContinueWatching([]);
    try {
      localStorage.removeItem(STORAGE_KEYS.continueWatching);
    } catch {
      // ignore
    }
  }, []);

  const isEpisodeWatched = useCallback(
    (key: string, epNum: number) => (watchedEpisodes[key] ?? []).includes(epNum),
    [watchedEpisodes]
  );

  const toggleEpisodeWatched = useCallback((key: string, epNum: number) => {
    setWatchedEpisodes((prev) => {
      const current = prev[key] ?? [];
      const nextList = current.includes(epNum)
        ? current.filter((n) => n !== epNum)
        : [...current, epNum].sort((a, b) => a - b);
      const next = { ...prev, [key]: nextList };
      try {
        localStorage.setItem(STORAGE_KEYS.watchedEpisodes, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const markEpisodeWatched = useCallback((key: string, epNum: number) => {
    setWatchedEpisodes((prev) => {
      const current = prev[key] ?? [];
      if (current.includes(epNum)) return prev;
      const nextList = [...current, epNum].sort((a, b) => a - b);
      const next = { ...prev, [key]: nextList };
      try {
        localStorage.setItem(STORAGE_KEYS.watchedEpisodes, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const exportLibraryJson = useCallback(() => {
    return JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        myList,
        continueWatching,
        watchedEpisodes,
      },
      null,
      2
    );
  }, [myList, continueWatching, watchedEpisodes]);

  const importLibraryJson = useCallback((raw: string) => {
    try {
      const parsed = JSON.parse(raw) as {
        myList?: MediaItem[];
        continueWatching?: ContinueWatchingEntry[];
        watchedEpisodes?: WatchedEpisodeMap;
      };
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, count: 0, error: 'File does not contain a valid Cinetra library object.' };
      }

      let importedCount = 0;
      if (Array.isArray(parsed.myList)) {
        setMyList(parsed.myList);
        localStorage.setItem(STORAGE_KEYS.myList, JSON.stringify(parsed.myList));
        importedCount += parsed.myList.length;
      }
      if (Array.isArray(parsed.continueWatching)) {
        setContinueWatching(parsed.continueWatching);
        localStorage.setItem(STORAGE_KEYS.continueWatching, JSON.stringify(parsed.continueWatching));
        importedCount += parsed.continueWatching.length;
      }
      if (parsed.watchedEpisodes && typeof parsed.watchedEpisodes === 'object') {
        setWatchedEpisodes(parsed.watchedEpisodes);
        localStorage.setItem(STORAGE_KEYS.watchedEpisodes, JSON.stringify(parsed.watchedEpisodes));
      }
      return { ok: true, count: importedCount };
    } catch {
      return { ok: false, count: 0, error: 'Unable to parse JSON file. Select a valid Cinetra backup.' };
    }
  }, []);

  return (
    <PreferencesContext.Provider
      value={{
        hydrated,
        region,
        language,
        freeOnlyMode,
        autoplayNext,
        subtitlesByDefault,
        autoRotateHero,
        myList,
        continueWatching,
        watchedEpisodes,
        setRegion,
        setLanguage,
        setFreeOnlyMode,
        setAutoplayNext,
        setSubtitlesByDefault,
        setAutoRotateHero,
        resetPreferences,
        isInMyList,
        toggleMyList,
        restoreToMyList,
        removeFromMyList,
        upsertContinueWatching,
        restoreContinueWatching,
        removeContinueWatching,
        clearContinueWatching,
        isEpisodeWatched,
        toggleEpisodeWatched,
        markEpisodeWatched,
        exportLibraryJson,
        importLibraryJson,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return ctx;
}
