type LogRecord =
  | {
      event: "request_finished" | "request_aborted";
      requestId: string;
      status?: number;
    }
  | { event: "listening"; port: number }
  | {
      event:
        | "configuration_invalid"
        | "server_error"
        | "shutdown_started"
        | "shutdown_complete"
        | "shutdown_timeout";
    }
  | { event: "request_failed"; requestId: string };

export type Logger = (record: LogRecord) => void;

// Callers supply only these fields. Raw errors, request data and env values stay out of logs.
export const log: Logger = (record) => {
  process.stdout.write(
    JSON.stringify({ time: new Date().toISOString(), ...record }) + "\n",
  );
};
