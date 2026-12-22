import { NextRequest, NextResponse } from 'next/server';
import { getTmdbTvSeasonEpisodes } from '@/lib/providers/tmdb';

interface RouteProps {
  params: Promise<{ id: string; seasonNumber: string }>;
}

export async function GET(request: NextRequest, { params }: RouteProps) {
  const { id, seasonNumber } = await params;
  const seasonNum = Number(seasonNumber);
  if (!Number.isFinite(seasonNum) || seasonNum < 0) {
    return NextResponse.json({ error: 'Invalid season number' }, { status: 400 });
  }

  const language = request.nextUrl.searchParams.get('language') ?? 'en-US';
  const episodes = await getTmdbTvSeasonEpisodes(id, seasonNum, language);
  return NextResponse.json({ episodes });
}
