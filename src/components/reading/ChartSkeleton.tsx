'use client'

interface ChartSkeletonProps {
  type?: string
  className?: string
}

/**
 * Restrained Modern Oriental Sanctuary chart placeholder shown while dynamic
 * result renderers load. Adapts geometry cleanly by chart family (9/12-palace
 * grid, 4-column pillars, or neutral hexagram/layout bars) with clean hairline
 * styling and zero hardcoded locale labels.
 */
export default function ChartSkeleton({ type = 'bazi', className = '' }: ChartSkeletonProps) {
  const isGridChart = type === 'ziwei' || type === 'qimen'
  const isPillarChart = type === 'bazi'

  return (
    <div
      className={`oriental-sanctuary-card rounded-2xl p-4 sm:p-6 border border-gold/15 relative overflow-hidden animate-pulse ${className}`}
      role="status"
      aria-label="Loading chart"
    >
      {/* Header bar placeholder */}
      <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-gold/15">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gold/10 border border-gold/20" />
          <div className="space-y-1.5">
            <div className="h-4 w-28 bg-gold/15 rounded-md" />
            <div className="h-3 w-40 bg-foreground/10 rounded-md" />
          </div>
        </div>
        <div className="h-5 w-16 bg-gold/10 border border-gold/20 rounded-full" />
      </div>

      {/* Adaptive Chart Geometry */}
      {isGridChart ? (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-5">
          {Array.from({ length: type === 'qimen' ? 9 : 12 }).map((_, i) => (
            <div
              key={i}
              className="p-3 rounded-xl border border-gold/15 bg-foreground/[0.02] flex flex-col justify-between h-20 sm:h-24"
            >
              <div className="flex justify-between items-center">
                <div className="h-3 w-8 bg-gold/20 rounded" />
                <div className="h-2.5 w-4 bg-foreground/10 rounded" />
              </div>
              <div className="space-y-1">
                <div className="h-3 w-12 bg-foreground/15 rounded mx-auto" />
                <div className="h-2 w-10 bg-gold/15 rounded mx-auto" />
              </div>
              <div className="h-2 w-full bg-foreground/10 rounded" />
            </div>
          ))}
        </div>
      ) : isPillarChart ? (
        <div className="grid grid-cols-4 gap-2 sm:gap-3 mb-5">
          {[0, 1, 2, 3].map((col) => (
            <div key={col} className="p-3 rounded-xl bg-gold/5 border border-gold/15 space-y-2.5">
              <div className="h-3 w-10 bg-gold/20 rounded mx-auto" />
              <div className="h-7 w-8 bg-gold/25 rounded-md mx-auto" />
              <div className="h-7 w-8 bg-gold/25 rounded-md mx-auto" />
              <div className="h-2.5 w-12 bg-foreground/10 rounded mx-auto" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
          {[0, 1].map((panel) => (
            <div key={panel} className="p-4 rounded-xl bg-gold/5 border border-gold/15 space-y-2.5">
              <div className="h-3.5 w-24 bg-gold/20 rounded" />
              <div className="h-2.5 w-full bg-foreground/10 rounded" />
              <div className="h-2.5 w-4/5 bg-foreground/10 rounded" />
              <div className="h-2.5 w-3/5 bg-foreground/10 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Editorial section hairline placeholders */}
      <div className="divide-y divide-gold/15">
        {[1, 2, 3].map((idx) => (
          <div key={idx} className="py-3.5 flex items-center justify-between">
            <div className="h-3.5 w-24 bg-gold/15 rounded" />
            <div className="h-3 w-14 bg-foreground/10 rounded" />
          </div>
        ))}
      </div>
    </div>
  )
}
