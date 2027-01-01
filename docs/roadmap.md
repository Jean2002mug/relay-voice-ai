# Roadmap

| Stage                         | Deliverable                                                                                                                 | Status             |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Engineering foundation        | Local studio, API health and failure states, shared contracts, tooling, tests, and CI                                       | Implemented        |
| Microphone input              | Explicit recording consent, permission/device errors, stop and release the microphone                                       | Planned next       |
| First local voice turn        | Local speech-to-text, provider-independent response generation, and text-to-speech                                          | Planned            |
| Responsive conversation       | Streaming, cancellation and barge-in, live transcripts, real latency measurements                                           | Planned            |
| Session tools                 | Opt-in conversation history, playback, audio downloads, retention and deletion controls                                     | Planned            |
| Reliability and accessibility | Provider availability feedback, fallback behavior, keyboard and assistive technology testing across the complete voice flow | Planned throughout |

Begin with a local microphone permission and lifecycle slice. Make starting and stopping capture testable with a local media fixture, before spending time on provider or transport decisions.

Evaluate future integrations with an offline development path. For an optional free-tier service, document quotas and enforce request limits, cancellation, and an explicit stop when allowance is exhausted. Require explicit approval before enabling anything that can incur cost.
