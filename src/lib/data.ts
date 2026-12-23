import fs from 'node:fs';
import path from 'node:path';
import type { Quote, Stock } from './types';

const DATA = path.join(process.cwd(), 'data');

export function getQuotes(): { updated: string; quotes: Quote[] } {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA, 'quotes.json'), 'utf8'));
  } catch {
    return { updated: '', quotes: [] };
  }
}

export function getSymbols(): string[] {
  const dir = path.join(DATA, 'prices');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
}

export function getStock(symbol: string): Stock | null {
  const safe = symbol.replace(/[^A-Za-z0-9.]/g, '');
  const file = path.join(DATA, 'prices', `${safe}.json`);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
