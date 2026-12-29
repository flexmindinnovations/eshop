//@ts-check

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Stop `next dev` from writing an AGENTS.md file into this folder.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

module.exports = nextConfig;
