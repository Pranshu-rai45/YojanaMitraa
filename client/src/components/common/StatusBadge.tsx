import type { EligibilityStatus } from '@shared/types';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';

export function EligibilityBadge({ status }: { status: EligibilityStatus }) {
  if (status === 'Appears Eligible') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-success dark:bg-emerald-950/60 dark:text-emerald-300">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Appears Eligible
      </span>
    );
  }
  if (status === 'Needs Verification') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
        <AlertTriangle className="h-3.5 w-3.5" />
        Needs Verification
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-danger dark:bg-red-950/60 dark:text-red-300">
      <XCircle className="h-3.5 w-3.5" />
      Does Not Meet Listed Criteria
    </span>
  );
}
