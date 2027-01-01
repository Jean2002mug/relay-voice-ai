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

- Browser-local microphone recording with a live waveform, elapsed time, playback, download, and deletion.
- Responsive dark conversation studio with keyboard navigation and an empty transcript.
- Contract-validated API health, bounded connection checks, automatic rechecks, and manual retry.
- Validated API configuration, origin allowlist, server-generated request IDs, JSON logs, error handling, and graceful shutdown.
- npm workspaces, shared contracts, automated tests, and CI.

## Planned

Speech recognition, AI responses, speech synthesis, streaming, interruption, live transcripts, session history, and voice latency measurements are roadmap work.

## Local recording

Choose **Start recording** and allow microphone access. **Cancel request** returns the console to standby while permission is pending. The browser may keep its permission dialog open. If permission arrives after cancellation, the studio releases the device immediately.

During recording, the console shows elapsed time and draws samples from the microphone. Reduced motion pauses the waveform while the timer and recorder continue. **Stop recording** releases the microphone and checks that the encoded clip decodes to audio samples. The console then offers **Play recording**, **Pause playback**, **Download recording**, **Delete recording**, and **Record again**. Recording again discards the previous clip when you press the button.

The tab keeps one clip in memory. Reloading or closing it clears the clip. The app never uploads, stores persistently, or logs audio. **Download recording** saves a copy with the local date and time of the download, for example `relay-recording-2027-01-09_14-05-32.webm`. Deleting the tab's clip leaves that downloaded file under your control. The API connection badge only reports backend health. Recording also works when the badge reads **API offline**.

Use a secure context such as HTTPS or the loopback address above. The browser needs microphone access, MediaRecorder, and Web Audio decoding. Site permissions, operating system privacy settings, a busy device, or a disconnected microphone can prevent capture. The browser selects a supported encoding, so the file format and playback compatibility vary. Downloads keep the recorded bytes. Recording stops automatically after five minutes, and exceeding 16 MiB of encoded data discards the capture with an error.

If playback in a cloud preview stops with a connection warning, download the same file completely and play it past that point in a local player. In Windows File Explorer, you can also right-click the OneDrive file, choose **Always keep on this device**, and wait for the solid green check before opening it. If the local copy also stops, note the file extension, player, exact error, and playback time. [Microsoft's OneDrive offline file guide](https://support.microsoft.com/en-us/sharepoint/sync/work-with-synced-files-in-file-explorer)

### Verify with a physical microphone

1. Open the studio and check that the page asks for access only after **Start recording**. In a fresh permission prompt, try **Cancel request**, then allow access and check that recording stays idle.
2. Start again, speak for a few seconds, and watch the timer and waveform. With reduced motion enabled, confirm the timer continues. Stop and check that the browser releases its active microphone indicator.
3. Play, pause, resume, and listen for your words. Download the clip and open it in a player that supports the browser's format. Record again, then delete the replacement and check that the playback and download controls disappear.
4. Deny site permission and retry. Restore permission in site settings and try again. If using a removable input, disconnect it during capture and check the recovery message. Some systems substitute another input, so also check the selected device in system settings.
5. To exercise backend independence, stop the development processes, run `npm run dev -w @relay/web` after the initial shared build, and repeat the recording flow with the API offline. The Network panel should show that recording and playback send no audio requests to the server.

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
