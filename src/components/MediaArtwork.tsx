'use client';

import Image from 'next/image';
import { useState } from 'react';
import { getInitials } from '@/lib/utils';

interface MediaArtworkProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  variant?: 'poster' | 'backdrop';
}

export function MediaArtwork({
  src,
  alt,
  className = '',
  sizes = '(max-width: 768px) 50vw, 20vw',
  priority = false,
  variant = 'poster',
}: MediaArtworkProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const initials = getInitials(alt);
    return (
      <div
        aria-label={alt}
        className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-elevated via-surface to-canvas p-4 text-center ${className}`}
      >
        <span className="font-display text-2xl font-semibold tracking-wider text-ink-muted">
          {initials}
        </span>
        {variant === 'poster' && (
          <span className="mt-2 line-clamp-2 text-xs text-ink-muted">{alt}</span>
        )}
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
