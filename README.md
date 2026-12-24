# GenCopy

**Live site:** [gencopy-studio.vercel.app](https://gencopy-studio.vercel.app)

GenCopy is an AI marketing studio. Enter a product name and target audience, pick a content type and tone, and it writes the marketing copy and creates a matching concept image.

It uses open-weight models through hosted APIs that offer free usage allowances.

## Features

- **Four content types:** social media post, product description, promotional email and ad slogans
- **Three tones:** Professional, Persuasive and Friendly
- **Key features or keywords:** optional, treated as facts and worked into the copy
- **Social post images:** a ready-to-post image in post (4:5), square or story (9:16) size, with your headline, product name and features on an AI photo. The headline can be edited, and you can use your own product photo, which never leaves your device
- **Quick edits:** make a draft shorter, more fun, or give it a new headline without starting again. The image is kept
- **Recent drafts:** your last 8 drafts are saved in your browser, so a refresh doesn't lose them
- **Your brand:** add a logo and colour to post images. Both are saved in your browser only
- **Share button:** on phones that support it, sends the post image straight to other apps
- **Concept images:** optional, downloadable, and made separately so a failure never affects your copy
- **Copy text:** one click gives you clean text without markdown symbols
- **Responsive and accessible:** works on phones, with a keyboard, and with reduced motion

## Tech stack

| Part | Technology |
|---|---|
| Framework | Next.js (App Router), React, TypeScript |
| Styling | Tailwind CSS |
| Text generation | [`openai/gpt-oss-120b`](https://console.groq.com/docs/model/openai/gpt-oss-120b) on Groq, with [`openai/gpt-oss-20b`](https://console.groq.com/docs/model/openai/gpt-oss-20b) as a backup when it is busy or over its limit |
| Image generation | [FLUX.1 schnell](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/) on Cloudflare Workers AI |

## Getting started

You need [Node.js](https://nodejs.org) 22.18 or newer, a [Groq](https://console.groq.com) account, and a [Cloudflare](https://dash.cloudflare.com) account if you want images.

```bash
git clone https://github.com/abdulrehaan/GC.git
cd GC
npm install
```

Copy `.env.example` to a new file named `.env` and fill in your keys:

| Variable | Required | Where to get it |
|---|---|---|
| `GROQ_API_KEY` | Yes | [Groq console](https://console.groq.com/keys) → API Keys |
| `CLOUDFLARE_ACCOUNT_ID` | For images | Cloudflare dashboard → Workers AI → REST API |
| `CLOUDFLARE_API_TOKEN` | For images | Same page → create a Workers AI API token |

`.env` is ignored by Git. The keys are only used on the server and are never sent to the browser.

```bash
npm run dev
```

Open http://localhost:3000. Press **Ctrl + C** in the terminal to stop.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app for development |
| `npm run build` | Builds the app for production and checks types |
| `npm start` | Runs the production build |
| `npm test` | Runs the unit tests |

## Project structure

```text
GC/
├── app/
│   ├── page.tsx             Page content
│   ├── layout.tsx           Fonts and page details
│   ├── globals.css          Theme colours and animations
│   └── api/
│       ├── copy/route.ts    Writes the copy with Groq
│       └── image/route.ts   Makes the image with Cloudflare
├── components/
│   ├── Studio.tsx           The brief form and generation flow
│   ├── Draft.tsx            The draft, copy button and image
│   ├── MiniLayout.tsx       Content type previews
│   └── Reveal.tsx           Scroll animation
├── lib/
│   ├── options.ts           Content types, tones and input checks
│   ├── prompt.ts            Prompts for each content type and tone
│   ├── image-prompt.ts      Image prompt
│   ├── rate-limit.ts        Limit per visitor
│   └── text.ts              Text clean-up
└── tests/                   Unit tests
```

## Limitations

- The AI can guess at features you didn't mention. Check all copy against the real product before publishing it.
- AI images are concepts, not photos of your product. For social posts, use your own photo if you are advertising a real product.
- Free allowances are limited, shared by everyone using your deployment, and can change. See [Groq rate limits](https://console.groq.com/docs/rate-limits) and [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/).
- Each visitor can make 5 drafts or edits and 5 images every 10 minutes. The count is kept in server memory, so it is approximate on hosts that run several servers.
- Your brief is sent to Groq, and to Cloudflare when images are on. Don't enter confidential information.

## Author

Mohammed Abdul Rehaan ([@abdulrehaan](https://github.com/abdulrehaan))
