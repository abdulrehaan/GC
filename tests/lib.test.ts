import assert from "node:assert/strict";
import { test } from "node:test";
import { send } from "../lib/connection.ts";
import { INK, isColor, textOn } from "../lib/brand.ts";
import { firstAvailable } from "../lib/fallback.ts";
import { createImagePrompt } from "../lib/image-prompt.ts";
import { EDITS, FORMATS, TONES, editsFor, parseBrief, parseEdit } from "../lib/options.ts";
import { createEditPrompt, createPrompt } from "../lib/prompt.ts";
import { createLimiter, visitorId } from "../lib/rate-limit.ts";
import { MAX_RECENT, parseRecent } from "../lib/recent.ts";
import { shorten, wrap } from "../lib/post-image.ts";
import { cleanDraft, featureList, hookOf, partial, toPlainText } from "../lib/text.ts";

const input = { product: " Crème  Brûlée Kit ", audience: "Home cooks", features: "4 ramekins, $19.99", format: "Ad Slogans", tone: "Friendly" };

test("a valid brief is tidied and keeps accents and prices", () => {
  const result = parseBrief(input);
  assert.ok("brief" in result);
  assert.equal(result.brief.product, "Crème Brûlée Kit");
  assert.equal(result.brief.features, "4 ramekins, $19.99");
});

test("bad briefs are rejected", () => {
  for (const bad of [null, "text", {}, { ...input, product: "  " }, { ...input, audience: 5 }, { ...input, tone: "Angry" }, { ...input, format: "x" }, { ...input, product: "a".repeat(121) }]) {
    assert.ok("error" in parseBrief(bad), JSON.stringify(bad));
  }
});

test("every format and tone has a prompt", () => {
  for (const format of FORMATS) {
    for (const tone of TONES) {
      const prompt = createPrompt({ product: "Lamp", audience: "Students", features: "", format, tone });
      assert.ok(!prompt.includes("undefined"));
      assert.ok(prompt.includes("none given"));
    }
  }
});

test("prices and numbers never reach the image prompt", () => {
  const cases: [string, string][] = [
    ["3 brightness levels, USB charging, $24.99", "brightness levels, USB charging"],
    ["$1,299, oak top", "oak top"],
    ["Rs. 499, 50% off, cotton", "cotton"],
    ["5 dollars, 4 ramekins", "ramekins"],
  ];
  for (const [features, expected] of cases) {
    assert.ok(createImagePrompt("Lamp", features).startsWith(`Studio product photograph of Lamp with ${expected}.`), features);
  }
  assert.ok(createImagePrompt("Lamp", "₹999").startsWith("Studio product photograph of Lamp."));
});

test("drafts are cleaned", () => {
  assert.equal(cleanDraft("Wow!! Buy <b>now</b>!", "Professional"), "Wow. Buy now.");
  assert.equal(cleanDraft("Wow!!", "Friendly"), "Wow!!");
  assert.equal(cleanDraft("Under <5 minutes > ok", "Friendly"), "Under <5 minutes > ok");
});

test("a partly shown draft is always valid", () => {
  const raw = "**Hi there** 📚 ok";
  assert.equal(partial(raw, 1), "");
  assert.equal(partial(raw, 6), "**Hi t**");
  assert.equal(partial(raw, 11), "**Hi there**");
  assert.equal(partial(raw, 14), "**Hi there** ");
  assert.equal(partial(raw, 99), raw);
});

test("copied text has no markdown symbols", () => {
  assert.equal(toPlainText("**Hook**  \n\n- one\n- **two** *now*\n\n#DeskLamp 5 * 3"), "Hook\n\n• one\n• two now\n\n#DeskLamp 5 * 3");
});

test("each visitor gets a limited number of turns per window", () => {
  const take = createLimiter(2, 10 * 60_000);
  assert.ok(take("a", 0).ok);
  assert.ok(take("a", 60_000).ok);
  assert.deepEqual(take("a", 120_000), { ok: false, minutes: 8 });
  assert.ok(take("b", 120_000).ok, "other visitors are unaffected");
  assert.ok(take("a", 600_000).ok, "the oldest turn has expired");
  assert.ok(!take("a", 600_001).ok);
});

test("a refunded turn can be used again", () => {
  const take = createLimiter(1, 60_000);
  const turn = take("a", 0);
  assert.ok(turn.ok);
  turn.refund();
  turn.refund();
  assert.ok(take("a", 1).ok);
  assert.ok(!take("a", 2).ok);
});

test("visitors are identified by address", () => {
  const id = (value?: string) => visitorId(new Headers(value ? { "x-forwarded-for": value } : {}));
  assert.equal(id("1.2.3.4, 5.6.7.8"), "1.2.3.4");
  assert.equal(id("2001:db8:1:2:aaaa::1"), id("2001:db8:1:2:bbbb::9"));
  assert.equal(id("::ffff:1.2.3.4"), "::ffff:1.2.3.4");
  assert.equal(id(), "unknown");
});

test("the headline is the draft's opening line", () => {
  assert.equal(hookOf("**Light up your desk! 📚**\n\nMore text"), "Light up your desk!");
  assert.equal(hookOf("**3 levels, 1 lamp ❤️**"), "3 levels, 1 lamp");
  assert.equal(hookOf(""), "");
  const long = hookOf("word ".repeat(40));
  assert.ok(long.length <= 90 && long.endsWith("word"));
});

