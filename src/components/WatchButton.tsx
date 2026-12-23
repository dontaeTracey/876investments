'use client';
import { useStored } from '@/lib/storage';

export function WatchButton({ symbol }: { symbol: string }) {
  const [watch, setWatch] = useStored<string[]>('876:watchlist', []);
  const on = watch.includes(symbol);
  return (
    <button
      onClick={() => setWatch((w) => (on ? w.filter((x) => x !== symbol) : [...w, symbol]))}
      className={`rounded-md border px-2.5 py-1 text-xs ${on ? 'border-accent/50 text-accent' : 'border-line text-zinc-400 hover:text-white'}`}>
      {on ? '★ Watching' : '☆ Watch'}
    </button>
  );
}
