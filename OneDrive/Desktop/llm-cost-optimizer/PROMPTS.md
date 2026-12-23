# LLM intake prompt

## System prompt

```text
You extract one or more LLM workload lines from plain English.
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
Put every inferred field name in inferredFields. Never invent a provider/model when the text clearly names a different one. If the text names a family like "GPT-4-class", choose gpt-5.2. If no model is stated, choose gpt-5.2. Keep IDs unique.
```

The user message is the visitor's description, with a 4,000-character limit.

## Output schema

The server validates the response with `intakeResponseSchema` in `lib/schemas.ts`. It requires all workload fields, finite ranges, known providers/models, and 1–10 lines. `inferredFields` is a string array.

## Why this prompt

The prompt uses a closed model list and closed enum values to reduce hallucinations. It gives explicit defaults and requires inferred-field names so the UI can show what the user should review. JSON mode is used, but JSON mode alone is not trusted: Zod validation happens in code.

## Failed attempts

An early version asked for “best guess” values without a model list; it mapped "GPT-4-class" inconsistently and sometimes invented providers. A second version allowed missing fields, which made the UI fail at calculation. The current prompt requires every field, a closed model list, and explicit inferred-field names.
