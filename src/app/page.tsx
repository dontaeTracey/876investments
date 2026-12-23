import Link from 'next/link';
import { getQuotes } from '@/lib/data';
import { jmd, pct, shortDate, tone } from '@/lib/format';
import { MarketTable } from '@/components/MarketTable';
import type { Quote } from '@/lib/types';

function Movers({ title, list }: { title: string; list: Quote[] }) {
  return (
    <div className="card p-4">
      <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-zinc-500">{title}</h3>
      <ul className="space-y-2">
        {list.map((q) => (
          <li key={q.symbol}>
            <Link href={`/stock/${q.symbol}`} className="flex items-center justify-between text-sm hover:text-white">
              <span className="font-mono font-semibold">{q.symbol}</span>
              <span className="num text-zinc-400">{jmd(q.price)}</span>
              <span className={`num w-16 text-right ${tone(q.changePct)}`}>{pct(q.changePct)}</span>
            </Link>
          </li>
        ))}
        {list.length === 0 && <li className="text-sm text-zinc-500">—</li>}
      </ul>
    </div>
  );
}

export default function Markets() {
  const { quotes } = getQuotes();
  const withChange = quotes.filter((q) => q.changePct != null);
  const byChange = [...withChange].sort((a, b) => b.changePct! - a.changePct!);
  const up = withChange.filter((q) => q.changePct! > 0).length;
  const down = withChange.filter((q) => q.changePct! < 0).length;
  const flat = withChange.length - up - down;
  const asOf = quotes.map((q) => q.date).sort().at(-1) ?? '';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Jamaica Stock Exchange</h1>
          <p className="text-sm text-zinc-500">Closing prices for {shortDate(asOf)} · {quotes.length} stocks tracked</p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-up">▲ {up} up</span>
          <span className="text-down">▼ {down} down</span>
          <span className="text-zinc-500">● {flat} flat</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Movers title="Top gainers" list={byChange.filter((q) => q.changePct! > 0).slice(0, 5)} />
        <Movers title="Top losers" list={byChange.filter((q) => q.changePct! < 0).reverse().slice(0, 5)} />
      </div>

      <MarketTable quotes={quotes} />
    </div>
  );
}
