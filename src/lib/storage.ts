'use client';
import { useEffect, useState } from 'react';

/** Small localStorage-backed state. Holdings and the watchlist live only in the visitor's browser. */
export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, [key]);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }, [key, value, ready]);
  return [value, setValue, ready] as const;
}

export type Holding = { id: string; symbol: string; shares: number; avgCost: number; date?: string };
export type FeeSettings = { buyPct: number; sellPct: number };

export const DEFAULT_FEES: FeeSettings = { buyPct: 0.85, sellPct: 0.85 };
