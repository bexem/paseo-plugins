import type { PluginTheme } from "@getpaseo/plugin";
import { useRpc, type PluginClientContext, type PluginSidebarItemProps } from "@getpaseo/plugin/client";
import { Icon } from "@getpaseo/plugin/client/react-native";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import { useQuery } from "@tanstack/react-query";
import { Text, View } from "react-native";
import { compactRate, pct, ratio } from "./client/format";
import { ResourcesScreen } from "./client/screen";
import { queryKey } from "./client/ui";
import { summaryRpc } from "./shared/contracts";

function Metric({ theme, icon, value }: { theme: PluginTheme; icon: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
      <Icon name={icon} size={12} color={theme.colors.foregroundMuted} />
      <Text style={{ color: theme.colors.foregroundMuted, fontSize: 12 }}>{value}</Text>
    </View>
  );
}

// Host metrics in the sidebar footer row beside the usage summary. The label is omitted so the
// metrics get the row's width; the row still opens the Resources screen.
function ResourcesItem({ theme, host, currentScreen, openScreen }: PluginSidebarItemProps) {
  const fetchSummary = useRpc(summaryRpc);
  const s = useQuery({
    queryKey: queryKey(host.id, "summary"),
    queryFn: () => fetchSummary({}),
    refetchInterval: 15_000,
  }).data;
  const net = s
    ? `↓${s.netRxBytesPerSec === null ? "–" : compactRate(s.netRxBytesPerSec)} ↑${s.netTxBytesPerSec === null ? "–" : compactRate(s.netTxBytesPerSec)}`
    : "";
  return (
    <SidebarRow
      icon="Gauge"
      label=""
      active={currentScreen?.screenId === "main"}
      onPress={() => openScreen({ screenId: "main" })}
      trailing={
        s ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
            <Metric theme={theme} icon="Cpu" value={s.cpuPct === null ? "–" : pct(s.cpuPct)} />
            <Metric
              theme={theme}
              icon="MemoryStick"
              value={pct(ratio(s.memUsedBytes, s.memTotalBytes) * 100)}
            />
            <Metric
              theme={theme}
              icon="HardDrive"
              value={
                s.diskUsedBytes !== null && s.diskFreeBytes !== null
                  ? pct(ratio(s.diskUsedBytes, s.diskUsedBytes + s.diskFreeBytes) * 100)
                  : "–"
              }
            />
            <Metric theme={theme} icon="ArrowDownUp" value={net} />
          </View>
        ) : undefined
      }
    />
  );
}

export default function contribute(client: PluginClientContext) {
  client.addScreen({ id: "main", title: "Resources", Component: ResourcesScreen });
  client.addSidebarFooterItem({ id: "main", title: "Resources", Component: ResourcesItem });
  return () => {};
}
