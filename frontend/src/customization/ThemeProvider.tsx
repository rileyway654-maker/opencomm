import type { CSSProperties, PropsWithChildren } from "react";
import type { ThemeTokens } from "./themeTokens";

type ThemeVars = CSSProperties & Record<`--${string}`, string | number>;

export function ThemeProvider({ theme, children }: PropsWithChildren<{ theme: ThemeTokens }>) {
  const style: ThemeVars = {
    "--color-bg": theme.colors.bg,
    "--color-surface": theme.colors.surface,
    "--color-surface-raised": theme.colors.surfaceRaised,
    "--color-border": theme.colors.border,
    "--color-text": theme.colors.text,
    "--color-text-muted": theme.colors.textMuted,
    "--color-accent": theme.colors.accent,
    "--color-accent-text": theme.colors.accentText,
    "--color-danger": theme.colors.danger,
    "--color-success": theme.colors.success,
    "--color-warning": theme.colors.warning,
    "--color-glow": theme.colors.glow,
    "--font-ui": theme.typography.ui,
    "--font-mono": theme.typography.mono,
    "--font-display": theme.typography.display,
    "--font-scale": theme.typography.scale,
    "--space-unit": `${theme.spacing.unit}px`,
    "--radius": `${theme.spacing.radius}px`,
    "--border-width": `${theme.spacing.borderWidth}px`,
    "--shadow-strength": theme.spacing.shadow,
    "--surface-blur": `${theme.effects.blur}px`,
    "--contrast-level": theme.effects.contrast,
    "--saturation-level": theme.effects.saturation
  };

  return (
    <div
      className="theme-root"
      style={style}
      data-theme={theme.name.toLowerCase()}
      data-background={theme.effects.backgroundStyle}
      data-border={theme.effects.borderStyle}
      data-shadow={theme.effects.shadowStyle}
      data-icon-style={theme.icons.style}
      data-icon-weight={theme.icons.weight}
    >
      {children}
    </div>
  );
}
