import { describe, expect, it } from "vitest";
import {
  intakeResponseSchema,
  workloadSchema,
} from "../lib/schemas";

const validLine = {
  id: "line-1",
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

describe("schema validation", () => {
  it("accepts a valid workload", () => {
    expect(workloadSchema.safeParse({ lines: [validLine] }).success).toBe(
      true,
    );
  });

  it("rejects invalid request counts", () => {
    expect(
      workloadSchema.safeParse({
        lines: [{ ...validLine, requests: -1 }],
      }).success,
    ).toBe(false);
  });

  it("accepts valid LLM intake output", () => {
    expect(
      intakeResponseSchema.safeParse({
        lines: [{ ...validLine, inferredFields: ["requests"] }],
      }).success,
    ).toBe(true);
  });

  it("rejects invalid LLM intake output", () => {
    expect(
      intakeResponseSchema.safeParse({
        lines: [{ ...validLine, provider: "unknown" }],
      }).success,
    ).toBe(false);
  });
});
