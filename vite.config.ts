// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, cloudflare (build-only),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... } }) if needed.
import { copyFile } from "node:fs/promises";
import path from "node:path";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import type { Plugin } from "vite";

/** TanStack Start prerender loads `dist/server/server.js`, but the worker bundle is emitted as `index.js`. */
function tanstackPrerenderServerShim(): Plugin {
  return {
    name: "tanstack-prerender-server-shim",
    apply: "build",
    enforce: "post",
    async writeBundle(outputOpts) {
      const outDir = outputOpts.dir;
      if (!outDir) return;
      const base = path.basename(path.normalize(outDir));
      if (base !== "server") return;
      const indexJs = path.join(outDir, "index.js");
      const serverJs = path.join(outDir, "server.js");
      try {
        await copyFile(indexJs, serverJs);
      } catch {
        // Server chunk layout may change; prerender will surface errors if needed.
      }
    },
  };
}

export default defineConfig({
  vite: {
    build: {
      outDir: "dist",
    },
    plugins: [tanstackPrerenderServerShim()],
  },
  tanstackStart: {
    spa: {
      enabled: true,
      maskPath: "/",
      prerender: {
        outputPath: "/index",
        crawlLinks: false,
      },
    },
    prerender: {
      enabled: true,
      failOnError: true,
    },
  },
});
