import { NextRequest, NextResponse } from 'next/server';

function isAllowedArchiveSubtitleUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase();
    const isArchiveHost = host === 'archive.org' || host.endsWith('.archive.org');
    if (!isArchiveHost) return null;
    const lowerPath = parsed.pathname.toLowerCase();
    if (!lowerPath.endsWith('.vtt') && !lowerPath.endsWith('.srt')) return null;
    return parsed;
  } catch {
    return null;
  }
}

function srtToVtt(srtText: string): string {
  const normalized = srtText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  const converted = normalized.replace(
    /(\d{2}:\d{2}:\d{2}),(\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}),(\d{3})/g,
    '$1.$2 --> $3.$4'
  );
  return `WEBVTT\n\n${converted}\n`;
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get('url');
  if (!rawUrl) {
    return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
  }

  const validUrl = isAllowedArchiveSubtitleUrl(rawUrl);
  if (!validUrl) {
    return NextResponse.json({ error: 'Invalid or disallowed subtitle URL' }, { status: 403 });
  }

  try {
    const res = await fetch(validUrl.toString(), { next: { revalidate: 86400 } });
    if (!res.ok) {
      return NextResponse.json({ error: 'Failed to fetch subtitle' }, { status: 502 });
    }
    const text = await res.text();
    const isSrt = validUrl.pathname.toLowerCase().endsWith('.srt');
    const vttBody = isSrt ? srtToVtt(text) : text.startsWith('WEBVTT') ? text : `WEBVTT\n\n${text}`;

    return new NextResponse(vttBody, {
      status: 200,
      headers: {
        'Content-Type': 'text/vtt; charset=utf-8',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Subtitle proxy error' }, { status: 500 });
  }
}
