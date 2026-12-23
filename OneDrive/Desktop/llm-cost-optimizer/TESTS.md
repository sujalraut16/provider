# Automated tests

Run all tests with `npm test`. The suite contains 12 tests.

| File | What it covers | Run |
| --- | --- | --- |
| `tests/cost-engine.test.ts` | Current cost math | `npm test -- tests/cost-engine.test.ts` |
| `tests/cost-engine.test.ts` | Cheapest eligible model downgrade | `npm test -- tests/cost-engine.test.ts` |
| `tests/cost-engine.test.ts` | Caching is applied to the selected working model | `npm test -- tests/cost-engine.test.ts` |
| `tests/cost-engine.test.ts` | Batch and committed capacity do not overlap | `npm test -- tests/cost-engine.test.ts` |
| `tests/cost-engine.test.ts` | Routing savings for easy requests | `npm test -- tests/cost-engine.test.ts` |
| `tests/cost-engine.test.ts` | 20% committed-capacity savings | `npm test -- tests/cost-engine.test.ts` |
| `tests/cost-engine.test.ts` | Empty report does not invent savings | `npm test -- tests/cost-engine.test.ts` |
| `tests/cost-engine.test.ts` | Six providers with three models each | `npm test -- tests/cost-engine.test.ts` |
| `tests/schemas.test.ts` | Valid workload acceptance | `npm test -- tests/schemas.test.ts` |
| `tests/schemas.test.ts` | Invalid request-count rejection | `npm test -- tests/schemas.test.ts` |
| `tests/schemas.test.ts` | Valid LLM intake output | `npm test -- tests/schemas.test.ts` |
| `tests/schemas.test.ts` | Invalid provider rejection from LLM output | `npm test -- tests/schemas.test.ts` |
