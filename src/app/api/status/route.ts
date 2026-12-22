import { NextResponse } from 'next/server';
import { getProviderStatus } from '@/lib/catalog';

export async function GET() {
  return NextResponse.json(getProviderStatus());
}
