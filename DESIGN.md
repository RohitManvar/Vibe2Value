# Design notes

## Why 60% sales, 40% fit

I first tried 50/50 and the results felt off: strong sellers were buried by creators with great content and no sales history. Brands care about return first, so the default leans toward sales. A campaign can differ, so the slider changes the balance.

The weights only mean something if both parts use the same range. Raw MiniLM similarity sits between about 0.15 and 0.65, so it is rescaled to 0-1 first.

## Why weak matches are dropped

Weights alone cannot keep a top seller out of the wrong niche. "Calm and minimal" used to put an Elden Ring video first because its sales score was high. Now a creator needs 70% of the best similarity for that brief, with the cutoff kept between 0.25 and 0.40. A nonsense brief matches nobody.

## Creators without sales

Creators with any sales always come before creators with none. That is a sort rule, because a score penalty alone cannot promise it. Under $1,000 a month the score is also multiplied by 0.6.

## Brand profile

A bonus of at most 0.05: industry counts half, audience gender 0.3 and age 0.2. It is a tiebreaker and never a filter.

## Weighted or RRF

The API also offers Reciprocal Rank Fusion (`method: "rrf"`), which combines positions instead of scores. The site only shows the weighted score, because people can follow a sum.

## Search in process, pgvector optional

The first version needed Vercel, Railway and Supabase to all be up. When Railway went away, so did the demo. Comparing 685 vectors takes about a millisecond, so the app now does it itself.

For larger catalogs the Express API uses pgvector with an HNSW index. It fetches the 200 nearest creators and ranks them with the same code. `hnsw.ef_search` is raised to 200, because its default of 40 limits results before filters apply.

## Estimated sales

Generated profiles have no sales data. Their sales come from the curve of projected score against sales in the hackathon data, capped at $0.50 a view, so equal scores mean similar sales.

## Interface

Two signals, two colours: indigo is always content fit and green is always sales. The chart plots one against the other, so the best creators sit at the top right. Text labels go with every colour.
