// Parses a jamstockex.com instrument page (HTML) into structured data.
// The page embeds ~18 months of daily history as Highcharts series arrays.

const num = (s) => {
  if (s == null) return null;
  const n = parseFloat(String(s).replace(/[$,%\s]|units/g, ''));
  return Number.isFinite(n) ? n : null;
};

const strip = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;|&apos;/g, "'").replace(/\s+/g, ' ').trim();

const isoDate = (ms) => new Date(ms).toISOString().slice(0, 10);

/** Extract the `data: [[...],...]` array that follows `name: '<name>'` after a given type marker. */
function seriesAfter(html, marker, from = 0) {
  const at = html.indexOf(marker, from);
  if (at < 0) return { rows: [], end: -1 };
  const d = html.indexOf('data:', at);
  const start = html.indexOf('[', d);
  let depth = 0, i = start;
  for (; i < html.length; i++) {
    const ch = html[i];
    if (ch === '[') depth++;
    else if (ch === ']') { depth--; if (depth === 0) break; }
  }
  let rows = [];
  try { rows = JSON.parse(html.slice(start, i + 1)); } catch { rows = []; }
  return { rows: rows.filter((r) => Array.isArray(r) && r.length >= 2), end: i };
}

export function parseInstrumentPage(html) {
  // Header: name, ISIN, last price, change
  const h2 = [...html.matchAll(/<h2 class="tw-font-bold">([\s\S]*?)<\/h2>/g)].map((m) => strip(m[1]));
  const title = h2[0] || '';
  const isin = (html.match(/ISIN:\s*([A-Z0-9]+)/) || [])[1] || null;
  const hdr = html.match(/tw-text-3xl tw-flex tw-items-end">\s*<div class="tw-flex">\s*([^<]+)<\/div>([\s\S]{0,900}?)Prices are updated/);
  let price = null, change = null, changePct = null;
  if (hdr) {
    price = num(hdr[1]);
    const spans = [...hdr[2].matchAll(/<span>([^<]*)<\/span>/g)].map((m) => m[1]);
    change = num(spans[0]);
    const pct = hdr[2].match(/\(([-+]?[\d.,]+)%\)/);
    changePct = pct ? num(pct[1]) : null;
  }

  // Stats block: label/value pairs
  const stats = {};
  for (const m of html.matchAll(/<span class="tw-text-opacity-60">([^<]+?):<\/span>\s*<span\s+class="tw-font-bold">([\s\S]*?)<\/span>/g)) {
    stats[strip(m[1])] = strip(m[2]);
  }
  const range = (v) => {
    if (!v) return null;
    const p = v.split(/\s+to\s+/i).map(num);
    return p.length === 2 ? { low: p[0], high: p[1] } : null;
  };

  // History: area 'Price' [t, close], 'Volume' [t, v], candlestick [t, o, h, l, c]
  const close = seriesAfter(html, "name: 'Price'").rows;
  const vol = seriesAfter(html, "name: 'Volume'").rows;
  const candle = seriesAfter(html, "type: 'candlestick'").rows;

  const byDay = new Map();
  for (const [t, c] of close) byDay.set(isoDate(t), { t: isoDate(t), o: c, h: c, l: c, c, v: 0 });
  for (const r of candle) {
    if (r.length < 5) continue;
    const k = isoDate(r[0]);
    const row = byDay.get(k) || { t: k, v: 0 };
    let [, o, h, l, c] = r.map(Number);
    if (row.c != null) c = row.c; // the line series is the official close
    // JSE's OHLC feed is loose; keep it internally consistent.
    h = Math.max(h, o, c); l = Math.min(l, o, c);
    Object.assign(row, { o, h, l, c });
    byDay.set(k, row);
  }
  for (const [t, v] of vol) { const k = isoDate(t); if (byDay.has(k)) byDay.get(k).v = Number(v) || 0; }

  const round = (x) => (x == null ? x : Math.round(x * 10000) / 10000);
  const candles = [...byDay.values()]
    .filter((r) => r.c != null && r.c > 0)
    .map((r) => ({ t: r.t, o: round(r.o), h: round(r.h), l: round(r.l), c: round(r.c), v: r.v }))
    .sort((a, b) => a.t.localeCompare(b.t));

  // Quarterly earnings table (first table after "Quarterly Earnings")
  const earnings = [];
  const qi = html.indexOf('Financial Year');
  if (qi > 0) {
    const tbl = html.slice(qi, html.indexOf('</table>', qi));
    for (const tr of tbl.matchAll(/<tr[\s\S]*?<\/tr>/g)) {
      const cells = [...tr[0].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => strip(m[1]));
      if (cells.length >= 5 && /^\d{4}$/.test(cells[0])) earnings.push({ year: +cells[0], q: cells.slice(1, 5).map(num) });
    }
  }

  // Full instrument list from the "Select Stock" dropdown
  const instruments = [];
  for (const m of html.matchAll(/<option value="(\d+)"\s*[^>]*>([\s\S]*?)<\/option>/g)) {
    const label = strip(m[2]);
    const mm = label.match(/^(.*)\(([^:()]+):([^)]+)\)\s*$/);
    if (mm) instruments.push({ id: +m[1], name: mm[1].trim(), symbol: mm[2].trim(), market: mm[3].trim() });
  }

  return {
    title, isin, price, change, changePct,
    stats: {
      todaysRange: range(stats["Today's Range"]),
      week52: range(stats['52 Week Range']),
      marketCap: num(stats['Market Value of Shares Outstanding']),
      sharesOutstanding: num(stats['Shares Outstanding']),
      wtd: num(stats['Week to Date']), mtd: num(stats['Month to Date']),
      qtd: num(stats['Quarter to Date']), ytd: num(stats['Year to Date']),
    },
    candles, earnings, instruments,
  };
}
