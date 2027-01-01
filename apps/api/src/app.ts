import { randomUUID } from "node:crypto";
import cors from "cors";
import express from "express";
import type { ErrorRequestHandler, RequestHandler } from "express";
import type { ApiError, Health } from "@relay/shared";
import { log, type Logger } from "./logger.ts";

export function requestContext(logger: Logger): RequestHandler {
  return (_req, res, next) => {
    const requestId = randomUUID();
    res.locals.requestId = requestId;
    res.setHeader("X-Request-Id", requestId);
    res.once("close", () => {
      if (res.writableFinished) {
        logger({
          event: "request_finished",
          requestId,
          status: res.statusCode,
        });
      } else {
        logger({ event: "request_aborted", requestId });
      }
    });
    next();
  };
}

export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (_error, _req, res, _next) => {
    const requestId: string = res.locals.requestId;
    logger({ event: "request_failed", requestId });
    if (res.headersSent) {
      res.destroy();
      return;
    }
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "The request could not be completed.",
        requestId,
      },
    } satisfies ApiError);
  };
}

export function createApp(corsOrigins: string[], logger: Logger = log) {
  const app = express();
  app.disable("x-powered-by");
  app.use(requestContext(logger));
  app.use(
    cors({
      origin: corsOrigins,
      methods: ["GET", "HEAD"],
      exposedHeaders: ["X-Request-Id"],
    }),
  );
  app.get("/api/health", (_req, res) => {
    res
      .set("Cache-Control", "no-store")
      .json({ service: "relay-voice-api", status: "ok" } satisfies Health);
  });
  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "Route not found.",
        requestId: res.locals.requestId,
      },
    } satisfies ApiError);
  });
  app.use(errorHandler(logger));
  return app;
}
