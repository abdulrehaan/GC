export const FORMATS = ["Social Media Post", "Product Description", "Promotional Email", "Ad Slogans"] as const;
export const TONES = ["Professional", "Persuasive", "Friendly"] as const;

export type Format = (typeof FORMATS)[number];
export type Tone = (typeof TONES)[number];

export type Brief = {
  product: string;
  audience: string;
  features: string;
  format: Format;
  tone: Tone;
};

export const LIMITS = { product: 120, audience: 160, features: 400 } as const;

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
