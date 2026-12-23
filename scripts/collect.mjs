// Daily end-of-day collector. Run by GitHub Actions after the JSE publishes prices (~2:30pm Jamaica time).
// Usage: node scripts/collect.mjs            -> fetch every tracked instrument
//        node scripts/collect.mjs --file X.html --id 276 --symbol JSE   -> parse a saved page (offline testing)
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseInstrumentPage } from './parse.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DATA = path.join(ROOT, 'data');
const PRICES = path.join(DATA, 'prices');
const BASE = 'https://www.jamstockex.com/trading/instruments?instrument=';
const UA = 'Mozilla/5.0 (compatible; 876investments/1.0; +https://github.com/dontaeTracey/876investments)';
const DELAY_MS = 30_000; // jamstockex.com robots.txt asks for a 30 second crawl delay

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const readJSON = async (f, fallback) => { try { return JSON.parse(await fs.readFile(f, 'utf8')); } catch { return fallback; } };
const writeJSON = (f, v) => fs.writeFile(f, JSON.stringify(v, null, 1) + '\n');

// Fetch and parse one page, retrying with growing waits if the site returns an error or a page without price data.
async function fetchParsed(id, log, tries = 3) {
  for (let a = 1; a <= tries; a++) {
    try {
      const res = await fetch(BASE + id, { headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'en' }, signal: AbortSignal.timeout(45_000) });
      const html = await res.text();
      const title = (html.match(/<title>([^<]*)<\/title>/i) || [])[1]?.trim().slice(0, 80) || '';
      log.push({ attempt: a, status: res.status, bytes: html.length, title });
      if (res.ok) {
        const parsed = parseInstrumentPage(html);
        if (parsed.candles.length) return parsed;
        console.warn(`  HTTP ${res.status}, ${html.length} bytes, no price data ("${title}") attempt ${a}`);
      } else console.warn(`  HTTP ${res.status} ("${title}") attempt ${a}`);
    } catch (e) { log.push({ attempt: a, error: e.message }); console.warn(`  ${e.message} (attempt ${a})`); }
    if (a < tries) await sleep(DELAY_MS * (a + 1));
  }
  return null;
}

async function save(symbol, id, parsed) {
  const file = path.join(PRICES, `${symbol}.json`);
  const prev = await readJSON(file, { candles: [] });
  const merged = new Map(prev.candles.map((c) => [c.t, c]));
  for (const c of parsed.candles) merged.set(c.t, c); // newer scrape wins
  const candles = [...merged.values()].sort((a, b) => a.t.localeCompare(b.t));
  const out = {
    symbol, id, name: parsed.title || prev.name, isin: parsed.isin || prev.isin,
    updated: new Date().toISOString(),
    price: parsed.price, change: parsed.change, changePct: parsed.changePct,
    stats: parsed.stats, earnings: parsed.earnings.length ? parsed.earnings : prev.earnings || [],
    candles,
  };
  await writeJSON(file, out);
  return out;
}

function quoteOf(d) {
  const c = d.candles, last = c.at(-1), prev = c.at(-2);
  return {
    symbol: d.symbol, name: d.name, price: d.price ?? last?.c, change: d.change, changePct: d.changePct,
    date: last?.t, volume: last?.v ?? 0, ytd: d.stats?.ytd, week52: d.stats?.week52, marketCap: d.stats?.marketCap,
    prevClose: prev?.c, spark: c.slice(-30).map((x) => x.c),
  };
}

async function main() {
  await fs.mkdir(PRICES, { recursive: true });
  const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map((s) => s.trim().split(/\s+/)));
  const tracked = args.file ? [{ symbol: args.symbol, id: +args.id }] : await readJSON(path.join(ROOT, 'config/tracked.json'), []);
  let ok = 0, instrumentsSaved = false;
  const runLog = [];

  for (const [i, { symbol, id }] of tracked.entries()) {
    if (i > 0 && !args.file) await sleep(DELAY_MS);
    console.log(`${symbol} (${id})`);
    const attempts = [];
    const parsed = args.file ? parseInstrumentPage(await fs.readFile(args.file, 'utf8')) : await fetchParsed(id, attempts);
    runLog.push({ symbol, id, ok: !!parsed?.candles.length, attempts });
    if (!parsed?.candles.length) { console.warn('  skipped'); continue; }
    const d = await save(symbol, id, parsed);
    console.log(`  ${d.candles.length} days, last ${d.candles.at(-1).t} close ${d.candles.at(-1).c}`);
    if (!instrumentsSaved && parsed.instruments.length) {
      await writeJSON(path.join(DATA, 'instruments.json'), parsed.instruments);
      instrumentsSaved = true;
    }
    ok++;
  }

  // Rebuild the market snapshot from every saved file
  const files = (await fs.readdir(PRICES)).filter((f) => f.endsWith('.json'));
  const quotes = [];
  for (const f of files) quotes.push(quoteOf(await readJSON(path.join(PRICES, f))));
  quotes.sort((a, b) => a.symbol.localeCompare(b.symbol));
  await writeJSON(path.join(DATA, 'quotes.json'), { updated: new Date().toISOString(), source: 'jamstockex.com', quotes });
  if (!args.file) await writeJSON(path.join(DATA, 'collect-log.json'), { run: new Date().toISOString(), ok, total: tracked.length, results: runLog });
  console.log(`done: ${ok}/${tracked.length} updated`);
  if (!args.file && ok === 0) process.exit(1);
}

main();
