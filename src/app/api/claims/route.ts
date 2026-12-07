import { NextResponse, type NextRequest } from "next/server";

import { listClaimsQuerySchema, startClaimSchema } from "@/lib/validators/claim.schema";
import { requireUser } from "@/server/auth/session";
import { parseJsonBody, route } from "@/server/http/route-handler";
import { listClaims } from "@/server/modules/claims/claims.query.service";
import { startClaim } from "@/server/modules/claims/claims.service";

export const GET = route(async (request: NextRequest) => {
  const user = await requireUser();
  const query = listClaimsQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams));

  const result = await listClaims(user.id, query);
  return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
});

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  const input = await parseJsonBody(request, startClaimSchema);

  const claim = await startClaim(user.id, input);
  return NextResponse.json({ id: claim.id }, { status: 201 });
});
