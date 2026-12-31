export default function AppLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-40 animate-pulse rounded-md bg-surface-muted" />
          <div className="h-4 w-56 animate-pulse rounded-md bg-surface-muted" />
        </div>
        <div className="h-9 w-48 animate-pulse rounded-lg bg-surface-muted" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-xl border border-border bg-surface"
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-80 animate-pulse rounded-xl border border-border bg-surface lg:col-span-7" />
        <div className="h-80 animate-pulse rounded-xl border border-border bg-surface lg:col-span-5" />
      </div>
    </div>
  );
}
