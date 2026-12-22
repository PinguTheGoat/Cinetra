'use client';

import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { MediaCard } from '@/components/MediaCard';
import type { MediaItem } from '@/lib/types';

interface MediaRailProps {
  title: string;
  subtitle?: string;
  items: MediaItem[];
  viewAllHref?: string;
}

export function MediaRail({ title, subtitle, items, viewAllHref }: MediaRailProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (!items || items.length === 0) return null;

  const scrollByAmount = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(el.clientWidth * 0.78, 320);
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-sm text-ink-muted">{subtitle}</p>}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => scrollByAmount('left')}
            aria-label={`Scroll ${title} left`}
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-control-border bg-surface text-ink-secondary transition-[color,background-color,transform] duration-150 ease-out hover:bg-elevated hover:text-ink active:scale-[0.96] sm:flex"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount('right')}
            aria-label={`Scroll ${title} right`}
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-control-border bg-surface text-ink-secondary transition-[color,background-color,transform] duration-150 ease-out hover:bg-elevated hover:text-ink active:scale-[0.96] sm:flex"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
          {viewAllHref && (
            <Link
              href={viewAllHref}
              className="ml-2 inline-flex items-center gap-1 text-xs font-medium tracking-[0.04em] text-ink-secondary uppercase transition-[color] duration-150 hover:text-ink"
            >
              <span>View all</span>
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          )}
        </div>
      </div>

      <div
        ref={scrollRef}
        className="scroll-hide flex gap-4 overflow-x-auto pr-8 pb-2"
      >
        {items.map((item) => (
          <MediaCard
            key={`${item.source}-${item.mediaType}-${item.id}`}
            item={item}
            className="w-36 shrink-0 sm:w-44 md:w-46"
          />
        ))}
      </div>
    </section>
  );
}
