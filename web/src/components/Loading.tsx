export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`uc-skeleton ${className}`} aria-hidden="true" />
}

export function SkeletonRows({ count = 4, height = 72 }: { count?: number; height?: number }) {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} style={{ height }}>
          <Skeleton className="h-full w-full" />
        </div>
      ))}
    </div>
  )
}

export function SkeletonText({ lines = 6 }: { lines?: number }) {
  return (
    <div className="flex flex-col gap-3" role="status" aria-label="Loading">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={`h-4 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  )
}

export function CenteredLoading({ text }: { text: string }) {
  return (
    <div className="flex h-full min-h-[240px] items-center justify-center text-[14px] text-muted" role="status">
      {text}
    </div>
  )
}
