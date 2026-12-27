# Vibe2Value

Describe the creator you need in plain words and get a list ranked by **how well their content fits** and **how much they sell**.

**[Try it live](https://vibe2-value-rho.vercel.app/)**

![Vibe2Value search results with a chart of content fit against sales record](docs/screenshot.png)

## What it does

- **Searches by meaning.** "Calm and minimal" finds minimalist home creators, though no profile uses that phrase.
- **Lets you set the balance** between content fit and sales record, and re-ranks as you move the slider.
- **Explains every rank.** Open a creator to see the parts that add up to the score.
- **Saves a shortlist** you can compare and export as CSV.
- **Shares by link.** The address bar always holds the whole search.

The embedding model runs inside the app. There is no AI API, no key and no usage bill.

## How ranking works

1. `all-MiniLM-L6-v2` turns the brief into a 384-number vector, which is compared with every creator.
2. Creators below 70% of the best similarity are dropped, so a top seller in the wrong niche never appears.
3. `score = (1 - w) × fit + w × sales + brand bonus`, with `w = 0.6` by default. Both parts run from 0 to 1, and the brand bonus is at most 0.05.
4. Sales under $1,000 a month multiply the score by 0.6. Creators with no sales always come last.

It is all in [`ui/lib/ranking.ts`](ui/lib/ranking.ts). [DESIGN.md](DESIGN.md) explains the choices.

## Architecture

```
Browser ── Next.js on Vercel ── /api/search
                                  ├─ in process: model + 685 vectors (default)
                                  └─ Express API + PostgreSQL/pgvector (optional, set BACKEND_URL)
```

685 vectors are small enough to compare one by one in memory, so the site needs no database. The pgvector API ranks with the same code and is there for catalogs that outgrow memory. If it is set but does not answer, the app searches in process instead.

## Run it

Needs Node 22 (22.18 or later).

```bash
cd ui
npm install
npm run dev      # http://localhost:5173, downloads the 23 MB model the first time
```

| Command (in `ui/`) | What it does |
|---|---|
| `npm test` | Ranking rules, plus real searches with the real model |
| `npm run build` | Production build |
| `npm run smoke` | Searches with the built bundle, as deployed |
| `npm run catalog` | Rebuilds `data/catalog.json` after changing `../data` |

<details>
<summary>Run the optional pgvector API</summary>

From the repository root:

```bash
npm install
docker compose up -d
npm run seed     # drops and recreates the creators table
npm run dev      # http://localhost:3000
```

Then start the UI with `BACKEND_URL=http://localhost:3000 npm run dev`.

`POST /api/search` takes `query` and, optionally, `brand`, `sales_weight` (0 to 1), `method` (`weighted` or `rrf`), `platforms`, `regions`, `categories` and `limit` (up to 60).

</details>

> **Deploying:** Vercel builds this project from the repository root and looks for `next` in the root `package.json` to choose its builder. Keep that dev dependency, and keep its version equal to the one in `ui/`.

## Data

This is a demo with 685 sample creators: 186 supplied for the RoCathon hackathon and 499 generated for this project. The hackathon profiles have no platform or region. Sales for the generated profiles are estimated. Nothing here describes a real person or account.
