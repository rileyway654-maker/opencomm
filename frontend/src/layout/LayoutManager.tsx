import type { PropsWithChildren } from "react";
import type { LayoutConfig } from "./layoutPresets";

export function LayoutManager({ layout, children }: PropsWithChildren<{ layout: LayoutConfig }>) {
  return (
    <div
      className="layout-root"
      data-server-rail={layout.serverRail}
      data-channel-rail={layout.channelRail}
      data-customizer={layout.customizer}
      data-message-style={layout.messageStyle}
      data-composer-style={layout.composerStyle}
    >
      {children}
    </div>
  );
}
