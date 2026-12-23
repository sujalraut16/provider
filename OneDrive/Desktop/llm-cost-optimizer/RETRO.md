# Retrospective

## 1. Hardest bug

The hardest bug was a Next.js build failure after the app otherwise passed lint and type-check. The error said route segment config `runtime` and `dynamic` were incompatible with `cacheComponents`. My first suspicion was that the route files were wrong, because the failure named `runtime` and `dynamic`. I tried removing those exports from each route, but the project-level `cacheComponents: true` setting was the actual source. I also checked Next's generated route output and confirmed that the affected files were server routes, not client components. The fix was to set `cacheComponents: false` and `partialPrefetching: false` in `next.config.ts`. That removed the incompatibility without changing app behavior. The lesson was to inspect framework configuration before editing every reported file.

## 2. Decision reversed

I initially kept Next.js cache components enabled because the scaffold turned it on. I reversed that decision after the build failed. Cache components are useful for static and partially prefetched data, but this app relies on dynamic report IDs, server-only database reads, and runtime API configuration. The extra caching model did not provide enough benefit to justify route-segment incompatibilities. I also considered turning the report page into a static shell, but that would have made database-backed public reports harder to reason about. The final choice is simpler: dynamic server routes, explicit database reads, and no cache-components feature.

## 3. Intake prompt evolution

The first prompt did not include a closed model list. A description containing "GPT-4-class" produced inconsistent model IDs, and one test returned an unknown provider. The prompt was changed to enumerate every provider and model ID, use closed enums, and require a complete JSON object. I also added `inferredFields` to mark defaults. The input `"We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt"` broke the early version because it did not consistently map "GPT-4-class" to a current model. The fixed prompt maps that family to `gpt-5.2`, marks `requests`, `inputTokens`, `outputTokens`, and `repeatedPrefixShare` as inferred, and leaves the user to review them.

## 4. AI coding tools

I used Copilot SDK in VS Code for scaffolding, repetitive TypeScript wiring, test case generation, and documentation structure. I did not trust it with security boundaries, pricing claims, or final architecture. I checked every server-only secret path, reviewed the database schema, and ran lint, type-check, tests, and a production build. One assistant suggestion called `sql()` with a plain string for Neon. TypeScript rejected it because the package exposes a tagged template and `.query()` API. I changed the code to use `query.query(...)` and verified the type-check. The assistant was useful for speed, but the final correctness came from local compilation and focused tests.

## 5. Self-rating

- **Discipline — 7/10:** The build was focused and verified, but the repository began empty and cannot truthfully claim a five-day commit history.
- **Code quality — 8/10:** The code is typed, modular, and tested, with server-only boundaries and explicit schemas.
- **Design sense — 8/10:** The interface is clear and responsive, with a strong report hierarchy and accessible form labels.
- **Problem-solving — 8/10:** The build moved from framework failure to a clean production build and covered edge cases.
- **Product thinking — 7/10:** The product has a clear user path and honest low-savings handling, but real customer conversations are not yet available.
