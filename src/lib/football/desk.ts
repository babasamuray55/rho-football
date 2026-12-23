import { createServerFn } from "@tanstack/react-start";
import type { DeskResponse } from "./types.ts";

export const getDesk = createServerFn({ method: "GET" }).handler(async (): Promise<DeskResponse> => {
  const { loadAndAnalyze } = await import("./analyze.server.ts");
  return loadAndAnalyze();
});

export const refreshDesk = createServerFn({ method: "POST" }).handler(async (): Promise<DeskResponse> => {
  const { loadAndAnalyze } = await import("./analyze.server.ts");
  return loadAndAnalyze(true);
});
