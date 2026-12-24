"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import type { Brief } from "@/lib/options";
import { drawPost } from "@/lib/post-image";
import { featureList } from "@/lib/text";

type Props = { aiPhoto: string; problem: string; brief: Brief; hook: string; fileName: string };

const BUTTON = "inline-flex min-h-11 items-center rounded-lg border-[1.5px] border-line px-4 font-semibold text-deep transition-colors hover:border-cobalt hover:bg-field";

/** A photo with the headline, product name and features set as real text. */
export function PostImage({ aiPhoto, problem, brief, hook, fileName }: Props) {
  const [headline, setHeadline] = useState(hook);
  const [own, setOwn] = useState(""); // The visitor's photo, which is never uploaded
  const [whole, setWhole] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  const photoUrl = own || aiPhoto;
  const text = headline.trim() || brief.product;

  useEffect(() => {
    if (!photoUrl) return;
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const blob = await drawPost({ photoUrl, whole: Boolean(own) && whole, headline: text, product: brief.product, features: featureList(brief.features) });
        if (!current) return;
        setUrl(URL.createObjectURL(blob));
        setFailed(false);
      } catch (error) {
        console.error("Post image failed:", error);
        if (current) setFailed(true);
      }
    }, 150);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [photoUrl, own, whole, text, brief]);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => () => { if (own) URL.revokeObjectURL(own); }, [own]);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    const next = URL.createObjectURL(file);
    try {
      const photo = new Image();
      photo.src = next;
      await photo.decode();
      if (!photo.naturalWidth) throw new Error("The photo has no size");
      setOwn(next);
      setPhotoError("");
    } catch {
      URL.revokeObjectURL(next);
      setPhotoError("That photo couldn't be opened. Try a JPG or PNG.");
    }
    input.value = ""; // Lets the same file be chosen again
  }

  const picker = (
    <label className={`${BUTTON} has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink`}>
      <input type="file" accept="image/*" onChange={choose} className="sr-only" />
      {own ? "Change photo" : "Use my own photo"}
    </label>
  );
  const alert = photoError && <p role="alert" className="font-medium text-[#8f1d1d]">{photoError}</p>;

  if (!photoUrl) {
    return (
      <div className="grid justify-items-start gap-3 rounded-md border border-line bg-white px-5 py-4 shadow-paper">
        <p role="status" className="text-soft">{problem || "Want an image to go with this post?"} Add a product photo to make one.</p>
        {picker}
        {alert}
      </div>
    );
  }

  return (
    <figure className="rounded-md border border-line bg-white p-3 shadow-paper">
      <div className="aspect-[4/5] overflow-hidden rounded-sm bg-desk">
        {url || failed ? (
          // eslint-disable-next-line @next/next/no-img-element -- a local blob, nothing to optimise
          <img src={failed ? photoUrl : url} alt={failed ? `Photo of ${brief.product}` : `Social media post for ${brief.product}: ${text}`} className="size-full object-cover" />
        ) : (
          <div className="shimmer grid size-full place-items-center text-soft">Laying out the post…</div>
        )}
      </div>
      <figcaption className="grid gap-4 px-2 pt-4 pb-1">
        {failed ? (
          <p role="status" className="text-soft">The text couldn&apos;t be added, so this is the photo on its own.</p>
        ) : (
          <div>
            <label htmlFor="headline" className="mb-2 block font-semibold">Headline on the image</label>
            <input
              id="headline"
              value={headline}
              maxLength={90}
              autoComplete="off"
              onChange={(event) => setHeadline(event.target.value)}
              className="min-h-12 w-full rounded-lg border-[1.5px] border-line bg-field px-4 transition hover:border-cobalt focus:border-cobalt focus:bg-white focus:ring-3 focus:ring-cobalt/15 focus:outline-none"
            />
          </div>
        )}
        {own && (
          <label className="flex min-h-11 items-center gap-3 font-semibold">
            <input type="checkbox" checked={whole} onChange={(event) => setWhole(event.target.checked)} className="size-5 accent-cobalt" />
            Show the whole photo
          </label>
        )}
        <p className="text-[.95rem] text-soft">{own ? "Your photo stays on this device" : "AI photo, not your real product"}</p>
        {alert}
        <div className="flex flex-wrap gap-3">
          {picker}
          {own && aiPhoto && <button type="button" onClick={() => setOwn("")} className={BUTTON}>Use the AI photo</button>}
          {(url || failed) && <a href={failed ? photoUrl : url} download={`${fileName}-post.jpg`} className={BUTTON}>Download post image</a>}
        </div>
      </figcaption>
    </figure>
  );
}
