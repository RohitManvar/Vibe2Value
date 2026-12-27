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
      "./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/libonnxruntime.so.1",
      "./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/onnxruntime_binding.node",
    ],
  },
  // Vercel allows 250 MB per function. On Linux, onnxruntime-node also downloads
  // about 250 MB of NVIDIA libraries when it is installed; nothing here uses them.
  outputFileTracingExcludes: {
    "/*": [
      "./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/libonnxruntime_providers_*",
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
