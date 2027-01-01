# Relay Voice AI

An open-source, local-first workspace for natural voice conversations with AI. This foundation runs a React studio and a small Express API on your machine. No account, provider key, or billing setup is required.

## Run locally

Install Node.js 24.15 or newer within the 24.x line and npm 11. From the repository root, run:

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:5173**. The connection badge checks **GET /api/health** through Vite's proxy. The API also listens directly at **http://127.0.0.1:3001/api/health**. Press Ctrl+C to stop development. Defaults work without a configuration file. For overrides, copy `.env.example` to `.env` at the root and restart.

## Available today

- Responsive dark conversation studio with keyboard navigation, honest disabled controls, and an empty transcript.
- Contract-validated API health, bounded connection checks, automatic rechecks, and manual retry.
- Validated API configuration, origin allowlist, server-generated request IDs, JSON logs, error handling, and graceful shutdown.
- npm workspaces, shared contracts, automated tests, and CI.

## Planned

Speech recognition, AI responses, speech synthesis, streaming, interruption, live transcripts, session history, audio export, and voice latency measurements are roadmap work. The current studio does not capture audio or send messages.

## Commands

| Root command           | Purpose                                       |
| ---------------------- | --------------------------------------------- |
| `npm run dev`          | Watch contracts, API, and web together        |
| `npm run build`        | Compile contracts and API, bundle the web app |
| `npm test`             | Run API and UI suites once                    |
| `npm run lint`         | Check source with ESLint                      |
| `npm run typecheck`    | Check all workspaces with strict TypeScript   |
| `npm run format`       | Apply Prettier                                |
| `npm run format:check` | Check formatting without writing              |

## Project guide

- [Architecture and data flow](docs/architecture.md)
- [Development, configuration, and production preview](docs/development.md)
- [Release roadmap](docs/roadmap.md)
- [Contributor engineering guide](AGENTS.md)

Released under the [MIT license](LICENSE).
