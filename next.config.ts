import type { NextConfig } from 'next';

const config: NextConfig = {
  // Every page is generated at build time from the JSON files in /data.
  // A new data commit from the daily job triggers a fresh Vercel build.
  outputFileTracingIncludes: { '/**': ['./data/**/*'] },
};

export default config;
