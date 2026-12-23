import { z } from "zod";

export const workloadLineSchema = z.object({
  id: z.string().min(1).max(80),
  provider: z.enum([
    "openai",
    "anthropic",
    "google",
    "mistral",
    "deepseek",
    "groq",
  ]),
  model: z.string().min(1).max(80),
  requests: z.number().int().min(1).max(100_000_000),
  inputTokens: z.number().int().min(1).max(1_000_000),
  outputTokens: z.number().int().min(1).max(1_000_000),
  task: z.enum([
    "chat",
    "classification",
    "summarization",
    "code",
    "rag",
    "agentic",
  ]),
  quality: z.enum(["frontier", "good", "cheapest"]),
  repeatedPrefixShare: z.number().min(0).max(1),
  batchEligibleShare: z.number().min(0).max(1),
  inferredFields: z.array(z.string().max(80)).optional(),
});

export const workloadSchema = z.object({
  lines: z.array(workloadLineSchema).min(1).max(10),
});

export const intakeRequestSchema = z.object({
  description: z.string().trim().min(10).max(4_000),
});

export const intakeResponseSchema = z.object({
  lines: z.array(workloadLineSchema).min(1).max(10),
});

export const leadSchema = z.object({
  reportId: z.string().min(1).max(80),
  email: z.string().email().max(254),
  company: z.string().trim().max(120).optional(),
  role: z.string().trim().max(120).optional(),
  spendBand: z
    .enum(["under-1k", "1k-10k", "10k-50k", "50k-250k", "250k-plus"])
    .optional(),
  website: z.string().max(120).optional(),
});
