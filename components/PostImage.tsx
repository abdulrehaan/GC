"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { DEFAULT_COLOR, loadBrand, readLogo, saveBrand, type Brand } from "@/lib/brand";
import type { Brief } from "@/lib/options";
import { SIZES, drawPost, type Size } from "@/lib/post-image";
import { featureList } from "@/lib/text";

type Props = { aiPhoto: string; problem: string; brief: Brief; hook: string; fileName: string };

const BUTTON = "inline-flex min-h-11 items-center rounded-lg border-[1.5px] border-line px-4 font-semibold text-deep transition-colors hover:border-cobalt hover:bg-field";

/** A photo with the headline, product name and features set as real text. */
export function PostImage({ aiPhoto, problem, brief, hook, fileName }: Props) {
  const [headline, setHeadline] = useState(hook);
  const [lastHook, setLastHook] = useState(hook);
  if (hook !== lastHook) {
    // A quick edit wrote a new opening line
    setLastHook(hook);
    setHeadline(hook);
  }
  const [own, setOwn] = useState(""); // The visitor's photo, which is never uploaded
  const [whole, setWhole] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [size, setSize] = useState<Size>("Post");
  const [brand, setBrand] = useState<Brand>(loadBrand); // Only shown after a draft, so never on the server
  const [logoError, setLogoError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  const photoUrl = own || aiPhoto;
  const text = headline.trim() || brief.product;

  useEffect(() => {
    if (!photoUrl) return;
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const blob = await drawPost({ size, brand, photoUrl, whole, headline: text, product: brief.product, features: featureList(brief.features) });
        if (!current) return;
        setFile(new File([blob], `${fileName}-${size.toLowerCase()}.jpg`, { type: "image/jpeg" }));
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
  }, [photoUrl, whole, text, brief, size, brand, fileName]);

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

  function changeBrand(change: Partial<Brand>) {
    const next = { ...brand, ...change };
    setBrand(next);
    saveBrand(next);
  }

  async function chooseLogo(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const logoFile = input.files?.[0];
    if (!logoFile) return;
    try {
      changeBrand({ logo: await readLogo(logoFile) });
      setLogoError("");
    } catch {
      setLogoError("That logo couldn't be opened. Try a PNG or JPG.");
    }
    input.value = "";
  }

  // Phones can send the image straight to WhatsApp, Instagram and other apps
  const canShare = file && !failed && window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] });
  // Closing the share menu also rejects, so there is nothing to report
  const share = () => file && navigator.share({ files: [file] }).catch(() => {});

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
      <div className={`mx-auto overflow-hidden rounded-sm bg-desk ${size === "Story" ? "max-w-[340px]" : ""}`} style={{ aspectRatio: `${SIZES[size].width} / ${SIZES[size].height}` }}>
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
        {!failed && (
          <>
            <fieldset>
              <legend className="mb-2 font-semibold">Size</legend>
              <div className="grid grid-cols-3 gap-1 rounded-lg border-[1.5px] border-line bg-field p-1">
                {(Object.keys(SIZES) as Size[]).map((option) => (
                  <label key={option}>
                    <input type="radio" name="size" value={option} checked={size === option} onChange={() => setSize(option)} className="peer sr-only" />
                    <span className="grid min-h-11 place-items-center rounded-md text-[.95rem] font-medium text-soft transition-colors duration-200 peer-checked:bg-marker peer-checked:font-semibold peer-checked:text-ink peer-focus-visible:outline-3 peer-focus-visible:outline-ink hover:text-ink">{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 font-semibold">Your brand</legend>
              <div className="flex flex-wrap items-center gap-3">
                <label className={`${BUTTON} gap-2.5 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink`}>
                  <input type="color" value={brand.color} onChange={(event) => changeBrand({ color: event.target.value })} className="size-6 cursor-pointer" />
                  Colour
                </label>
                <label className={`${BUTTON} has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink`}>
                  <input type="file" accept="image/*" onChange={chooseLogo} className="sr-only" />
                  {brand.logo ? "Change logo" : "Add logo"}
                </label>
                {(brand.logo || brand.color !== DEFAULT_COLOR) && (
                  <button type="button" onClick={() => changeBrand({ color: DEFAULT_COLOR, logo: "" })} className="min-h-11 font-semibold text-deep underline underline-offset-4">Reset</button>
                )}
              </div>
              <p className="mt-2 text-[.95rem] text-soft">Saved in this browser for next time.</p>
              {logoError && <p role="alert" className="mt-2 font-medium text-[#8f1d1d]">{logoError}</p>}
            </fieldset>
          </>
        )}
        {!failed && (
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
          {(url || failed) && <a href={failed ? photoUrl : url} download={failed ? `${fileName}.jpg` : file?.name} className={BUTTON}>Download post image</a>}
          {canShare && <button type="button" onClick={share} className={BUTTON}>Share image</button>}
        </div>
      </figcaption>
    </figure>
  );
}
