import { isDatabaseConfigured, ensureSchema } from "./db";
import { neon } from "@neondatabase/serverless";

const memorySpend = new Map<string, number>();

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function cap(): number {
  const value = Number(process.env.LLM_DAILY_SPEND_CAP_USD ?? "5");
  return Number.isFinite(value) && value > 0 ? value : 5;
}

export async function reserveLlmSpend(
  estimateUsd: number,
): Promise<{ allowed: boolean; spentToday: number }> {
  const day = today();
  const limit = cap();
  if (!isDatabaseConfigured()) {
    const spent = memorySpend.get(day) ?? 0;
    if (spent + estimateUsd > limit) {
      return { allowed: false, spentToday: spent };
    }
    memorySpend.set(day, spent + estimateUsd);
    return { allowed: true, spentToday: spent + estimateUsd };
  }

  await ensureSchema();
  const query = neon(process.env.DATABASE_URL as string);
  const rows = await query.query(
    `INSERT INTO llm_usage (day, spend_usd)
     VALUES ($1, $2)
     ON CONFLICT (day) DO UPDATE
     SET spend_usd = llm_usage.spend_usd + EXCLUDED.spend_usd
     WHERE llm_usage.spend_usd + EXCLUDED.spend_usd <= $3
     RETURNING spend_usd`,
    [day, estimateUsd, limit],
  );
  if (rows.length === 0) {
    const spentRows = await query.query(
      "SELECT spend_usd FROM llm_usage WHERE day = $1",
      [day],
    );
    return {
      allowed: false,
      spentToday: Number(spentRows[0]?.spend_usd ?? 0),
    };
  }
  return {
    allowed: true,
    spentToday: Number(rows[0]?.spend_usd ?? 0),
  };
}
