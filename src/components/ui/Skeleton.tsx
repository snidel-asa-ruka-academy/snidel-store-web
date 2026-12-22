export interface SkeletonProps {
  className?: string;
  /** When true the wrapper announces busy state to assistive tech. */
  busy?: boolean;
}

export function Skeleton({ className = "", busy = false }: SkeletonProps) {
  return (
    <div aria-busy={busy || undefined} className={className}>
      <div className="skeleton-shimmer h-full w-full rounded-sm bg-[#EAE1D5]" />
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      <div className="skeleton-shimmer aspect-[3/4] w-full rounded-sm bg-[#EAE1D5]" />
      <div className="skeleton-shimmer h-3 w-3/4 rounded-sm bg-[#EAE1D5]" />
      <div className="skeleton-shimmer h-3 w-1/2 rounded-sm bg-[#EAE1D5]" />
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div aria-busy="true" aria-label="Đang tải sản phẩm" className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
