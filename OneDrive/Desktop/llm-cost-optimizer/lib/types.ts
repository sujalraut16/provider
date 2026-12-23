export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type TaskType =
  | "chat"
  | "classification"
  | "summarization"
  | "code"
  | "rag"
  | "agentic";

export type QualityRequirement =
  | "frontier"
  | "good"
  | "cheapest";

export type QualityTier = "frontier" | "balanced" | "compact";

export interface ModelSpec {
  id: string;
  provider: ProviderId;
  providerName: string;
  name: string;
  tier: QualityTier;
  inputPerMillion: number;
  outputPerMillion: number;
  cacheReadPerMillion?: number;
  cacheWritePerMillion?: number;
  batchDiscount: number;
  qualityByTask?: Partial<Record<TaskType, QualityTier>>;
}

export interface WorkloadLine {
  id: string;
  provider: ProviderId;
  model: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  task: TaskType;
  quality: QualityRequirement;
  repeatedPrefixShare: number;
  batchEligibleShare: number;
  inferredFields?: string[];
}

export interface LeverBreakdown {
  downgrade: number;
  caching: number;
  batch: number;
  routing: number;
  committed: number;
}

export interface ModelOption {
  modelId: string;
  name: string;
  provider: ProviderId;
  qualityTier: QualityTier;
  monthlyCost: number;
  tradeOff: string;
}

export interface LineCostResult {
  lineId: string;
  task: TaskType;
  requests: number;
  currentModel: ModelSpec;
  recommendedModel: ModelSpec;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  reason: string;
  leverBreakdown: LeverBreakdown;
  topOptions: ModelOption[];
  routingModel?: ModelSpec;
  routingShare: number;
}

export interface CostReport {
  id: string;
  createdAt: string;
  lines: WorkloadLine[];
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  lineResults: LineCostResult[];
  assumptions: {
    cacheHitRate: number;
    routingShares: Record<TaskType, number>;
    committedDiscount: number;
  };
}

export interface PublicReport
  extends Omit<CostReport, "id" | "createdAt" | "lines"> {
  id: string;
  createdAt: string;
  lineCount: number;
}
