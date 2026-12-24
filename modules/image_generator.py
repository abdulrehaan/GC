import base64
import re
from io import BytesIO

import requests
from PIL import Image

from config import CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN

MODEL = "@cf/black-forest-labs/flux-1-schnell"  # Open model (Apache 2.0)
MAX_PROMPT_CHARS = 2048
# Prices and discounts get painted onto the image, often with wrong digits
PRICE = re.compile(
    r"(?:[$€£₹]|\b(?:Rs\.?|USD|INR|EUR|GBP))\s*\d[\d,.]*"
    r"|\d[\d,.]*\s*(?:[$€£₹]|%(?:\s*off)?|(?:USD|INR|EUR|GBP|rupees|dollars)\b)",
    re.IGNORECASE,
)


def generate_product_image(product_name, keywords=""):
    """Return a PIL image, or None if it could not be generated."""
    if not CLOUDFLARE_ACCOUNT_ID or not CLOUDFLARE_API_TOKEN:
        print("Image generation skipped: Cloudflare keys are missing from .env")
        return None

    prompt = (
        f"Realistic studio product photo of {product_name}, "
        "white background, soft lighting, no text or logos."
    )
    keywords = ", ".join(k.strip() for k in PRICE.sub("", keywords).split(",") if k.strip())
    if keywords:
        prompt += f" Related keywords: {keywords}"
    prompt = prompt[:MAX_PROMPT_CHARS]

    # The image is optional, so a failure must not block the copy
    try:
        response = requests.post(
            f"https://api.cloudflare.com/client/v4/accounts/{CLOUDFLARE_ACCOUNT_ID}/ai/run/{MODEL}",
            headers={"Authorization": f"Bearer {CLOUDFLARE_API_TOKEN}"},
            json={"prompt": prompt, "steps": 4},
            timeout=60,
        )
        if response.status_code != 200:
            print(f"Image generation failed: HTTP {response.status_code}")
            return None

        image = Image.open(BytesIO(base64.b64decode(response.json()["result"]["image"])))
        image.load()
        return image
    except (requests.RequestException, OSError, ValueError, KeyError, TypeError) as e:
        print(f"Image generation failed: {type(e).__name__}")
        return None
