import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResultsDashboard } from "@/components/results-dashboard";
import { getReport } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const report = await getReport(id);
  if (!report) return {};
  const title = `$${report.monthlySavings.toFixed(0)} monthly LLM savings`;
  const description =
    "A public, privacy-safe LLM cost optimization report.";
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [`/report/${id}/opengraph-image`],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`/report/${id}/opengraph-image`],
    },
  };
}

export default async function ReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getReport(id);
  if (!report) notFound();
  return (
    <main className="min-h-screen">
      <ResultsDashboard report={report} publicReport />
    </main>
  );
}
