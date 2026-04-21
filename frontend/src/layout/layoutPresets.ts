export type LayoutConfig = {
  name: string;
  density: "compact" | "comfortable" | "spacious";
  serverRail: "left" | "top";
  channelRail: "left" | "right";
  customizer: "left" | "right";
  modules: {
    customizer: boolean;
    voice: boolean;
    activity: boolean;
  };
  messageStyle: "bubbles" | "ledger" | "compact-log" | "broadcast";
  composerStyle: "dock" | "floating" | "command-line";
};

export const defaultLayout: LayoutConfig = {
  name: "Classic",
  density: "comfortable",
  serverRail: "left",
  channelRail: "left",
  customizer: "right",
  modules: {
    customizer: true,
    voice: true,
    activity: false
  },
  messageStyle: "ledger",
  composerStyle: "dock"
};

export const layoutPresets: LayoutConfig[] = [
  defaultLayout,
  {
    name: "Compact",
    density: "compact",
    serverRail: "left",
    channelRail: "left",
    customizer: "right",
    modules: {
      customizer: true,
      voice: true,
      activity: false
    },
    messageStyle: "compact-log",
    composerStyle: "command-line"
  },
  {
    name: "Focus",
    density: "spacious",
    serverRail: "left",
    channelRail: "right",
    customizer: "left",
    modules: {
      customizer: true,
      voice: false,
      activity: false
    },
    messageStyle: "broadcast",
    composerStyle: "floating"
  }
];
