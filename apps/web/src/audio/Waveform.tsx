import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import styles from "../App.module.css";

const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(changed: () => void) {
  const query = window.matchMedia?.(motionQuery);
  query?.addEventListener("change", changed);
  return () => query?.removeEventListener("change", changed);
}

function prefersReducedMotion() {
  return window.matchMedia?.(motionQuery).matches ?? false;
}

export function Waveform({ stream }: { stream: MediaStream | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeToMotion,
    prefersReducedMotion,
  );
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const element = canvas.current;
    if (!element || !stream || reducedMotion) return;
    let context: AudioContext | undefined;
    let source: MediaStreamAudioSourceNode | undefined;
    let analyser: AnalyserNode | undefined;
    let brush: CanvasRenderingContext2D | null = null;
    let frame = 0;
    let active = true;

    function dispose() {
      if (!active) return;
      active = false;
      cancelAnimationFrame(frame);
      source?.disconnect();
      analyser?.disconnect();
      if (context && context.state !== "closed")
        void context.close().catch(() => {});
      if (brush) brush.clearRect(0, 0, brush.canvas.width, brush.canvas.height);
    }

    function failed() {
      if (active) {
        dispose();
        setUnavailable(true);
      }
    }

    setUnavailable(false);
    try {
      const drawing = element.getContext("2d");
      if (!drawing) throw new Error("Canvas unavailable");
      brush = drawing;
      context = new AudioContext();
      source = context.createMediaStreamSource(stream);
      const input = context.createAnalyser();
      analyser = input;
      input.fftSize = 1024;
      source.connect(input);
      const samples = new Uint8Array(input.fftSize);
      const { width, height } = element;
      const color = getComputedStyle(element).color;
      let lastDraw = -Infinity;
      const draw = (now: number) => {
        if (now - lastDraw >= 1000 / 30) {
          lastDraw = now;
          input.getByteTimeDomainData(samples);
          drawing.clearRect(0, 0, width, height);
          drawing.strokeStyle = color;
          drawing.lineWidth = 2;
          drawing.beginPath();
          samples.forEach((value, index) => {
            const x = (index * width) / (samples.length - 1);
            const y = (value * height) / 256;
            if (index === 0) drawing.moveTo(x, y);
            else drawing.lineTo(x, y);
          });
          drawing.stroke();
        }
        frame = requestAnimationFrame(draw);
      };
      void context.resume().then(() => {
        if (active) frame = requestAnimationFrame(draw);
      }, failed);
    } catch {
      failed();
    }
    return dispose;
  }, [stream, reducedMotion]);

  const note = reducedMotion
    ? "Waveform paused for reduced motion"
    : unavailable
      ? "Waveform unavailable"
      : "";

  return (
    <div className={styles.monitor}>
      <span className={styles.monitorLabel}>
        <span /> VOICE CHANNEL
      </span>
      <canvas
        ref={canvas}
        width={1024}
        height={200}
        className={styles.waveform}
        aria-hidden="true"
      />
      {stream && note && <small className={styles.waveNote}>{note}</small>}
    </div>
  );
}
