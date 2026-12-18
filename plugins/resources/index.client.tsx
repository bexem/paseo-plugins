import type { PluginClientContext, PluginSidebarItemProps } from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import { ResourcesScreen } from "./client/screen";

// Opens the Resources screen. The CPU and memory numbers live in Paseo's Usage area.
function ResourcesItem({ currentScreen, openScreen }: PluginSidebarItemProps) {
  return (
    <SidebarRow
      icon="Gauge"
      active={currentScreen?.screenId === "main"}
      onPress={() => openScreen({ screenId: "main" })}
    />
  );
}

export default function contribute(client: PluginClientContext) {
  client.addScreen({ id: "main", title: "Resources", Component: ResourcesScreen });
  client.addSidebarHeaderItem({ id: "main", title: "Resources", Component: ResourcesItem });
  return () => {};
}
