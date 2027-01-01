# Architecture

The application has two local processes and one shared package. A browser needs a UI build and a network boundary. A single backend keeps request tracing, shutdown, and future conversation state in one place.

```mermaid
flowchart LR
  B[Browser • React studio] -->|GET /api/health| V[Vite dev or preview proxy]
  M[Microphone] -->|user grants access| B
  B -->|local MediaRecorder chunks| R[Temporary clip in tab]
  R -->|validated playback or explicit download| B
  V -->|HTTP on loopback| A[Express modular monolith]
  C[Shared contracts • Zod and TypeScript] -.->|validate response| B
  C -.->|type response| A
  E[Root environment] -->|validated settings| A
  A -->|allowlisted JSON events| L[Standard output]
```

## Workspace boundaries

| Workspace         | Responsibility                                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------------------------- |
| `apps/web`        | React presentation, browser-local recording and playback, health polling, response validation, and recovery |
| `apps/api`        | Express application factory, HTTP middleware, configuration validation, and Node server lifecycle           |
| `packages/shared` | Small, browser-safe health and error contracts, built to ESM and declaration files                          |

The API creates an opaque request ID for every request. Clients receive it in `X-Request-Id` and in the body of an error. Logs contain bounded metadata drawn from a fixed set of events. The web client checks both HTTP status and response shape before marking the API connected. That badge describes HTTP reachability only.

## Browser audio lifecycle

`VoiceConsole` delegates microphone consent, cancellation, validation, and playback to `useLocalRecording`. Each attempt owns an abort controller. Late permission grants release their tracks and late completions cannot replace a newer clip. The capture module owns recorder events, limits and track release. The waveform component reads time-domain samples from a separate analyser without routing the microphone to the speakers.

The normal flow is idle → requesting permission → recording → stopping → ready. Playback moves between ready, playing, and paused. Cancellation and deletion return to idle. Capture failures enter a recoverable error state. Stopping waits for final chunks and an in-browser sample decode before creating a playable object URL. Deletion, replacement, and unmount detach the player and revoke its URL. Audio stays within the browser boundary throughout this lifecycle.

## Growth path

Keep the first conversation use case in a backend feature module. At the first provider integration, place SDK calls behind a narrow capability boundary that can accept cancellation. Keep provider-specific response formats in that adapter. Pass transport-independent values to the use case and map outputs to validated public contracts.

The server entry point owns a Node HTTP server so a future streaming transport can attach there. Establish buffering limits, cancellation semantics, and audio format contracts alongside the first actual stream. Add a database only when a defined history or persistence feature needs it. The foundation has no conversation storage, background queues, or provider dependencies.
