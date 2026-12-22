'use client';

import Link from 'next/link';

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[75vh] max-w-2xl flex-col items-start justify-center px-4 pt-24 pb-16 sm:px-6">
      <p className="font-mono text-xs font-medium tracking-[0.08em] text-ink-muted uppercase">
        Playback or catalog error
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
        Unable to load this view
      </h1>
      <p className="mt-3 max-w-[48ch] text-sm leading-[1.55] text-ink-secondary">
        An upstream catalog provider may be temporarily unavailable. Check your connection and try
        again.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.96]"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-full border border-control-border bg-surface px-5 py-2.5 text-sm font-medium text-ink transition-[background-color] duration-150 hover:bg-elevated"
        >
          Back to Discover
        </Link>
      </div>
    </div>
  );
}
