import { useEffect, useRef, useState } from "react";
import {
  capture,
  CaptureError,
  decodedDuration,
  releaseTracks,
  supportsRecording,
} from "./capture";

type Clip = { url: string; mimeType: string; duration: number };
export type RecordingState =
  | { phase: "idle" | "requesting-permission" | "stopping" }
  | { phase: "recording"; stream: MediaStream; startedAt: number }
  | { phase: "ready" | "playing" | "paused"; clip: Clip; message?: string }
  | { phase: "error"; message: string };

type Session = {
  controller: AbortController;
  stop?: () => void;
  player?: HTMLAudioElement;
  playPending?: boolean;
};

function permissionMessage(error: unknown) {
  const name = error instanceof DOMException ? error.name : "";
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return "Microphone access was denied. Allow access in your browser settings and try again.";
    case "NotFoundError":
      return "No microphone found. Connect a microphone and try again.";
    default:
      return "Microphone unavailable. Check the device and its system permissions, then try again.";
  }
}

export function useLocalRecording() {
  const [state, setState] = useState<RecordingState>({ phase: "idle" });
  const current = useRef<Session | null>(null);
  useEffect(() => () => current.current?.controller.abort(), []);

  function clear() {
    current.current?.controller.abort();
    current.current = null;
    setState({ phase: "idle" });
  }

  async function start() {
    // Acquire synchronously, including the interval before React renders a new button.
    if (current.current && !current.current.player) return;
    clear();
    if (!supportsRecording()) {
      setState({
        phase: "error",
        message:
          "Recording requires a supported browser on HTTPS or localhost.",
      });
      return;
    }
    const session: Session = { controller: new AbortController() };
    current.current = session;
    const signal = session.controller.signal;
    function fail(message: string) {
      if (signal.aborted) return;
      clear();
      setState({ phase: "error", message });
    }
    setState({ phase: "requesting-permission" });
    let deadline = setTimeout(
      () => fail("Microphone request timed out. Try again."),
      60_000,
    );
    signal.addEventListener("abort", () => clearTimeout(deadline), {
      once: true,
    });
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      fail(permissionMessage(error));
      return;
    }
    clearTimeout(deadline);
    // The browser permission prompt itself has no AbortSignal support.
    if (signal.aborted) {
      releaseTracks(stream);
      return;
    }

    try {
      const recording = capture(stream, signal, () =>
        setState({ phase: "stopping" }),
      );
      session.stop = recording.stop;
      setState({ phase: "recording", stream, startedAt: performance.now() });
      const blob = await recording.result;
      if (signal.aborted) return;
      deadline = setTimeout(
        () => fail("Checking the recording timed out. Try again."),
        15_000,
      );
      const duration = await decodedDuration(blob);
      if (signal.aborted) return;
      clearTimeout(deadline);
      delete session.stop;
      const audio = new Audio();
      const clip = {
        url: URL.createObjectURL(blob),
        mimeType: blob.type,
        duration,
      };
      session.player = audio;
      signal.addEventListener(
        "abort",
        () => {
          audio.onended =
            audio.onpause =
            audio.onerror =
            audio.onplaying =
              null;
          audio.pause();
          audio.removeAttribute("src");
          audio.load();
          URL.revokeObjectURL(clip.url);
        },
        { once: true },
      );
      audio.onplaying = () => {
        if (!audio.paused) setState({ phase: "playing", clip });
      };
      audio.onpause = () => {
        if (audio.paused && !audio.ended) setState({ phase: "paused", clip });
      };
      audio.onended = () => setState({ phase: "ready", clip });
      audio.onerror = () =>
        fail("This browser could not play the recording. Try recording again.");
      audio.src = clip.url;
      setState({ phase: "ready", clip });
    } catch (error) {
      fail(
        error instanceof CaptureError
          ? error.message
          : "The recording could not be read. Try recording again.",
      );
    }
  }

  async function play() {
    const session = current.current;
    if (
      !session?.player ||
      session.playPending ||
      (state.phase !== "ready" && state.phase !== "paused")
    )
      return;
    session.playPending = true;
    try {
      await session.player.play();
    } catch {
      if (!session.controller.signal.aborted) {
        setState({
          ...state,
          message: "Playback could not start. Press Play to retry.",
        });
      }
    } finally {
      session.playPending = false;
    }
  }

  return {
    state,
    start,
    stop: () => current.current?.stop?.(),
    clear,
    play,
    pause: () => current.current?.player?.pause(),
  };
}
