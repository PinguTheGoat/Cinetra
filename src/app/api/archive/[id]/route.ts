import { NextResponse } from 'next/server';
import { getArchiveDetailAndStream } from '@/lib/providers/archive';

interface RouteProps {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: RouteProps) {
  const { id } = await params;
  const detail = await getArchiveDetailAndStream(decodeURIComponent(id));
  if (!detail) {
    return NextResponse.json({ error: 'Item not found' }, { status: 404 });
  }
  return NextResponse.json(detail);
}
