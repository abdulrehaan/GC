import type { CSSProperties } from "react";
import { Logo } from "@/components/Logo";
import { Reveal } from "@/components/Reveal";
import { Studio } from "@/components/Studio";

const PROOFS = [
  { kind: "Example email", title: "Brighten your study sessions", text: "Studying late? Light your desk and charge your phone from the same lamp.", at: "left-[2%] top-0 bg-white border-line", tilt: "-5deg", fan: "-10px, -14px", delay: "0.25s" },
  { kind: "Example social post", title: "One lamp. One less charger.", text: "Three brightness levels for reading, writing and everything after. #StudySetup", at: "right-0 top-[112px] bg-white border-line", tilt: "4deg", fan: "12px, -2px", delay: "0.4s" },
  { kind: "Example slogan", title: "Turn up light, turn down distractions.", text: "", at: "left-[8%] top-[250px] bg-marker border-marker", tilt: "-2deg", fan: "-6px, 16px", delay: "0.55s" },
];

const VOICES = [
  { tone: "Professional", line: "Three brightness levels and USB charging, in one desk lamp.", note: "Clear and polished. No emojis or exclamation marks." },
  { tone: "Persuasive", line: "Your desk deserves better light. Your phone deserves a charge.", note: "Leads with the benefit and gives a reason to act." },
  { tone: "Friendly", line: "Late one tonight? We'll keep the light on. 📚", note: "Warm and chatty, like advice from a friend." },
];

const STEPS = [
  { title: "Describe it briefly", text: "Enter the product name, the audience and any real features or prices." },
  { title: "Set the voice", text: "Pick a content type, then choose professional, persuasive or friendly." },
  { title: "Review and use", text: "Read the draft, check the facts, then copy the text and download the image." },
];

export default function Home() {
  return (
    <>
      <main className="mx-auto max-w-[1180px] px-5 sm:px-8">
        <section className="hero grid items-center gap-12 pt-8 pb-20 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <Logo animated className="mb-10 text-[1.75rem]" />
            <div className="hero-copy">
              <h1 className="text-[clamp(2.8rem,6.4vw,5rem)] font-extrabold">
                Name the product. <span className="mark">Get the ad.</span>
              </h1>
              <p className="mt-6 max-w-[44ch] text-xl leading-relaxed text-soft">
                Posts, product pages, emails and slogans, with a concept image to match. Tell us what it is and who it&apos;s for.
              </p>
              <a href="#studio" className="sweep mt-8 inline-flex min-h-13 items-center rounded-lg px-7 text-lg font-bold">
                Start a brief
              </a>
            </div>
          </div>
          <div className="proofs relative h-[390px]">
            {PROOFS.map((proof) => (
              <div key={proof.kind} className={`proof rounded-md border p-5 shadow-paper ${proof.at}`} style={{ "--tilt": proof.tilt, "--fan": proof.fan, animationDelay: proof.delay } as CSSProperties}>
                <p className={`text-sm font-semibold ${proof.text ? "text-soft" : "text-ink"}`}>{proof.kind}</p>
                <p className="mt-2 font-display text-[1.4rem] leading-tight font-bold tracking-tight">{proof.title}</p>
                {proof.text && <p className="mt-2 leading-normal text-soft">{proof.text}</p>}
              </div>
            ))}
          </div>
        </section>

        <Studio />

        <section className="pt-28">
          <Reveal>
            <h2 className="text-4xl font-bold sm:text-[2.6rem]">
              One lamp, <span className="mark">three voices</span>
            </h2>
            <p className="mt-3 max-w-[56ch] text-lg text-soft">The same product reads differently depending on who&apos;s talking. These are examples of each tone.</p>
          </Reveal>
          <div className="mt-9 grid gap-5 md:grid-cols-3">
            {VOICES.map((voice, i) => (
              <Reveal key={voice.tone} delay={i * 110}>
                <div className="flex h-full flex-col rounded-md border border-line bg-white p-6 transition duration-300 ease-settle hover:-translate-y-2 hover:border-cobalt hover:shadow-lift">
                  <h3 className="text-lg font-bold text-deep">{voice.tone}</h3>
                  <p className="mt-4 mb-6 font-display text-2xl leading-snug font-bold tracking-tight">{voice.line}</p>
                  <p className="mt-auto text-soft">{voice.note}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="pt-28">
          <Reveal>
            <h2 className="text-4xl font-bold sm:text-[2.6rem]">
              From brief to <span className="mark">finished draft</span>
            </h2>
          </Reveal>
          <ol className="mt-9 border-b-[1.5px] border-line">
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <Reveal from="-48px 0" delay={i * 80}>
                  <div className="grid grid-cols-[2.8rem_1fr] items-baseline gap-x-4 gap-y-2 border-t-[1.5px] border-line px-3 py-7 transition-all duration-300 ease-settle hover:bg-white hover:pl-7 md:grid-cols-[4.5rem_1fr_1.6fr]">
                    <span className="font-display text-4xl font-extrabold text-cobalt" aria-hidden>{i + 1}</span>
                    <h3 className="text-2xl font-bold">{step.title}</h3>
                    <p className="col-start-2 text-lg text-soft md:col-start-3">{step.text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        <Reveal className="mt-28">
          <section className="grid items-center gap-5 rounded-md bg-ink p-8 text-white sm:p-10 md:grid-cols-[1fr_1.3fr] md:gap-10">
            <h2 className="text-3xl font-bold sm:text-4xl">You get the final edit</h2>
            <p className="text-lg leading-relaxed text-[#ced6ee]">
              AI can guess at features you didn&apos;t mention. Check every claim against the real product before you publish.
            </p>
          </section>
        </Reveal>
      </main>
      <footer className="mx-auto max-w-[1180px] px-5 py-12 text-soft sm:px-8">
        <Logo className="mb-3 text-xl text-ink" />
        <br />
        Your brief is sent to Groq and Cloudflare to write the copy and make the image.
      </footer>
    </>
  );
}
