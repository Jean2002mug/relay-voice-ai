import { Blob as NodeBlob } from "node:buffer";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VoiceConsole } from "../src/VoiceConsole";
import { useLocalRecording } from "../src/audio/useLocalRecording";
import { maxRecordingMs } from "../src/audio/capture";

function microphone() {
  const track = Object.assign(new EventTarget(), {
    stop: vi.fn(),
    readyState: "live",
  });
  const other = { stop: vi.fn() };
  const stream = {
    getTracks: () => [track, other],
    getAudioTracks: () => [track],
  };
  return { track, other, stream };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

class Recorder {
  static isTypeSupported = vi.fn((type: string) => type === "audio/mp4");
  static instances: Recorder[] = [];
  options: MediaRecorderOptions | undefined;
  state = "inactive";
  mimeType = "audio/mp4";
  constructor(_stream: MediaStream, options?: MediaRecorderOptions) {
    this.options = options;
    Recorder.instances.push(this);
  }
  start = vi.fn(() => {
    this.state = "recording";
  });
  stop = vi.fn(() => {
    this.state = "inactive";
  });
  ondataavailable: ((data: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: (() => void) | null = null;
  finish(
    data = new Blob(["encoded audio"], { type: "audio/ogg;codecs=opus" }),
  ) {
    this.ondataavailable?.({ data });
    this.onstop?.();
  }
}

class Player {
  static instances: Player[] = [];
  src = "";
  paused = true;
  ended = false;
  onplaying: (() => void) | null = null;
  onpause: (() => void) | null = null;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor() {
    Player.instances.push(this);
  }
  play = vi.fn(async () => {
    this.paused = false;
    this.onplaying?.();
  });
  pause = vi.fn(() => {
    this.paused = true;
    this.onpause?.();
  });
  removeAttribute = vi.fn();
  load = vi.fn();
}

let mic: ReturnType<typeof microphone>;
const fetcher = vi.fn();
const getUserMedia = vi.fn();
const decodeAudioData = vi.fn();
const createObjectURL = vi.fn();
const revokeObjectURL = vi.fn();
beforeEach(() => {
  vi.resetAllMocks();
  Recorder.instances = [];
  Player.instances = [];
  mic = microphone();
  getUserMedia.mockResolvedValue(mic.stream);
  decodeAudioData.mockResolvedValue({ length: 32000, duration: 2 });
  createObjectURL.mockReturnValue("blob:clip");
  vi.stubGlobal(
    "navigator",
    Object.assign(Object.create(navigator), { mediaDevices: { getUserMedia } }),
  );
  vi.stubGlobal("Blob", NodeBlob);
  vi.stubGlobal("MediaRecorder", Recorder);
  vi.stubGlobal("Audio", Player);
  vi.stubGlobal(
    "OfflineAudioContext",
    class {
      decodeAudioData = decodeAudioData;
    },
  );
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL = createObjectURL;
      static revokeObjectURL = revokeObjectURL;
    },
  );
  vi.stubGlobal("fetch", fetcher);
});

afterEach(() => {
  cleanup();
  expect(fetcher).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const button = (name: string) => screen.getByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name));
function open() {
  return render(
    <StrictMode>
      <VoiceConsole />
    </StrictMode>,
  );
}
async function start() {
  click("Start recording");
  await screen.findByText("Recording");
  return Recorder.instances[0]!;
}
async function ready() {
  const recorder = await start();
  click("Stop recording");
  await act(async () => recorder.finish());
  await screen.findByText("Ready to play");
}

describe("local recording", () => {
  it("waits for consent, records, releases all tracks on Stop and validates before offering the actual format", async () => {
    open();
    expect(getUserMedia).not.toHaveBeenCalled();
    const recorder = await start();
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(recorder.options?.mimeType).toBe("audio/mp4");
    expect(recorder.start).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByText("Waveform paused for reduced motion"),
    ).toBeTruthy();
    click("Stop recording");
    expect(screen.getByText("Finishing recording")).toBeTruthy();
    expect(recorder.stop).toHaveBeenCalledTimes(1);
    expect(mic.track.stop).toHaveBeenCalledTimes(1);
    expect(mic.other.stop).toHaveBeenCalledTimes(1);
    expect(createObjectURL).not.toHaveBeenCalled();
    await act(async () => recorder.finish());
    expect(decodeAudioData).toHaveBeenCalledTimes(1);
    expect(createObjectURL.mock.calls[0]?.[0].type).toBe(
      "audio/ogg;codecs=opus",
    );
    const download = screen.getByRole("link", { name: "Download recording" });
    expect(download.getAttribute("href")).toBe("blob:clip");
    expect(download.getAttribute("download")).toMatch(/\.ogg$/);
  });

  it("accepts the browser's default encoding when no preferred type is advertised", async () => {
    Recorder.isTypeSupported.mockReturnValue(false);
    open();
    const recorder = await start();
    expect(recorder.options).toBeUndefined();
    click("Stop recording");
    await act(async () => recorder.finish(new Blob(["audio"])));
    expect(screen.getByRole("link").getAttribute("download")).toMatch(/\.m4a$/);
  });

  it("names each download of the same clip using its local download date and time", async () => {
    open();
    await ready();
    const link = screen.getByRole("link", { name: "Download recording" });
    link.addEventListener("click", (event) => event.preventDefault());
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2027, 0, 9, 23, 59, 58));
    fireEvent.click(link);
    expect(link.getAttribute("download")).toBe(
      "relay-recording-2027-01-09_23-59-58.ogg",
    );
    vi.setSystemTime(new Date(2027, 0, 10, 0, 1, 2));
    fireEvent.click(link);
    expect(link.getAttribute("download")).toBe(
      "relay-recording-2027-01-10_00-01-02.ogg",
    );
  });

  it("prevents duplicate starts within the same render and during capture", async () => {
    const { result } = renderHook(useLocalRecording);
    await act(async () => {
      void result.current.start();
      void result.current.start();
    });
    await act(async () => result.current.start());
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(Recorder.instances).toHaveLength(1);
  });

  it.each([
    ["NotAllowedError", /access was denied/],
    ["NotFoundError", /No microphone found/],
    ["NotReadableError", /Microphone unavailable/],
  ])("handles %s and allows retry", async (name, message) => {
    getUserMedia.mockRejectedValueOnce(
      new DOMException("private device details", name),
    );
    open();
    click("Start recording");
    expect((await screen.findByRole("alert")).textContent).toMatch(message);
    expect(screen.queryByText(/private device/)).toBeNull();
    await start();
  });

  it.each([
    "disconnect",
    "encoder error",
    "empty",
    "corrupt",
    "no samples",
    "unexpected stop",
  ])("rejects %s without exposing a clip", async (failure) => {
    open();
    const recorder = await start();
    await act(async () => {
      if (failure === "disconnect") mic.track.dispatchEvent(new Event("ended"));
      else if (failure === "encoder error") recorder.onerror?.();
      else if (failure === "unexpected stop") recorder.onstop?.();
      else {
        click("Stop recording");
        if (failure === "corrupt")
          decodeAudioData.mockRejectedValueOnce(new Error());
        if (failure === "no samples")
          decodeAudioData.mockResolvedValueOnce({ length: 0, duration: 0 });
        recorder.finish(failure === "empty" ? new Blob([]) : undefined);
      }
    });
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(mic.track.stop).toHaveBeenCalledTimes(1);
    expect(mic.other.stop).toHaveBeenCalledTimes(1);
  });

  it("plays, pauses, resumes, replays and deletes during playback", async () => {
    open();
    await ready();
    const player = Player.instances[0]!;
    await act(async () => click("Play recording"));
    click("Pause playback");
    expect(screen.getByText("Paused")).toBeTruthy();
    await act(async () => click("Play recording"));
    act(() => player.onended?.());
    expect(screen.getByText("Ready to play")).toBeTruthy();
    await act(async () => click("Play recording"));
    click("Delete recording");
    expect(screen.getByText("Standby")).toBeTruthy();
    expect(player.pause).toHaveBeenCalled();
    expect(player.removeAttribute).toHaveBeenCalledWith("src");
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith("blob:clip");
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("retains a clip on rejected play and revokes it when recording again", async () => {
    open();
    await ready();
    Player.instances[0]!.play.mockRejectedValueOnce(
      new DOMException("Blocked"),
    );
    await act(async () => click("Play recording"));
    expect(screen.getByRole("alert").textContent).toMatch(
      /Press Play to retry/,
    );
    await act(async () => click("Record again"));
    expect(revokeObjectURL).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Recording")).toBeTruthy();
    expect(getUserMedia).toHaveBeenCalledTimes(2);
  });

  it.each(["cancel", "unmount"])(
    "releases a late permission grant after %s",
    async (action) => {
      const pending = deferred<ReturnType<typeof microphone>["stream"]>();
      getUserMedia.mockReturnValueOnce(pending.promise);
      const view = open();
      click("Start recording");
      if (action === "cancel") {
        click("Cancel request");
        await start();
      } else view.unmount();
      const late = microphone();
      await act(async () => pending.resolve(late.stream));
      expect(late.track.stop).toHaveBeenCalledTimes(1);
      expect(late.other.stop).toHaveBeenCalledTimes(1);
      expect(Recorder.instances).toHaveLength(action === "cancel" ? 1 : 0);
      expect(mic.track.stop).not.toHaveBeenCalled();
    },
  );

  it.each(["recording", "stopping", "validating", "ready"])(
    "cleans up on unmount while %s",
    async (phase) => {
      const view = open();
      const pending = deferred<{ length: number; duration: number }>();
      const recorder = await start();
      if (phase !== "recording") click("Stop recording");
      if (phase === "validating")
        decodeAudioData.mockReturnValueOnce(pending.promise);
      if (phase === "validating" || phase === "ready")
        await act(async () => recorder.finish());
      view.unmount();
      await act(async () => pending.resolve({ length: 1, duration: 1 }));
      expect(mic.track.stop).toHaveBeenCalledTimes(1);
      expect(recorder.stop).toHaveBeenCalledTimes(1);
      expect(recorder.ondataavailable).toBeNull();
      expect(createObjectURL).toHaveBeenCalledTimes(phase === "ready" ? 1 : 0);
      expect(revokeObjectURL).toHaveBeenCalledTimes(phase === "ready" ? 1 : 0);
    },
  );

  it("shows elapsed time, stops at the time limit and bounds finalization", async () => {
    open();
    vi.useFakeTimers();
    await act(async () => click("Start recording"));
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(screen.getByRole("timer").textContent).toBe("0:02");
    await act(() => vi.advanceTimersByTimeAsync(maxRecordingMs - 2000));
    expect(screen.getByText("Finishing recording")).toBeTruthy();
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(screen.getByRole("alert").textContent).toMatch(/could not finish/);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("drops over-limit chunks and releases the microphone", async () => {
    open();
    const recorder = await start();
    const data = Object.defineProperty(new Blob(), "size", {
      value: 16 * 1024 * 1024 + 1,
    });
    await act(async () => recorder.ondataavailable?.({ data }));
    expect(screen.getByRole("alert").textContent).toMatch(/memory limit/);
    expect(mic.track.stop).toHaveBeenCalledTimes(1);
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it("cancels waveform frames, closes contexts and keeps recording across motion preference changes", async () => {
    const motion = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal("matchMedia", () => motion);
    const close = vi.fn(async () => {});
    const source = { connect: vi.fn(), disconnect: vi.fn() };
    const analyser = { disconnect: vi.fn(), getByteTimeDomainData: vi.fn() };
    vi.stubGlobal(
      "AudioContext",
      class {
        close = close;
        createMediaStreamSource = () => source;
        createAnalyser = () => analyser;
        resume = async () => {};
      },
    );
    const schedule = vi.fn((_draw: FrameRequestCallback) => 7);
    const cancel = vi.fn();
    vi.stubGlobal("requestAnimationFrame", schedule);
    vi.stubGlobal("cancelAnimationFrame", cancel);
    const view = open();
    const canvas = view.container.querySelector("canvas")!;
    const brush = {
      canvas,
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
    };
    Object.defineProperty(canvas, "getContext", { value: () => brush });
    await act(async () => click("Start recording"));
    const [draw] = schedule.mock.calls[0]!;
    draw(0);
    expect(analyser.getByteTimeDomainData).toHaveBeenCalledTimes(1);
    expect(brush.stroke).toHaveBeenCalledTimes(1);
    act(() => {
      motion.matches = true;
      motion.dispatchEvent(new Event("change"));
    });
    expect(screen.getByText("Waveform paused for reduced motion")).toBeTruthy();
    expect(cancel).toHaveBeenCalledWith(7);
    expect(close).toHaveBeenCalledTimes(1);
    expect(mic.track.stop).not.toHaveBeenCalled();
    await act(async () => {
      motion.matches = false;
      motion.dispatchEvent(new Event("change"));
    });
    view.unmount();
    expect(close).toHaveBeenCalledTimes(2);
    expect(source.disconnect).toHaveBeenCalledTimes(2);
    expect(analyser.disconnect).toHaveBeenCalledTimes(2);
  });

  it.each(["MediaRecorder", "OfflineAudioContext", "mediaDevices"])(
    "explains unsupported %s before requesting permission",
    (feature) => {
      if (feature === "mediaDevices") vi.stubGlobal("navigator", {});
      else vi.stubGlobal(feature, undefined);
      open();
      click("Start recording");
      expect(screen.getByRole("alert").textContent).toMatch(
        /supported browser/,
      );
      expect(getUserMedia).not.toHaveBeenCalled();
    },
  );
});
