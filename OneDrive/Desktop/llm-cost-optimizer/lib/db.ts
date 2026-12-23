import { neon } from "@neondatabase/serverless";
import type { PublicReport } from "./types";

type LeadInput = {
  reportId: string;
  email: string;
  company?: string;
  role?: string;
  spendBand?: string;
};

const memoryReports = new Map<string, PublicReport>();
const memoryLeads: LeadInput[] = [];

function databaseUrl(): string | undefined {
  return process.env.DATABASE_URL;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(databaseUrl());
}

function sql() {
  const url = databaseUrl();
  if (!url) throw new Error("DATABASE_URL is not configured");
  return neon(url);
}

export async function ensureSchema(): Promise<void> {
  if (!isDatabaseConfigured()) return;
  const query = sql();
  await query.query(`
    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      public_json JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY,
      report_id TEXT NOT NULL,
      email TEXT NOT NULL,
      company TEXT,
      role TEXT,
      spend_band TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS llm_usage (
      day DATE PRIMARY KEY,
      spend_usd NUMERIC NOT NULL DEFAULT 0
    );
  `);
}

export async function createReport(report: PublicReport): Promise<void> {
  if (!isDatabaseConfigured()) {
    memoryReports.set(report.id, report);
    return;
  }
  await ensureSchema();
  const query = sql();
  await query.query(
    "INSERT INTO reports (id, public_json) VALUES ($1, $2::jsonb)",
    [report.id, JSON.stringify(report)],
  );
}

export async function getReport(id: string): Promise<PublicReport | null> {
  if (!isDatabaseConfigured()) {
    return memoryReports.get(id) ?? null;
  }
  await ensureSchema();
  const query = sql();
  const rows = await query.query(
    "SELECT public_json FROM reports WHERE id = $1",
    [id],
  );
  const row = rows[0] as { public_json?: PublicReport } | undefined;
  return row?.public_json ?? null;
}

export async function createLead(input: LeadInput): Promise<void> {
  if (!isDatabaseConfigured()) {
    memoryLeads.push(input);
    return;
  }
  await ensureSchema();
  const query = sql();
  await query.query(
    `INSERT INTO leads (id, report_id, email, company, role, spend_band)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      crypto.randomUUID(),
      input.reportId,
      input.email,
      input.company ?? null,
      input.role ?? null,
      input.spendBand ?? null,
    ],
  );
}
