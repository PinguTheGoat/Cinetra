import type { WatchProvider } from '@/lib/types';

const WATCHMODE_BASE = 'https://api.watchmode.com/v1';

interface WatchmodeSourceRaw {
  name?: string;
  type?: 'free' | 'sub' | 'rent' | 'buy' | 'tve' | 'ads';
  region?: string;
  web_url?: string;
}

export function isWatchmodeConfigured(): boolean {
  return Boolean(process.env.WATCHMODE_API_KEY?.trim());
}

export async function getWatchmodeDirectProviders(
  tmdbType: 'movie' | 'tv',
  tmdbId: string,
  region = 'US'
): Promise<WatchProvider[]> {
  const apiKey = process.env.WATCHMODE_API_KEY?.trim();
  if (!apiKey || !tmdbId) return [];

  try {
    const params = new URLSearchParams({
      apiKey,
      regions: region.toUpperCase(),
    });
    const res = await fetch(
      `${WATCHMODE_BASE}/title/${tmdbType}-${encodeURIComponent(tmdbId)}/sources/?${params.toString()}`,
      { next: { revalidate: 86400 } }
    );
    if (!res.ok) return [];

    const sources = (await res.json()) as WatchmodeSourceRaw[];
    if (!Array.isArray(sources)) return [];

    const providers: WatchProvider[] = [];
    const seen = new Set<string>();

    for (const s of sources) {
      if (!s.name || !s.web_url || !s.web_url.startsWith('https://')) continue;
      if (s.type !== 'free' && s.type !== 'ads' && s.type !== 'tve' && s.type !== 'sub') continue;

      const mappedType: WatchProvider['type'] =
        s.type === 'free' ? 'free' : s.type === 'sub' ? 'flatrate' : 'ads';
      const key = `${s.name.toLowerCase()}:${mappedType}`;
      if (seen.has(key)) continue;
      seen.add(key);

      providers.push({
        name: s.name,
        logoUrl: null,
        type: mappedType,
        link: s.web_url,
      });
    }

    return providers;
  } catch {
    return [];
  }
}
