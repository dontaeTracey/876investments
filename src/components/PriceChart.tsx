'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AreaSeries, CandlestickSeries, ColorType, CrosshairMode, HistogramSeries, LineSeries, createChart,
  type IChartApi, type Time,
} from 'lightweight-charts';
import type { Candle } from '@/lib/types';
import { compact, pct, tone } from '@/lib/format';

const RANGES = [
  { key: '1M', days: 31 }, { key: '3M', days: 92 }, { key: '6M', days: 183 },
  { key: '1Y', days: 366 }, { key: 'All', days: Infinity },
] as const;
type RangeKey = (typeof RANGES)[number]['key'];

const UP = '#22c55e', DOWN = '#f43f5e';

function sma(data: Candle[], n: number) {
  const out: { time: Time; value: number }[] = [];
  let sum = 0;
  data.forEach((d, i) => {
    sum += d.c;
    if (i >= n) sum -= data[i - n].c;
    if (i >= n - 1) out.push({ time: d.t as Time, value: sum / n });
  });
  return out;
}

export function PriceChart({ candles }: { candles: Candle[] }) {
  const el = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const [range, setRange] = useState<RangeKey>('6M');
  const [kind, setKind] = useState<'candle' | 'line'>('candle');
  const [showMA, setShowMA] = useState(true);
  const [hover, setHover] = useState<Candle | null>(null);

  const visible = useMemo(() => {
    const days = RANGES.find((r) => r.key === range)!.days;
    if (!Number.isFinite(days) || !candles.length) return candles;
    const last = new Date(candles.at(-1)!.t + 'T00:00:00Z').getTime();
    const from = new Date(last - days * 86_400_000).toISOString().slice(0, 10);
    return candles.filter((c) => c.t >= from);
  }, [candles, range]);

  // Moving averages are computed on full history, then clipped, so they're valid at the left edge.
  const ma = useMemo(() => {
    const from = visible[0]?.t ?? '';
    const clip = (s: { time: Time; value: number }[]) => s.filter((p) => (p.time as string) >= from);
    return { m20: clip(sma(candles, 20)), m50: clip(sma(candles, 50)) };
  }, [candles, visible]);

  useEffect(() => {
    if (!el.current) return;
    const chart = createChart(el.current, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: '#8b93a7', fontFamily: 'var(--font-geist-sans), system-ui', attributionLogo: true },
      grid: { vertLines: { color: '#1a2030' }, horzLines: { color: '#1a2030' } },
      rightPriceScale: { borderColor: '#222a3a' },
      timeScale: { borderColor: '#222a3a', fixLeftEdge: true, fixRightEdge: true },
      crosshair: { mode: CrosshairMode.Normal },
      localization: { priceFormatter: (p: number) => p.toFixed(2) },
    });
    chartRef.current = chart;

    const main = kind === 'candle'
      ? chart.addSeries(CandlestickSeries, { upColor: UP, downColor: DOWN, wickUpColor: UP, wickDownColor: DOWN, borderVisible: false })
      : chart.addSeries(AreaSeries, { lineColor: '#f5b301', topColor: 'rgba(245,179,1,0.25)', bottomColor: 'rgba(245,179,1,0)', lineWidth: 2 });
    main.priceScale().applyOptions({ scaleMargins: { top: 0.08, bottom: 0.26 } });
    if (kind === 'candle') main.setData(visible.map((d) => ({ time: d.t as Time, open: d.o, high: d.h, low: d.l, close: d.c })));
    else main.setData(visible.map((d) => ({ time: d.t as Time, value: d.c })));

    const vol = chart.addSeries(HistogramSeries, { priceFormat: { type: 'volume' }, priceScaleId: '', lastValueVisible: false, priceLineVisible: false });
    vol.priceScale().applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });
    vol.setData(visible.map((d, i) => ({
      time: d.t as Time, value: d.v,
      color: (d.c >= (visible[i - 1]?.c ?? d.o) ? UP : DOWN) + '66',
    })));

    if (showMA) {
      const opts = { lineWidth: 1 as const, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false };
      chart.addSeries(LineSeries, { ...opts, color: '#60a5fa' }).setData(ma.m20);
      chart.addSeries(LineSeries, { ...opts, color: '#c084fc' }).setData(ma.m50);
    }

    chart.timeScale().fitContent();
    const byDay = new Map(visible.map((d) => [d.t, d]));
    chart.subscribeCrosshairMove((p) => setHover(p.time ? byDay.get(p.time as string) ?? null : null));
    return () => { chart.remove(); chartRef.current = null; };
  }, [visible, kind, showMA, ma]);

  const shown = hover ?? visible.at(-1);
  const first = visible[0], last = visible.at(-1);
  const rangeChange = first && last ? ((last.c - first.c) / first.c) * 100 : null;

  const btn = (on: boolean) => `rounded-md px-2.5 py-1 text-xs font-medium ${on ? 'bg-panel-2 text-white' : 'text-zinc-400 hover:text-white'}`;

  return (
    <div className="card p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <div className="flex gap-0.5">
          {RANGES.map((r) => <button key={r.key} className={btn(range === r.key)} onClick={() => setRange(r.key)}>{r.key}</button>)}
        </div>
        <span className={`num text-xs ${tone(rangeChange)}`}>{pct(rangeChange)} over {range === 'All' ? 'all history' : range}</span>
        <div className="ml-auto flex gap-0.5">
          <button className={btn(kind === 'candle')} onClick={() => setKind('candle')}>Candles</button>
          <button className={btn(kind === 'line')} onClick={() => setKind('line')}>Line</button>
          <button className={btn(showMA)} onClick={() => setShowMA((v) => !v)}>MA 20/50</button>
        </div>
      </div>
      {shown && (
        <div className="num mb-1 flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs text-zinc-400">
          <span className="text-zinc-300">{shown.t}</span>
          <span>O <b className="font-medium text-zinc-200">{shown.o.toFixed(2)}</b></span>
          <span>H <b className="font-medium text-zinc-200">{shown.h.toFixed(2)}</b></span>
          <span>L <b className="font-medium text-zinc-200">{shown.l.toFixed(2)}</b></span>
          <span>C <b className="font-medium text-zinc-200">{shown.c.toFixed(2)}</b></span>
          <span>Vol <b className="font-medium text-zinc-200">{compact(shown.v)}</b></span>
          {showMA && <><span className="text-[#60a5fa]">MA20</span><span className="text-[#c084fc]">MA50</span></>}
        </div>
      )}
      <div ref={el} className="h-[420px] w-full" />
      <p className="mt-2 px-1 text-[11px] text-zinc-500">
        Daily bars. The JSE publishes one closing price per day (a volume-weighted close), so each candle is one trading day.
      </p>
    </div>
  );
}
