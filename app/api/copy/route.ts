import Groq, { APIError, RateLimitError } from "groq-sdk";
import { parseBrief, parseEdit } from "@/lib/options";
import { createEditPrompt, createPrompt } from "@/lib/prompt";
import { MAX_PER_WINDOW, createLimiter, visitorId, waitText } from "@/lib/rate-limit";

export const maxDuration = 60;

const MODEL = "openai/gpt-oss-120b"; // Open-weight model (Apache 2.0)
const take = createLimiter();

/** Full details go to the server log. Visitors only see a short message. */
function toMessage(error: unknown): { message: string; status: number } {
  console.error("Copy generation failed:", error instanceof Error ? error.message : error);
  if (error instanceof RateLimitError) {
    const wait = Number(error.headers?.get("retry-after")) || 0;
    return wait > 60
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

  let completion;
  try {
    completion = await new Groq({ apiKey, maxRetries: 1, timeout: 45_000 }).chat.completions.create(
      {
        model: MODEL,
        messages: [
          { role: "system", content: "You are a professional marketing copywriter." },
          { role: "user", content: change.edit ? createEditPrompt(parsed.brief, change.edit) : createPrompt(parsed.brief) },
        ],
        temperature: 0.5,
        top_p: 0.92,
        max_completion_tokens: 3072, // Includes the model's reasoning tokens
        reasoning_effort: "medium",
        stream: true,
      },
      { signal: request.signal },
    );
  } catch (error) {
    turn.refund(); // Nothing was written, so it doesn't count
    const { message, status } = toMessage(error);
    return Response.json({ error: message }, { status });
  }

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
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
