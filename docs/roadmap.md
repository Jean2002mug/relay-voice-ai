# Roadmap

| Stage                         | Deliverable                                                                                                                 | Status             |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Engineering foundation        | Local studio, API health and failure states, shared contracts, tooling, tests, and CI                                       | Implemented        |
| Local recording and playback  | Explicit microphone consent, live waveform, elapsed time, validated in-memory clip, playback, download, and deletion        | Implemented        |
| First local voice turn        | Local speech-to-text, provider-independent response generation, and text-to-speech                                          | Planned next       |
| Responsive conversation       | Streaming, cancellation and barge-in, live transcripts, real latency measurements                                           | Planned            |
| Session tools                 | Opt-in conversation history and retention and deletion controls for saved sessions                                          | Planned            |
| Reliability and accessibility | Provider availability feedback, fallback behavior, keyboard and assistive technology testing across the complete voice flow | Planned throughout |

Phase 2 runs entirely in the browser, including while the API is offline. The studio validates a single temporary recording before offering playback or download. Permission cancellation, device failures, and resource cleanup are covered by UI tests. See the [local recording guide and physical microphone checks](../README.md#local-recording).

Evaluate future integrations with an offline development path. For an optional free-tier service, document quotas and enforce request limits, cancellation, and an explicit stop when allowance is exhausted. Require explicit approval before enabling anything that can incur cost.
