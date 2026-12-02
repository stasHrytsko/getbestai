# GetBestAI — AI agent vs human cost calculator

A tool for AI studios and their clients: should an AI agent do this work, and if so, which one. Four inputs (type of work, volume per day, staff cost per hour, minutes per task) give a one-line verdict: how much an agent saves a month and from what volume it pays off, or why it doesn't pay off. Everything else (message length, instructions, which models, handoffs and checks, fixed costs) sits under "Refine the estimate" with sensible defaults per type of work.

People are counted in whole salaries (one person covers 7 h a day, up to 22 days a month), so the savings are money that actually leaves the payroll; staff time left over with AI is shown separately. A one-off setup cost gives the payback period (good up to 6 months, too long over 12) and the net result for year one. Under the answer, the key assumptions (handoffs, checks, fixed costs) can be changed in place, with the handoff share at which AI stops paying off.

It counts what a real setup costs, not just tokens: the model cost (every dialog turn re-sends instructions, reference info and the conversation so far), people time on handoffs and review, retries and fixed costs. It shows cost per unit and per result, monthly savings, break-even volume, staff time freed, people needed per day and on staff (7 h a day, up to 22 days a month per person), and where the money with AI goes: model bill, staff time, fixed costs. Every estimate can be shared as a link (`?s=` holds the inputs). The cost model lives in `src/costModel.js`.

Model prices and quality scores come from the [Artificial Analysis](https://artificialanalysis.ai) API — the free-tier list `GET /api/v2/language/models/free`, read page by page until `pagination.has_more` is false (`lib/aaModels.js`).

## When the API is down

- `api/models.js` sets edge caching: fresh for an hour, served stale for up to a week if the API fails.
- The browser keeps the last live list and uses it, with its date, when the API is unreachable.
- As a last resort the app uses `src/modelSnapshot.js`. Refresh it from the live API with:

```bash
ARTIFICIAL_ANALYSIS_API_KEY=your_key npm run snapshot
```

## Checking the API data

`analyze-api.js` pulls every model and reports which fields are actually populated:

```bash
ARTIFICIAL_ANALYSIS_API_KEY=your_key node analyze-api.js
```

## Stack

React 18, Vite, lucide-react icons. Installable PWA with a service worker. `api/models.js` is a serverless function that proxies the Artificial Analysis API so the key stays on the server.

## Run locally

```bash
npm install
npm run dev
```

Production build: `npm run build`.
