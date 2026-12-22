export default function Loading() {
  return (
    <div className="min-h-screen bg-canvas pt-16">
      <div className="h-[74vh] w-full animate-pulse bg-surface" />
      <div className="mx-auto max-w-7xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        {Array.from({ length: 3 }).map((_, rowIdx) => (
          <div key={rowIdx}>
            <div className="mb-4 h-7 w-56 animate-pulse rounded-lg bg-elevated" />
            <div className="flex gap-4 overflow-hidden">
              {Array.from({ length: 6 }).map((__, cardIdx) => (
                <div
                  key={cardIdx}
                  className="aspect-[2/3] w-44 shrink-0 animate-pulse rounded-[16px] bg-surface"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
