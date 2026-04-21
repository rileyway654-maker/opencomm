import { z } from "zod";
import { env } from "../../config/env.js";

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const aiDesignSchema = z.object({
  concept: z.string().min(8).max(160),
  rationale: z.string().min(20).max(500),
  theme: z.object({
    name: z.string().min(2).max(60),
    colors: z.object({
      bg: hexColor,
      surface: hexColor,
      surfaceRaised: hexColor,
      border: hexColor,
      text: hexColor,
      textMuted: hexColor,
      accent: hexColor,
      accentText: hexColor,
      danger: hexColor,
      success: hexColor,
      warning: hexColor,
      glow: hexColor
    }),
    typography: z.object({
      ui: z.string().min(4).max(120),
      mono: z.string().min(4).max(120),
      display: z.string().min(4).max(120),
      scale: z.number().min(0.88).max(1.16)
    }),
    spacing: z.object({
      unit: z.number().int().min(5).max(14),
      radius: z.number().int().min(0).max(28),
      borderWidth: z.number().int().min(1).max(3),
      shadow: z.number().int().min(0).max(40)
    }),
    effects: z.object({
      blur: z.number().int().min(0).max(24),
      contrast: z.number().min(0.85).max(1.2),
      saturation: z.number().min(0.75).max(1.35),
      backgroundStyle: z.enum(["flat", "mesh", "radial", "strata", "terminal"]),
      borderStyle: z.enum(["subtle", "crisp", "neon", "none"]),
      shadowStyle: z.enum(["none", "soft", "hard", "ambient"])
    }),
    icons: z.object({
      style: z.enum(["line", "filled", "duotone", "technical"]),
      weight: z.enum(["light", "regular", "bold"])
    }),
    motion: z.enum(["reduced", "standard", "expressive"])
  }),
  layout: z.object({
    name: z.string().min(2).max(60),
    density: z.enum(["compact", "comfortable", "spacious"]),
    serverRail: z.enum(["left", "top"]),
    channelRail: z.enum(["left", "right"]),
    customizer: z.enum(["left", "right"]),
    modules: z.object({
      customizer: z.boolean(),
      voice: z.boolean(),
      activity: z.boolean()
    }),
    messageStyle: z.enum(["bubbles", "ledger", "compact-log", "broadcast"]),
    composerStyle: z.enum(["dock", "floating", "command-line"])
  }),
  surfaceCopy: z.object({
    workspaceName: z.string().min(2).max(40),
    channelName: z.string().min(2).max(32),
    topic: z.string().min(8).max(100),
    emptyState: z.string().min(8).max(160),
    aiStatus: z.string().min(8).max(120)
  })
});

export type AiDesign = z.infer<typeof aiDesignSchema>;

const colorKeys = [
  "bg",
  "surface",
  "surfaceRaised",
  "border",
  "text",
  "textMuted",
  "accent",
  "accentText",
  "danger",
  "success",
  "warning",
  "glow"
];

const schemaForModel = {
  type: "object",
  additionalProperties: false,
  required: ["concept", "rationale", "theme", "layout", "surfaceCopy"],
  properties: {
    concept: { type: "string" },
    rationale: { type: "string" },
    theme: {
      type: "object",
      additionalProperties: false,
      required: ["name", "colors", "typography", "spacing", "effects", "icons", "motion"],
      properties: {
        name: { type: "string" },
        colors: {
          type: "object",
          additionalProperties: false,
          required: colorKeys,
          properties: Object.fromEntries(
            colorKeys.map((key) => [key, { type: "string", pattern: "^#[0-9a-fA-F]{6}$" }])
          )
        },
        typography: {
          type: "object",
          additionalProperties: false,
          required: ["ui", "mono", "display", "scale"],
          properties: {
            ui: { type: "string" },
            mono: { type: "string" },
            display: { type: "string" },
            scale: { type: "number" }
          }
        },
        spacing: {
          type: "object",
          additionalProperties: false,
          required: ["unit", "radius", "borderWidth", "shadow"],
          properties: {
            unit: { type: "integer" },
            radius: { type: "integer" },
            borderWidth: { type: "integer" },
            shadow: { type: "integer" }
          }
        },
        effects: {
          type: "object",
          additionalProperties: false,
          required: ["blur", "contrast", "saturation", "backgroundStyle", "borderStyle", "shadowStyle"],
          properties: {
            blur: { type: "integer" },
            contrast: { type: "number" },
            saturation: { type: "number" },
            backgroundStyle: { type: "string", enum: ["flat", "mesh", "radial", "strata", "terminal"] },
            borderStyle: { type: "string", enum: ["subtle", "crisp", "neon", "none"] },
            shadowStyle: { type: "string", enum: ["none", "soft", "hard", "ambient"] }
          }
        },
        icons: {
          type: "object",
          additionalProperties: false,
          required: ["style", "weight"],
          properties: {
            style: { type: "string", enum: ["line", "filled", "duotone", "technical"] },
            weight: { type: "string", enum: ["light", "regular", "bold"] }
          }
        },
        motion: { type: "string", enum: ["reduced", "standard", "expressive"] }
      }
    },
    layout: {
      type: "object",
      additionalProperties: false,
      required: ["name", "density", "serverRail", "channelRail", "customizer", "modules", "messageStyle", "composerStyle"],
      properties: {
        name: { type: "string" },
        density: { type: "string", enum: ["compact", "comfortable", "spacious"] },
        serverRail: { type: "string", enum: ["left", "top"] },
        channelRail: { type: "string", enum: ["left", "right"] },
        customizer: { type: "string", enum: ["left", "right"] },
        modules: {
          type: "object",
          additionalProperties: false,
          required: ["customizer", "voice", "activity"],
          properties: {
            customizer: { type: "boolean" },
            voice: { type: "boolean" },
            activity: { type: "boolean" }
          }
        },
        messageStyle: { type: "string", enum: ["bubbles", "ledger", "compact-log", "broadcast"] },
        composerStyle: { type: "string", enum: ["dock", "floating", "command-line"] }
      }
    },
    surfaceCopy: {
      type: "object",
      additionalProperties: false,
      required: ["workspaceName", "channelName", "topic", "emptyState", "aiStatus"],
      properties: {
        workspaceName: { type: "string" },
        channelName: { type: "string" },
        topic: { type: "string" },
        emptyState: { type: "string" },
        aiStatus: { type: "string" }
      }
    }
  }
};

