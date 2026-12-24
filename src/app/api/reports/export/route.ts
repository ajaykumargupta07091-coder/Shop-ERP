import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { parseDateRange, generateCsv } from "@/lib/reports";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  if (user.role !== "ADMIN" && user.role !== "MANAGER") {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const url = new URL(request.url);
  const type = url.searchParams.get("type") ?? "sales";
  const { from, to, error } = parseDateRange(
    url.searchParams.get("from") ?? undefined,
    url.searchParams.get("to") ?? undefined
  );

  if (error) {
    return new NextResponse(error, { status: 400 });
  }

  const csv = await generateCsv(type, { from, to });
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${type}-report.csv"`,
    },
  });
}
