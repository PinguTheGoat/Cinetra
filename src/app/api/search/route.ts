import { NextRequest, NextResponse } from 'next/server';
import { searchAllCatalog } from '@/lib/catalog';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const q = searchParams.get('q') ?? '';
  const typeParam = searchParams.get('type') ?? 'all';
  const region = searchParams.get('region') ?? 'US';
  const language = searchParams.get('language') ?? 'en-US';

  const allowedTypes = new Set(['all', 'free', 'anime', 'movie', 'tv']);
  const type = (allowedTypes.has(typeParam) ? typeParam : 'all') as
    | 'all'
    | 'free'
    | 'anime'
    | 'movie'
    | 'tv';

  if (!q.trim()) {
    return NextResponse.json({ results: [] });
  }

  const results = await searchAllCatalog({ query: q, type, region, language });
  return NextResponse.json({ results });
}
