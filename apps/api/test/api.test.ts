import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { errorSchema, healthSchema } from "@relay/shared";
import { createApp, errorHandler, requestContext } from "../src/app.ts";
import { readConfig } from "../src/config.ts";

describe("configuration", () => {
  it("provides local defaults and accepts explicit overrides", () => {
    expect(readConfig({}).port).toBe(3001);
    expect(
      readConfig({ PORT: "4010", CORS_ORIGINS: "https://example.org/" }),
    ).toEqual({ port: 4010, corsOrigins: ["https://example.org"] });
    expect(readConfig({ CORS_ORIGINS: "" }).corsOrigins).toEqual([]);
  });
  it.each([
    { PORT: "0" },
    { PORT: "70000" },
    { PORT: "abc" },
    { CORS_ORIGINS: "*" },
    { CORS_ORIGINS: "https://user:secret@example.org" },
  ])("rejects invalid settings", (env) => {
    expect(() => readConfig(env)).toThrow(
      /^Invalid configuration for (PORT|CORS_ORIGINS)$/,
    );
  });
});

describe("HTTP boundaries", () => {
  it("serves the shared contract with a fresh request ID", async () => {
    const app = createApp([], vi.fn());
    const first = await request(app)
      .get("/api/health")
      .set("X-Request-Id", "untrusted")
      .expect(200);
    const second = await request(app).get("/api/health").expect(200);
    expect(healthSchema.parse(first.body).status).toBe("ok");
    expect(first.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
    expect(first.headers["x-request-id"]).not.toBe(
      second.headers["x-request-id"],
    );
  });
  it("grants cross-origin access only to configured origins", async () => {
    const origin = "http://localhost:5173";
    const app = createApp([origin], vi.fn());
    await request(app)
      .options("/api/health")
      .set("Origin", origin)
      .set("Access-Control-Request-Method", "GET")
      .expect(204)
      .expect("Access-Control-Allow-Origin", origin);
    const denied = await request(app)
      .get("/api/health")
      .set("Origin", "https://unknown.example");
    expect(denied.headers["access-control-allow-origin"]).toBeUndefined();
  });
  it("returns a traceable 404 and keeps user data out of logs", async () => {
    const logger = vi.fn();
    const response = await request(createApp([], logger))
      .post("/private-text?token=private-text")
      .set("Authorization", "private-text")
      .send({ text: "private-text" })
      .expect(404);
    const { error } = errorSchema.parse(response.body);
    expect(error.code).toBe("NOT_FOUND");
    expect(error.requestId).toBe(response.headers["x-request-id"]);
    expect(logger).toHaveBeenCalledWith({
      event: "request_finished",
      requestId: error.requestId,
      status: 404,
    });
    expect(JSON.stringify(logger.mock.calls)).not.toContain("private-text");
  });
  it("sanitizes unexpected errors centrally", async () => {
    const logger = vi.fn();
    const app = express();
    app.use(requestContext(logger));
    app.get("/", () => {
      throw new Error("private-text");
    });
    app.use(errorHandler(logger));
    const response = await request(app).get("/").expect(500);
    expect(errorSchema.parse(response.body).error.code).toBe("INTERNAL_ERROR");
    expect(response.text + JSON.stringify(logger.mock.calls)).not.toContain(
      "private-text",
    );
  });
});
