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

function formatRate(value: number | null): string {
  if (value === null) return "–";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let n = value;
  let unit = 0;
  while (n >= 1000 && unit < units.length - 1) {
    n /= 1000;
    unit += 1;
  }
  return `${n >= 100 || unit === 0 ? Math.round(n) : n.toFixed(1)} ${units[unit]}/s`;
}

/** Host CPU, memory and storage as a Paseo usage source, plus live network throughput. */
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
    const diskPct =
      s.diskUsedBytes !== null && s.diskFreeBytes !== null && s.diskUsedBytes + s.diskFreeBytes > 0
        ? (s.diskUsedBytes / (s.diskUsedBytes + s.diskFreeBytes)) * 100
        : null;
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
        windowFromUsedPct({
          id: "storage",
          label: "Storage",
          shortLabel: "Disk",
          utilizationPct: diskPct,
          summary: true,
        }),
      ],
      details: [
        {
          id: "network",
          label: "Network",
          value: `↓ ${formatRate(s.netRxBytesPerSec)} · ↑ ${formatRate(s.netTxBytesPerSec)}`,
        },
      ],
    };
  },
};
