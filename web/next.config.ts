import type { NextConfig } from 'next';

const config: NextConfig = {
  // Self-contained server bundle for the Docker image. Vercel ignores this.
  output: 'standalone',
  // Stops `next dev` from generating AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
