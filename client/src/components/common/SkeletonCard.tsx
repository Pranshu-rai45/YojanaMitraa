import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';

export function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-card border border-border bg-surface p-6 shadow-soft">
      <div className="mb-3 flex items-center justify-between">
        <div className="h-5 w-24 rounded-full bg-border" />
        <div className="h-5 w-20 rounded-full bg-border" />
      </div>
      <div className="mb-2 h-6 w-3/4 rounded bg-border" />
      <div className="mb-4 h-4 w-1/2 rounded bg-border" />
      <div className="space-y-2">
        <div className="h-3.5 w-full rounded bg-border" />
        <div className="h-3.5 w-5/6 rounded bg-border" />
      </div>
      <div className="mt-5 flex gap-3">
        <div className="h-9 w-28 rounded-xl bg-border" />
        <div className="h-9 w-28 rounded-xl bg-border" />
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-hero border border-dashed border-border bg-surface/70 px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-mint text-primary">
        <Inbox className="h-7 w-7" />
      </div>
      <h3 className="font-heading text-lg font-bold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-ink-secondary">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
