# GenCopy

GenCopy is an AI marketing studio built with Streamlit. Enter a product name and target audience, pick a tone and a content type, and it writes the marketing copy and creates a matching concept image.

It uses open-weight models through hosted APIs that offer free usage allowances.

## Features

- **Four content types:** social media post, product description, promotional email and ad slogans
- **Three tones:** Professional, Persuasive and Friendly
- **Key features or keywords:** optional, treated as facts and worked into the copy
- **Product images:** optional AI-generated concept images that you can download as PNG
- **Minimal input:** no product description needed, the app writes it for you
- **Cautious prompts:** the model is told to avoid specific claims you did not provide
- **Independent image step:** if the image fails, you still get your copy

## Tech stack

| Part | Technology |
|---|---|
| App and interface | Python, Streamlit |
| Text generation | [`openai/gpt-oss-120b`](https://console.groq.com/docs/model/openai/gpt-oss-120b) on Groq |
| Image generation | [FLUX.1 schnell](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/) on Cloudflare Workers AI |
| Image handling | Pillow |
| Configuration | python-dotenv |

## How it works

```text
Product details
      ↓
Tidy the input            modules/preprocessing.py
      ↓
Build the prompt          modules/prompt_engineering.py
      ↓
Generate the copy         modules/ai_generator.py      → Groq
      ↓
Apply tone rules          modules/rules.py
      ↓
Generate the image        modules/image_generator.py   → Cloudflare (optional)
      ↓
Show the result           app.py
```

## Getting started

### 1. Requirements

- Python 3.13 (the version this project is tested with)
- A [Groq](https://console.groq.com) account
- A [Cloudflare](https://dash.cloudflare.com) account, only if you want images

### 2. Clone the repository

```bash
git clone https://github.com/abdulrehaan/GC.git
cd GC
```

### 3. Create a virtual environment and install the packages

Windows (PowerShell):

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

macOS or Linux:

```bash
python3.13 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
```

### 4. Add your API keys

Create a file named `.env` in the project folder:

```env
GROQ_API_KEY=your_groq_api_key
CLOUDFLARE_ACCOUNT_ID=your_cloudflare_account_id
CLOUDFLARE_API_TOKEN=your_cloudflare_api_token
```

| Variable | Required | Where to get it |
|---|---|---|
| `GROQ_API_KEY` | Yes | [Groq console](https://console.groq.com/keys) → API Keys |
| `CLOUDFLARE_ACCOUNT_ID` | For images | Cloudflare dashboard → Workers AI → REST API |
| `CLOUDFLARE_API_TOKEN` | For images | Same page → create a Workers AI API token |

`.env` is listed in `.gitignore`. Never commit it or share your keys.

### 5. Run the app

Windows (PowerShell):

```powershell
.\.venv\Scripts\python.exe -m streamlit run app.py
```

macOS or Linux:

```bash
.venv/bin/python -m streamlit run app.py
```

Open http://localhost:8501 in your browser. Press **Ctrl + C** in the terminal to stop the app.

## Project structure

```text
GC/
├── app.py                     Streamlit interface and main flow
├── config.py                  Loads settings from .env
├── modules/
│   ├── preprocessing.py       Tidies the user's input
│   ├── prompt_engineering.py  Prompts for each content type and tone
│   ├── ai_generator.py        Text generation with Groq
│   ├── rules.py               Tone rules applied after generation
│   ├── image_generator.py     Image generation with Cloudflare
│   └── ui.py                  Hero, format cards and other page sections
├── assets/style.css           Styles, hover effects and scroll animations
├── .streamlit/config.toml     Theme colours
├── requirements.txt
└── README.md
```

## Troubleshooting

| Problem | What to try |
|---|---|
| `ModuleNotFoundError` | Install the packages and run the app with the same Python, as shown above |
| `Groq API error` | Check `GROQ_API_KEY` and your usage limits in the Groq console |
| `Image generation unavailable` | Check both Cloudflare values and your daily allowance, then restart the app. The terminal shows the reason |

## Limitations

- The AI only sees the product name, audience and keywords, so it may guess typical features. Adding real key features reduces this. Check all copy against the real product before publishing it.
- Images are AI-generated concepts, not photos of your actual product. Text and logos in them may be wrong.
- Free allowances are limited and can change. See [Groq rate limits](https://console.groq.com/docs/rate-limits) and [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/).
- Product details are sent to Groq, and to Cloudflare when images are on. Don't enter confidential information.

## Possible improvements

- Saved history of generated content
- Export to a document or text file
- More languages and content types
- Automated tests

## Author

Mohammed Abdul Rehaan ([@abdulrehaan](https://github.com/abdulrehaan))
