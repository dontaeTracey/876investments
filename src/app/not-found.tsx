import Link from 'next/link';
export default function NotFound() {
  return (
    <div className="py-24 text-center">
      <h1 className="text-xl font-semibold text-white">Not found</h1>
      <p className="mt-2 text-sm text-zinc-500">That stock isn't tracked yet.</p>
      <Link href="/" className="mt-6 inline-block text-sm text-accent">Back to markets</Link>
    </div>
  );
}
