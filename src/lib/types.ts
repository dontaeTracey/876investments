export type Candle = { t: string; o: number; h: number; l: number; c: number; v: number };
export type Range = { low: number; high: number } | null;

export type Stock = {
  symbol: string;
  id: number;
  name: string;
  isin: string | null;
  updated: string;
  price: number | null;
  change: number | null;
  changePct: number | null;
  stats: {
    todaysRange: Range;
    week52: Range;
    marketCap: number | null;
    sharesOutstanding: number | null;
    wtd: number | null;
    mtd: number | null;
    qtd: number | null;
    ytd: number | null;
  };
  earnings: { year: number; q: (number | null)[] }[];
  candles: Candle[];
};

export type Quote = {
  symbol: string;
  name: string;
  price: number | null;
  change: number | null;
  changePct: number | null;
  date: string;
  volume: number;
  ytd: number | null;
  week52: Range;
  marketCap: number | null;
  prevClose: number | null;
  spark: number[];
};
