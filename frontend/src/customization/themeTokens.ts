export type ThemeTokens = {
  name: string;
  colors: {
    bg: string;
    surface: string;
    surfaceRaised: string;
    border: string;
    text: string;
    textMuted: string;
    accent: string;
    accentText: string;
    danger: string;
    success: string;
    warning: string;
    glow: string;
  };
  typography: {
    ui: string;
    mono: string;
    display: string;
    scale: number;
  };
  spacing: {
    unit: number;
    radius: number;
    borderWidth: number;
    shadow: number;
  };
  effects: {
    blur: number;
    contrast: number;
    saturation: number;
    backgroundStyle: "flat" | "mesh" | "radial" | "strata" | "terminal";
    borderStyle: "subtle" | "crisp" | "neon" | "none";
    shadowStyle: "none" | "soft" | "hard" | "ambient";
  };
  icons: {
    style: "line" | "filled" | "duotone" | "technical";
    weight: "light" | "regular" | "bold";
  };
  motion: "reduced" | "standard" | "expressive";
};

export const defaultTheme: ThemeTokens = {
  name: "Control Room",
  colors: {
    bg: "#0d1014",
    surface: "#151a20",
    surfaceRaised: "#202832",
    border: "#334252",
    text: "#eef5f7",
    textMuted: "#8ea1ad",
    accent: "#9cff6e",
    accentText: "#0b1407",
    danger: "#ff5470",
    success: "#57e89a",
    warning: "#ffd166",
    glow: "#40f0ff"
  },
  typography: {
    ui: "Inter, ui-sans-serif, system-ui, sans-serif",
    mono: "JetBrains Mono, Consolas, monospace",
    display: "Inter, ui-sans-serif, system-ui, sans-serif",
    scale: 1
  },
  spacing: {
    unit: 8,
    radius: 8,
    borderWidth: 1,
    shadow: 18
  },
  effects: {
    blur: 10,
    contrast: 1,
    saturation: 1,
    backgroundStyle: "strata",
    borderStyle: "crisp",
    shadowStyle: "ambient"
  },
  icons: {
    style: "technical",
    weight: "regular"
  },
  motion: "standard"
};

export const themePresets: ThemeTokens[] = [
  defaultTheme,
  {
    name: "Paper",
    colors: {
      bg: "#f6f4ef",
      surface: "#ffffff",
      surfaceRaised: "#ebe7df",
      border: "#d8d1c4",
      text: "#24211d",
      textMuted: "#6b6258",
      accent: "#2457d6",
      accentText: "#ffffff",
      danger: "#c93a4b",
      success: "#178f55",
      warning: "#b66b00",
      glow: "#2457d6"
    },
    typography: {
      ui: "Inter, ui-sans-serif, system-ui, sans-serif",
      mono: "IBM Plex Mono, Consolas, monospace",
      display: "Georgia, serif",
      scale: 1
    },
    spacing: {
      unit: 9,
      radius: 6,
      borderWidth: 1,
      shadow: 8
    },
    effects: {
      blur: 0,
      contrast: 1,
      saturation: 0.9,
      backgroundStyle: "flat",
      borderStyle: "subtle",
      shadowStyle: "soft"
    },
    icons: {
      style: "line",
      weight: "regular"
    },
    motion: "reduced"
  },
  {
    name: "Signal",
    colors: {
      bg: "#06151a",
      surface: "#0c2228",
      surfaceRaised: "#12313a",
      border: "#244b55",
      text: "#ecfeff",
      textMuted: "#8bc2cb",
      accent: "#f6d35f",
      accentText: "#1b1602",
      danger: "#ff8c6b",
      success: "#4df0a0",
      warning: "#f6d35f",
      glow: "#25e8ff"
    },
    typography: {
      ui: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif",
      mono: "Fira Code, Consolas, monospace",
      display: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif",
      scale: 1.02
    },
    spacing: {
      unit: 8,
      radius: 4,
      borderWidth: 1,
      shadow: 12
    },
    effects: {
      blur: 16,
      contrast: 1.08,
      saturation: 1.2,
      backgroundStyle: "terminal",
      borderStyle: "neon",
      shadowStyle: "hard"
    },
    icons: {
      style: "technical",
      weight: "bold"
    },
    motion: "expressive"
  }
];
