'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { Quote } from '@/lib/types';
import { compact, displayName, jmd, pct, tone } from '@/lib/format';
import { useStored } from '@/lib/storage';
import { Sparkline } from './Sparkline';

type Key = 'symbol' | 'price' | 'changePct' | 'volume' | 'ytd' | 'marketCap';

export function MarketTable({ quotes }: { quotes: Quote[] }) {
  const [watch, setWatch] = useStored<string[]>('876:watchlist', []);
  const [tab, setTab] = useState<'all' | 'watch'>('all');
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: 'marketCap', dir: -1 });

  const rows = useMemo(() => {
    const list = tab === 'watch' ? quotes.filter((q) => watch.includes(q.symbol)) : quotes;
    return [...list].sort((a, b) => {
      const x = a[sort.key] ?? -Infinity, y = b[sort.key] ?? -Infinity;
      return (typeof x === 'string' ? x.localeCompare(String(y)) : (x as number) - (y as number)) * sort.dir;
    });
  }, [quotes, watch, tab, sort]);

  const toggle = (s: string) => setWatch((w) => (w.includes(s) ? w.filter((x) => x !== s) : [...w, s]));
  const head = (key: Key, label: string, right = true) => (
    <th className={`px-3 py-2 font-medium ${right ? 'text-right' : 'text-left'}`}>
      <button onClick={() => setSort((s) => ({ key, dir: s.key === key ? (-s.dir as 1 | -1) : -1 }))} className="hover:text-white">
        {label}{sort.key === key ? (sort.dir === -1 ? ' ↓' : ' ↑') : ''}
      </button>
    </th>
  );

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center gap-1 border-b border-line px-3 py-2 text-sm">
        {(['all', 'watch'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`rounded-md px-3 py-1 ${tab === t ? 'bg-panel-2 text-white' : 'text-zinc-400 hover:text-white'}`}>
            {t === 'all' ? 'All tracked' : `Watchlist (${watch.length})`}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="text-xs uppercase tracking-wide text-zinc-500">
            <tr className="border-b border-line">
              <th className="w-8" />
              {head('symbol', 'Symbol', false)}
              {head('price', 'Last')}
              {head('changePct', 'Day')}
              <th className="px-3 py-2 text-right font-medium">30 days</th>
              {head('volume', 'Volume')}
              {head('ytd', 'YTD')}
              <th className="px-3 py-2 text-left font-medium">52-week range</th>
              {head('marketCap', 'Mkt cap')}
            </tr>
          </thead>
          <tbody>
            {rows.map((q) => {
              const r = q.week52, pos = r && q.price != null && r.high > r.low ? ((q.price - r.low) / (r.high - r.low)) * 100 : null;
              return (
                <tr key={q.symbol} className="border-b border-line/60 last:border-0 hover:bg-panel-2/60">
                  <td className="pl-3">
                    <button onClick={() => toggle(q.symbol)} aria-label="Toggle watchlist"
                      className={watch.includes(q.symbol) ? 'text-accent' : 'text-zinc-600 hover:text-zinc-300'}>★</button>
                  </td>
                  <td className="px-3 py-2.5">
                    <Link href={`/stock/${q.symbol}`} className="group block">
                      <div className="font-mono font-semibold text-white group-hover:text-accent">{q.symbol}</div>
                      <div className="max-w-[220px] truncate text-xs text-zinc-500">{displayName(q.name)}</div>
                    </Link>
                  </td>
                  <td className="num px-3 text-right text-white">{jmd(q.price)}</td>
                  <td className={`num px-3 text-right ${tone(q.changePct)}`}>{pct(q.changePct)}</td>
                  <td className="px-3"><div className="flex justify-end"><Sparkline data={q.spark} /></div></td>
                  <td className="num px-3 text-right text-zinc-300">{compact(q.volume)}</td>
                  <td className={`num px-3 text-right ${tone(q.ytd)}`}>{pct(q.ytd)}</td>
                  <td className="px-3">
                    {r && pos != null ? (
                      <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <span className="num">{r.low.toFixed(2)}</span>
                        <div className="relative h-1 w-20 rounded bg-line">
                          <div className="absolute top-1/2 h-2.5 w-1 -translate-y-1/2 rounded bg-accent" style={{ left: `calc(${Math.min(100, Math.max(0, pos))}% - 2px)` }} />
                        </div>
                        <span className="num">{r.high.toFixed(2)}</span>
                      </div>
                    ) : '—'}
                  </td>
                  <td className="num px-3 text-right text-zinc-300">{compact(q.marketCap)}</td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr><td colSpan={9} className="px-3 py-10 text-center text-zinc-500">
                {tab === 'watch' ? 'Tap the ★ next to a stock to add it to your watchlist.' : 'No price data yet. The daily collector fills this in.'}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
