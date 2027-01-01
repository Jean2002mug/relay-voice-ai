// Keep long-running sessions and their encoded buffers bounded.
export const maxRecordingMs = 5 * 60_000;
const maxBytes = 16 * 1024 * 1024;
const formats = [
  "audio/webm;codecs=opus",
  "audio/mp4",
  "audio/ogg;codecs=opus",
];

export function releaseTracks(stream: MediaStream) {
  for (const track of stream.getTracks()) track.stop();
}

export function supportsRecording() {
  return Boolean(
    typeof navigator.mediaDevices?.getUserMedia === "function" &&
    typeof MediaRecorder === "function" &&
    typeof OfflineAudioContext === "function",
  );
}

export function downloadName(type: string, at = new Date()) {
  const extensions: Record<string, string> = {
    "audio/webm": "webm",
    "audio/mp4": "m4a",
    "audio/ogg": "ogg",
    "audio/wav": "wav",
    "audio/aac": "aac",
    "audio/mpeg": "mp3",
  };
  const extension = extensions[type.split(";")[0]?.trim().toLowerCase() ?? ""];
  const pad = (value: number) => String(value).padStart(2, "0");
  const date = [
    at.getFullYear(),
    pad(at.getMonth() + 1),
    pad(at.getDate()),
  ].join("-");
  const time = [at.getHours(), at.getMinutes(), at.getSeconds()]
    .map(pad)
    .join("-");
  const name = `relay-recording-${date}_${time}`;
  return extension ? `${name}.${extension}` : name;
}

export class CaptureError extends Error {}

// Owns the stream from entry through failure, cancellation or the final chunk.
export function capture(
  stream: MediaStream,
  signal: AbortSignal,
  onStopping: () => void,
) {
  let stop = () => {};
  const result = new Promise<Blob>((resolve, reject) => {
    let recorder: MediaRecorder | undefined;
    let deadline: ReturnType<typeof setTimeout>;
    let stopping = false;
    let released = false;
    let bytes = 0;
    const chunks: Blob[] = [];
    const tracks = stream.getAudioTracks();
    function release() {
      if (released) return;
      released = true;
      for (const track of tracks)
        track.removeEventListener("ended", disconnected);
      releaseTracks(stream);
    }
    function clean() {
      clearTimeout(deadline);
      signal.removeEventListener("abort", cancel);
      if (recorder) {
        recorder.ondataavailable = recorder.onstop = recorder.onerror = null;
        if (recorder.state !== "inactive") {
          try {
            recorder.stop();
          } catch {
            /* Tracks are released below. */
          }
        }
      }
      release();
      chunks.length = 0;
    }
    function fail(message: string) {
      clean();
      reject(new CaptureError(message));
    }
    function cancel() {
      clean();
      reject(new DOMException("Cancelled", "AbortError"));
    }
    function disconnected() {
      fail("Microphone disconnected. Reconnect it and try again.");
    }
    try {
      if (
        !tracks.length ||
        tracks.some((track) => track.readyState === "ended")
      ) {
        disconnected();
        return;
      }
      const mimeType = formats.find((type) =>
        MediaRecorder.isTypeSupported?.(type),
      );
      const encoder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined,
      );
      recorder = encoder;
      encoder.onerror = () =>
        fail("Recording failed. Check the microphone and try again.");
      encoder.ondataavailable = ({ data }) => {
        bytes += data.size;
        if (bytes > maxBytes)
          fail("Recording exceeded the memory limit. Try a shorter recording.");
        else if (data.size) chunks.push(data);
      };
      encoder.onstop = () => {
        if (!stopping) return disconnected();
        if (!bytes) return fail("No audio was captured. Try recording again.");
        const type =
          chunks.find((chunk) => chunk.type)?.type || encoder.mimeType;
        const blob = new Blob(chunks, { type });
        clean();
        resolve(blob);
      };
      stop = () => {
        if (stopping || released) return;
        stopping = true;
        onStopping();
        clearTimeout(deadline);
        deadline = setTimeout(
          () => fail("Recording could not finish. Try again."),
          10_000,
        );
        try {
          encoder.stop();
          release();
        } catch {
          fail("Recording could not finish. Try again.");
        }
      };
      signal.addEventListener("abort", cancel, { once: true });
      for (const track of tracks) track.addEventListener("ended", disconnected);
      encoder.start(1000);
      deadline = setTimeout(stop, maxRecordingMs);
    } catch {
      fail("Could not start the recorder. Check the microphone and try again.");
    }
  });
  return { stop, result };
}

export async function decodedDuration(blob: Blob) {
  // Verify actual samples before publishing a playable/downloadable object URL.
  const context = new OfflineAudioContext(1, 1, 16_000);
  const audio = await context.decodeAudioData(await blob.arrayBuffer());
  if (
    !audio.length ||
    !Number.isFinite(audio.duration) ||
    audio.duration <= 0
  ) {
    throw new Error("Empty audio");
  }
  return audio.duration;
}
