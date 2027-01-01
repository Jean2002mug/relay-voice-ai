# Architecture

The application has two local processes and one shared package. A browser needs a UI build and a network boundary. A single backend keeps request tracing, shutdown, and future conversation state in one place.

```mermaid
flowchart LR
  B[Browser • React studio] -->|GET /api/health| V[Vite dev or preview proxy]
  V -->|HTTP on loopback| A[Express modular monolith]
  C[Shared contracts • Zod and TypeScript] -.->|validate response| B
  C -.->|type response| A
  E[Root environment] -->|validated settings| A
  A -->|allowlisted JSON events| L[Standard output]
```

## Workspace boundaries

| Workspace         | Responsibility                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| `apps/web`        | React presentation, CSS Modules, health polling, response validation, and recovery                |
| `apps/api`        | Express application factory, HTTP middleware, configuration validation, and Node server lifecycle |
| `packages/shared` | Small, browser-safe health and error contracts, built to ESM and declaration files                |

The API creates an opaque request ID for every request. Clients receive it in `X-Request-Id` and in the body of an error. Logs contain bounded metadata drawn from a fixed set of events. The web client checks both HTTP status and response shape before marking the API connected. That badge describes HTTP reachability only.

## Growth path

Keep the first conversation use case in a backend feature module. At the first provider integration, place SDK calls behind a narrow capability boundary that can accept cancellation. Keep provider-specific response formats in that adapter. Pass transport-independent values to the use case and map outputs to validated public contracts.

The server entry point owns a Node HTTP server so a future streaming transport can attach there. Establish buffering limits, cancellation semantics, and audio format contracts alongside the first actual stream. Add a database only when a defined history or persistence feature needs it. The foundation has no conversation storage, background queues, or provider dependencies.
