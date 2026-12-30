import React from 'react';

export function SkeletonBox({ className = '' }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`} />;
}

export function CardGridSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <SkeletonBox className="h-4 w-28" />
          <SkeletonBox className="mt-3 h-8 w-20" />
          <SkeletonBox className="mt-3 h-3 w-36" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <SkeletonBox className="mb-4 h-6 w-48" />
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <SkeletonBox key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6">
      <CardGridSkeleton count={4} />
      <TableSkeleton rows={5} />
    </div>
  );
}
