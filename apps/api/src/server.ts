import { createServer } from "node:http";
import { createApp } from "./app.ts";
import { readConfig } from "./config.ts";
import { log } from "./logger.ts";

function start() {
  let config: ReturnType<typeof readConfig>;
  try {
    config = readConfig(process.env);
  } catch {
    log({ event: "configuration_invalid" });
    process.exitCode = 1;
    return;
  }

  const server = createServer(createApp(config.corsOrigins));
  server.once("error", () => {
    log({ event: "server_error" });
    process.exitCode = 1;
  });
  server.listen(config.port, "127.0.0.1", () =>
    log({ event: "listening", port: config.port }),
  );

  let stopping = false;
  const shutdown = () => {
    if (stopping) return;
    stopping = true;
    log({ event: "shutdown_started" });
    const deadline = setTimeout(() => {
      log({ event: "shutdown_timeout" });
      server.closeAllConnections();
      process.exitCode = 1;
    }, 10000).unref();
    server.close(() => {
      clearTimeout(deadline);
      log({ event: "shutdown_complete" });
    });
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}
start();
