'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_FEES, type FeeSettings, type Holding, useStored } from '@/lib/storage';
import { displayName, jmd, pct, tone } from '@/lib/format';

type Prices = Record<string, { price: number | null; prevClose: number | null; name: string; date: string }>;
const COLORS = ['#f5b301', '#60a5fa', '#22c55e', '#c084fc', '#f97316', '#2dd4bf', '#f43f5e', '#a3e635', '#e879f9', '#94a3b8'];

export function Portfolio({ prices }: { prices: Prices }) {
  const [holdings, setHoldings, ready] = useStored<Holding[]>('876:holdings', []);
  const [fees, setFees] = useStored<FeeSettings>('876:fees', DEFAULT_FEES);
  const params = useSearchParams();
  const [form, setForm] = useState({ symbol: '', shares: '', avgCost: '' });
  const fileRef = useRef<HTMLInputElement>(null);
  const symbols = Object.keys(prices).sort();

  useEffect(() => {
    const add = params.get('add');
    if (add && prices[add]) setForm((f) => ({ ...f, symbol: add }));
  }, [params, prices]);

  const rows = useMemo(() => holdings.map((h) => {
    const p = prices[h.symbol];
    const price = p?.price ?? null;
    const cost = h.shares * h.avgCost * (1 + fees.buyPct / 100);
    const value = price == null ? null : h.shares * price;
    const net = value == null ? null : value * (1 - fees.sellPct / 100);
    const day = price != null && p?.prevClose ? h.shares * (price - p.prevClose) : null;
    return { ...h, name: p ? displayName(p.name) : '', price, cost, value, net, pl: net == null ? null : net - cost, day };
  }), [holdings, prices, fees]);

  const t = rows.reduce((a, r) => ({
    cost: a.cost + r.cost, value: a.value + (r.value ?? 0), net: a.net + (r.net ?? 0), day: a.day + (r.day ?? 0),
  }), { cost: 0, value: 0, net: 0, day: 0 });
  const totalPL = t.net - t.cost;

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const shares = parseFloat(form.shares), avgCost = parseFloat(form.avgCost);
    if (!form.symbol || !(shares > 0) || !(avgCost > 0)) return;
    setHoldings((hs) => [...hs, { id: crypto.randomUUID(), symbol: form.symbol, shares, avgCost }]);
    setForm({ symbol: '', shares: '', avgCost: '' });
  };

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify({ holdings, fees }, null, 2)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: '876investments-portfolio.json' });
    a.click(); URL.revokeObjectURL(a.href);
  };
  const importJSON = async (f: File) => {
    try {
      const d = JSON.parse(await f.text());
      if (Array.isArray(d.holdings)) setHoldings(d.holdings);
      if (d.fees) setFees(d.fees);
    } catch { alert('That file could not be read.'); }
  };

  const input = 'rounded-lg border border-line bg-bg px-3 py-2 text-sm focus:border-accent/60 focus:outline-none';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Portfolio</h1>
        <p className="text-sm text-zinc-500">Saved only in this browser. Nothing you enter here is uploaded anywhere.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          ['Market value', jmd(t.value), ''],
          ['Cost incl. buy fees', jmd(t.cost), ''],
          ['P&L after selling fees', `${jmd(totalPL)} (${pct(t.cost ? (totalPL / t.cost) * 100 : null)})`, tone(totalPL)],
          ['Today', jmd(t.day), tone(t.day)],
        ].map(([k, v, c]) => (
          <div key={k} className="card px-4 py-3">
            <div className="text-xs text-zinc-500">{k}</div>
            <div className={`num text-lg font-semibold ${c || 'text-white'}`}>{v}</div>
          </div>
        ))}
      </div>

      {t.value > 0 && (
        <div className="card p-4">
          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500">Allocation</div>
          <div className="flex h-3 overflow-hidden rounded-full">
            {rows.filter((r) => r.value).map((r, i) => (
              <div key={r.id} title={`${r.symbol} ${(((r.value ?? 0) / t.value) * 100).toFixed(1)}%`} style={{ width: `${((r.value ?? 0) / t.value) * 100}%`, background: COLORS[i % COLORS.length] }} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-400">
            {rows.filter((r) => r.value).map((r, i) => (
              <span key={r.id} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                {r.symbol} <span className="num">{(((r.value ?? 0) / t.value) * 100).toFixed(1)}%</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <section className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-xs uppercase tracking-wide text-zinc-500">
              <tr className="border-b border-line">
                <th className="px-3 py-2 text-left font-medium">Holding</th>
                <th className="px-3 py-2 text-right font-medium">Shares</th>
                <th className="px-3 py-2 text-right font-medium">Avg cost</th>
                <th className="px-3 py-2 text-right font-medium">Last</th>
                <th className="px-3 py-2 text-right font-medium">Value</th>
                <th className="px-3 py-2 text-right font-medium">P&amp;L after fees</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-line/60 last:border-0">
                  <td className="px-3 py-2.5">
                    <Link href={`/stock/${r.symbol}`} className="font-mono font-semibold text-white hover:text-accent">{r.symbol}</Link>
                    <div className="max-w-[220px] truncate text-xs text-zinc-500">{r.name}</div>
                  </td>
                  <td className="num px-3 text-right">{r.shares.toLocaleString()}</td>
                  <td className="num px-3 text-right">{jmd(r.avgCost)}</td>
                  <td className="num px-3 text-right">{jmd(r.price)}</td>
                  <td className="num px-3 text-right text-white">{jmd(r.value)}</td>
                  <td className={`num px-3 text-right ${tone(r.pl)}`}>{jmd(r.pl)}<div className="text-xs">{pct(r.pl != null ? (r.pl / r.cost) * 100 : null)}</div></td>
                  <td className="px-3 text-right">
                    <button onClick={() => setHoldings((hs) => hs.filter((h) => h.id !== r.id))} className="text-zinc-600 hover:text-down" aria-label="Remove">✕</button>
                  </td>
                </tr>
              ))}
              {ready && rows.length === 0 && (
                <tr><td colSpan={7} className="px-3 py-10 text-center text-zinc-500">No holdings yet. Add your first one below.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <form onSubmit={add} className="flex flex-wrap items-end gap-2 border-t border-line bg-panel-2/40 p-3">
          <select value={form.symbol} onChange={(e) => setForm({ ...form, symbol: e.target.value })} className={input}>
            <option value="">Stock…</option>
            {symbols.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <input inputMode="decimal" placeholder="Shares" value={form.shares} onChange={(e) => setForm({ ...form, shares: e.target.value })} className={`${input} w-28`} />
          <input inputMode="decimal" placeholder="Avg cost (J$)" value={form.avgCost} onChange={(e) => setForm({ ...form, avgCost: e.target.value })} className={`${input} w-36`} />
          <button className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-black hover:brightness-110">Add holding</button>
        </form>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="card p-4">
          <h2 className="mb-1 text-sm font-semibold text-white">Fees</h2>
          <p className="mb-3 text-xs leading-relaxed text-zinc-500">
            Broker commission plus JSE cess, as a % of trade value. Set the buy fee to 0 if your average cost already includes fees.
          </p>
          <div className="flex gap-3">
            {(['buyPct', 'sellPct'] as const).map((k) => (
              <label key={k} className="text-xs text-zinc-400">
                {k === 'buyPct' ? 'Buy fee %' : 'Sell fee %'}
                <input type="number" step="0.05" min="0" value={fees[k]}
                  onChange={(e) => setFees({ ...fees, [k]: Math.max(0, parseFloat(e.target.value) || 0) })}
                  className={`${input} mt-1 block w-28`} />
              </label>
            ))}
          </div>
        </div>
        <div className="card p-4">
          <h2 className="mb-1 text-sm font-semibold text-white">Backup</h2>
          <p className="mb-3 text-xs leading-relaxed text-zinc-500">Your holdings live in this browser. Export a file to move them to another device.</p>
          <div className="flex gap-2">
            <button onClick={exportJSON} className="rounded-lg border border-line px-3 py-2 text-sm hover:bg-panel-2">Export</button>
            <button onClick={() => fileRef.current?.click()} className="rounded-lg border border-line px-3 py-2 text-sm hover:bg-panel-2">Import</button>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importJSON(e.target.files[0])} />
          </div>
        </div>
      </section>
    </div>
  );
}
