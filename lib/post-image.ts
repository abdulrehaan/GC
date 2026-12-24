import { INK, luminance, textOn, type Brand } from "./brand.ts";

/** Apps cover the bottom of a story with buttons, so its text and logo stay clear of that. */
export const SIZES = {
  Post: { width: 1080, height: 1350, bottom: 52, headline: 92 },
  Square: { width: 1080, height: 1080, bottom: 48, headline: 72 },
  Story: { width: 1080, height: 1920, bottom: 320, headline: 104 },
} as const;
export type Size = keyof typeof SIZES;

const PAD = 64;
const LOGO = { width: 300, height: 84, gap: 30, tile: 18 };
const COLORS = { ink: INK, soft: "#4d5573", paper: "#ffffff" };

type Post = { size: Size; brand: Brand; photoUrl: string; whole: boolean; headline: string; product: string; features: string[] };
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

async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

/** Draws the logo below the text, so it never covers the product. Pale logos get a dark tile. */
function drawLogo(ctx: CanvasRenderingContext2D, logo: HTMLImageElement, x: number, y: number) {
  const tile = isPale(logo) ? LOGO.tile : 0;
  const scale = Math.min((LOGO.width - tile * 2) / logo.naturalWidth, (LOGO.height - tile * 2) / logo.naturalHeight);
  const [w, h] = [logo.naturalWidth * scale, logo.naturalHeight * scale];
  if (tile) {
    ctx.fillStyle = COLORS.ink;
    ctx.fillRect(x, y, w + tile * 2, h + tile * 2);
  }
  ctx.drawImage(logo, x + tile, y + tile, w, h);
}

/** True for a light logo on a see-through background. */
function isPale(logo: HTMLImageElement): boolean {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 48;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  ctx.drawImage(logo, 0, 0, 48, 48);
  const { data } = ctx.getImageData(0, 0, 48, 48);
  let [light, solid] = [0, 0];
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3] / 255;
    light += luminance(data[i], data[i + 1], data[i + 2]) * alpha;
    solid += alpha;
  }
  return solid > 0 && solid < 48 * 48 * 0.95 && light / solid > 0.6;
}

/**
 * Draws the post in the browser. Image models garble words, so the AI only makes
 * the photo and every word is real text on top.
 */
export async function drawPost({ size, brand, photoUrl, whole, headline, product, features }: Post): Promise<Blob> {
  const POST = SIZES[size];
  const TEXT_WIDTH = POST.width - PAD * 2;
  const [photo, logo] = await Promise.all([loadImage(photoUrl), brand.logo ? loadImage(brand.logo) : null]);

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
  let fontSize: number = POST.headline + 4;
  let lines: string[];
  do {
    fontSize -= 4;
    ctx.font = `800 ${fontSize}px ${display}`;
    lines = wrap(headline, TEXT_WIDTH, measure);
  } while (lines.length > 3 && fontSize > 44);
  const lineHeight = Math.round(fontSize * 1.08);

  ctx.font = `600 36px ${body}`;
  const detail = features.length ? wrap(features.join("  •  "), TEXT_WIDTH, measure) : [];
  if (detail.length > 2) detail.splice(1, detail.length - 1, shorten(detail.slice(1).join(" "), TEXT_WIDTH, measure));

  const panel = 84 + lines.length * lineHeight + (detail.length ? 20 + detail.length * 50 : 0) + (logo ? LOGO.gap + LOGO.height : 0) + POST.bottom;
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

  // Product name on a strip of the brand colour across the edge of the photo
  ctx.font = `700 38px ${body}`;
  const name = shorten(product, TEXT_WIDTH - 56, measure);
  ctx.fillStyle = brand.color;
  ctx.fillRect(PAD, photoHeight - 38, measure(name) + 56, 76);
  ctx.fillStyle = textOn(brand.color);
  ctx.fillText(name, PAD + 28, photoHeight + 13);

  ctx.fillStyle = COLORS.ink;

  let y = photoHeight + 84;
  ctx.font = `800 ${fontSize}px ${display}`;
  for (const line of lines) {
    ctx.fillText(line, PAD, y + fontSize * 0.82);
    y += lineHeight;
  }

  if (detail.length) y += 20;
  ctx.font = `600 36px ${body}`;
  ctx.fillStyle = COLORS.soft;
  for (const line of detail) {
    ctx.fillText(line, PAD, y + 34);
    y += 50;
  }
  if (logo) drawLogo(ctx, logo, PAD, y + LOGO.gap);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The post couldn't be saved"))), "image/jpeg", 0.93),
  );
}
