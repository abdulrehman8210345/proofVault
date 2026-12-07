import { Check } from "lucide-react";

import type { ClaimStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

const STEPS = ["Describe", "Eligibility", "Draft", "Approve", "Sent"] as const;

function activeStep(status: ClaimStatus, hasVerdict: boolean): number {
  switch (status) {
    case "DRAFTING":
      return hasVerdict ? 2 : 1;
    case "NEEDS_INPUT":
    case "NOT_ELIGIBLE":
      return 1;
    case "AWAITING_APPROVAL":
    case "REJECTED":
      return 3;
    case "APPROVED":
      return 4;
    case "SENT":
      return STEPS.length;
    default:
      return hasVerdict ? 2 : 1;
  }
}

const STOPPED: ReadonlyArray<ClaimStatus> = ["NOT_ELIGIBLE", "REJECTED", "FAILED", "CANCELLED"];

export function ClaimStepper({ status, hasVerdict }: { status: ClaimStatus; hasVerdict: boolean }) {
  const current = activeStep(status, hasVerdict);
  const stopped = STOPPED.includes(status);

  return (
    <ol className="flex items-center gap-2" aria-label="Claim progress">
      {STEPS.map((label, index) => {
        const done = index < current;
        const active = index === current && !stopped && status !== "SENT";

        return (
          <li key={label} className="flex min-w-0 flex-1 items-center gap-2" aria-current={active ? "step" : undefined}>
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
                done && "border-teal bg-teal text-primary-foreground",
                active && "border-teal bg-lime text-teal",
                !done && !active && "border-teal/25 text-muted-foreground",
                index === current && stopped && "border-destructive/40 text-destructive",
              )}
            >
              {done ? <Check className="size-3.5" aria-hidden /> : index + 1}
            </span>
            <span
              className={cn(
                "hidden truncate text-sm sm:block",
                active || done ? "font-medium text-foreground" : "text-muted-foreground",
              )}
            >
              {label}
            </span>
            {index < STEPS.length - 1 ? <span className="h-px flex-1 bg-teal/20" aria-hidden /> : null}
          </li>
        );
      })}
    </ol>
  );
}
