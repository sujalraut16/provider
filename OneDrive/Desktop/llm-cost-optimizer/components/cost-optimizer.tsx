"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getModelsForProvider, PROVIDERS, QUALITY_LABELS, TASK_LABELS } from "@/lib/models";
import { intakeResponseSchema, workloadSchema } from "@/lib/schemas";
import type {
  CostReport,
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/types";
import { ResultsDashboard } from "./results-dashboard";
import { Badge, Button, Field, Panel } from "./ui";

const STORAGE_KEY = "llm-cost-optimizer-workload-v1";

function createLine(index: number): WorkloadLine {
  return {
    id: `line-${index}`,
    provider: "openai",
    model: "gpt-5.2",
    requests: 40_000,
    inputTokens: 1_500,
    outputTokens: 300,
    task: "chat",
    quality: "good",
    repeatedPrefixShare: 0.4,
    batchEligibleShare: 0,
  };
}

function parseStoredLines(value: string): WorkloadLine[] {
  try {
    const parsed = workloadSchema.safeParse(JSON.parse(value));
    return parsed.success ? parsed.data.lines : [createLine(1)];
  } catch {
    return [createLine(1)];
  }
}

export function CostOptimizer() {
  const [lines, setLines] = useState<WorkloadLine[]>([createLine(1)]);
  const [description, setDescription] = useState("");
  const [intakeStatus, setIntakeStatus] = useState<
    "idle" | "loading" | "error"
  >("idle");
  const [intakeMessage, setIntakeMessage] = useState("");
  const [calculateStatus, setCalculateStatus] = useState<
    "idle" | "loading" | "error"
  >("idle");
  const [calculateMessage, setCalculateMessage] = useState("");
  const [report, setReport] = useState<CostReport | null>(null);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      window.requestAnimationFrame(() =>
        setLines(parseStoredLines(stored)),
      );
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ lines }),
    );
  }, [lines]);

  const providerModels = useMemo(
    () => new Map(PROVIDERS.map((p) => [p.id, getModelsForProvider(p.id)])),
    [],
  );

  function updateLine<T extends keyof WorkloadLine>(
    id: string,
    key: T,
    value: WorkloadLine[T],
  ) {
    setLines((current) =>
      current.map((line) =>
        line.id === id
          ? {
              ...line,
              [key]: value,
              inferredFields: line.inferredFields?.filter(
                (field) => field !== key,
              ),
            }
          : line,
      ),
    );
  }

  function changeProvider(id: string, provider: ProviderId) {
    const first = providerModels.get(provider)?.[0];
    setLines((current) =>
      current.map((line) =>
        line.id === id
          ? {
              ...line,
              provider,
              model: first?.id ?? line.model,
              inferredFields: line.inferredFields?.filter(
                (field) => field !== "provider" && field !== "model",
              ),
            }
          : line,
      ),
    );
  }

  function addLine() {
    setLines((current) => [
      ...current,
      createLine(current.length + 1),
    ]);
  }

  function removeLine(id: string) {
    setLines((current) =>
      current.length === 1
        ? current
        : current.filter((line) => line.id !== id),
    );
  }

  async function runIntake() {
    setIntakeStatus("loading");
    setIntakeMessage("");
    const response = await fetch("/api/intake", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description }),
    });
    const body = (await response.json()) as {
      error?: string;
      lines?: WorkloadLine[];
    };
    if (!response.ok) {
      setIntakeStatus("error");
      setIntakeMessage(
        body.error ?? "AI intake failed. The manual form is ready.",
      );
      return;
    }
    const validated = intakeResponseSchema.safeParse(body);
    if (!validated.success) {
      setIntakeStatus("error");
      setIntakeMessage(
        "AI intake returned invalid data. Review the manual form.",
      );
      return;
    }
    setLines(validated.data.lines);
    setIntakeStatus("idle");
    setIntakeMessage(
      "Review the extracted values below. Fields inferred by AI are marked.",
    );
  }

  async function calculate() {
    const validated = workloadSchema.safeParse({ lines });
    if (!validated.success) {
      setCalculateStatus("error");
      setCalculateMessage(
        "Check the workload values before calculating.",
      );
      return;
    }
    setCalculateStatus("loading");
    setCalculateMessage("");
    const response = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validated.data),
    });
    const body = (await response.json()) as
      | CostReport
      | { error?: string };
    if (!response.ok || !("id" in body)) {
      setCalculateStatus("error");
      setCalculateMessage(
        "error" in body
          ? body.error ?? "Could not calculate the report."
          : "Could not calculate the report.",
      );
      return;
    }
    setReport(body);
    setCalculateStatus("idle");
    window.setTimeout(
      () =>
        document
          .getElementById("results")
          ?.scrollIntoView({ behavior: "smooth" }),
      0,
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Link href="/" className="text-lg font-bold text-slate-950">
            Cost<span className="text-emerald-600">Lens</span>
          </Link>
          <span className="text-xs font-semibold text-slate-500">
            No login · Results in seconds
          </span>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-5 pb-12 pt-16 sm:pt-24">
          <div className="max-w-3xl">
            <Badge tone="green">Free LLM cost optimizer</Badge>
            <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-6xl">
              Find the cheaper model without sacrificing the job.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
              Paste a workload description or enter the numbers. We apply
              published prices and deterministic routing rules, then show
              exactly which savings lever moved.
            </p>
          </div>

          <Panel className="mt-10 p-5 sm:p-8">
            <div className="grid gap-6 lg:grid-cols-[1fr_0.55fr]">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
                  Plain-English intake
                </p>
                <h2 className="mt-3 text-2xl font-semibold text-slate-950">
                  Describe the workload in your own words
                </h2>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={4_000}
                  rows={5}
                  placeholder="We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."
                  className="mt-5 w-full resize-y rounded-2xl border border-slate-300 p-4 text-sm leading-6 focus:border-emerald-600 focus:outline-none"
                />
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <Button
                    onClick={runIntake}
                    disabled={
                      intakeStatus === "loading" || description.length < 10
                    }
                  >
                    {intakeStatus === "loading"
                      ? "Extracting..."
                      : "Extract workload"}
                  </Button>
                  <span className="text-xs text-slate-500">
                    AI is optional. If it fails, the manual form stays available.
                  </span>
                </div>
                {intakeMessage ? (
                  <p
                    role={intakeStatus === "error" ? "alert" : "status"}
                    className={`mt-3 text-sm ${
                      intakeStatus === "error"
                        ? "text-red-700"
                        : "text-slate-600"
                    }`}
                  >
                    {intakeMessage}
                  </p>
                ) : null}
              </div>
              <div className="rounded-2xl bg-slate-950 p-5 text-sm text-slate-200">
                <p className="font-semibold text-white">How AI is used</p>
                <p className="mt-3 leading-6">
                  The model only extracts fields. Cost calculations,
                  recommendations, quality tiers, and savings are deterministic
                  code.
                </p>
                <p className="mt-4 text-xs leading-5 text-slate-400">
                  Input is limited to 4,000 characters. The server applies
                  IP rate limits and a daily spend cap.
                </p>
              </div>
            </div>
          </Panel>

          <div className="mt-8 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
                Workload lines
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-950">
                Review and edit
              </h2>
            </div>
            <Button variant="secondary" onClick={addLine}>
              + Add line
            </Button>
          </div>

          <div className="mt-5 grid gap-5">
            {lines.map((line, index) => (
              <Panel key={line.id} className="p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-slate-950">
                      Line {index + 1}
                    </span>
                    {line.inferredFields?.length ? (
                      <Badge tone="amber">
                        AI inferred {line.inferredFields.length} field
                        {line.inferredFields.length === 1 ? "" : "s"}
                      </Badge>
                    ) : null}
                  </div>
                  {lines.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => removeLine(line.id)}
                      className="text-sm font-semibold text-slate-500 hover:text-red-700"
                    >
                      Remove
                    </button>
                  ) : null}
                </div>

                <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
                  <Field label="Provider">
                    <select
                      value={line.provider}
                      onChange={(event) =>
                        changeProvider(
                          line.id,
                          event.target.value as ProviderId,
                        )
                      }
                      className="h-11 rounded-xl border border-slate-300 px-3"
                    >
                      {PROVIDERS.map((provider) => (
                        <option key={provider.id} value={provider.id}>
                          {provider.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Model">
                    <select
                      value={line.model}
                      onChange={(event) =>
                        updateLine(line.id, "model", event.target.value)
                      }
                      className="h-11 rounded-xl border border-slate-300 px-3"
                    >
                      {providerModels.get(line.provider)?.map((model) => (
                        <option key={model.id} value={model.id}>
                          {model.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Requests / month">
                    <input
                      type="number"
                      min="1"
                      max="100000000"
                      value={line.requests}
                      onChange={(event) =>
                        updateLine(
                          line.id,
                          "requests",
                          Number(event.target.value),
                        )
                      }
                      className="h-11 rounded-xl border border-slate-300 px-3"
                    />
                  </Field>
                  <Field label="Task">
                    <select
                      value={line.task}
                      onChange={(event) =>
                        updateLine(
                          line.id,
                          "task",
                          event.target.value as TaskType,
                        )
                      }
                      className="h-11 rounded-xl border border-slate-300 px-3"
                    >
                      {Object.entries(TASK_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Average input tokens">
                    <input
                      type="number"
                      min="1"
                      max="1000000"
                      value={line.inputTokens}
                      onChange={(event) =>
                        updateLine(
                          line.id,
                          "inputTokens",
                          Number(event.target.value),
                        )
                      }
                      className="h-11 rounded-xl border border-slate-300 px-3"
                    />
                  </Field>
                  <Field label="Average output tokens">
                    <input
                      type="number"
                      min="1"
                      max="1000000"
                      value={line.outputTokens}
                      onChange={(event) =>
                        updateLine(
                          line.id,
                          "outputTokens",
                          Number(event.target.value),
                        )
                      }
                      className="h-11 rounded-xl border border-slate-300 px-3"
                    />
                  </Field>
                  <Field label="Quality requirement">
                    <select
                      value={line.quality}
                      onChange={(event) =>
                        updateLine(
                          line.id,
                          "quality",
                          event.target.value as QualityRequirement,
                        )
                      }
                      className="h-11 rounded-xl border border-slate-300 px-3"
                    >
                      {Object.entries(QUALITY_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field
                    label="Repeated prefix"
                    hint="Share of input that is a shared system prompt or context"
                  >
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={line.repeatedPrefixShare * 100}
                      onChange={(event) =>
                        updateLine(
                          line.id,
                          "repeatedPrefixShare",
                          Number(event.target.value) / 100,
                        )
                      }
                    />
                    <span className="text-xs text-slate-500">
                      {Math.round(line.repeatedPrefixShare * 100)}%
                    </span>
                  </Field>
                  <Field
                    label="Batch eligible"
                    hint="Share of requests that can wait up to 24 hours"
                  >
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={line.batchEligibleShare * 100}
                      onChange={(event) =>
                        updateLine(
                          line.id,
                          "batchEligibleShare",
                          Number(event.target.value) / 100,
                        )
                      }
                    />
                    <span className="text-xs text-slate-500">
                      {Math.round(line.batchEligibleShare * 100)}%
                    </span>
                  </Field>
                </div>
              </Panel>
            ))}
          </div>

          <div className="mt-6 flex items-center gap-4">
            <Button
              onClick={calculate}
              disabled={calculateStatus === "loading"}
            >
              {calculateStatus === "loading"
                ? "Calculating..."
                : "Calculate my savings"}
            </Button>
            <span className="text-xs text-slate-500">
              Your form is saved in this browser.
            </span>
          </div>
          {calculateStatus === "error" ? (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {calculateMessage}
            </p>
          ) : null}
        </section>

        {report ? (
          <section id="results" className="border-t border-slate-200 bg-white">
            <ResultsDashboard report={report} />
          </section>
        ) : null}
      </main>
    </div>
  );
}
