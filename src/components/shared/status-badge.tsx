import {
  Ban,
  CircleCheck,
  CircleSlash,
  CircleX,
  Clock,
  Hourglass,
  LoaderCircle,
  MessageCircle,
  PenLine,
  Send,
  Trash2,
  TriangleAlert,
  Upload,
  type LucideIcon,
} from "lucide-react";

import type {
  ClaimStatus,
  ComparisonStatus,
  DocumentStatus,
  FindingDecision,
  ItemStatus,
} from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

export type StatusTone = "neutral" | "info" | "success" | "warning" | "danger";

type StatusConfig = { label: string; tone: StatusTone; icon: LucideIcon; spin?: boolean };

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: "bg-muted text-muted-foreground",
  info: "bg-teal/10 text-teal",
  success: "bg-lime/40 text-lime-ink",
  warning: "bg-amber-100 text-amber-900",
  danger: "bg-destructive/10 text-destructive",
};

export function StatusBadge({ label, tone, icon: Icon, spin, className }: StatusConfig & { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        TONE_CLASSES[tone],
        className,
      )}
    >
      <Icon className={cn("size-3.5", spin && "animate-spin")} aria-hidden />
      {label}
    </span>
  );
}

const DOCUMENT_STATUS = {
  PENDING_UPLOAD: { label: "Waiting for upload", tone: "neutral", icon: Clock },
  UPLOADED: { label: "Uploaded", tone: "info", icon: Upload },
  PROCESSING: { label: "Processing", tone: "info", icon: LoaderCircle, spin: true },
  READY: { label: "Ready", tone: "success", icon: CircleCheck },
  NEEDS_REVIEW: { label: "Needs review", tone: "warning", icon: TriangleAlert },
  FAILED: { label: "Failed", tone: "danger", icon: CircleX },
  DELETED: { label: "Deleted", tone: "neutral", icon: Trash2 },
} satisfies Record<DocumentStatus, StatusConfig>;

const CLAIM_STATUS = {
  DRAFTING: { label: "Drafting", tone: "info", icon: PenLine },
  NEEDS_INPUT: { label: "Needs your answer", tone: "warning", icon: MessageCircle },
  AWAITING_APPROVAL: { label: "Awaiting approval", tone: "warning", icon: Hourglass },
  APPROVED: { label: "Approved", tone: "info", icon: CircleCheck },
  SENT: { label: "Sent", tone: "success", icon: Send },
  REJECTED: { label: "Rejected", tone: "neutral", icon: Ban },
  NOT_ELIGIBLE: { label: "Not eligible", tone: "danger", icon: CircleSlash },
  FAILED: { label: "Failed", tone: "danger", icon: CircleX },
  CANCELLED: { label: "Cancelled", tone: "neutral", icon: Ban },
} satisfies Record<ClaimStatus, StatusConfig>;

const COMPARISON_STATUS = {
  PENDING: { label: "Queued", tone: "neutral", icon: Clock },
  RUNNING: { label: "Comparing", tone: "info", icon: LoaderCircle, spin: true },
  COMPLETED: { label: "Done", tone: "success", icon: CircleCheck },
  FAILED: { label: "Failed", tone: "danger", icon: CircleX },
} satisfies Record<ComparisonStatus, StatusConfig>;

const FINDING_DECISION = {
  PENDING: { label: "To review", tone: "warning", icon: Hourglass },
  CONFIRMED: { label: "Confirmed", tone: "success", icon: CircleCheck },
  REJECTED: { label: "Rejected", tone: "neutral", icon: Ban },
} satisfies Record<FindingDecision, StatusConfig>;

const ITEM_STATUS = {
  ACTIVE: { label: "Active", tone: "success", icon: CircleCheck },
  EXPIRED: { label: "Expired", tone: "danger", icon: Clock },
  CLAIMED: { label: "Claimed", tone: "info", icon: Send },
  ARCHIVED: { label: "Archived", tone: "neutral", icon: Ban },
} satisfies Record<ItemStatus, StatusConfig>;

export function DocumentStatusBadge({ status }: { status: DocumentStatus }) {
  return <StatusBadge {...DOCUMENT_STATUS[status]} />;
}

export function ClaimStatusBadge({ status }: { status: ClaimStatus }) {
  return <StatusBadge {...CLAIM_STATUS[status]} />;
}

export function ComparisonStatusBadge({ status }: { status: ComparisonStatus }) {
  return <StatusBadge {...COMPARISON_STATUS[status]} />;
}

export function FindingDecisionBadge({ decision }: { decision: FindingDecision }) {
  return <StatusBadge {...FINDING_DECISION[decision]} />;
}

export function ItemStatusBadge({ status }: { status: ItemStatus }) {
  return <StatusBadge {...ITEM_STATUS[status]} />;
}
