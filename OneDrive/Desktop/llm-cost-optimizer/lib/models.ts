import type {
  ModelSpec,
  ProviderId,
  QualityRequirement,
  QualityTier,
  TaskType,
} from "./types";

export const MODELS: ModelSpec[] = [
  {
    id: "gpt-5.2",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-5.2",
    tier: "frontier",
    inputPerMillion: 1.75,
    outputPerMillion: 14,
    cacheReadPerMillion: 0.175,
    cacheWritePerMillion: 1.75,
    batchDiscount: 0.5,
  },
  {
    id: "gpt-5-mini",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-5 mini",
    tier: "balanced",
    inputPerMillion: 0.25,
    outputPerMillion: 2,
    cacheReadPerMillion: 0.025,
    cacheWritePerMillion: 0.25,
    batchDiscount: 0.5,
  },
  {
    id: "gpt-5-nano",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-5 nano",
    tier: "compact",
    inputPerMillion: 0.05,
    outputPerMillion: 0.4,
    cacheReadPerMillion: 0.005,
    cacheWritePerMillion: 0.05,
    batchDiscount: 0.5,
  },
  {
    id: "claude-opus-4-5",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude Opus 4.5",
    tier: "frontier",
    inputPerMillion: 5,
    outputPerMillion: 25,
    cacheReadPerMillion: 0.5,
    cacheWritePerMillion: 6.25,
    batchDiscount: 0.5,
  },
  {
    id: "claude-sonnet-4-5",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude Sonnet 4.5",
    tier: "balanced",
    inputPerMillion: 3,
    outputPerMillion: 15,
    cacheReadPerMillion: 0.3,
    cacheWritePerMillion: 3.75,
    batchDiscount: 0.5,
  },
  {
    id: "claude-haiku-4-5",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude Haiku 4.5",
    tier: "compact",
    inputPerMillion: 1,
    outputPerMillion: 5,
    cacheReadPerMillion: 0.1,
    cacheWritePerMillion: 1.25,
    batchDiscount: 0.5,
  },
  {
    id: "gemini-3-pro",
    provider: "google",
    providerName: "Google",
    name: "Gemini 3 Pro",
    tier: "frontier",
    inputPerMillion: 2,
    outputPerMillion: 12,
    cacheReadPerMillion: 0.2,
    cacheWritePerMillion: 2,
    batchDiscount: 0.5,
  },
  {
    id: "gemini-3-flash",
    provider: "google",
    providerName: "Google",
    name: "Gemini 3 Flash",
    tier: "balanced",
    inputPerMillion: 0.5,
    outputPerMillion: 3,
    cacheReadPerMillion: 0.05,
    cacheWritePerMillion: 0.5,
    batchDiscount: 0.5,
  },
  {
    id: "gemini-2.5-flash-lite",
    provider: "google",
    providerName: "Google",
    name: "Gemini 2.5 Flash-Lite",
    tier: "compact",
    inputPerMillion: 0.1,
    outputPerMillion: 0.4,
    cacheReadPerMillion: 0.01,
    cacheWritePerMillion: 0.1,
    batchDiscount: 0.5,
  },
  {
    id: "mistral-large-3",
    provider: "mistral",
    providerName: "Mistral",
    name: "Mistral Large 3",
    tier: "frontier",
    inputPerMillion: 0.5,
    outputPerMillion: 1.5,
    batchDiscount: 0.5,
  },
  {
    id: "magistral-medium",
    provider: "mistral",
    providerName: "Mistral",
    name: "Magistral Medium",
    tier: "balanced",
    inputPerMillion: 0.5,
    outputPerMillion: 1.5,
    batchDiscount: 0.5,
  },
  {
    id: "ministral-3b",
    provider: "mistral",
    providerName: "Mistral",
    name: "Ministral 3B",
    tier: "compact",
    inputPerMillion: 0.04,
    outputPerMillion: 0.04,
    batchDiscount: 0.5,
  },
  {
    id: "deepseek-v3.2",
    provider: "deepseek",
    providerName: "DeepSeek",
    name: "DeepSeek-V3.2",
    tier: "frontier",
    inputPerMillion: 0.28,
    outputPerMillion: 0.42,
    cacheReadPerMillion: 0.028,
    cacheWritePerMillion: 0.28,
    batchDiscount: 0.5,
  },
  {
    id: "deepseek-v3.2-speciale",
    provider: "deepseek",
    providerName: "DeepSeek",
    name: "DeepSeek-V3.2-Speciale",
    tier: "balanced",
    inputPerMillion: 0.28,
    outputPerMillion: 0.42,
    cacheReadPerMillion: 0.028,
    cacheWritePerMillion: 0.28,
    batchDiscount: 0.5,
  },
  {
    id: "deepseek-r1-distill-7b",
    provider: "deepseek",
    providerName: "DeepSeek",
    name: "DeepSeek-R1 Distill 7B",
    tier: "compact",
    inputPerMillion: 0.07,
    outputPerMillion: 0.07,
    cacheReadPerMillion: 0.007,
    cacheWritePerMillion: 0.07,
    batchDiscount: 0.5,
  },
  {
    id: "llama-4-maverick",
    provider: "groq",
    providerName: "Groq",
    name: "Llama 4 Maverick",
    tier: "frontier",
    inputPerMillion: 0.2,
    outputPerMillion: 0.6,
    batchDiscount: 0,
  },
  {
    id: "llama-4-scout",
    provider: "groq",
    providerName: "Groq",
    name: "Llama 4 Scout",
    tier: "balanced",
    inputPerMillion: 0.11,
    outputPerMillion: 0.34,
    batchDiscount: 0,
  },
  {
    id: "llama-3.1-8b",
    provider: "groq",
    providerName: "Groq",
    name: "Llama 3.1 8B",
    tier: "compact",
    inputPerMillion: 0.05,
    outputPerMillion: 0.08,
    batchDiscount: 0,
  },
];

export const PROVIDERS: Array<{ id: ProviderId; name: string }> = [
  { id: "openai", name: "OpenAI" },
  { id: "anthropic", name: "Anthropic" },
  { id: "google", name: "Google" },
  { id: "mistral", name: "Mistral" },
  { id: "deepseek", name: "DeepSeek" },
  { id: "groq", name: "Groq" },
];

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification: "Classification / extraction",
  summarization: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  good: "Good enough is fine",
  cheapest: "Cheapest that works",
};

export function getModel(id: string): ModelSpec {
  const model = MODELS.find((item) => item.id === id);
  if (!model) {
    throw new Error(`Unknown model: ${id}`);
  }
  return model;
}

export function getModelsForProvider(provider: ProviderId): ModelSpec[] {
  return MODELS.filter((model) => model.provider === provider);
}

export function getQualityTier(
  model: ModelSpec,
  task: TaskType,
): QualityTier {
  return model.qualityByTask?.[task] ?? model.tier;
}

export function meetsQuality(
  model: ModelSpec,
  task: TaskType,
  requirement: QualityRequirement,
): boolean {
  const tier = getQualityTier(model, task);
  if (requirement === "frontier") return tier === "frontier";
  if (requirement === "good") return tier !== "compact";
  return true;
}
