//@ts-check
const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The Dockerfile asks for a folder with only the files the server needs. Other builds skip it,
  // because creating its links can need extra rights on Windows.
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
  // The packages are installed in the repository root, two folders up.
  outputFileTracingRoot: path.join(__dirname, '../..'),
  // Stop `next dev` from writing an AGENTS.md file into this folder.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

module.exports = nextConfig;
