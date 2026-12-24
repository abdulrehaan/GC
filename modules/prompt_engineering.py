TONE_GUIDES = {
    "Professional": "Confident, clear and polished. No slang, no emojis, no exclamation marks.",
    "Persuasive": "Benefit-led and energetic, with a strong reason to act. At most 3 emojis.",
    "Friendly": "Warm, conversational and upbeat, like advice from a friend. At most 4 emojis.",
}

FORMAT_GUIDES = {
    "Social Media Post": """Write ONE social media post of 80-150 words.
- Open with a one-line bold hook.
- Follow with a short paragraph, then 3-4 benefit bullets.
- End with a call to action, then a final line of 4-6 relevant hashtags.""",
    "Product Description": """Write ONE product description of 100-160 words for an online store page.
- Open with a bold one-line headline.
- Follow with a short paragraph on who it is for and why it helps.
- Then list 3-5 bullets, each linking a stated feature to its benefit.
- End with one closing sentence. No hashtags.""",
    "Promotional Email": """Write ONE promotional email of 120-200 words.
- First line: "**Subject:** " followed by a subject line under 60 characters.
- Then a greeting, a short opening, 3-4 benefit bullets, a call to action and a sign-off.
- Do not use placeholders such as [Name] or [Link]. No hashtags.""",
    "Ad Slogan": """Write exactly 5 different ad slogans as a numbered list.
- Each slogan is at most 8 words.
- Output only the list: no headline, explanation, emojis or hashtags.""",
}


def create_prompt(data, tone, content_type):
    keywords = data["keywords"] or "none given"

    return f"""PRODUCT DETAILS
Product: {data["product"]}
Description: {data["description"]}
Audience: {data["audience"]}
SEO keywords: {keywords}

TASK
{FORMAT_GUIDES[content_type]}

TONE: {tone}
{TONE_GUIDES[tone]}

FACTS (most important)
- The product details above are the only facts you know about this product.
- Never add features, materials, included items, numbers, prices, discounts, guarantees, delivery terms, reviews or results that are not stated there.
- Never claim limited stock, a deadline or popularity unless it is stated there.
- Do not add plausible-sounding extras. Unless stated, avoid claims about health or comfort (e.g. "reduces eye strain"), quality (e.g. "flicker-free", "long-lasting", "sleek"), ease or speed (e.g. "foolproof", "in minutes"), completeness (e.g. "everything you need") and outcomes (e.g. "better grades").
- Do not mention buttons, links or a company or team name. Sign off emails with only "Best regards".
- Before answering, check every sentence and remove any claim the product details do not support.
- If there are few details, write less and use fewer bullets. Describe how the stated features help the audience instead of inventing new ones.

OUTPUT
- Plain markdown only, no HTML.
- Use the SEO keywords naturally, if any are given.
- Output only the requested {content_type}: no notes, alternatives or extra content types.
"""
