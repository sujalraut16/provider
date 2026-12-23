"use client";

import { useMemo, useState } from "react";
import { TASK_LABELS } from "@/lib/models";
import type {
  CostReport,
  LeverBreakdown,
  PublicReport,
} from "@/lib/types";
import { LeadCapture } from "./lead-capture";
import { Badge, Button, Panel } from "./ui";

type Report = CostReport | PublicReport;

function currency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function number(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function leverTotals(report: Report): LeverBreakdown {
  return report.lineResults.reduce(
    (total, line) => ({
      downgrade: total.downgrade + line.leverBreakdown.downgrade,
      caching: total.caching + line.leverBreakdown.caching,
      batch: total.batch + line.leverBreakdown.batch,
      routing: total.routing + line.leverBreakdown.routing,
      committed: total.committed + line.leverBreakdown.committed,
    }),
    { downgrade: 0, caching: 0, batch: 0, routing: 0, committed: 0 },
  );
}

export function ResultsDashboard({
  report,
  publicReport = false,
}: {
  report: Report;
  publicReport?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const totals = useMemo(() => leverTotals(report), [report]);
  const chartItems = [
    ["Downgrade", totals.downgrade, "bg-emerald-500"],
    ["Caching", totals.caching, "bg-cyan-500"],
    ["Batch", totals.batch, "bg-indigo-500"],
    ["Routing", totals.routing, "bg-violet-500"],
    ["Capacity", totals.committed, "bg-amber-500"],
  ] as const;
  const max = Math.max(...chartItems.map((item) => item[1]), 1);
  const lowSavings = report.monthlySavings < 50;
  const highSavings = report.monthlySavings > 1_000;

  async function copyLink() {
    const url =
      typeof window === "undefined"
        ? ""
        : `${window.location.origin}/report/${report.id}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge tone={lowSavings ? "amber" : "green"}>
            {lowSavings ? "Already efficient" : "Optimization complete"}
          </Badge>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            {lowSavings
              ? "This stack is already close to efficient."
              : "Here is where your LLM spend can go."}
          </h1>
        </div>
        {!publicReport ? (
          <Button variant="secondary" onClick={copyLink}>
            {copied ? "Link copied" : "Copy public report link"}
          </Button>
        ) : null}
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <Panel className="p-6">
          <p className="text-sm text-slate-500">Current monthly spend</p>
          <p className="mt-2 text-4xl font-semibold text-slate-950">
            {currency(report.currentMonthlyCost)}
          </p>
        </Panel>
        <Panel className="p-6">
          <p className="text-sm text-slate-500">Optimized monthly spend</p>
          <p className="mt-2 text-4xl font-semibold text-emerald-700">
            {currency(report.optimizedMonthlyCost)}
          </p>
        </Panel>
        <Panel className="p-6">
          <p className="text-sm text-slate-500">Annual savings</p>
          <p className="mt-2 text-4xl font-semibold text-slate-950">
            {currency(report.annualSavings)}
          </p>
        </Panel>
      </div>

      {highSavings ? (
        <Panel className="mt-8 overflow-hidden bg-slate-950 p-6 text-white sm:p-8">
          <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-300">
                Meterline committed capacity
              </p>
              <h2 className="mt-3 text-2xl font-semibold">
                You have {currency(report.monthlySavings)} per month to capture.
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
                Meterline can apply a flat 20% committed-capacity discount
                after the other modeled levers. Talk with the team to validate
                your workload and contract terms.
              </p>
            </div>
            <a
              href="#lead"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950"
            >
              Talk to Meterline
            </a>
          </div>
        </Panel>
      ) : lowSavings ? (
        <Panel className="mt-8 p-6">
          <p className="font-semibold text-slate-950">
            No meaningful savings detected.
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            The modeled result is under $50/month or already close to the
            cheapest eligible setup. We will not invent savings.
          </p>
        </Panel>
      ) : null}

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Panel className="p-6">
          <h2 className="text-xl font-semibold text-slate-950">
            Savings lever chart
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Levers are applied in this order: downgrade, cache, batch,
            routing, then committed capacity.
          </p>
          <div className="mt-6 grid gap-4">
            {chartItems.map(([label, value, color]) => (
              <div key={label}>
                <div className="flex justify-between text-sm">
                  <span className="font-semibold text-slate-700">{label}</span>
                  <span>{currency(value)}</span>
                </div>
                <div className="mt-2 h-3 rounded-full bg-slate-100">
                  <div
                    className={`h-3 rounded-full ${color}`}
                    style={{ width: `${Math.max(4, (value / max) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="p-6">
          <h2 className="text-xl font-semibold text-slate-950">
            Modeling assumptions
          </h2>
          <ul className="mt-5 grid gap-3 text-sm leading-6 text-slate-600">
            <li>
              Cache hit rate:{" "}
              <strong>{Math.round(report.assumptions.cacheHitRate * 100)}%</strong>
            </li>
            <li>
              Committed capacity:{" "}
              <strong>
                {Math.round(report.assumptions.committedDiscount * 100)}% off
                list
              </strong>
            </li>
            <li>
              Routing shares are task-specific and range from 5% to 50%.
            </li>
            <li>
              Batch and capacity shares do not overlap, preventing
              double-counting.
            </li>
          </ul>
        </Panel>
      </div>

      <div className="mt-10">
        <h2 className="text-2xl font-semibold text-slate-950">
          Per-line optimization
        </h2>
        <div className="mt-5 grid gap-5">
          {report.lineResults.map((line) => (
            <Panel key={line.lineId} className="p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <Badge>{TASK_LABELS[line.task]}</Badge>
                  <p className="mt-3 text-sm text-slate-500">
                    {number(line.requests)} requests / month
                  </p>
                </div>
                <p className="text-lg font-semibold text-emerald-700">
                  Save {currency(line.monthlySavings)} / month
                </p>
              </div>
              <div className="mt-5 grid gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Current
                  </p>
                  <p className="mt-1 font-semibold text-slate-950">
                    {line.currentModel.name}
                  </p>
                  <p className="text-sm text-slate-600">
                    {currency(line.currentMonthlyCost)} / month
                  </p>
                </div>
                <span className="text-slate-400">→</span>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Recommended
                  </p>
                  <p className="mt-1 font-semibold text-slate-950">
                    {line.recommendedModel.name}
                  </p>
                  <p className="text-sm text-slate-600">
                    {currency(line.optimizedMonthlyCost)} / month
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-600">
                {line.reason}
              </p>

              <div className="mt-5">
                <p className="text-sm font-semibold text-slate-950">
                  Top three modeled options
                </p>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  {line.topOptions.map((option) => (
                    <div
                      key={option.modelId}
                      className="rounded-2xl border border-slate-200 p-4"
                    >
                      <p className="font-semibold text-slate-950">
                        {option.name}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {option.qualityTier} · {currency(option.monthlyCost)}
                      </p>
                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        {option.tradeOff}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </Panel>
          ))}
        </div>
      </div>

      <div className="mt-10">
        <LeadCapture reportId={report.id} lowSavings={lowSavings} />
      </div>
    </div>
  );
}
