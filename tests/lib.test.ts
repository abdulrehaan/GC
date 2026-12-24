import assert from "node:assert/strict";
import { test } from "node:test";
import { createImagePrompt } from "../lib/image-prompt.ts";
import { FORMATS, TONES, parseBrief } from "../lib/options.ts";
import { createPrompt } from "../lib/prompt.ts";
import { cleanDraft, partial, toPlainText } from "../lib/text.ts";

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
