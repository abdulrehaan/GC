"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { send } from "@/lib/connection";
import { FORMATS, LIMITS, TONES, parseBrief, type Brief, type Edit, type EditKind } from "@/lib/options";
import { MAX_PER_WINDOW, WINDOW_MS } from "@/lib/rate-limit";
import { MAX_RECENT, loadRecent, saveRecent, type Saved } from "@/lib/recent";
import { cleanDraft, partial } from "@/lib/text";
import { Draft, type CopyState, type ImageState } from "./Draft";
import { MiniLayout } from "./MiniLayout";
import { RecentDrafts } from "./RecentDrafts";

const EMPTY: Brief = { product: "", audience: "", features: "", format: "Social Media Post", tone: "Persuasive" };
const EXAMPLE = { product: "FocusNest Desk Lamp", audience: "Students", features: "3 brightness levels, USB charging, $24.99" };
const WRITING_MS = 1500;
const CONNECTION_ERROR = "The connection was lost. Check your internet and try again.";

export function Studio() {
  const [form, setForm] = useState<Brief>(EMPTY);
  const [wantImage, setWantImage] = useState(true);
  const [touched, setTouched] = useState(false);
  const [brief, setBrief] = useState<Brief | null>(null); // The brief behind the current draft
  const [raw, setRaw] = useState("");
  const [shown, setShown] = useState(0); // How much of the draft is on screen
  const [received, setState] = useState<CopyState>("idle");
  const [error, setError] = useState("");
  const [image, setImage] = useState<ImageState>({ status: "off" });
  const [previous, setPrevious] = useState(""); // The finished draft a quick edit started from
  const [project, setProject] = useState(0); // Changes with each new brief, but not with edits
  const [recent, setRecent] = useState<Saved[]>([]);

  const draftRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const run = useRef<AbortController | null>(null);
  const imageUrl = useRef("");
  const startedAt = useRef(0);

  useEffect(
    () => () => {
      run.current?.abort();
      if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
    },
    [],
  );

  // Saved drafts only exist in the browser, so read them after the page loads
  useEffect(() => setRecent(loadRecent()), []);

  // The model answers in one quick burst, so pace it to read as writing
  useEffect(() => {
    if (!raw) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    startedAt.current ||= performance.now();
    const tick = () => {
      const progress = reduced ? 1 : Math.min(1, (performance.now() - startedAt.current) / WRITING_MS);
      setShown(Math.floor(raw.length * progress));
      if (progress === 1) clearInterval(timer);
    };
    const timer = setInterval(tick, 30);
    return () => clearInterval(timer);
  }, [raw]);

  const state = received === "done" && shown < raw.length ? "writing" : received;
  const visible = received === "error" ? raw : partial(raw, shown);
  const text = brief ? cleanDraft(visible, brief.tone) : "";

  const set = (change: Partial<Brief>) => setForm((current) => ({ ...current, ...change }));
  const missing = { product: touched && !form.product.trim(), audience: touched && !form.audience.trim() };
  const busy = state === "waiting" || state === "writing" || image.status === "loading";

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setTouched(true);
    const parsed = parseBrief(form);
    if ("error" in parsed) {
      const field = form.product.trim() ? "audience" : "product";
      formRef.current?.querySelector<HTMLInputElement>(`#${field}`)?.focus();
      return;
    }

    setBrief(parsed.brief);
    setPrevious("");
    setProject((n) => n + 1);
    const signal = begin();
    void writeCopy(parsed.brief, signal);
    if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
    imageUrl.current = "";
    if (wantImage) {
      setImage({ status: "loading" });
      void makeImage(parsed.brief, signal);
    } else {
      setImage({ status: "off" });
    }

    // The button is far below the top of the draft
    draftRef.current?.scrollIntoView({ block: "start" });
  }

  function begin(): AbortSignal {
    run.current?.abort();
    const controller = new AbortController();
    run.current = controller;
    setRaw("");
    setShown(0);
    startedAt.current = 0;
    setError("");
    setState("waiting");
    return controller.signal;
  }

  /** Shows a finished draft straight away, without the writing effect. */
  function show(finished: string) {
    startedAt.current = -Infinity;
    setRaw(finished);
    setShown(finished.length);
    setState("done");
  }

  function editDraft(kind: EditKind) {
    if (busy || !brief || !text) return;
    setPrevious(text);
    void writeCopy(brief, begin(), { kind, draft: text });
    draftRef.current?.scrollIntoView({ block: "start" });
  }

  function open(saved: Saved) {
    if (busy) return;
    begin();
    if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
    imageUrl.current = "";
    setImage({ status: "off" });
    setPrevious("");
    setProject((n) => n + 1);
    setForm(saved.brief);
    setBrief(saved.brief);
    show(saved.text);
    draftRef.current?.scrollIntoView({ block: "start" });
  }

  function remember(body: Brief, finished: string) {
    // Another tab may have saved a draft since this page loaded
    const next = [{ id: crypto.randomUUID(), time: Date.now(), brief: body, text: finished }, ...loadRecent()].slice(0, MAX_RECENT);
    setRecent(next);
    saveRecent(next);
  }

  async function writeCopy(body: Brief, signal: AbortSignal, edit?: Edit) {
    const fail = (message: string) => {
      if (signal.aborted) return;
      if (edit) {
        show(edit.draft); // A failed edit never loses the draft
        setError(message);
        return;
      }
      setError(message);
      setState("error");
    };
    try {
      const response = await post("/api/copy", edit ? { ...body, edit } : body, signal);
      if (!response.ok || !response.body) return fail(await readError(response));

      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let full = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line) continue;
          const data = JSON.parse(line) as { text?: string; done?: true; error?: string };
          if (data.text) full += data.text;
          if (data.done || data.error) {
            if (signal.aborted) return;
            if (data.error && edit) return fail(data.error);
            setRaw(full);
            if (data.error) return fail(data.error);
            remember(body, cleanDraft(full, body.tone));
            return setState("done");
          }
        }
        if (full && !signal.aborted) {
          setRaw(full);
          setState("writing");
        }
      }
      fail(CONNECTION_ERROR); // The stream ended without {done}
    } catch {
      fail(CONNECTION_ERROR);
    }
  }

  async function makeImage(body: Brief, signal: AbortSignal) {
    try {
      const response = await post("/api/image", body, signal);
      if (!response.ok) {
        const message = await readError(response);
        if (!signal.aborted) setImage({ status: "error", message });
        return;
      }
      const blob = await response.blob();
      if (signal.aborted) return;
      imageUrl.current = URL.createObjectURL(blob);
      setImage({ status: "done", url: imageUrl.current });
    } catch {
      if (!signal.aborted) setImage({ status: "error", message: "The image couldn't be loaded. Your copy isn't affected." });
    }
  }

  return (
    <section id="studio" className="scroll-mt-6">
      <div className="mb-7">
        <h2 className="text-4xl font-bold sm:text-[2.6rem]">Fill in the brief</h2>
        <p className="mt-2 text-lg text-soft">
          Two fields are enough.{" "}
          <button type="button" onClick={() => set(EXAMPLE)} className="font-semibold text-deep underline decoration-2 underline-offset-4 hover:decoration-marker">
            Fill in an example
          </button>
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <form ref={formRef} onSubmit={submit} noValidate className="grid gap-6 rounded-md border border-t-[6px] border-line border-t-cobalt bg-white p-6 shadow-paper sm:p-8">
          <Field id="product" label="Product name" placeholder="AeroFlex Performance Sportswear" value={form.product} max={LIMITS.product} onChange={(product) => set({ product })} error={missing.product ? "Enter a product name." : ""} required />
          <Field id="audience" label="Target audience" placeholder="Gym-goers, runners" value={form.audience} max={LIMITS.audience} onChange={(audience) => set({ audience })} error={missing.audience ? "Enter who it's for." : ""} required />
          <Field id="features" label="Key features or keywords (optional)" placeholder="3 brightness levels, USB charging, $24.99" value={form.features} max={LIMITS.features} onChange={(features) => set({ features })} hint="Treated as facts. Real details mean fewer guesses." />

          <fieldset>
            <legend className="mb-2 font-semibold">Content type</legend>
            <div className="grid grid-cols-2 gap-3">
              {FORMATS.map((format) => (
                <label key={format} className="relative">
                  <input type="radio" name="format" value={format} checked={form.format === format} onChange={() => set({ format })} className="peer sr-only" />
                  <span className="pick block h-full rounded-lg border-[1.5px] border-line p-2.5 transition duration-300 ease-settle peer-checked:border-cobalt peer-checked:bg-[#eef1ff] peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink hover:-translate-y-1 hover:border-cobalt hover:shadow-paper">
                    <MiniLayout format={format} />
                    <span className="mt-2 block text-[.95rem] leading-tight font-semibold">{format}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 font-semibold">Tone</legend>
            <div className="grid grid-cols-3 gap-1 rounded-lg border-[1.5px] border-line bg-field p-1">
              {TONES.map((tone) => (
                <label key={tone}>
                  <input type="radio" name="tone" value={tone} checked={form.tone === tone} onChange={() => set({ tone })} className="peer sr-only" />
                  <span className="grid min-h-11 place-items-center rounded-md text-[.95rem] font-medium text-soft transition-colors duration-200 peer-checked:bg-marker peer-checked:font-semibold peer-checked:text-ink peer-focus-visible:outline-3 peer-focus-visible:outline-ink hover:text-ink">{tone}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="flex min-h-11 items-center gap-3 font-semibold">
            <input type="checkbox" checked={wantImage} onChange={(e) => setWantImage(e.target.checked)} className="size-5 accent-cobalt" />
            {form.format === "Social Media Post" ? "Create a post image" : "Add a concept image"}
          </label>

          <div className="grid gap-3">
            <button type="submit" disabled={busy} aria-describedby="limit-note" className="sweep min-h-13 rounded-lg px-6 text-lg font-bold">
              {state === "waiting" || state === "writing" ? "Writing…" : busy ? "Finishing the image…" : "Write my copy"}
            </button>
            <p id="limit-note" className="text-center text-[.95rem] text-soft">
              Free to use, up to {MAX_PER_WINDOW} drafts or edits and {MAX_PER_WINDOW} images every {WINDOW_MS / 60_000} minutes.
            </p>
          </div>
        </form>

        <div ref={draftRef} className="min-w-0 scroll-mt-6">
          <Draft key={project} brief={brief} text={text} previous={previous} state={state} error={error} image={image} busy={busy} onEdit={editDraft} />
          <RecentDrafts
            drafts={recent}
            disabled={busy}
            onOpen={open}
            onClear={() => {
              setRecent([]);
              saveRecent([]);
            }}
          />
        </div>
      </div>
    </section>
  );
}

type FieldProps = { id: string; label: string; placeholder: string; value: string; max: number; onChange: (value: string) => void; error?: string; hint?: string; required?: boolean };

function Field({ id, label, placeholder, value, max, onChange, error, hint, required }: FieldProps) {
  const note = error || hint;
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-semibold">{label}</label>
      <input
        id={id}
        value={value}
        maxLength={max}
        placeholder={placeholder}
        required={required}
        autoComplete="off"
        aria-invalid={Boolean(error)}
        aria-describedby={note ? `${id}-note` : undefined}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-12 w-full rounded-lg border-[1.5px] border-line bg-field px-4 transition placeholder:text-[#69718e] hover:border-cobalt focus:border-cobalt focus:bg-white focus:ring-3 focus:ring-cobalt/15 focus:outline-none aria-invalid:border-[#b42318]"
      />
      {note && <p id={`${id}-note`} className={`mt-1.5 text-[.95rem] ${error ? "font-medium text-[#8f1d1d]" : "text-soft"}`}>{note}</p>}
    </div>
  );
}

const post = (url: string, body: Brief & { edit?: Edit }, signal: AbortSignal) =>
  send(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });

async function readError(response: Response): Promise<string> {
  const data = await response.json().catch(() => null);
  if (typeof data?.error === "string") return data.error;
  // Vercel's firewall can block a request before it reaches our code
  if (response.status === 429) return "You've made a lot of requests. Wait a few minutes and try again.";
  return "Something went wrong. Please try again.";
}
