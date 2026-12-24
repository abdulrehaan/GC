import type { Brief, Format, Tone } from "./options.ts";

const TONE_GUIDES: Record<Tone, string> = {
  Professional: "Confident, clear and polished. No slang, no emojis, no exclamation marks.",
  Persuasive: "Benefit-led and energetic, with a strong reason to act. At most 3 emojis.",
  Friendly: "Warm, conversational and upbeat, like advice from a friend. At most 4 emojis.",
};

const FORMAT_GUIDES: Record<Format, string> = {
  "Social Media Post": `Write ONE social media post of 80-150 words.
- Open with a one-line bold hook.
- Follow with a short paragraph, then 3-4 benefit bullets.
- End with a call to action, then a final line of 4-6 relevant hashtags.`,
  "Product Description": `Write ONE product description of 100-160 words for an online store page.
- Open with a bold one-line headline.
- Follow with a short paragraph on who it is for and why it helps.
- Then list 3-5 bullets, each on a benefit this kind of product typically offers.
- End with one closing sentence. No hashtags.`,
  "Promotional Email": `Write ONE promotional email of 120-200 words.
- First line: "**Subject:** " followed by a subject line under 60 characters.
- Then a greeting, a short opening, 3-4 benefit bullets, a call to action and a sign-off.
- Do not use placeholders such as [Name] or [Link]. No hashtags.`,
  "Ad Slogans": `Write exactly 5 different ad slogans as a numbered list.
- Each slogan is at most 8 words, catchy, and built on one idea or feature. Do not list features or prices.
- Output only the list: no headline, explanation, emojis or hashtags.`,
};

export function createPrompt({ product, audience, features, format, tone }: Brief): string {
  return `PRODUCT DETAILS
Product: ${product}
Audience: ${audience}
Key features and keywords: ${features || "none given"}

TASK
${FORMAT_GUIDES[format]}

TONE: ${tone}
${TONE_GUIDES[tone]}

FACTS (most important)
- The key features and keywords above are true facts about the product. Build the copy around them and keep numbers exactly as written.
- Beyond those, you only know the product name and audience. Work out what kind of product it is from them.
- Mention every feature and price given (except in ad slogans). Base the bullets on them. Use fewer bullets rather than inventing a feature.
- Write about what this kind of product is generally used for and how that helps the audience. Keep it general.
- Never state specifics you were not given: materials, sizes, colours, technical specs, included items, numbers, prices, discounts, guarantees, delivery terms, certifications, reviews or results.
- Never claim limited stock, a deadline, popularity, or health or performance results unless stated above.
- Do not mention buttons, links or a company or team name. Sign off emails with only "Best regards".
- Before answering, check every sentence and remove any specific claim the details above do not support.

OUTPUT
- Plain markdown only, no HTML.
- Work the keywords in naturally for SEO, if any are given.
- Output only the requested ${format}: no notes, alternatives or extra content types.
`;
}
