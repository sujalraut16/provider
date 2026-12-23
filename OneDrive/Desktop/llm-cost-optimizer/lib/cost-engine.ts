import { getModel, getQualityTier, meetsQuality, MODELS } from "./models";
import type {
  CostReport,
  LeverBreakdown,
  LineCostResult,
  ModelOption,
  ModelSpec,
  TaskType,
  WorkloadLine,
} from "./types";

export const CACHE_HIT_RATE = 0.9;
export const COMMITTED_DISCOUNT = 0.2;

export const ROUTING_SHARES: Record<TaskType, number> = {
  chat: 0.2,
  classification: 0.5,
  summarization: 0.2,
  code: 0.1,
  rag: 0.15,
  agentic: 0.05,
};

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

function modelMonthlyCost(
  model: ModelSpec,
  line: WorkloadLine,
): number {
  const inputCost =
    (line.inputTokens * line.requests * model.inputPerMillion) / 1_000_000;
  const outputCost =
    (line.outputTokens * line.requests * model.outputPerMillion) / 1_000_000;
  return inputCost + outputCost;
}

function eligibleModels(line: WorkloadLine): ModelSpec[] {
  return MODELS.filter((model) =>
    meetsQuality(model, line.task, line.quality),
  );
}

function cheapestEligibleModel(line: WorkloadLine): ModelSpec {
  const candidates = eligibleModels(line).sort(
    (a, b) =>
      modelMonthlyCost(a, line) - modelMonthlyCost(b, line),
  );
  return candidates[0] ?? getModel(line.model);
}

function findRoutingModel(
  line: WorkloadLine,
  workingModel: ModelSpec,
): ModelSpec | undefined {
  const candidates = MODELS.filter(
    (model) =>
      model.provider === workingModel.provider &&
      getQualityTier(model, line.task) === "compact",
  ).sort(
    (a, b) => modelMonthlyCost(a, line) - modelMonthlyCost(b, line),
  );
  return candidates[0];
}

function tradeOff(model: ModelSpec): string {
  if (model.tier === "frontier") {
    return "Highest quality ceiling; highest cost";
  }
  if (model.tier === "balanced") {
    return "Strong quality at a lower cost";
  }
  return "Lowest cost; best for simple, bounded tasks";
}

function topOptions(line: WorkloadLine): ModelOption[] {
  return eligibleModels(line)
    .map((model) => ({
      modelId: model.id,
      name: model.name,
      provider: model.provider,
      qualityTier: getQualityTier(model, line.task),
      monthlyCost: modelMonthlyCost(model, line),
      tradeOff: tradeOff(model),
    }))
    .sort((a, b) => a.monthlyCost - b.monthlyCost)
    .slice(0, 3);
}

export function calculateLineCost(line: WorkloadLine): LineCostResult {
  const currentModel = getModel(line.model);
  const currentMonthlyCost = modelMonthlyCost(currentModel, line);
  const cheapestEligible = cheapestEligibleModel(line);
  const cheapestEligibleCost = modelMonthlyCost(cheapestEligible, line);
  const shouldDowngrade = cheapestEligibleCost < currentMonthlyCost;
  const recommendedModel = shouldDowngrade ? cheapestEligible : currentModel;
  const workingBaseCost = modelMonthlyCost(recommendedModel, line);
  const downgrade = shouldDowngrade
    ? currentMonthlyCost - workingBaseCost
    : 0;

  let caching = 0;
  if (
    recommendedModel.cacheReadPerMillion !== undefined &&
    recommendedModel.cacheWritePerMillion !== undefined
  ) {
    const prefixTokens =
      line.inputTokens * line.repeatedPrefixShare * line.requests;
    const regularPrefixCost =
      (prefixTokens * recommendedModel.inputPerMillion) / 1_000_000;
    const cacheCost =
      (prefixTokens *
        (CACHE_HIT_RATE * recommendedModel.cacheReadPerMillion +
          (1 - CACHE_HIT_RATE) * recommendedModel.cacheWritePerMillion)) /
      1_000_000;
    caching = Math.max(0, regularPrefixCost - cacheCost);
  }

  const postCachingCost = Math.max(0, workingBaseCost - caching);
  const batch = postCachingCost * line.batchEligibleShare *
    recommendedModel.batchDiscount;
  const postBatchCost = Math.max(0, postCachingCost - batch);
  const routingShare = ROUTING_SHARES[line.task];
  const routingModel = findRoutingModel(line, recommendedModel);
  let routing = 0;
  if (
    routingModel &&
    routingModel.id !== recommendedModel.id &&
    modelMonthlyCost(routingModel, line) < workingBaseCost
  ) {
    const ratio =
      modelMonthlyCost(routingModel, line) / workingBaseCost;
    routing = postBatchCost * routingShare * (1 - ratio);
  }
  const postRoutingCost = Math.max(0, postBatchCost - routing);
  const capacityEligibleShare =
    (1 - line.batchEligibleShare) * (1 - routingShare);
  const committed =
    postCachingCost * capacityEligibleShare * COMMITTED_DISCOUNT;
  const optimizedMonthlyCost = Math.max(
    0,
    postRoutingCost - committed,
  );
  const monthlySavings = Math.max(
    0,
    currentMonthlyCost - optimizedMonthlyCost,
  );

  const leverBreakdown: LeverBreakdown = {
    downgrade: roundCurrency(downgrade),
    caching: roundCurrency(caching),
    batch: roundCurrency(batch),
    routing: roundCurrency(routing),
    committed: roundCurrency(committed),
  };

  const reason = shouldDowngrade
    ? `${recommendedModel.name} meets the ${line.task} quality bar at a lower modeled cost.`
    : `${currentModel.name} is already the lowest-cost eligible option for this quality requirement.`;

  return {
    lineId: line.id,
    task: line.task,
    requests: line.requests,
    currentModel,
    recommendedModel,
    currentMonthlyCost: roundCurrency(currentMonthlyCost),
    optimizedMonthlyCost: roundCurrency(optimizedMonthlyCost),
    monthlySavings: roundCurrency(monthlySavings),
    annualSavings: roundCurrency(monthlySavings * 12),
    reason,
    leverBreakdown,
    topOptions: topOptions(line),
    routingModel,
    routingShare,
  };
}

export function calculateCostReport(
  lines: WorkloadLine[],
): CostReport {
  const lineResults = lines.map(calculateLineCost);
  const currentMonthlyCost = lineResults.reduce(
    (total, line) => total + line.currentMonthlyCost,
    0,
  );
  const optimizedMonthlyCost = lineResults.reduce(
    (total, line) => total + line.optimizedMonthlyCost,
    0,
  );
  const monthlySavings = Math.max(
    0,
    currentMonthlyCost - optimizedMonthlyCost,
  );
  return {
    id: "",
    createdAt: "",
    lines,
    currentMonthlyCost: roundCurrency(currentMonthlyCost),
    optimizedMonthlyCost: roundCurrency(optimizedMonthlyCost),
    monthlySavings: roundCurrency(monthlySavings),
    annualSavings: roundCurrency(monthlySavings * 12),
    lineResults,
    assumptions: {
      cacheHitRate: CACHE_HIT_RATE,
      routingShares: ROUTING_SHARES,
      committedDiscount: COMMITTED_DISCOUNT,
    },
  };
}
