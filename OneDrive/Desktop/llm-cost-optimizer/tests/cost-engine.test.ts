import { describe, expect, it } from "vitest";
import { calculateCostReport, calculateLineCost } from "../lib/cost-engine";
import { MODELS, PROVIDERS } from "../lib/models";
import type { WorkloadLine } from "../lib/types";

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "test-line",
    provider: "openai",
    model: "gpt-5.2",
    requests: 1_000,
    inputTokens: 1_000,
    outputTokens: 1_000,
    task: "chat",
    quality: "frontier",
    repeatedPrefixShare: 0,
    batchEligibleShare: 0,
    ...overrides,
  };
}

describe("deterministic cost engine", () => {
  it("calculates current cost from published per-token prices", () => {
    const result = calculateLineCost(line());
    expect(result.currentMonthlyCost).toBe(15.75);
  });

  it("downgrades to the cheapest eligible model", () => {
    const result = calculateLineCost(
      line({ quality: "cheapest", task: "classification" }),
    );
    expect(result.recommendedModel.id).toBe("ministral-3b");
    expect(result.leverBreakdown.downgrade).toBeGreaterThan(0);
  });

  it("applies caching only to the working model", () => {
    const result = calculateLineCost(
      line({
        quality: "frontier",
        repeatedPrefixShare: 1,
        batchEligibleShare: 0,
      }),
    );
    expect(result.recommendedModel.id).toBe("deepseek-v3.2");
    expect(result.leverBreakdown.caching).toBeGreaterThan(0);
  });

  it("does not double-count batch and committed capacity", () => {
    const result = calculateLineCost(
      line({
        model: "gpt-5-nano",
        quality: "cheapest",
        batchEligibleShare: 1,
        task: "agentic",
      }),
    );
    expect(result.leverBreakdown.batch).toBeGreaterThan(0);
    expect(result.leverBreakdown.committed).toBe(0);
  });

  it("routes easy requests to a smaller model", () => {
    const result = calculateLineCost(
      line({ task: "classification", quality: "frontier" }),
    );
    expect(result.routingModel?.id).toBe("deepseek-r1-distill-7b");
    expect(result.leverBreakdown.routing).toBeGreaterThan(0);
  });

  it("adds the stated 20% committed-capacity discount only to eligible traffic", () => {
    const result = calculateLineCost(
      line({
        model: "gpt-5-nano",
        quality: "cheapest",
        task: "agentic",
      }),
    );
    expect(result.leverBreakdown.committed).toBeGreaterThan(0);
  });

  it("returns zero savings for an empty report", () => {
    const report = calculateCostReport([]);
    expect(report.monthlySavings).toBe(0);
    expect(report.annualSavings).toBe(0);
  });

  it("includes three models for each of the six required providers", () => {
    expect(PROVIDERS).toHaveLength(6);
    for (const provider of PROVIDERS) {
      expect(
        MODELS.filter((model) => model.provider === provider.id),
      ).toHaveLength(3);
    }
  });
});
