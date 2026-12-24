"use client";

import { useEffect, useState } from "react";
import Markdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import { editsFor, type Brief, type EditKind } from "@/lib/options";
import { hookOf, toPlainText } from "@/lib/text";
import { PostImage } from "./PostImage";

export type CopyState = "idle" | "waiting" | "writing" | "done" | "error";
export type ImageState = { status: "off" | "loading" } | { status: "done"; url: string } | { status: "error"; message: string };

type Props = {
  brief: Brief | null;
  text: string;
  previous: string;
  state: CopyState;
  error: string;
  image: ImageState;
  busy: boolean;
  onEdit: (kind: EditKind) => void;
};

export function Draft({ brief, text, previous, state, error, image, busy, onEdit }: Props) {
  const product = brief?.product ?? "product";
  const fileName = product.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "product";
  // A post needs its headline from the copy. If the copy failed, show the photo on its own
  const isPost = brief?.format === "Social Media Post" && state !== "error";
  // During a quick edit, the last finished draft and its post image stay on screen
  const finished = state === "done" ? text : previous;
  const shown = text || (state === "waiting" ? previous : "");

  return (
    <div className="grid gap-5">
      <article className="rounded-md border border-line bg-white p-6 shadow-paper sm:p-8" aria-busy={state === "waiting" || state === "writing"}>
        <header className="mb-5 flex min-h-11 flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">{brief ? brief.format : "Your draft"}</h2>
            {brief && <p className="mt-1 text-[.95rem] text-soft">{brief.tone}, for {brief.product}</p>}
          </div>
          {state === "done" && <CopyButton key={text} text={text} />}
        </header>

        {error && (
          <p role="alert" className="mb-5 rounded-md bg-[#fdeaea] px-4 py-3 font-medium text-[#8f1d1d]">{error}</p>
        )}

        {shown ? (
          <div className={`draft transition-opacity duration-300 ${state === "writing" ? "writing" : state === "waiting" ? "opacity-45" : ""}`}>
            <Markdown remarkPlugins={[remarkBreaks]} skipHtml disallowedElements={["a", "img"]} unwrapDisallowed>
              {shown}
            </Markdown>
          </div>
        ) : (
          state !== "error" && <BlankPage writing={state === "waiting"} />
        )}
        {brief && finished && (
          <div className="mt-7 border-t border-line pt-5">
            <div className="flex flex-wrap items-center gap-2.5" role="group" aria-label="Quick edits">
              {editsFor(brief.format).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  disabled={busy}
                  onClick={() => onEdit(kind)}
                  className="min-h-11 rounded-lg border-[1.5px] border-line px-4 font-semibold text-deep transition-colors enabled:hover:border-cobalt enabled:hover:bg-field disabled:cursor-progress disabled:opacity-60"
                >
                  {kind === "New headline" && brief.format === "Promotional Email" ? "New subject line" : kind}
                </button>
              ))}
            </div>
            <p className="mt-2.5 text-[.95rem] text-soft">Each edit counts as one draft.</p>
          </div>
        )}
        <p className="sr-only" role="status">
          {state === "waiting" || state === "writing" ? "Writing your copy" : state === "done" ? "Your draft is ready" : ""}
        </p>
      </article>

      {brief && isPost && image.status !== "loading" && finished ? (
        <PostImage
          aiPhoto={image.status === "done" ? image.url : ""}
          problem={image.status === "error" ? image.message : ""}
          brief={brief}
          hook={hookOf(finished)}
          fileName={fileName}
        />
      ) : (
        image.status !== "off" && <ConceptImage image={isPost && image.status === "done" ? { status: "loading" } : image} product={product} fileName={fileName} tall={isPost} />
      )}
    </div>
  );
}

function BlankPage({ writing }: { writing: boolean }) {
  return (
    <div>
      <p className="mb-6 text-soft">{writing ? "Reading your brief…" : "Fill in the brief and your copy is written here."}</p>
      <div className="grid gap-3.5" aria-hidden>
        {[72, 96, 90, 0, 58, 66, 52, 0, 84].map((width, i) => (
          <div key={i} className={`h-2.5 rounded-sm ${width ? (writing ? "shimmer" : "bg-desk") : ""}`} style={{ width: `${width}%` }} />
        ))}
      </div>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [label, setLabel] = useState("Copy text");

  useEffect(() => {
    if (label === "Copy text") return;
    const timer = setTimeout(() => setLabel("Copy text"), 2200);
    return () => clearTimeout(timer);
  }, [label]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(toPlainText(text));
      setLabel("Copied");
    } catch {
      setLabel("Select the text to copy it");
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className={`min-h-11 rounded-lg border-[1.5px] px-4 font-semibold transition-colors duration-200 ${
        label === "Copied" ? "border-marker bg-marker text-ink" : "border-line text-deep hover:border-cobalt hover:bg-field"
      }`}
    >
      {label}
    </button>
  );
}

function ConceptImage({ image, product, fileName, tall }: { image: ImageState; product: string; fileName: string; tall: boolean }) {
  if (image.status === "error") {
    return <p role="status" className="rounded-md border border-line bg-white px-5 py-4 text-soft">{image.message}</p>;
  }
  return (
    <figure className="group rounded-md border border-line bg-white p-3 shadow-paper">
      <div className={`${tall ? "aspect-[4/5]" : "aspect-square"} overflow-hidden rounded-sm bg-desk`}>
        {image.status === "done" ? (
          // eslint-disable-next-line @next/next/no-img-element -- a local blob, nothing to optimise
          <img src={image.url} alt={`AI-generated concept image of ${product}`} className="size-full object-cover transition-transform duration-700 ease-settle group-hover:scale-[1.035]" />
        ) : (
          <div className="shimmer grid size-full place-items-center text-soft">Setting up the shot…</div>
        )}
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-3 px-2 pt-3 pb-1">
        <span className="text-[.95rem] text-soft">AI concept, not a photo of your product</span>
        {image.status === "done" && (
          <a href={image.url} download={`${fileName}.jpg`} className="inline-flex min-h-11 items-center rounded-lg border-[1.5px] border-line px-4 font-semibold text-deep transition-colors hover:border-cobalt hover:bg-field">
            Download image
          </a>
        )}
      </figcaption>
    </figure>
  );
}
