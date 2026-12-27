import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["@huggingface/transformers", "onnxruntime-node"],
  // Read or required at runtime in ways that file tracing cannot see.
  // `npm run smoke` proves that the traced bundle can really search.
  outputFileTracingIncludes: {
    "/api/search": [
      "./models/**/*",
      "./data/catalog.json",
      "./node_modules/onnxruntime-common/package.json",
      "./node_modules/onnxruntime-common/dist/**/*",
      "./node_modules/onnxruntime-node/package.json",
      "./node_modules/onnxruntime-node/dist/**/*",
      "./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/*",
    ],
  },
  // Keeps the serverless function well under the size limit.
  outputFileTracingExcludes: {
    "/*": [
      "./node_modules/onnxruntime-node/bin/napi-v6/darwin/**",
      "./node_modules/onnxruntime-node/bin/napi-v6/win32/**",
      "./node_modules/onnxruntime-node/bin/napi-v6/linux/arm64/**",
    ],
  },
  async redirects() {
    return [{ source: "/tips", destination: "/about", permanent: true }];
  },
};

export default nextConfig;
