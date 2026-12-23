import type { Metadata } from 'next';
import Link from 'next/link';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { getQuotes } from '@/lib/data';
import { SymbolSearch } from '@/components/SymbolSearch';
import './globals.css';

export const metadata: Metadata = {
  title: { default: '876investments — JSE dashboard', template: '%s · 876investments' },
  description: 'A modern dashboard for the Jamaica Stock Exchange: candlestick charts, watchlist and portfolio P&L after fees.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const { quotes, updated } = getQuotes();
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen font-sans">
        <header className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-white">
              <span className="grid h-7 w-7 place-items-center rounded-md bg-accent text-xs font-bold text-black">876</span>
              <span>investments</span>
            </Link>
            <nav className="flex gap-1 text-sm text-zinc-400">
              <Link href="/" className="rounded-md px-3 py-1.5 hover:bg-panel-2 hover:text-white">Markets</Link>
              <Link href="/portfolio" className="rounded-md px-3 py-1.5 hover:bg-panel-2 hover:text-white">Portfolio</Link>
            </nav>
            <div className="ml-auto w-full max-w-xs">
              <SymbolSearch items={quotes.map((q) => ({ symbol: q.symbol, name: q.name }))} />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-7xl px-4 pb-10 pt-4 text-xs leading-relaxed text-zinc-500">
          End-of-day prices from the Jamaica Stock Exchange website (jamstockex.com), collected once each trading day
          {updated ? ` · last collected ${new Date(updated).toLocaleString('en-JM', { timeZone: 'America/Jamaica', dateStyle: 'medium', timeStyle: 'short' })} Jamaica time` : ''}.
          Not affiliated with the JSE. Not investment advice. Charts by TradingView Lightweight Charts.
        </footer>
      </body>
    </html>
  );
}
