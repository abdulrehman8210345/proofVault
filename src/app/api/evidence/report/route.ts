import { NextResponse, type NextRequest } from "next/server";

import { evidenceReportQuerySchema } from "@/lib/validators/user.schema";
import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { generateEvidenceReport } from "@/server/modules/evidence/evidence.report.service";

export const maxDuration = 60;

export const GET = route(async (request: NextRequest) => {
  const user = await requireUser();
  const { caseId, itemId } = evidenceReportQuerySchema.parse(
    Object.fromEntries(request.nextUrl.searchParams),
  );

  const { pdf, filename } = await generateEvidenceReport(
    user.id,
    caseId ? { type: "CASE", id: caseId } : { type: "ITEM", id: itemId! },
  );

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
});
