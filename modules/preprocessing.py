import re

def clean_text(text: str) -> str:
    # Only tidy whitespace: prices, accents, casing and non-English text matter
    return re.sub(r"\s+", " ", text).strip()

def preprocess_inputs(product, audience, keywords):
    return {
        "product": clean_text(product),
        "audience": clean_text(audience),
        "keywords": clean_text(keywords)
    }