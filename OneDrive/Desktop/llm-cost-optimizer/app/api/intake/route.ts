import { NextResponse } from "next/server";
import {
  intakeRequestSchema,
  intakeResponseSchema,
} from "@/lib/schemas";
import { reserveLlmSpend } from "@/lib/llm-budget";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

const SYSTEM_PROMPT = `You extract one or more LLM workload lines from plain English.
Return only JSON matching this shape:
{"lines":[{"id":"line-1","provider":"openai|anthropic|google|mistral|deepseek|groq","model":"model-id","requests":number,"inputTokens":number,"outputTokens":number,"task":"chat|classification|summarization|code|rag|agentic","quality":"frontier|good|cheapest","repeatedPrefixShare":0..1,"batchEligibleShare":0..1,"inferredFields":["field names"]}]}

Model ids:
openai: gpt-5.2, gpt-5-mini, gpt-5-nano
anthropic: claude-opus-4-5, claude-sonnet-4-5, claude-haiku-4-5
google: gemini-3-pro, gemini-3-flash, gemini-2.5-flash-lite
mistral: mistral-large-3, magistral-medium, ministral-3b
deepseek: deepseek-v3.2, deepseek-v3.2-speciale, deepseek-r1-distill-7b
groq: llama-4-maverick, llama-4-scout, llama-3.1-8b

Use sensible defaults only when the text does not specify:
- requests: 10000
- inputTokens: 1500
- outputTokens: 300
- task: chat
- quality: good
- repeatedPrefixShare: 0.25
- batchEligibleShare: 0
Put every inferred field name in inferredFields. Never invent a provider/model when the text clearly names a different one. If the text names a family like "GPT-4-class", choose gpt-5.2. If no model is stated, choose gpt-5.2. Keep IDs unique.`;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`intake:${ip}`, 8, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many intake requests. Please wait and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  }

  const parsed = intakeRequestSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Description must be 10–4,000 characters." },
      { status: 400 },
    );
  }

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      {
        error:
          "AI intake is not configured. Use the manual form; no cost is calculated by AI.",
      },
      { status: 503 },
    );
  }

  const budget = await reserveLlmSpend(
    Number(process.env.LLM_ESTIMATED_REQUEST_COST_USD ?? "0.002"),
  );
  if (!budget.allowed) {
    return NextResponse.json(
      {
        error:
          "The daily AI budget is exhausted. The manual form remains available.",
      },
      { status: 429 },
    );
  }

  const response = await fetch(
    "https://api.openai.com/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
        temperature: 0,
        max_tokens: 1_200,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: parsed.data.description },
        ],
      }),
      signal: AbortSignal.timeout(12_000),
    },
  );

  if (!response.ok) {
    return NextResponse.json(
      { error: "AI intake timed out or failed. Use the manual form." },
      { status: 502 },
    );
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content;
  if (!content) {
    return NextResponse.json(
      { error: "AI intake returned no structured data." },
      { status: 422 },
    );
  }

  try {
    const validated = intakeResponseSchema.parse(JSON.parse(content));
    return NextResponse.json(validated);
  } catch {
    return NextResponse.json(
      {
        error:
          "AI intake returned invalid data. Review the manual form and try again.",
      },
      { status: 422 },
    );
  }
}
