import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App";

const healthy = () =>
  Response.json({ service: "relay-voice-api", status: "ok" });
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
describe("conversation studio", () => {
  it("checks the real contract and keeps roadmap controls disabled", async () => {
    const fetcher = vi.fn().mockResolvedValue(healthy());
    vi.stubGlobal("fetch", fetcher);
    render(<App />);
    expect(await screen.findByText("API connected")).toBeTruthy();
    expect(fetcher).toHaveBeenCalledWith(
      "/api/health",
      expect.objectContaining({ signal: expect.anything() }),
    );
    expect(
      (
        screen.getByRole("button", {
          name: "Start recording",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);
    expect(
      (
        screen.getByRole("textbox", {
          name: "Text input",
        }) as HTMLTextAreaElement
      ).disabled,
    ).toBe(true);
    expect(
      (
        screen.getByRole("button", {
          name: "Send message",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(screen.getByText("No transcript yet")).toBeTruthy();
  });
  it.each([
    () => Promise.reject(new Error("offline")),
    () => Promise.resolve(new Response(null, { status: 503 })),
    () => Promise.resolve(Response.json({ status: "different" })),
  ])(
    "recovers from an unavailable or invalid response after retry",
    async (failure) => {
      const fetcher = vi
        .fn()
        .mockImplementationOnce(failure)
        .mockResolvedValueOnce(healthy());
      vi.stubGlobal("fetch", fetcher);
      render(<App />);
      await screen.findByText("API offline");
      fireEvent.click(
        screen.getByRole("button", { name: "Recheck API connection" }),
      );
      await waitFor(() =>
        expect(screen.getByRole("status").textContent).toBe("API connected"),
      );
    },
  );
  it("times out stalled checks and schedules recovery", async () => {
    vi.useFakeTimers();
    const fetcher = vi
      .fn()
      .mockImplementationOnce(
        (_path: string, init: RequestInit) =>
          new Promise<Response>((_resolve, reject) =>
            init.signal?.addEventListener("abort", () =>
              reject(new Error("aborted")),
            ),
          ),
      )
      .mockResolvedValueOnce(healthy());
    vi.stubGlobal("fetch", fetcher);
    render(<App />);
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(screen.getByRole("status").textContent).toBe("API offline");
    await act(() => vi.advanceTimersByTimeAsync(30000));
    expect(screen.getByRole("status").textContent).toBe("API connected");
  });
});
