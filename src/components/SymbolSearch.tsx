'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

export function SymbolSearch({ items }: { items: { symbol: string; name: string }[] }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return items.filter((i) => i.symbol.toLowerCase().includes(s) || i.name.toLowerCase().includes(s)).slice(0, 8);
  }, [q, items]);

  const go = (symbol: string) => { setQ(''); setOpen(false); router.push(`/stock/${symbol}`); };

  return (
    <div className="relative">
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => { if (e.key === 'Enter' && hits[0]) go(hits[0].symbol); }}
        placeholder="Search symbol or company"
        className="w-full rounded-lg border border-line bg-panel px-3 py-1.5 text-sm placeholder:text-zinc-500 focus:border-accent/60 focus:outline-none"
      />
      {open && hits.length > 0 && (
        <ul className="absolute mt-1 w-full overflow-hidden rounded-lg border border-line bg-panel-2 shadow-xl">
          {hits.map((h) => (
            <li key={h.symbol}>
              <button onMouseDown={() => go(h.symbol)} className="flex w-full items-baseline gap-2 px-3 py-2 text-left text-sm hover:bg-line">
                <span className="font-mono font-semibold text-white">{h.symbol}</span>
                <span className="truncate text-xs text-zinc-400">{h.name.replace(/\s*\([^)]*\)\s*$/, '')}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
