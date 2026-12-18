export function PageSkeleton() {
  return (
    <div className="grid gap-4">
      <div className="h-10 w-56 animate-pulse rounded-xl bg-muted" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="glass-panel h-28 animate-pulse rounded-xl" />
        ))}
      </div>
      <div className="glass-panel h-72 animate-pulse rounded-xl" />
    </div>
  )
}

export function ClinicFallback() {
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <div className="hidden bg-sidebar lg:block" />
      <div className="p-6 md:p-8">
        <PageSkeleton />
      </div>
    </div>
  )
}
