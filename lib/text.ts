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
