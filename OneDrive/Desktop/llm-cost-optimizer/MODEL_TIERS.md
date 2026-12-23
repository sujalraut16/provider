# Model quality tiers

The engine uses three tiers: `frontier`, `balanced`, and `compact`. A model placement is a task-quality judgment, not a claim that every prompt behaves identically.

| Model | Tier | Public evidence | Judgment note |
| --- | --- | --- | --- |
| GPT-5.2 | Frontier | https://platform.openai.com/docs/models | Flagship model; used for frontier tasks |
| GPT-5 mini | Balanced | https://platform.openai.com/docs/models | Mid-tier; suitable for many chat and extraction tasks |
| GPT-5 nano | Compact | https://platform.openai.com/docs/models | Smallest; best for bounded simple tasks |
| Claude Opus 4.5 | Frontier | https://docs.anthropic.com/en/docs/about-claude/models | Flagship model |
| Claude Sonnet 4.5 | Balanced | https://docs.anthropic.com/en/docs/about-claude/models | Mid-tier |
| Claude Haiku 4.5 | Compact | https://docs.anthropic.com/en/docs/about-claude/models | Smallest |
| Gemini 3 Pro | Frontier | https://ai.google.dev/gemini-api/docs/models | Flagship |
| Gemini 3 Flash | Balanced | https://ai.google.dev/gemini-api/docs/models | Mid-tier |
| Gemini 2.5 Flash-Lite | Compact | https://ai.google.dev/gemini-api/docs/models | Smallest |
| Mistral Large 3 | Frontier | https://docs.mistral.ai/getting-started/models/models_overview/ | Flagship |
| Magistral Medium | Balanced | https://docs.mistral.ai/getting-started/models/models_overview/ | Mid-tier |
| Ministral 3B | Compact | https://docs.mistral.ai/getting-started/models/models_overview/ | Smallest open-weight option |
| DeepSeek-V3.2 | Frontier | https://api-docs.deepseek.com/quick_start/pricing | Flagship |
| DeepSeek-V3.2-Speciale | Balanced | https://api-docs.deepseek.com/quick_start/pricing | Mid-tier |
| DeepSeek-R1 Distill 7B | Compact | https://api-docs.deepseek.com/quick_start/pricing | Smallest |
| Llama 4 Maverick | Frontier | https://console.groq.com/docs/models | Hosted flagship |
| Llama 4 Scout | Balanced | https://console.groq.com/docs/models | Hosted mid-tier |
| Llama 3.1 8B | Compact | https://console.groq.com/docs/models | Hosted smallest |

Public leaderboard evidence is also used as a general quality reference: https://artificialanalysis.ai/leaderboards/models. The final placement remains a judgment because task-specific benchmark scores are not identical to a user's workload.
