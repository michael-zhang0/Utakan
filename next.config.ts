import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Both stop `next dev` from writing its own text into AGENTS.md.
  agentRules: false,
  // kuromoji reads its dictionary from files, which Next.js would not find by itself.
  serverExternalPackages: ["kuromoji"],
  outputFileTracingIncludes: {
    "/songs/\\[id\\]": ["./node_modules/kuromoji/dict/**"],
  },
  experimental: { agentUpgrade: false },
};

export default nextConfig;
