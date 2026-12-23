"use client";

import { useState, type FormEvent } from "react";
import { Button, Field, Panel } from "./ui";

export function LeadCapture({
  reportId,
  lowSavings,
}: {
  reportId: string;
  lowSavings: boolean;
}) {
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("loading");
    const form = new FormData(event.currentTarget);
    const payload = {
      reportId,
      email: String(form.get("email") ?? ""),
      company: String(form.get("company") ?? "") || undefined,
      role: String(form.get("role") ?? "") || undefined,
      spendBand:
        String(form.get("spendBand") ?? "") || undefined,
      website: String(form.get("website") ?? ""),
    };
    const response = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = (await response.json()) as { error?: string };
    if (!response.ok) {
      setStatus("error");
      setMessage(body.error ?? "The signup failed.");
      return;
    }
    setStatus("success");
    setMessage(
      lowSavings
        ? "You are on the price-drop alert list."
        : "Check your inbox for the report link.",
    );
  }

  return (
    <Panel className="p-6 sm:p-8" >
      <div id="lead" className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
            {lowSavings ? "Stay informed" : "Save this report"}
          </p>
          <h2 className="mt-3 text-2xl font-semibold text-slate-950">
            {lowSavings
              ? "Tell me when prices drop for my stack"
              : "Get the report in your inbox"}
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Email is optional and is only asked after you have seen the
            result. The public report never includes it.
          </p>
        </div>
        {status === "success" ? (
          <div
            role="status"
            className="rounded-2xl bg-emerald-50 p-5 text-sm font-semibold text-emerald-800"
          >
            {message}
          </div>
        ) : (
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
            <Field label="Email">
              <input
                required
                name="email"
                type="email"
                autoComplete="email"
                className="h-11 rounded-xl border border-slate-300 px-3"
              />
            </Field>
            <Field label="Company (optional)">
              <input
                name="company"
                autoComplete="organization"
                className="h-11 rounded-xl border border-slate-300 px-3"
              />
            </Field>
            <Field label="Role (optional)">
              <input
                name="role"
                autoComplete="organization-title"
                className="h-11 rounded-xl border border-slate-300 px-3"
              />
            </Field>
            <Field label="Monthly LLM spend">
              <select
                name="spendBand"
                className="h-11 rounded-xl border border-slate-300 px-3"
              >
                <option value="">Prefer not to say</option>
                <option value="under-1k">Under $1k</option>
                <option value="1k-10k">$1k–$10k</option>
                <option value="10k-50k">$10k–$50k</option>
                <option value="50k-250k">$50k–$250k</option>
                <option value="250k-plus">$250k+</option>
              </select>
            </Field>
            <input
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
            />
            <div className="sm:col-span-2">
              <Button type="submit" disabled={status === "loading"}>
                {status === "loading"
                  ? "Saving..."
                  : lowSavings
                    ? "Tell me when prices drop"
                    : "Email my report"}
              </Button>
              {status === "error" ? (
                <p role="alert" className="mt-3 text-sm text-red-700">
                  {message}
                </p>
              ) : null}
            </div>
          </form>
        )}
      </div>
    </Panel>
  );
}
