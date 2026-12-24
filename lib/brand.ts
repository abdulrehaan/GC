export const DEFAULT_COLOR = "#ffd83d";
export const INK = "#141a33";
const KEY = "gencopy-brand";
const LOGO_PIXELS = 480; // Keeps the saved logo small

/** Saved in this browser only. The logo is a data URL, or empty. */
export type Brand = { color: string; logo: string };

export const isColor = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

/** How bright a colour looks, from 0 (black) to 1 (white). */
export function luminance(r: number, g: number, b: number): number {
  const [lr, lg, lb] = [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

const luminanceOf = (hex: string) => luminance(...([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]));

/** Dark or white text, whichever is easier to read on the colour. */
export function textOn(hex: string): string {
  const background = luminanceOf(hex);
  const onDark = 1.05 / (background + 0.05);
  const onLight = (background + 0.05) / (luminanceOf(INK) + 0.05);
  return onLight >= onDark ? INK : "#ffffff";
}

export function loadBrand(): Brand {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return {
      color: isColor(saved?.color) ? saved.color : DEFAULT_COLOR,
      logo: typeof saved?.logo === "string" && saved.logo.startsWith("data:image/png") ? saved.logo : "",
    };
  } catch {
    return { color: DEFAULT_COLOR, logo: "" };
  }
}

export function saveBrand(brand: Brand) {
  try {
    localStorage.setItem(KEY, JSON.stringify(brand));
  } catch {
    // Storage is full or blocked. The brand still works until the page closes
  }
}

/** Shrinks a logo file to a small PNG that can be saved. */
export async function readLogo(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const logo = new Image();
    logo.src = url;
    await logo.decode();
    if (!logo.naturalWidth || !logo.naturalHeight) throw new Error("The logo has no size");
    const scale = Math.min(1, LOGO_PIXELS / Math.max(logo.naturalWidth, logo.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(logo.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(logo.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas isn't available");
    ctx.drawImage(logo, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}
