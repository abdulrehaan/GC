import type { Tone } from "./options.ts";

/** Tidies the model's markdown. Safe to run on a partly streamed draft. */
export function cleanDraft(raw: string, tone: Tone): string {
  const text = raw
    .replace(/<[a-z/][^>]*>/gi, "")
    .replace(/^```\w*\n?/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return tone === "Professional" ? text.replace(/!+/g, ".") : text;
}

/** The first part of a draft, without half an emoji or an unclosed bold marker. */
export function partial(raw: string, length: number): string {
  if (length >= raw.length) return raw;
  const text = raw.slice(0, length).replace(/[\uD800-\uDBFF]$/, "").replace(/\*+$/, "");
  const lastLine = text.slice(text.lastIndexOf("\n") + 1);
  return (lastLine.match(/\*\*/g) ?? []).length % 2 ? `${text.trimEnd()}**` : text;
}

/** Markdown to plain text, ready to paste into an email or social post. */
export function toPlainText(markdown: string): string {
  return markdown
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/(^|[\s(])\*(\S(?:.*?\S)?)\*(?=[\s).,!?:;]|$)/gm, "$1$2")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^[ \t]*[-*][ \t]+/gm, "• ")
    .replace(/[ \t]+$/gm, "")
    .trim();
}

/** The opening line of a draft, short enough to use as a headline on an image. */
export function hookOf(markdown: string, max = 90): string {
  const line = toPlainText(markdown).split("\n").find((l) => l.trim()) ?? "";
  const text = line
    .replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u200D\uFE0F\u20E3]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  return text.slice(0, max + 1).replace(/\s+\S*$/, "").slice(0, max);
}

/** The first few features exactly as typed. A comma inside a number, like $1,299, isn't a separator. */
export function featureList(features: string, max = 3): string[] {
  return features.split(/,(?!\d{2,3}(?:\D|$))/).map((f) => f.trim()).filter(Boolean).slice(0, max);
}
