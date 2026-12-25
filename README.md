# Mini Morning Brief

Follow a few stocks and get a short, fact-only brief for each one: what it closed at, how far it moved, and which written rules it met. It never gives advice or predictions.

- **Live app:** TODO: add the Vercel link
- **Time spent:** TODO: add your hours

## Run it locally

You need Docker with Compose.

```sh
docker compose up --build
```

This starts PostgreSQL, applies the migrations, imports `data/sample_prices.csv`, then starts the API and the web app.

- Web app: http://localhost:3000 (the watchlist starts empty, so add stocks on the Watchlist page first)
- API: http://localhost:4000

No `.env` file is needed. To change passwords or ports, copy `.env.example` to `.env`. PostgreSQL sets its password only when the database is first created, so change it before the first run.

Run the import again at any time. It reports that every row is already up to date:

```sh
docker compose run --rm import
```

To start again from an empty database, run `docker compose down -v`. This deletes the stored data and the watchlist.

### Run the tests

```sh
cd api && npm ci && npm test
cd web && npm ci && npm run build        # type-checks the web app
cd importer && pip install -r requirements.txt && python -m unittest
```

GitHub Actions runs the same checks on every pull request and every push to `main`.

## Where things live

| Path | What it does |
| --- | --- |
| `importer/price_import/validation.py` | Decides which CSV rows are valid and why others are skipped |
| `importer/price_import/store.py` | Writes valid rows to PostgreSQL |
| `api/migrations/` | Database schema, as SQL migrations |
| `api/src/brief/engine/` | The brief engine: facts, flags, sentence and ordering |
| `api/src/brief/` | `GET /brief`: loads prices, calls the engine, rounds the result |
| `api/src/watchlist/`, `api/src/instruments/` | The other endpoints |
| `web/app/` | The two pages: brief (`/`) and watchlist (`/watchlist`) |

A brief request goes from the web page to the API, which loads up to 21 days of prices per watchlist stock and passes them to the engine. The engine is made of pure functions with no database, clock or network, so the rules can be tested directly.

## API

| Request | Success | Errors |
| --- | --- | --- |
| `GET /instruments` | 200, all stocks | |
| `GET /watchlist` | 200, followed stocks | |
| `POST /watchlist` with `{"symbol": "ALPHAENG"}` | 201 | 400 `INVALID_SYMBOL`, 404 `UNKNOWN_SYMBOL`, 409 `ALREADY_ON_WATCHLIST` |
| `DELETE /watchlist/:symbol` | 204 | 400 `INVALID_SYMBOL`, 404 `NOT_ON_WATCHLIST` |
| `GET /brief?date=YYYY-MM-DD` | 200, ordered cards | 400 `INVALID_DATE`, 404 `NO_DATA_FOR_DATE`, 404 `NO_DATA` |

`date` is optional and defaults to the latest date in the data. Every error has the same shape: `{ "code": "...", "message": "..." }`.

## How bad rows are handled

The file has 445 data rows. The import keeps 441 and skips 4, logging the line number, the reason and the original values of each:

| Line | Problem | Effect |
| --- | --- | --- |
| 145 | BHARATCHEM, 11 Dec: volume is empty | None. Line 176 is a valid row for that day |
| 153 | ALPHAENG, 4 Nov: exact repeat of line 7 | None. The first row is kept |
| 322 | CORALBANK: the date is `2026-13-01` | The row is lost, because its real date cannot be known |
| 395 | EVERGREENFMCG, 4 Dec: close is −5, and high is below low | None. Line 177 is a valid row for that day |

**Why skip and not repair?** The brief promises facts. A guessed volume or a corrected date would be an invented number that looks real. Skipping only the bad row also means one mistake does not block the whole file.

A row is valid if every field is present, the date is real, prices are positive, volume is a whole number of zero or more, and high and low contain the other prices. The database repeats the price and volume checks as constraints.

If two valid rows for the same stock and day disagree, the first is kept and the second is logged as `CONFLICTS`. The sample has no such case. With a real data supplier, I would want a person to look at it.

**Why running it twice is safe:** the primary key is `(symbol, trade_date)`, and the import updates an existing row only if a value changed. A corrected file therefore fixes old rows without creating duplicates. Each run is one transaction, so a failure leaves nothing half-loaded. Rows missing from a newer file are not deleted.

## Key decisions

**Exact decimals, not floating point.** In JavaScript, a move from 200.50 to 204.51 calculates as 1.99999…%, although it is exactly 2% and should be flagged. The engine uses `decimal.js` to avoid this. Flags and ordering use exact values, and rounding happens only for display. A 4.996% move therefore shows as 5.00% but is a Notable move, not a Large move.

**Where the rules left room, I chose:**

- "Size of the day change" means its absolute size, so −4% comes before +3%. Ties are sorted by symbol.
- A stock with fewer than 21 trading days shows its close, "Not enough history" and no flags.
- A stock that did not trade on the brief date (GANGAPHARMA on 4 Dec) shows "No data for this date". Showing an older price under that date would be misleading.
- These two kinds of card come last, because they have no day change to sort by.
- A date on which no stock has data is an error (404), not an empty brief.
- The sentence shows the volume ratio to one decimal, as in the assignment's example. The card shows two.

**Briefs are calculated on request, not stored.** It takes one small indexed query, and the result can never be out of date after an import or a watchlist change.

**The web app calls the API from its server, not from the browser.** The browser needs no API address and the API needs no CORS setup.

**Extras chosen:** the date picker and the GitHub Actions workflow.

## Deploy it

The database runs on Neon, and the API and web app are two Vercel projects from this one repository. All have free plans.

1. **Database.** Create a Neon project and copy its connection strings. From your machine, apply the migrations and load the data using the direct (not pooled) string:

   ```sh
   export DATABASE_URL='postgresql://...'      # PowerShell: $env:DATABASE_URL = 'postgresql://...'
   (cd api && npm ci && npm run migrate)
   (cd importer && pip install -r requirements.txt && python -m price_import ../data/sample_prices.csv)
   ```

2. **API.** In Vercel, import the repository with root directory `api`. Set `DATABASE_URL` to Neon's pooled string.
3. **Web app.** Import the repository again with root directory `web`. Set `API_URL` to the API project's production address, with no slash at the end.
4. Open the web app and add stocks to the watchlist.

Vercel then deploys both projects on every push to `main`. New migrations are not applied automatically; run step 1 again first.

## Limits, and what I would do with more time

- **No login.** Anyone with the link can change the one shared watchlist, and the API is public. Real use needs accounts and rate limiting.
- **The SQL has no automated tests.** The API tests replace the database with stand-ins. I would add tests against a real PostgreSQL in GitHub Actions.
- **Skipped rows are only logged.** I would store each import run and its skipped rows in a table, so data problems can be reviewed later.
- **Web types are copied by hand** from the API (`web/lib/types.ts`). I would generate them from an OpenAPI description.
- **Missing days are not detected.** If a row is skipped and has no replacement, "previous trading day" becomes the last day that has data. A trading calendar would make such gaps visible.
