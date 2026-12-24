export const FORMATS = ["Social Media Post", "Product Description", "Promotional Email", "Ad Slogans"] as const;
export const TONES = ["Professional", "Persuasive", "Friendly"] as const;

export const EDITS = ["Shorter", "More fun", "New headline"] as const;

export type Format = (typeof FORMATS)[number];
export type Tone = (typeof TONES)[number];

export type EditKind = (typeof EDITS)[number];
export type Edit = { kind: EditKind; draft: string };

export type Brief = {
  product: string;
  audience: string;
  features: string;
  format: Format;
  tone: Tone;
};

export const LIMITS = { product: 120, audience: 160, features: 400 } as const;
export const MAX_DRAFT = 4000;

const tidy = (value: unknown) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "");

/** Checks untrusted input. Returns the clean brief, or a message to show the user. */
export function parseBrief(input: unknown): { brief: Brief } | { error: string } {
  const data = (input ?? {}) as Record<string, unknown>;
  const product = tidy(data.product);
  const audience = tidy(data.audience);
  const features = tidy(data.features);

  if (!product || !audience) return { error: "Enter a product name and a target audience." };
  if (product.length > LIMITS.product || audience.length > LIMITS.audience || features.length > LIMITS.features) {
    return { error: "That brief is too long. Shorten it and try again." };
  }
  const format = FORMATS.find((f) => f === data.format);
  const tone = TONES.find((t) => t === data.tone);
  if (!format || !tone) return { error: "Choose a content type and a tone." };

  return { brief: { product, audience, features, format, tone } };
}

/** Slogans have no headline to change. */
export const editsFor = (format: Format): EditKind[] => EDITS.filter((kind) => kind !== "New headline" || format !== "Ad Slogans");

/** Checks the optional edit sent with a brief. No edit means a new draft. */
export function parseEdit(input: unknown, format: Format): { edit?: Edit } | { error: string } {
  const data = (input as { edit?: { kind?: unknown; draft?: unknown } } | null)?.edit;
  if (data === undefined) return {};
  const kind = editsFor(format).find((k) => k === data?.kind);
  const draft = typeof data?.draft === "string" ? data.draft.trim() : "";
  if (!kind || !draft) return { error: "That edit isn't available for this draft." };
  if (draft.length > MAX_DRAFT) return { error: "That draft is too long to edit." };
  return { edit: { kind, draft } };
}
