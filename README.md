# Poolproof

[Open the dashboard](https://dilanprojects1001.github.io/poolproof/) · [Abrir en español](https://dilanprojects1001.github.io/poolproof/#es)

**How far would a Solana pool move on the leaderboard if each trading address counted just once?** Poolproof gives analysts and writers a way to check whether a busy pool attracted broad participation. Switch between English and Spanish, inspect individual pools and export the ranking as CSV.

In the original snapshot, **16 of 20 trending pools changed rank** in the one-hour window. MERKLE / SOL ranked fifth by its 757 swaps and seventeenth by its 31 distinct trading addresses. Four of those addresses appeared on both sides. This is a historical observation from 13 December 2026 at 03:51:02 UTC. A fresh download will produce different results.

## Try it locally

Open `index.html` in a modern browser. The dashboard reads the included `snapshot.js` locally. There are no packages to install, accounts to connect or transactions to sign.

1. Choose the trending cohort and the one-hour window. Search for MERKLE in the original snapshot and select the pool to inspect its activity.
2. Compare the swap and wallet ranks. Check how many addresses only bought, only sold or did both. Change the window to 5 minutes, 6 hours or 24 hours.
3. Switch to new pools. Check the pool age before comparing activity over a time window longer than the pool's lifetime.
4. Export the ranking as CSV. The time on the dashboard identifies the data capture. Reloading the page reads the same snapshot.

## How CoinGecko API is used

The collector uses the [CoinGecko public API](https://docs.coingecko.com/docs/keyless-public-api) and its GeckoTerminal on-chain endpoints. Each refresh makes three HTTPS requests. The bundled snapshot used the public routes.

| Input | Use |
| --- | --- |
| [SOL benchmark](https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true) | The CoinGecko USD quote converts every window's USD volume into reference SOL. Its 24-hour change supplies the benchmark for eligible pools. |
| [Trending Solana pools](https://api.geckoterminal.com/api/v2/networks/solana/trending_pools) | Counts of swaps and addresses, volume, pool age, reserves and price changes for the trending cohort. |
| [New Solana pools](https://api.geckoterminal.com/api/v2/networks/solana/new_pools) | The same measurements for recently created pools. With an optional Demo key, this request uses [CoinGecko's new pools endpoint](https://docs.coingecko.com/demo/reference/latest-pools-network) instead. |

The reference volume is USD volume divided by the SOL price at capture. Actual swaps can involve other assets and prices. The 24-hour comparison uses `100 × ((100 + token change) / (100 + SOL change) − 1)`, with changes in percentage points. It requires a full day of pool history, two finite changes and a positive denominator. It is a relative price change, without adjustments for costs, execution or risk.

## How Solana is used

Poolproof reads aggregated activity from decentralized exchanges on Solana. A pool address identifies a market even when several pools use the same display name. Each cohort is ranked independently. The app has no access to a wallet and cannot place orders.

For a pool in a given window, swaps equal buys plus sells. Distinct addresses come from `unique_traders`. Buyers plus sellers minus distinct addresses gives the number active on both sides. Subtract that overlap from each group to get the two exclusive groups. Each rank equals one plus the number of pools with a strictly larger count. Ties share ranks. A positive shift means a better rank when counted by address.

## Refresh and verify

With Python 3.10 or later, run the first command from this directory. With Node.js installed, run the second command to test the model.

```sh
python snapshot.py
node test.js
```

The collector uses Python's standard library. It retains a snapshot for at least 60 seconds and replaces it only after all three inputs succeed. If the provider rate-limits a request, wait before trying again. There is no scheduled polling. Reload the browser after a successful refresh.

No key is needed by default. To use the optional Demo route, supply `COINGECKO_DEMO_KEY` through the collector process environment. The blank `.env.example` documents the variable. Python does not load an environment file automatically. Never place keys in the HTML, JavaScript, source control or screenshots.

## Deploy

Serve `index.html`, `style.css`, `ui.js`, `model.js` and `snapshot.js` together at the same directory level on a static host. There is no build step. For [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), put this project's files at the repository root, select **Settings → Pages → Deploy from a branch**, choose the branch and root folder, then check the published page in a signed-out browser. To update the public data, refresh locally and redeploy the reviewed snapshot.

## Scope and limitations

- The original two samples each contain 20 pools. They reflect the provider's first page at collection time. They cannot establish market-wide behavior. A pool can appear in both samples.
- A trader address can represent a bot or many users, and a single person can use many addresses. Repeated activity alone cannot establish fraud. Never add unique counts across pools or time windows.
- The collector discards missing or inconsistent counts. Distinct addresses must fall between the larger side and the sum of both sides. Each side must have at least as many trades as addresses. The ranking excludes empty windows. Young pools may have only partial coverage.
- Request timestamps are recorded in UTC. The underlying feeds can be cached and their update times can differ. The dashboard does not stream updates, assess token safety or predict returns.

## Screenshots

![Poolproof dashboard with Solana pool rankings](./screens/01.png)

![Poolproof activity comparison and pool details](./screens/02.png)

![Another view of the bilingual Solana dashboard](./screens/03.png)

## Project history and attribution

Poolproof was built during the December 2026 Long Tail hackathon window. The collector, ranking model, interface and tests were created for this project with AI assistance. The included market sample was collected from the public endpoints listed above. Figures in the example refer to the original capture.

Powered by [CoinGecko API](https://www.coingecko.com/en/api). On-chain data provided by [GeckoTerminal](https://www.geckoterminal.com/). Keep these credits visible when showing the data. See the [attribution guide](https://brand.coingecko.com/resources/attribution-guide).
