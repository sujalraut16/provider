import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  ),
  title: "CostLens — LLM cost optimizer",
  description:
    "Find cheaper models, prompt-caching savings, batch discounts, and routing opportunities for your LLM workload.",
  openGraph: {
    title: "CostLens — LLM cost optimizer",
    description:
      "Get a deterministic, shareable cost report for your LLM workload.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CostLens — LLM cost optimizer",
    description:
      "Get a deterministic, shareable cost report for your LLM workload.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
