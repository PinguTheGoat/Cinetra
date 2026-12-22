'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Download, RotateCcw, Upload } from 'lucide-react';
import { useRef } from 'react';
import { usePreferences } from '@/components/PreferencesProvider';
import { useToast } from '@/components/ToastProvider';

const REGIONS = [
  { code: 'US', name: 'United States' },
  { code: 'PH', name: 'Philippines' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'CA', name: 'Canada' },
  { code: 'JP', name: 'Japan' },
  { code: 'AU', name: 'Australia' },
];

const LANGUAGES = [
  { code: 'en-US', label: 'English' },
  { code: 'ja-JP', label: 'Japanese' },
  { code: 'es-ES', label: 'Spanish' },
  { code: 'fr-FR', label: 'French' },
  { code: 'ko-KR', label: 'Korean' },
];

function SettingSwitch({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <div className="min-w-0">
        <label htmlFor={id} className="block cursor-pointer text-sm font-medium text-ink">
          {label}
        </label>
        <p className="mt-0.5 text-xs text-ink-muted">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-[background-color,border-color] duration-150 ${
          checked
            ? 'border-ink bg-ink'
            : 'border-control-border bg-surface hover:bg-elevated'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full transition-transform duration-150 ${
            checked ? 'translate-x-6 bg-canvas' : 'translate-x-1 bg-ink-secondary'
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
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
    exportLibraryJson,
    importLibraryJson,
  } = usePreferences();

  const watchedCount = Object.values(watchedEpisodes).reduce((sum, arr) => sum + arr.length, 0);

  const handleExport = () => {
    const json = exportLibraryJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cinetra-library-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast({ message: 'Library backup downloaded as JSON' });
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const res = importLibraryJson(text);
    if (res.ok) {
      showToast({ message: `Imported ${res.count} items into your library` });
    } else {
      showToast({ message: res.error || 'Unable to import backup file' });
    }
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-3xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
        <div className="h-9 w-40 animate-pulse rounded-lg bg-surface" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pt-24 pb-20 sm:px-6 lg:px-8">
      <div className="border-b border-hairline pb-6">
        <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-ink-muted uppercase">
          Preferences
        </p>
        <h1 className="mt-1.5 text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
          Settings
        </h1>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Customize your region, catalog language, playback behavior, and local library backup.
        </p>
      </div>

      {/* Region & Language */}
      <section className="mt-10">
        <h2 className="font-mono text-xs font-semibold tracking-[0.08em] text-ink-muted uppercase">
          Region &amp; Language
        </h2>

        <div className="mt-4 divide-y divide-hairline border-y border-hairline">
          <div className="py-5">
            <p className="text-sm font-medium text-ink">Watch region</p>
            <p className="mt-0.5 text-xs text-ink-muted">
              Used to match legal free-with-ads providers (Tubi, Plex, Pluto TV, etc.) in your
              country.
            </p>
            <div className="mt-3.5 flex flex-wrap gap-2">
              {REGIONS.map((item) => {
                const active = item.code === region;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      setRegion(item.code);
                      router.refresh();
                      showToast({ message: `Watch region set to ${item.name}` });
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-[background-color,color,border-color] duration-150 ${
                      active
                        ? 'border-ink bg-ink text-canvas'
                        : 'border-control-border bg-surface text-ink-secondary hover:bg-elevated hover:text-ink'
                    }`}
                  >
                    <span className="mr-1.5 font-mono opacity-70">{item.code}</span>
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="py-5">
            <p className="text-sm font-medium text-ink">Catalog language</p>
            <p className="mt-0.5 text-xs text-ink-muted">
              Preferred metadata language for movie and series descriptions.
            </p>
            <div className="mt-3.5 flex flex-wrap gap-2">
              {LANGUAGES.map((lang) => {
                const active = lang.code === language;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      setLanguage(lang.code);
                      router.refresh();
                      showToast({ message: `Catalog language set to ${lang.label}` });
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-[background-color,color,border-color] duration-150 ${
                      active
                        ? 'border-ink bg-ink text-canvas'
                        : 'border-control-border bg-surface text-ink-secondary hover:bg-elevated hover:text-ink'
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Playback & Browsing */}
      <section className="mt-10">
        <h2 className="font-mono text-xs font-semibold tracking-[0.08em] text-ink-muted uppercase">
          Playback &amp; Browsing
        </h2>

        <div className="mt-4 divide-y divide-hairline border-y border-hairline">
          <SettingSwitch
            id="setting-subtitles"
            label="Enable subtitles automatically"
            description="Turn on captions by default when subtitle tracks are available."
            checked={subtitlesByDefault}
            onChange={setSubtitlesByDefault}
          />
          <SettingSwitch
            id="setting-autoplay"
            label="Play next episode automatically"
            description="Continue to the next episode in official anime series playlists."
            checked={autoplayNext}
            onChange={setAutoplayNext}
          />
          <SettingSwitch
            id="setting-hero-rotate"
            label="Rotate spotlight titles automatically"
            description="Cycle through featured titles on the home hero stage."
            checked={autoRotateHero}
            onChange={setAutoRotateHero}
          />
          <SettingSwitch
            id="setting-free-only"
            label="Prioritize free-to-watch titles"
            description="Remember your preference for $0 free streams across browsing."
            checked={freeOnlyMode}
            onChange={setFreeOnlyMode}
          />
        </div>
      </section>

      {/* Library & Local Data */}
      <section className="mt-10">
        <h2 className="font-mono text-xs font-semibold tracking-[0.08em] text-ink-muted uppercase">
          Library &amp; Local Data
        </h2>

        <div className="mt-4 border-y border-hairline py-5">
          <div className="flex flex-wrap gap-6 font-mono text-xs text-ink-secondary tabular-nums">
            <span>Watchlist: {myList.length}</span>
            <span>Watch history: {continueWatching.length}</span>
            <span>Episodes watched: {watchedCount}</span>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-control-border bg-surface px-3.5 text-xs font-medium text-ink transition-[background-color,transform] duration-150 hover:bg-elevated active:scale-[0.96]"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Export backup (JSON)</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-control-border bg-surface px-3.5 text-xs font-medium text-ink transition-[background-color,transform] duration-150 hover:bg-elevated active:scale-[0.96]"
            >
              <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Import backup (JSON)</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImport}
              aria-label="Import Cinetra library JSON"
              className="sr-only"
            />

            <button
              type="button"
              onClick={() => {
                resetPreferences();
                router.refresh();
                showToast({ message: 'Preferences restored to defaults' });
              }}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-control-border bg-surface px-3.5 text-xs font-medium text-ink-secondary transition-[color,background-color,transform] duration-150 hover:bg-elevated hover:text-ink active:scale-[0.96]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Reset preferences</span>
            </button>
          </div>
        </div>
      </section>

      {/* Quiet link to developer/API status */}
      <div className="mt-10 flex items-center justify-between text-xs text-ink-muted">
        <span>Self-hosting or checking data sources?</span>
        <Link
          href="/setup"
          className="inline-flex items-center gap-1 font-medium text-ink-secondary hover:text-ink"
        >
          <span>Provider &amp; API status</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </Link>
      </div>
    </div>
  );
}
