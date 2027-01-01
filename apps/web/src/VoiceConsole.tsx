import { useEffect, useState } from "react";
import {
  AudioLines,
  Download,
  Mic,
  Pause,
  Play,
  Square,
  Trash2,
  X,
} from "lucide-react";
import {
  useLocalRecording,
  type RecordingState,
} from "./audio/useLocalRecording";
import { Waveform } from "./audio/Waveform";
import { downloadName } from "./audio/capture";
import styles from "./App.module.css";

const labels = {
  idle: "Standby",
  "requesting-permission": "Awaiting permission",
  recording: "Recording",
  stopping: "Finishing recording",
  ready: "Ready to play",
  playing: "Playing",
  paused: "Paused",
  error: "Unavailable",
};

function duration(seconds: number) {
  return (
    Math.floor(seconds / 60) +
    ":" +
    String(Math.floor(seconds % 60)).padStart(2, "0")
  );
}

function Elapsed({ startedAt }: { startedAt: number }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(
      () => setSeconds((performance.now() - startedAt) / 1000),
      1000,
    );
    return () => clearInterval(timer);
  }, [startedAt]);
  return (
    <span role="timer" aria-label="Elapsed recording time">
      {duration(seconds)}
    </span>
  );
}

function details(state: RecordingState) {
  if ("message" in state && state.message) return state.message;
  if ("clip" in state)
    return (
      duration(state.clip.duration) + " · Record again to replace this clip."
    );
  switch (state.phase) {
    case "requesting-permission":
      return "Allow microphone access in your browser.";
    case "recording":
      return (
        <>
          Elapsed <Elapsed startedAt={state.startedAt} />
        </>
      );
    case "stopping":
      return "Checking recorded audio…";
    default:
      return "Record up to 5 minutes in this tab.";
  }
}

function DownloadRecording({
  url,
  mimeType,
}: {
  url: string;
  mimeType: string;
}) {
  function updateName(event: React.MouseEvent<HTMLAnchorElement>) {
    event.currentTarget.download = downloadName(mimeType);
  }
  return (
    <a
      href={url}
      download={downloadName(mimeType)}
      onClick={updateName}
      onContextMenu={updateName}
    >
      <Download /> Download recording
    </a>
  );
}

export function VoiceConsole() {
  const { state, start, stop, clear, play, pause } = useLocalRecording();
  const { phase } = state;
  return (
    <section aria-labelledby="voice-title" className={styles.card}>
      <div className={styles.cardHead}>
        <div className={styles.headLabel}>
          <AudioLines />
          <h2 id="voice-title">Voice console</h2>
        </div>
        <span className={styles.pill} data-state={phase} aria-live="polite">
          <i /> {labels[phase]}
        </span>
      </div>
      <Waveform stream={phase === "recording" ? state.stream : null} />
      <div className={styles.micRow}>
        <div>
          <h3>Microphone</h3>
          <p
            role={
              phase === "error" || ("message" in state && state.message)
                ? "alert"
                : undefined
            }
          >
            {details(state)}
          </p>
        </div>
        <div className={styles.controls}>
          {phase === "requesting-permission" ? (
            <button type="button" onClick={clear}>
              <X /> Cancel request
            </button>
          ) : phase === "recording" || phase === "stopping" ? (
            <button
              type="button"
              onClick={stop}
              disabled={phase === "stopping"}
            >
              <Square /> Stop recording
            </button>
          ) : (
            <>
              {"clip" in state && (
                <>
                  {phase === "playing" ? (
                    <button type="button" onClick={pause}>
                      <Pause /> Pause playback
                    </button>
                  ) : (
                    <button type="button" onClick={play}>
                      <Play /> Play recording
                    </button>
                  )}
                  <DownloadRecording
                    url={state.clip.url}
                    mimeType={state.clip.mimeType}
                  />
                  <button type="button" onClick={clear}>
                    <Trash2 /> Delete recording
                  </button>
                </>
              )}
              <button type="button" onClick={start}>
                <Mic /> {"clip" in state ? "Record again" : "Start recording"}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
