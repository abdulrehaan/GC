import { createImagePrompt } from "@/lib/image-prompt";
import { parseBrief } from "@/lib/options";
import { MAX_PER_WINDOW, createLimiter, visitorId, waitText } from "@/lib/rate-limit";

export const maxDuration = 60;

const MODEL = "@cf/black-forest-labs/flux-1-schnell"; // Open model (Apache 2.0)
const take = createLimiter();

export async function POST(request: Request) {
  const parsed = parseBrief(await request.json().catch(() => null));
  if ("error" in parsed) return Response.json({ error: parsed.error }, { status: 400 });

  const account = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const token = process.env.CLOUDFLARE_API_TOKEN?.trim();
  if (!account || !token) {
    console.error("Cloudflare keys are missing");
    return Response.json({ error: "Images aren't set up yet. Your copy isn't affected." }, { status: 503 });
  }

  const turn = take(visitorId(request.headers));
  if (!turn.ok) {
    return Response.json(
      { error: `You've used your ${MAX_PER_WINDOW} images for now. ${waitText(turn.minutes)}` },
      { status: 429, headers: { "Retry-After": String(turn.minutes * 60) } },
    );
  }

  const startedAt = performance.now();
  try {
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${MODEL}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: createImagePrompt(parsed.brief.product, parsed.brief.features, parsed.brief.format), steps: 4 }),
      signal: AbortSignal.timeout(45_000),
    });
    if (response.status === 429) {
      turn.refund();
      return Response.json({ error: "The free image limit has been reached. Your copy isn't affected." }, { status: 429 });
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    const image = Buffer.from(data?.result?.image ?? "", "base64");
    if (!image.length) throw new Error("No image in the response");

    const ms = Math.round(performance.now() - startedAt);
    console.info(JSON.stringify({ event: "image", totalMs: ms }));
    return new Response(image, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "no-store", "Server-Timing": `cloudflare;dur=${ms}` } });
  } catch (error) {
    turn.refund();
    console.error("Image generation failed:", error instanceof Error ? error.message : error);
    return Response.json({ error: "The image couldn't be made. Your copy isn't affected." }, { status: 502 });
  }
}
