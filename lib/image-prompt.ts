import type { Format } from "./options.ts";

const MAX_PROMPT_CHARS = 2048;

// Prices and numbers get painted onto the image as garbled text, so they are removed
const PRICE =
  /(?:[$€£₹]|\b(?:Rs\.?|USD|INR|EUR|GBP))\s*\d[\d,.]*|\d[\d,.]*\s*(?:[$€£₹]|%(?:\s*off)?|(?:USD|INR|EUR|GBP|rupees|dollars)\b)/gi;

export function createImagePrompt(product: string, features: string, format?: Format): string {
  const keywords = features
    .replace(PRICE, "")
    .replace(/\d[\d.,]*/g, "")
    .split(",")
    .map((k) => k.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join(", ");
  const subject = keywords ? `${product} with ${keywords}` : product;
  // "Advertising" makes the model paint slogans and icons, and capitals make it paint the brand name
  const prompt =
    format === "Social Media Post"
      ? `Candid photograph of a ${subject.toLowerCase()}, in the real setting where it is used. Bright, soft warm daylight, shallow depth of field, no people. Plain unbranded product with blank surfaces.`
      : `Studio product photograph of ${subject}. Plain white background, soft lighting. Clean, unbranded product with blank surfaces.`;
  return prompt.slice(0, MAX_PROMPT_CHARS);
}
