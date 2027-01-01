import { useEffect, useReducer, useState } from "react";
import { healthSchema } from "@relay/shared";

export type Connection = "checking" | "online" | "offline";

export function useConnection() {
  const [state, setState] = useState<Connection>("checking");
  const [attempt, retry] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let poll: ReturnType<typeof setTimeout>;
    const timeout = setTimeout(() => controller.abort(), 5000);
    async function check() {
      try {
        const response = await fetch("/api/health", {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error("API unavailable");
        healthSchema.parse(await response.json());
        if (active) setState("online");
      } catch {
        if (active) setState("offline");
      } finally {
        clearTimeout(timeout);
        if (active) poll = setTimeout(retry, 30000);
      }
    }
    void check();
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
      clearTimeout(poll);
    };
  }, [attempt]);
  return {
    state,
    refresh() {
      setState("checking");
      retry();
    },
  };
}
