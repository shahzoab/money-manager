import withSerwistInit from "@serwist/next";

const withSerwist = withSerwistInit({
  // The offline page handles reconnection without discarding a draft.
  reloadOnOnline: false,
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  // Fetch install metadata through the network-first route in sw.ts.
  globPublicPatterns: ["**/!(manifest.webmanifest)"],
  // Refresh the static fallback with the chunks it references on every build.
  manifestTransforms: [
    async (entries) => ({
      manifest: [...entries, { url: "/offline", revision: crypto.randomUUID(), size: 0 }],
      warnings: [],
    }),
  ],
  disable: process.env.NODE_ENV === "development",
});

export default withSerwist({
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
});
