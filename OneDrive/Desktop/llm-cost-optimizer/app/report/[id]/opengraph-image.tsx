import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { getReport } from "@/lib/db";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getReport(id);
  if (!report) notFound();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background:
            "linear-gradient(135deg, #07111f 0%, #10233d 60%, #0b6b57 100%)",
          color: "white",
          fontFamily: "Arial",
        }}
      >
        <div style={{ fontSize: 28, opacity: 0.72 }}>
          LLM Cost Optimizer
        </div>
        <div>
          <div style={{ fontSize: 92, fontWeight: 700 }}>
            ${report.monthlySavings.toFixed(0)}
          </div>
          <div style={{ fontSize: 42, marginTop: 12 }}>
            potential monthly savings
          </div>
        </div>
        <div style={{ fontSize: 26, opacity: 0.72 }}>
          Optimized from ${report.currentMonthlyCost.toFixed(0)} to $
          {report.optimizedMonthlyCost.toFixed(0)} per month
        </div>
      </div>
    ),
    size,
  );
}
