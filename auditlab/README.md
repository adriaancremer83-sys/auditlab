# AuditLab — Business Intelligence Tool

Paste any South African business URL. Get a full intel report in 60 seconds.

## What it does
- Finds the business owner & contact details
- Analyses their current website gaps
- Identifies revenue they're not capturing
- SEO audit with quick wins
- Competitor research
- Builds your exact opening pitch

## Deploy to Netlify (5 minutes)

1. Push this folder to a GitHub repo
2. Go to netlify.com → Add new site → Import from Git
3. Build command: `npm run build`
4. Publish directory: `dist`
5. Add environment variable: `VITE_ANTHROPIC_KEY=your-key-here`
6. Deploy

## Self-hosting with your API key

In `src/App.jsx`, find the fetch call and update the headers:
```js
headers: {
  "Content-Type": "application/json",
  "x-api-key": import.meta.env.VITE_ANTHROPIC_KEY,
  "anthropic-version": "2023-06-01",
  "anthropic-dangerous-direct-browser-calls": "true",
},
```

## Local development
```bash
npm install
npm run dev
```

## Claude Code (next level)
Install Claude Code: `npm install -g @anthropic-ai/claude-code`
Then run `claude` in this folder to add features conversationally.
