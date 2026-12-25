-- Up Migration
CREATE TABLE instruments (
  symbol text PRIMARY KEY,
  name   text NOT NULL,
  sector text NOT NULL
);

CREATE TABLE daily_prices (
  symbol     text           NOT NULL REFERENCES instruments (symbol),
  trade_date date           NOT NULL,
  open       numeric(14, 4) NOT NULL CHECK (open > 0),
  high       numeric(14, 4) NOT NULL CHECK (high > 0),
  low        numeric(14, 4) NOT NULL CHECK (low > 0),
  close      numeric(14, 4) NOT NULL CHECK (close > 0),
  volume     bigint         NOT NULL CHECK (volume >= 0),
  -- One row per stock per day. Also the index behind "last 21 days for a stock".
  PRIMARY KEY (symbol, trade_date),
  CHECK (high >= GREATEST(open, close, low)),
  CHECK (low <= LEAST(open, close))
);

-- For "latest date" and "does this date have any data".
CREATE INDEX daily_prices_trade_date_idx ON daily_prices (trade_date);

CREATE TABLE watchlist (
  symbol   text PRIMARY KEY REFERENCES instruments (symbol),
  added_at timestamptz NOT NULL DEFAULT now()
);

-- Down Migration
DROP TABLE watchlist;
DROP TABLE daily_prices;
DROP TABLE instruments;
