/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config, { isServer }) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      canvas: false,
    };
    if (!isServer) {
      // Emscripten (qpdf-wasm) and pdf.js probe for Node builtins that the
      // browser builds never actually call.
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false, path: false, os: false, crypto: false,
        stream: false, buffer: false, util: false, process: false,
      };
    }
    return config;
  },
};
module.exports = nextConfig;
