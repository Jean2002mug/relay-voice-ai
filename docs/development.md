# Development

## Setup

Use Node 24.x (at least 24.15) and npm 11. Run `npm ci` at the root to install the lockfile. Registry access is needed for the first install. All application assets are bundled locally. Development and tests require no external AI, database, telemetry, or cloud account.

`npm run dev` first builds contracts, then watches the contract package, the Node API, and the Vite app together. Node runs erasable TypeScript directly during development. The production API uses compiled JavaScript. Ctrl+C stops the watchers.

## Configuration

The API reads the optional root `.env` through Node's environment-file support. Vite reads the root file for its server-side proxy target. Shell variables take precedence. Restart the development processes after changing configuration.

| Setting        | Default                                       | Meaning                                                                       |
| -------------- | --------------------------------------------- | ----------------------------------------------------------------------------- |
| `PORT`         | `3001`                                        | API loopback port, integer from 1 to 65535                                    |
| `CORS_ORIGINS` | `http://127.0.0.1:5173,http://localhost:5173` | Comma-separated HTTP(S) origins. An empty value grants no cross-origin reads. |

Keep real configuration out of Git. Never put secrets in client code or `VITE_*` variables. CORS governs browser response access. The server binds to loopback and does not authenticate clients.

## Verification

Run the following from the root:

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run format:check
```

Use `npm run format` to apply formatting. Unit and integration tests cover invalid configuration, API response contracts, request IDs, log privacy, CORS, errors, UI control states, connection timeout, and recovery. The GitHub Actions workflow installs with `npm ci` and runs lint, type checks, tests, and build on pushes and pull requests. Keep paid Actions usage disabled for the zero-budget project.

Open the studio at **http://127.0.0.1:5173**. A successful check shows **API connected**. Use the adjacent refresh button to retry immediately. A failed request, a five-second timeout, or an invalid body shows **API offline**. The client checks again 30 seconds after each completed attempt. Local recording works in either connection state. The transcript starts empty. See the [microphone verification steps](../README.md#verify-with-a-physical-microphone).

## Local production preview

After `npm run build`, open two terminals at the root:

```sh
npm run start -w @relay/api
```

```sh
npm run preview -w @relay/web
```

Open **http://127.0.0.1:4173**. Vite preview forwards `/api` to the same loopback API. For a future deployment, the static files are in `apps/web/dist`; serve them with same-origin routing for `/api`. Keep the installed workspace packages available to the compiled API.

## Troubleshooting

- If a port is occupied, stop your own conflicting process or change `PORT` for the API and restart. The web dev server uses a strict port so the printed URL is predictable.
- Check the direct health endpoint and then the same path on the web port to distinguish backend startup from proxy connectivity.
- If config validation fails, compare the two root settings against the table above. Startup logs omit environment values.
- When running workspace commands individually after a fresh install, build `@relay/shared` first. Root commands handle this automatically.
