import { useEffect, useState } from "react";
import {
  AudioLines,
  Captions,
  GitBranch,
  Headphones,
  Keyboard,
  LayoutDashboard,
  LockKeyhole,
  MessageSquareText,
  MessagesSquare,
  MicOff,
  Monitor,
  RefreshCw,
  SendHorizontal,
} from "lucide-react";
import { useConnection } from "./useConnection";
import styles from "./App.module.css";

const statusText = {
  checking: "Checking API",
  online: "API connected",
  offline: "API offline",
};

function Header() {
  const { state, refresh } = useConnection();
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const changed = () => setHash(window.location.hash);
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <a href="#studio" className={styles.brand}>
          <span className={styles.brandMark}>
            <AudioLines />
          </span>
          Relay Voice <span className={styles.ai}>AI</span>
        </a>
        <nav aria-label="Workspace navigation" className={styles.nav}>
          <a
            href="#studio"
            aria-current={hash !== "#transcript" ? "location" : undefined}
          >
            <LayoutDashboard /> Studio
          </a>
          <a
            href="#transcript"
            aria-current={hash === "#transcript" ? "location" : undefined}
          >
            <Captions /> Transcript
          </a>
        </nav>
        <div className={styles.connection}>
          <span role="status" className={styles.status} data-state={state}>
            <i />
            {statusText[state]}
          </span>
          <button
            type="button"
            aria-label="Recheck API connection"
            title="Recheck API connection"
            onClick={refresh}
            disabled={state === "checking"}
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>
    </header>
  );
}

function VoiceConsole() {
  return (
    <section aria-labelledby="voice-title" className={styles.card}>
      <div className={styles.cardHead}>
        <div className={styles.headLabel}>
          <AudioLines />
          <h2 id="voice-title">Voice console</h2>
        </div>
        <span className={styles.pill}>
          <i /> Standby
        </span>
      </div>
      <div className={styles.monitor} aria-hidden="true">
        <span className={styles.monitorLabel}>
          <span /> VOICE CHANNEL
        </span>
        <span className={styles.waveform} />
      </div>
      <div className={styles.micRow}>
        <div>
          <h3>Microphone</h3>
          <p>Voice input is unavailable in this release.</p>
        </div>
        <button disabled className={styles.micButton}>
          <MicOff size={16} /> Start session
        </button>
      </div>
    </section>
  );
}

function Composer() {
  return (
    <section aria-labelledby="message-title" className={styles.card}>
      <div className={styles.cardHead}>
        <div className={styles.headLabel}>
          <Keyboard />
          <h2 id="message-title">Text input</h2>
        </div>
        <span className={styles.disabledLabel}>
          <LockKeyhole size={12} /> Disabled
        </span>
      </div>
      <div className={styles.compose}>
        <textarea
          rows={2}
          aria-labelledby="message-title"
          disabled
          placeholder="Messaging is unavailable in this release."
        />
        <button disabled aria-label="Send message">
          <SendHorizontal size={17} />
        </button>
      </div>
    </section>
  );
}

function Transcript() {
  return (
    <section
      id="transcript"
      tabIndex={-1}
      aria-labelledby="transcript-title"
      className={styles.transcript}
    >
      <div className={styles.cardHead}>
        <div className={styles.headLabel}>
          <MessageSquareText />
          <h2 id="transcript-title">Transcript</h2>
        </div>
        <span className={styles.count}>0 entries</span>
      </div>
      <div className={styles.empty}>
        <div className={styles.emptyIcon}>
          <MessagesSquare size={31} strokeWidth={1.45} />
        </div>
        <h3>No transcript yet</h3>
        <p>
          Conversation turns will appear here when voice sessions are available.
        </p>
      </div>
      <div className={styles.transcriptFoot}>
        <span className={styles.smallDot} />
        Session inactive
      </div>
    </section>
  );
}

export function App() {
  return (
    <>
      <a className={styles.skip} href="#studio">
        Skip to workspace
      </a>
      <Header />
      <main id="studio" tabIndex={-1} className={styles.main}>
        <div className={styles.titleRow}>
          <div>
            <h1>Conversation studio</h1>
            <p>Your workspace for voice input, messages, and transcripts.</p>
          </div>
          <span className={styles.local}>
            <Monitor size={15} /> Local environment
          </span>
        </div>
        <div className={styles.workspace}>
          <div className={styles.left}>
            <VoiceConsole />
            <Composer />
          </div>
          <Transcript />
        </div>
        <footer className={styles.footer}>
          <span>
            <Headphones size={14} /> Relay Voice AI
          </span>
          <span>
            <GitBranch size={13} /> Open source
          </span>
        </footer>
      </main>
    </>
  );
}
