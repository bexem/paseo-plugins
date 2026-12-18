import os from "node:os";
import { z } from "zod";
import {
  windowFromUsedPct,
  type UsageReport,
  type UsageScope,
  type UsageSourceRegistration,
} from "@getpaseo/plugin/server/usage";
import { summary } from "./system";

const input = z.object({}).strict();

/** Host CPU and memory as a Paseo usage source, shown in the Usage card and sidebar summary. */
export const resourcesUsageSource: UsageSourceRegistration = {
  id: "resources-host",
  label: "Resources",
  input,
  // Keep the reading fresh enough to match the sampler without refetching on every poll.
  cacheTtlMs: 10_000,
  async discover(scope: UsageScope) {
    // Host metrics are global, not tied to any provider login or agent session.
    if (scope.kind !== "global") return [];
    return [{ key: "host", label: os.hostname(), input: {} }];
  },
  async fetch(): Promise<UsageReport> {
    const s = await summary();
    const memPct = s.memTotalBytes > 0 ? (s.memUsedBytes / s.memTotalBytes) * 100 : null;
    return {
      status: "available",
      windows: [
        windowFromUsedPct({
          id: "cpu",
          label: "CPU",
          shortLabel: "CPU",
          utilizationPct: s.cpuPct,
          summary: true,
        }),
        windowFromUsedPct({
          id: "memory",
          label: "Memory",
          shortLabel: "Mem",
          utilizationPct: memPct,
          summary: true,
        }),
      ],
    };
  },
};