const promptFor = (brief: string) => `You are the autonomous art director for a self-hostable Discord-style communication platform.

Keep the product structure intact: spaces, channel list, chat stage, composer, customization panel, settings surfaces, and utility tabs. Do not create a members panel.
Change the design system radically: color, fonts, spacing, density, borders, shadows, background style, icon attitude, motion, side positions, visible modules, message style, composer style, and surface copy.

Avoid generic Discord clone styling, purple-blue SaaS gradients, beige dashboards, marketing pages, and card-heavy dashboards.
Return only the requested JSON design system. Brief: ${brief}`;

const parseOpenAiResponse = (payload: unknown) => {
  const response = payload as {
    output_text?: string;
    output?: Array<{ content?: Array<{ text?: string }> }>;
  };

  if (response.output_text) {
    return response.output_text;
  }

  const text = response.output
    ?.flatMap((item) => item.content || [])
    .map((content) => content.text)
    .filter(Boolean)
    .join("");

  if (!text) {
    throw new Error("AI design response did not include text output.");
  }

  return text;
};

const requestOpenAiDesign = async (brief: string) => {
  if (!env.openAiApiKey) {
    return null;
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.openAiApiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: env.openAiModel,
      input: promptFor(brief),
      text: {
        format: {
          type: "json_schema",
          name: "opencomm_design_system",
          schema: schemaForModel,
          strict: true
        }
      }
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI design request failed with ${response.status}`);
  }

  return parseOpenAiResponse(await response.json());
};

const requestCompatibleDesign = async (brief: string) => {
  if (!env.togetherApiKey) {
    throw new Error("No AI design key configured. Add OPENAI_API_KEY or TOGETHER_API_KEY to backend/.env.");
  }

  const response = await fetch(`${env.togetherBaseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.togetherApiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: env.togetherModel,
      temperature: 0.8,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "Return only valid JSON matching the requested design system shape."
        },
        {
          role: "user",
          content: `${promptFor(brief)}\nJSON schema: ${JSON.stringify(schemaForModel)}`
        }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI-compatible design request failed with ${response.status}`);
  }

  const payload = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = payload.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("AI design response did not include message content.");
  }

  return content;
};

const clamp = (value: unknown, min: number, max: number, fallback: number) => {
  const numberValue = typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(min, numberValue));
};

const normalizeDesign = (design: unknown) => {
  const next = design as {
    theme?: {
      typography?: { scale?: unknown };
      spacing?: { unit?: unknown; radius?: unknown; borderWidth?: unknown; shadow?: unknown };
      effects?: { blur?: unknown; contrast?: unknown; saturation?: unknown };
    };
  };

  if (next.theme?.typography) {
    next.theme.typography.scale = clamp(next.theme.typography.scale, 0.88, 1.16, 1);
  }

  if (next.theme?.spacing) {
    next.theme.spacing.unit = Math.round(clamp(next.theme.spacing.unit, 5, 14, 8));
    next.theme.spacing.radius = Math.round(clamp(next.theme.spacing.radius, 0, 28, 8));
    next.theme.spacing.borderWidth = Math.round(clamp(next.theme.spacing.borderWidth, 1, 3, 1));
    next.theme.spacing.shadow = Math.round(clamp(next.theme.spacing.shadow, 0, 40, 16));
  }

  if (next.theme?.effects) {
    next.theme.effects.blur = Math.round(clamp(next.theme.effects.blur, 0, 24, 10));
    next.theme.effects.contrast = clamp(next.theme.effects.contrast, 0.85, 1.2, 1);
    next.theme.effects.saturation = clamp(next.theme.effects.saturation, 0.75, 1.35, 1);
  }

  return next;
};

export const generateAiDesign = async (brief: string): Promise<AiDesign> => {
  const raw = (await requestOpenAiDesign(brief)) ?? (await requestCompatibleDesign(brief));
  const parsed = normalizeDesign(JSON.parse(raw));

  return aiDesignSchema.parse(parsed);
};
