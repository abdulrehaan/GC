/** Portrait 4:5, the tallest shape most social feeds show in full. */
export const POST = { width: 1080, height: 1350 } as const;
const PAD = 64;
const TEXT_WIDTH = POST.width - PAD * 2;
const COLORS = { ink: "#141a33", soft: "#4d5573", marker: "#ffd83d", paper: "#ffffff" };

type Post = { photoUrl: string; whole: boolean; headline: string; product: string; features: string[] };
type Measure = (text: string) => number;

/** Breaks text into lines that fit. Words wider than a whole line are split. */
export function wrap(text: string, width: number, measure: Measure): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (measure(next) <= width) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const char of word) {
      if (line && measure(line + char) > width) {
        lines.push(line);
        line = "";
      }
      line += char;
    }
  }
  return line ? [...lines, line] : lines;
}

/** Shortens text to one line, with an ellipsis if needed. */
export function shorten(text: string, width: number, measure: Measure): string {
  if (measure(text) <= width) return text;
  const chars = [...text];
  while (chars.length && measure(`${chars.join("").trimEnd()}…`) > width) chars.pop();
  return `${chars.join("").trimEnd()}…`;
}

/**
 * Draws the post in the browser. Image models garble words, so the AI only makes
 * the photo and every word is real text on top.
 */
export async function drawPost({ photoUrl, whole, headline, product, features }: Post): Promise<Blob> {
  const photo = new Image();
  photo.src = photoUrl;
  await photo.decode();

  const root = getComputedStyle(document.documentElement);
  const family = (name: string) => `${root.getPropertyValue(name).trim() || "sans-serif"}, "Segoe UI", system-ui, sans-serif`;
  const display = family("--font-bricolage");
  const body = family("--font-instrument");
  await Promise.all([document.fonts.load(`800 80px ${display}`), document.fonts.load(`600 36px ${body}`)]).catch(() => {});

  const canvas = document.createElement("canvas");
  canvas.width = POST.width;
  canvas.height = POST.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas isn't available");
  const measure: Measure = (text) => ctx.measureText(text).width;
  ctx.textBaseline = "alphabetic";

  // The largest headline that fits on three lines
  let size = 96;
  let lines: string[];
  do {
    size -= 4;
    ctx.font = `800 ${size}px ${display}`;
    lines = wrap(headline, TEXT_WIDTH, measure);
  } while (lines.length > 3 && size > 44);
  const lineHeight = Math.round(size * 1.08);

  ctx.font = `600 36px ${body}`;
  const detail = features.length ? wrap(features.join("  •  "), TEXT_WIDTH, measure) : [];
  if (detail.length > 2) detail.splice(1, detail.length - 1, shorten(detail.slice(1).join(" "), TEXT_WIDTH, measure));

  const panel = 84 + lines.length * lineHeight + (detail.length ? 20 + detail.length * 50 : 0) + 52;
  const photoHeight = POST.height - panel;

  // White shows behind see-through photos and around whole ones
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, POST.width, POST.height);
  // Never stretch the photo: crop it to fill the space, or fit all of it in
  const scale = (whole ? Math.min : Math.max)(POST.width / photo.naturalWidth, photoHeight / photo.naturalHeight);
  const [w, h] = [photo.naturalWidth * scale, photo.naturalHeight * scale];
  ctx.drawImage(photo, (POST.width - w) / 2, (photoHeight - h) / 2, w, h);
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, photoHeight, POST.width, panel);

  // Product name on a marker strip across the edge of the photo
  ctx.font = `700 38px ${body}`;
  const name = shorten(product, TEXT_WIDTH - 56, measure);
  ctx.fillStyle = COLORS.marker;
  ctx.fillRect(PAD, photoHeight - 38, measure(name) + 56, 76);
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(name, PAD + 28, photoHeight + 13);

  let y = photoHeight + 84;
  ctx.font = `800 ${size}px ${display}`;
  for (const line of lines) {
    ctx.fillText(line, PAD, y + size * 0.82);
    y += lineHeight;
  }

  y += 20;
  ctx.font = `600 36px ${body}`;
  ctx.fillStyle = COLORS.soft;
  for (const line of detail) {
    ctx.fillText(line, PAD, y + 34);
    y += 50;
  }

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The post couldn't be saved"))), "image/jpeg", 0.93),
  );
}
