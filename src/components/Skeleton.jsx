/**
 * Shimmering placeholder blocks that mirror real component dimensions,
 * so content can swap in without layout shift.
 */
export const Skeleton = ({ className = '', onDark = false, style }) => (
  <div
    aria-hidden="true"
    style={style}
    className={`ns-skeleton${onDark ? ' ns-skeleton--on-dark' : ''} ${className}`.trim()}
  />
)

export const SkeletonText = ({ lines = 2, className = '' }) => (
  <div className={`space-y-2 ${className}`.trim()} aria-hidden="true">
    {Array.from({ length: lines }, (_, index) => (
      <Skeleton key={index} className="h-3" style={{ width: index === lines - 1 ? '62%' : '100%' }} />
    ))}
  </div>
)

/** Announcement list rows, matching the real <li> spacing. */
export const AnnouncementsSkeleton = ({ rows = 2 }) => (
  <div className="divide-y divide-[var(--border-soft)]" aria-hidden="true">
    {Array.from({ length: rows }, (_, index) => (
      <div key={index} className="py-4 first:pt-0 last:pb-0">
        <div className="flex items-baseline justify-between gap-2">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-16" />
        </div>
        <SkeletonText lines={2} className="mt-3" />
      </div>
    ))}
  </div>
)

/**
 * Mirrors DashboardPage: hero banner, announcements, four quick-action
 * tiles and three active-path cards — same radii, heights and grids.
 */
export const DashboardSkeleton = () => (
  <div className="space-y-8" role="status" aria-live="polite" aria-label="Loading your dashboard">
    <span className="sr-only">Loading your dashboard…</span>

    {/* Hero banner */}
    <div className="relative overflow-hidden rounded-[2rem] bg-[var(--brand-charcoal)] p-8 shadow-2xl ring-1 ring-white/10 md:p-12">
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="w-full max-w-2xl">
          <Skeleton onDark className="mb-4 h-7 w-44 rounded-full" />
          <Skeleton onDark className="mb-4 h-11 w-3/4 sm:h-12" />
          <Skeleton onDark className="mb-2 h-4 w-full max-w-xl" />
          <Skeleton onDark className="mb-8 h-4 w-2/3 max-w-md" />
          <div className="flex flex-wrap gap-4">
            <Skeleton onDark className="h-[3.2rem] w-44 rounded-full" />
            <Skeleton onDark className="h-[3.2rem] w-32 rounded-full" />
            <Skeleton onDark className="h-[3.2rem] w-36 rounded-full" />
          </div>
        </div>
        <div className="mt-6 grid w-full grid-cols-2 gap-3 md:mt-0 md:w-auto">
          {[0, 1].map((key) => (
            <div key={key} className="flex flex-col items-center justify-center rounded-2xl border border-white/20 bg-black/35 p-4 md:w-32">
              <Skeleton onDark className="mb-2 h-6 w-6 rounded-full" />
              <Skeleton onDark className="mb-1 h-7 w-12" />
              <Skeleton onDark className="h-3 w-16" />
            </div>
          ))}
        </div>
      </div>
    </div>

    {/* Announcements */}
    <div className="rounded-[1.8rem] border border-[var(--border-soft)] bg-[var(--surface-elevated)] p-6">
      <div className="mb-4 flex items-center gap-3">
        <Skeleton className="h-11 w-11 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-3 w-56" />
        </div>
      </div>
      <AnnouncementsSkeleton rows={1} />
    </div>

    {/* Quick actions */}
    <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-4">
      {[0, 1, 2, 3].map((key) => (
        <div key={key} className="flex h-56 flex-col overflow-hidden rounded-[1.5rem] border border-[var(--border-soft)] bg-[var(--surface-elevated)] sm:h-64">
          <Skeleton className="h-36 shrink-0 rounded-none sm:h-44" />
          <div className="flex flex-1 items-center justify-between gap-2 px-4 py-3">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
        </div>
      ))}
    </div>

    {/* Active paths */}
    <div>
      <div className="mb-6 flex items-center justify-between">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-14" />
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((key) => (
          <div key={key} className={`flex-col overflow-hidden rounded-[1.8rem] border border-[var(--border-soft)] bg-[var(--surface-elevated)] ${['flex', 'hidden md:flex', 'hidden xl:flex'][key]}`}>
            <Skeleton className="h-40 rounded-none sm:h-44" />
            <div className="px-6 pb-6 pt-5">
              <Skeleton className="mb-4 h-12 w-12 rounded-2xl" />
              <Skeleton className="mb-3 h-6 w-2/3" />
              <Skeleton className="mb-6 h-4 w-1/2" />
              <div className="flex items-center justify-between border-t border-[var(--border-soft)] pt-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-8 w-8 rounded-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
)

export default Skeleton