test("features are listed as typed and prices stay whole", () => {
  assert.deepEqual(featureList("oak top, $1,299, ₹1,49,999, extra"), ["oak top", "$1,299", "₹1,49,999"]);
  assert.deepEqual(featureList(""), []);
});

test("post text always fits its width", () => {
  const measure = (text: string) => text.length;
  assert.deepEqual(wrap("one two three", 7, measure), ["one two", "three"]);
  assert.deepEqual(wrap("abcdefghij k", 4, measure), ["abcd", "efgh", "ij k"]);
  assert.equal(shorten("abcdef", 4, measure), "abc…");
});

test("social posts get a photo in a real setting", () => {
  assert.ok(createImagePrompt("Lamp", "$5", "Social Media Post").startsWith("Candid photograph of a lamp, in"));
});

test("text stays readable on any brand colour", () => {
  for (const light of ["#ffd83d", "#ffffff", "#7fd1ae"]) assert.equal(textOn(light), INK);
  for (const dark of ["#000000", "#1d31bd", "#8f1d1d"]) assert.equal(textOn(dark), "#ffffff");
  assert.ok(isColor("#A1b2C3"));
  for (const bad of ["red", "#fff", null, "#12345g"]) assert.ok(!isColor(bad));
});

test("edits are checked before use", () => {
  assert.deepEqual(parseEdit({}, "Ad Slogans"), {});
  assert.deepEqual(parseEdit({ edit: { kind: "Shorter", draft: " Hi " } }, "Ad Slogans"), { edit: { kind: "Shorter", draft: "Hi" } });
  for (const edit of [null, "x", {}, { kind: "Rude", draft: "Hi" }, { kind: "Shorter", draft: " " }, { kind: "Shorter", draft: 5 }, { kind: "Shorter", draft: "a".repeat(4001) }, { kind: "New headline", draft: "Hi" }]) {
    assert.ok("error" in parseEdit({ edit }, "Ad Slogans"), JSON.stringify(edit)?.slice(0, 60));
  }
});

test("every edit prompt has the draft, the facts and no gaps", () => {
  for (const format of FORMATS) {
    for (const kind of editsFor(format)) {
      const prompt = createEditPrompt({ product: "Lamp", audience: "Students", features: "$5", format, tone: "Friendly" }, { kind, draft: "My draft" });
      assert.ok(!prompt.includes("undefined") && prompt.includes("My draft") && prompt.includes("$5") && prompt.includes("FACTS"));
    }
  }
  assert.equal(EDITS.length, 3);
});

test("saved drafts survive damaged storage", () => {
  const good = { id: "1", time: 1, brief: { ...input, product: "Lamp" }, text: "Hi" };
  assert.deepEqual(parseRecent(JSON.stringify([good, null, 5, { ...good, text: "" }, { ...good, brief: {} }, { ...good, time: "x" }])), [good]);
  for (const bad of [null, "", "{", "{}", "null"]) assert.deepEqual(parseRecent(bad), []);
  assert.equal(parseRecent(JSON.stringify(Array(20).fill(good))).length, MAX_RECENT);
});

test("the backup model is used only when it can help", async () => {
  const rules = { canRetry: (e: unknown) => e !== "bad key", waitOf: (e: unknown) => (typeof e === "number" ? e : Infinity) };
  const run = (answers: Record<string, unknown>) => {
    const tried: string[] = [];
    const call = async (model: string) => {
      tried.push(model);
      if (answers[model] !== "ok") throw answers[model];
      return "text";
    };
    return firstAvailable(["big", "small"], call, rules).then(({ model }) => ({ model, tried }), (error) => ({ error, tried }));
  };
  assert.deepEqual(await run({ big: "ok" }), { model: "big", tried: ["big"] });
  assert.deepEqual(await run({ big: 900, small: "ok" }), { model: "small", tried: ["big", "small"] });
  assert.deepEqual(await run({ big: 900, small: 5 }), { error: 5, tried: ["big", "small"] });
  assert.deepEqual(await run({ big: 5, small: 900 }), { error: 5, tried: ["big", "small"] });
  assert.deepEqual(await run({ big: "bad key", small: "ok" }), { error: "bad key", tried: ["big"] });
});

test("a dead connection is swapped for a fresh one, and the request is sent once", async () => {
  for (const alive of [true, false]) {
    const sent: (string | undefined)[] = [];
    const fake = ((url: string, init: RequestInit) => {
      if (url === "/api/copy") {
        sent.push(init.credentials);
        return Promise.resolve(new Response("ok"));
      }
      return alive
        ? Promise.resolve(new Response())
        : new Promise((_, reject) => {
            const hold = setTimeout(() => {}, 1000); // Keeps the test running until the check times out
            init.signal!.addEventListener("abort", () => (clearTimeout(hold), reject(init.signal!.reason)));
          });
    }) as typeof fetch;
    await send("/api/copy", { method: "POST" }, fake, 20);
    assert.deepEqual(sent, [alive ? "same-origin" : "omit"]);
  }
});
