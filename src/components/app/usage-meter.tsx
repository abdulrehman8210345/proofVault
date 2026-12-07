import { cn } from "@/lib/utils";

type UsageMeterProps = {
  label: string;
  used: number;
  limit: number | null;
  detail?: string;
};

const NEAR_LIMIT_RATIO = 0.9;

export function UsageMeter({ label, used, limit, detail }: UsageMeterProps) {
  const ratio = limit && limit > 0 ? Math.min(used / limit, 1) : 0;
  const nearLimit = limit !== null && ratio >= NEAR_LIMIT_RATIO;

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-teal/80">{label}</span>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {used}
          {limit !== null ? ` / ${limit}` : ""}
          {detail ? ` ${detail}` : ""}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit ?? undefined}
        aria-valuenow={used}
        className="h-1.5 overflow-hidden rounded-full bg-teal/10"
      >
        <div
          className={cn("h-full rounded-full transition-[width] duration-500", nearLimit ? "bg-stamp" : "bg-teal")}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}
