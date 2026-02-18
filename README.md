# Opti-Brass — AI Content Improvement Advisor for Small Business

Removes the guesswork: discover which pages underperform, why visitors don’t convert, what to rewrite, and which keywords/opportunities you’re missing.

## What it does (POC)

- **Input:** Website URL
- **Process:** Crawls homepage + up to 5 internal pages, extracts headline, subheadline, CTA, page copy, meta title, and meta description
- **Output:** AI analysis with:
  - Value proposition clarity
  - CTA strength
  - Generic vs specific messaging
  - Content length
  - Trust signals
  - Rewrite suggestions, SEO opportunities, conversion tips

## Quick start

```bash
cd opti-Brass
cp .env.example .env
npm install
npm start
```

Open **http://localhost:3000**, enter a website URL, and click **Analyze site**.

## Optional: real AI analysis

By default the app uses **mock analysis** (rule-based). For real AI feedback:

1. Get an [OpenAI API key](https://platform.openai.com/api-keys).
2. In `.env` set:
   ```env
   OPENAI_API_KEY=sk-...
   ```
3. Restart the server.

## API

- **POST /api/scan**  
  Body: `{ "url": "https://example.com" }`  
  Returns: `{ success, scannedUrl, pageCount, pages: [{ url, extracted, analysis }] }`

## Project layout

```
opti-Brass/
├── package.json
├── .env.example
├── README.md
├── public/
│   └── index.html      # Simple scan UI
├── routes/
│   └── scan.js         # POST /api/scan
└── src/
    ├── app.js          # Express server
    ├── crawler.js      # Crawl homepage + top 5 pages
    ├── extractor.js    # Extract headline, CTA, meta, copy
    └── analyzer.js     # AI (OpenAI or mock) analysis
```

## License

MIT
