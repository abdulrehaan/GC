import type { CSSProperties } from "react";
import type { Format } from "@/lib/options";

const LINES: Record<Exclude<Format, "Ad Slogans">, [kind: string, width: number][]> = {
  "Social Media Post": [["box", 100], ["key", 66], ["", 86], ["hit", 48]],
  "Product Description": [["key", 82], ["", 88], ["", 70], ["hit", 50], ["hit", 64]],
  "Promotional Email": [["hit", 46], ["key", 68], ["", 88], ["", 82], ["", 32]],
};

/** A tiny picture of how each content type is laid out. */
export function MiniLayout({ format }: { format: Format }) {
  if (format === "Ad Slogans") {
    return (
      <span className="mini justify-center" aria-hidden>
        <span className="slogan">Say it</span>
        <span className="slogan">in eight.</span>
      </span>
    );
  }
  return (
    <span className="mini" aria-hidden>
      {LINES[format].map(([kind, width], i) => (
        <i key={i} className={kind} style={{ "--w": `${width}%` } as CSSProperties} />
      ))}
    </span>
  );
}
