import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getQuotes } from '@/lib/data';
import { Portfolio } from '@/components/Portfolio';

export const metadata: Metadata = { title: 'Portfolio' };

export default function PortfolioPage() {
  const { quotes } = getQuotes();
  const prices = Object.fromEntries(quotes.map((q) => [q.symbol, { price: q.price, prevClose: q.prevClose, name: q.name, date: q.date }]));
  return (
    <Suspense>
      <Portfolio prices={prices} />
    </Suspense>
  );
}
