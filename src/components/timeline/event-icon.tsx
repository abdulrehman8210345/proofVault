import {
  FileCheck2,
  FilePlus2,
  FileText,
  FileX2,
  Package,
  PackagePlus,
  PenLine,
  Receipt,
  Scale,
  Send,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

import type { EvidenceEventType } from "@/generated/prisma/enums";

const ICONS: Record<EvidenceEventType, LucideIcon> = {
  DOCUMENT_UPLOADED: FilePlus2,
  DOCUMENT_VERIFIED: FileCheck2,
  DOCUMENT_DELETED: FileX2,
  ITEM_CREATED: PackagePlus,
  ITEM_FIELD_CHANGED: Package,
  COMPARISON_COMPLETED: Scale,
  FINDING_DECIDED: Scale,
  CLAIM_DRAFTED: PenLine,
  CLAIM_APPROVED: PenLine,
  CLAIM_SENT: Send,
  PURCHASE_COMPLETED: Receipt,
  CHAIN_VERIFIED: ShieldCheck,
  REPORT_GENERATED: FileText,
};

export function EventIcon({ type }: { type: EvidenceEventType }) {
  const Icon = ICONS[type];
  return <Icon className="size-4" aria-hidden />;
}
