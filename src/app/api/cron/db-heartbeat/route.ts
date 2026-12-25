import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
};

function safeEqual(a: string, b: string): boolean {
  const aBuffer = Buffer.from(a);
  const bBuffer = Buffer.from(b);
  if (aBuffer.length !== bBuffer.length) {
    return false;
  }
  return timingSafeEqual(aBuffer, bBuffer);
}

function unauthorized() {
  return NextResponse.json(
    { ok: false, error: "Unauthorized" },
    { status: 401, headers: NO_STORE_HEADERS }
  );
}

export async function GET(request: Request) {
  const configuredSecret = process.env.CRON_SECRET;
  if (!configuredSecret) {
    return unauthorized();
  }

  const authorization = request.headers.get("authorization");
  const prefix = "Bearer ";
  if (!authorization || !authorization.startsWith(prefix)) {
    return unauthorized();
  }

  const providedSecret = authorization.slice(prefix.length);
  if (!providedSecret || !safeEqual(providedSecret, configuredSecret)) {
    return unauthorized();
  }

  try {
    const rows = await prisma.$queryRaw<Array<{ heartbeat: number }>>`
      SELECT 1 AS heartbeat
    `;
    if (Number(rows[0]?.heartbeat) !== 1) {
      return NextResponse.json(
        { ok: false, error: "Heartbeat query failed" },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      { ok: true, status: "ok", timestamp: new Date().toISOString() },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Database heartbeat failed" },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }
}
