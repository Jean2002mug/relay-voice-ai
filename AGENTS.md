# Relay Voice AI engineering guide

Build a local-first, open-source workspace for natural, responsive conversations with AI. Prioritize low interaction latency, accessible controls, reliability, replaceable providers, privacy, and maintainability. Verify current capabilities against the roadmap before changing scope.

## Working in this repository

- Inspect relevant source, documentation, and `git status` before editing. Preserve existing user work, including untracked files. Integrate changes narrowly. Ask before overwriting conflicting work.
- Keep development, tests, and the default runtime usable locally for $0. Never introduce paid dependencies, services, paid calls, billing activation, or card requirements without explicit authorization. Evaluate licenses, maintenance, compatibility, cost, and built-in alternatives before adding dependencies. Commit the npm lockfile with dependency changes when a commit is requested.
- Use npm workspaces. Keep the API a modular monolith. Keep web presentation in `apps/web`, HTTP and process lifecycle in `apps/api`, and transport contracts in `packages/shared`. Consult [the architecture](docs/architecture.md) before moving responsibilities.
- Keep business logic independent of Express, React, provider SDKs, and transport details. Introduce an adapter at the first concrete provider integration. Apply SOLID where it clarifies a real boundary, DRY for established duplication, KISS for implementation choices, and YAGNI for speculative services and interfaces.
- Use strict TypeScript, ESM, descriptive names, and small cohesive modules. Narrow unknown data through runtime validation. Use shared Zod schemas at trust boundaries and infer contract types. Type assertions do not validate network or environment input.
- Validate configuration before listening. Validate future payload sizes, formats, and limits before processing. Keep secrets server-side in environment variables. Document placeholder values in `.env.example`. Treat all client configuration, including Vite-prefixed values, as public.
- Log allowlisted structured fields and server-generated request identifiers. Exclude transcripts, audio, credentials, request bodies, headers, raw URLs, environment values, and unsanitized exceptions. Centralize API error responses and return a safe message, stable code, and request ID. Give the UI explicit unavailable and recovery states.
- Keep the UI keyboard-accessible and responsive. Use semantic controls, visible focus, text status indicators, and native disabled states. Never imitate a working provider, a measurement, or a recording.
- Keep request handlers nonblocking. Bound waits, polling, shutdown, and future buffers. Cancel abandoned work and clean up resources. Measure end-to-end latency with real timings when a voice path exists.
- Write deterministic tests for changed behavior, including failure, cancellation, validation, and privacy boundaries where relevant. Use Vitest, React Testing Library, and Supertest. Keep automated tests offline with respect to external AI services.
- Update the README for command or setup changes, architecture notes for boundary changes, and the roadmap when capabilities ship. Keep diagrams, configuration examples, and actual behavior consistent.

## Definition of done

The scoped behavior works through its normal entry point, meaningful failures are covered, and relevant documentation is current. Run lint, strict type checking, tests, formatting checks, and the production build from the root. Exercise changed user-facing paths locally, review the diff for secrets and unrelated changes, and report verification gaps. Respect the user's instructions about commits and pushes.
