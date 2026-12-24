import Groq, { APIConnectionError, APIError, RateLimitError } from "groq-sdk";
import { firstAvailable } from "@/lib/fallback";
import { parseBrief, parseEdit } from "@/lib/options";
import { createEditPrompt, createPrompt } from "@/lib/prompt";
import { MAX_PER_WINDOW, createLimiter, visitorId, waitText } from "@/lib/rate-limit";

export const maxDuration = 60;

// Open-weight models (Apache 2.0). Each has its own free limit, so the second covers for the first
const MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"] as const;
const TIMEOUT_MS = 8_000; // For each model to start answering
const take = createLimiter();

const waitOf = (error: unknown) => (error instanceof RateLimitError ? Number(error.headers?.get("retry-after")) || 0 : Infinity);

/** Limits, outages and timeouts are worth trying on the other model. A bad key or request isn't. */
const canRetry = (error: unknown) =>
  error instanceof RateLimitError || error instanceof APIConnectionError || (error instanceof APIError && (error.status ?? 0) >= 500);

/** Full details go to the server log. Visitors only see a short message. */
function toMessage(error: unknown): { message: string; status: number } {
  console.error("Copy generation failed:", error instanceof Error ? error.message : error);
  if (error instanceof RateLimitError) {
    return waitOf(error) > 60
      ? { message: "The free usage limit has been reached. Please try again later.", status: 429 }
      : { message: "Too many requests. Wait a few seconds and try again.", status: 429 };
  }
  if (error instanceof APIError && (error.status === 401 || error.status === 403)) {
    return { message: "The writing service isn't set up correctly. The site owner needs to check the API key.", status: 500 };
  }
  return { message: "The copy couldn't be written. Please try again.", status: 502 };
}

/** Streams one JSON object per line: {text}, then {done: true} or {error}. */
export async function POST(request: Request) {
  const input = await request.json().catch(() => null);
  const parsed = parseBrief(input);
  if ("error" in parsed) return Response.json({ error: parsed.error }, { status: 400 });
  const change = parseEdit(input, parsed.brief.format);
  if ("error" in change) return Response.json({ error: change.error }, { status: 400 });

  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    console.error("GROQ_API_KEY is missing");
    return Response.json({ error: "The writing service isn't set up yet. The site owner needs to add an API key." }, { status: 500 });
  }

  const turn = take(visitorId(request.headers));
  if (!turn.ok) {
    return Response.json(
      { error: `You've used your ${MAX_PER_WINDOW} drafts for now. ${waitText(turn.minutes)}` },
      { status: 429, headers: { "Retry-After": String(turn.minutes * 60) } },
    );
  }

  const prompt = change.edit ? createEditPrompt(parsed.brief, change.edit) : createPrompt(parsed.brief);
  // No automatic retries: the library would wait silently for as long as Groq asks
  const groq = new Groq({ apiKey, maxRetries: 0, timeout: TIMEOUT_MS });
  const startedAt = performance.now();
  const elapsed = () => Math.round(performance.now() - startedAt);

  let completion;
  let model: string;
  try {
    ({ model, result: completion } = await firstAvailable(MODELS, (name) => groq.chat.completions.create(
      {
        model: name,
        messages: [
          { role: "system", content: "You are a professional marketing copywriter." },
          { role: "user", content: prompt },
        ],
        temperature: 0.5,
        top_p: 0.92,
        max_completion_tokens: 3072, // Includes the model's reasoning tokens
        reasoning_effort: "medium",
        stream: true,
      },
      { signal: request.signal },
    ), { canRetry: (error) => !request.signal.aborted && canRetry(error), waitOf }));
  } catch (error) {
    turn.refund(); // Nothing was written, so it doesn't count
    const { message, status } = toMessage(error);
    return Response.json({ error: message }, { status });
  }

  const answeredIn = elapsed();
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (line: object) => controller.enqueue(encoder.encode(JSON.stringify(line) + "\n"));
      let wrote = false;
      let finish: string | null = null;
      try {
        for await (const chunk of completion) {
          const choice = chunk.choices[0];
          const text = choice?.delta?.content;
          if (text) {
            wrote = true;
            send({ text });
          }
          finish = choice?.finish_reason ?? finish;
        }
        if (!wrote) send({ error: "No copy came back. Please try again." });
        else if (finish !== "stop") send({ error: "The draft was cut off before it finished. Please try again." });
        else send({ done: true });
      } catch (error) {
        if (!request.signal.aborted) send({ error: toMessage(error).message });
      } finally {
        // Timings only, never what the visitor wrote
        console.info(JSON.stringify({ event: "copy", model, edit: change.edit?.kind ?? null, answeredMs: answeredIn, totalMs: elapsed(), finish }));
        try {
          controller.close();
        } catch {
          // The visitor already left
        }
      }
    },
    cancel() {
      completion.controller.abort();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "Server-Timing": `copy;dur=${answeredIn};desc="${model === MODELS[0] ? "main" : "backup"}"` },
  });
}
