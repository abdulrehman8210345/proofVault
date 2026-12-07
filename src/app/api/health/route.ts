import { NextResponse } from "next/server";

import { prisma } from "@/server/db/client";

export async function GET() {
  let db = true;

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    db = false;
  }

  return NextResponse.json(
    { ok: db, db },
    { status: db ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
