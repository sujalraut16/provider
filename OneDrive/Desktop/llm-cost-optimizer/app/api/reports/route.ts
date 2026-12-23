import { NextResponse } from "next/server";
import { calculateCostReport } from "@/lib/cost-engine";
import { createReport } from "@/lib/db";
import { workloadSchema } from "@/lib/schemas";
import type { CostReport, PublicReport } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const parsed = workloadSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "The workload contains invalid values." },
      { status: 400 },
    );
  }

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const report: CostReport = {
    ...calculateCostReport(parsed.data.lines),
    id,
    createdAt,
  };
  const { lines, ...publicFields } = report;
  const publicReport: PublicReport = {
    ...publicFields,
    lineCount: lines.length,
  };
  await createReport(publicReport);
  return NextResponse.json(report);
}
