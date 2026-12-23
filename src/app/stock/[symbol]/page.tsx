import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getStock, getSymbols } from '@/lib/data';
import { displayName, compact, jmd, pct, shortDate, signed, tone } from '@/lib/format';
import { PriceChart } from '@/components/PriceChart';
import { WatchButton } from '@/components/WatchButton';

export const dynamicParams = false;
export function generateStaticParams() {
  return getSymbols().map((symbol) => ({ symbol }));
}

export async function generateMetadata({ params }: { params: Promise<{ symbol: string }> }): Promise<Metadata> {
  const { symbol } = await params;
  const s = getStock(symbol);
  return { title: s ? `${s.symbol} · ${displayName(s.name)}` : symbol };
}

function Stat({ label, value, className = '' }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className="flex items-center justify-between border-b border-line/60 py-2 text-sm last:border-0">
      <span className="text-zinc-500">{label}</span>
      <span className={`num text-zinc-200 ${className}`}>{value}</span>
    </div>
  );
}

export default async function StockPage({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  const s = getStock(symbol);
  if (!s) notFound();
  const last = s.candles.at(-1);
  const st = s.stats;
  const avgVol30 = s.candles.slice(-30).reduce((a, c) => a + c.v, 0) / Math.max(1, Math.min(30, s.candles.length));
  const earnings = s.earnings.slice(-4);
  const maxE = Math.max(1, ...earnings.flatMap((e) => e.q.map((v) => Math.abs(v ?? 0))));

  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm text-zinc-500 hover:text-white">← Markets</Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-mono text-3xl font-bold text-white">{s.symbol}</h1>
            <WatchButton symbol={s.symbol} />
          </div>
          <p className="text-sm text-zinc-400">{displayName(s.name)}{s.isin ? ` · ${s.isin}` : ''}</p>
        </div>
        <div className="text-right">
          <div className="num text-3xl font-semibold text-white">{jmd(s.price ?? last?.c)}</div>
          <div className={`num text-sm ${tone(s.change)}`}>{signed(s.change)} ({pct(s.changePct)}) · close {shortDate(last?.t ?? '')}</div>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-4">
        {([['Week', st.wtd], ['Month', st.mtd], ['Quarter', st.qtd], ['Year to date', st.ytd]] as const).map(([k, v]) => (
          <div key={k} className="card px-4 py-3">
            <div className="text-xs text-zinc-500">{k}</div>
            <div className={`num text-lg font-semibold ${tone(v)}`}>{pct(v)}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <PriceChart candles={s.candles} />
        <div className="space-y-6">
          <div className="card px-4 py-2">
            <Stat label="Today's range" value={st.todaysRange ? `${st.todaysRange.low.toFixed(2)} – ${st.todaysRange.high.toFixed(2)}` : '—'} />
            <Stat label="52-week range" value={st.week52 ? `${st.week52.low.toFixed(2)} – ${st.week52.high.toFixed(2)}` : '—'} />
            <Stat label="Volume (last day)" value={compact(last?.v)} />
            <Stat label="Avg volume (30 days)" value={compact(avgVol30)} />
            <Stat label="Market cap" value={st.marketCap ? `J$${compact(st.marketCap)}` : '—'} />
            <Stat label="Shares outstanding" value={compact(st.sharesOutstanding)} />
            <Stat label="History" value={`${s.candles.length} days`} />
          </div>
          <Link href={`/portfolio?add=${s.symbol}`} className="block rounded-lg bg-accent px-4 py-2.5 text-center text-sm font-semibold text-black hover:brightness-110">
            Add {s.symbol} to portfolio
          </Link>
          <p className="text-xs leading-relaxed text-zinc-500">
            Thin trading days are common on the JSE. Check the volume before trading, and use limit orders.
          </p>
        </div>
      </div>

      {earnings.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-1 text-sm font-semibold text-white">Quarterly earnings</h2>
          <p className="mb-4 text-xs text-zinc-500">Net profit by financial-year quarter, as reported to the JSE (J$). A zero means not reported yet.</p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {earnings.map((e) => (
              <div key={e.year}>
                <div className="mb-2 text-xs font-medium text-zinc-400">FY {e.year}</div>
                <div className="flex h-28 items-end gap-2">
                  {e.q.map((v, i) => (
                    <div key={i} className="flex flex-1 flex-col items-center gap-1">
                      <div className="num text-[10px] text-zinc-500">{v ? compact(v) : '—'}</div>
                      <div className={`w-full rounded-t ${v && v < 0 ? 'bg-down/70' : 'bg-accent/70'}`} style={{ height: `${(Math.abs(v ?? 0) / maxE) * 80}px` }} />
                      <div className="text-[10px] text-zinc-500">Q{i + 1}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
