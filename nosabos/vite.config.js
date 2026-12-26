import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { visualizer } from "rollup-plugin-visualizer";
import {
  buildStartupPreloadMap,
  buildStartupPreloadScript,
} from "./src/pwa/startupPreload.js";
import { buildLoadingProgressPlans } from "./src/pwa/loadingProgressPlan.js";

function startupPreloadPlugin(shellAssetFiles) {
  let base = "/";
  return {
    name: "startup-preload",
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: "post",
      handler(html, context) {
        if (context.bundle) {
          shellAssetFiles.clear();
          const plans = buildLoadingProgressPlans(context.bundle, "");
          for (const file of plans.shell || []) {
            shellAssetFiles.add(file.replace(/^\/+/, ""));
          }
        }
        const preloadMap = context.bundle
          ? buildStartupPreloadMap(context.bundle, base)
          : null;
        const scriptTag = `<script>${buildStartupPreloadScript(preloadMap)}</script>`;
        // Always inject AFTER Vite's entry module script & stylesheet so head
        // preloads never block or starve the critical app shell on Slow 3G.
        const cleaned = html.replace(/\s*<!-- startup-preload -->\s*/g, "\n");
        if (cleaned.includes("</head>")) {
          return cleaned.replace("</head>", `  ${scriptTag}\n</head>`);
        }
        return `${cleaned}${scriptTag}`;
      },
    },
  };
}

// Dev only: the Voice-Only Mode route trace ("[voice-route] ...") is also
// appended to voice-route.log (gitignored) so a voice test can be read back
// without copying the browser console.
function voiceRouteLogPlugin() {
  return {
    name: "voice-route-log",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method !== "POST" || (req.url || "").split("?")[0] !== "/__voice-route") {
          next();
          return;
        }
        let body = "";
        req.on("data", (chunk) => {
          if (body.length < 4000) body += chunk;
        });
        req.on("end", () => {
          const line = body.replace(/\s+/g, " ").slice(0, 2000);
          fs.appendFile("voice-route.log", `${new Date().toISOString()} ${line}\n`, () => {});
          res.statusCode = 204;
          res.end();
        });
      });
    },
  };
}

function pwaVersionMetadataPlugin({ buildId, builtAt }) {
  const versionPayload = JSON.stringify(
    {
      buildId,
      builtAt,
    },
    null,
    2,
  );

  return {
    name: "pwa-version-metadata",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ? req.url.split("?")[0] : "";
        if (url === "/version.json") {
          res.setHeader("Content-Type", "application/json");
          res.end(versionPayload);
          return;
        }
        next();
      });
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: versionPayload,
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const projectId = env.VITE_FIREBASE_PROJECT_ID;

  const buildId =
    env.VITE_BUILD_ID ||
    process.env.VITE_BUILD_ID ||
    (command === "build"
      ? `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`
      : "development");
  const builtAt = new Date().toISOString();
  const shellAssetFiles = new Set();

  const resolveShellAssetFiles = () => {
    if (shellAssetFiles.size > 0) return shellAssetFiles;
    const distHtmlPath = path.resolve(process.cwd(), "dist/index.html");
    const fallback = new Set();
    if (fs.existsSync(distHtmlPath)) {
      const distHtml = fs.readFileSync(distHtmlPath, "utf8");
      for (const match of distHtml.matchAll(
        /(?:src|href)=["']\/?(assets\/[^"']+\.(?:js|css))["']/g,
      )) {
        fallback.add(match[1]);
      }
    }
    return fallback;
  };

  return {
    define: {
      __APP_BUILD_ID__: JSON.stringify(buildId),
      __APP_BUILT_AT__: JSON.stringify(builtAt),
    },
    build: {
      // Emit hidden source maps for Firebase Crashlytics stack-trace de-minification
      // without exposing sourceMappingURL comments to browsers.
      sourcemap: "hidden",
    },
    // Pre-bundle third-party dependencies used inside React.lazy() / dynamic
    // import() chunks up front during `vite` dev startup. Without this,
    // clicking into a lazy lesson tab (e.g. pressing Skip) discovers new deps
    // mid-session and triggers Vite's "optimized dependencies changed. reloading"
    // full-page refresh, which resets the app back to Today's Focus.
    // Dev-only: `optimizeDeps` has zero effect on `vite build` output.
    optimizeDeps: {
      entries: ["index.html"],
      include: [
        "@chakra-ui/icons",
        "@chakra-ui/react",
        "@chenglou/pretext",
        "@dnd-kit/core",
        "@dnd-kit/sortable",
        "@dnd-kit/utilities",
        "@emotion/react",
        "@emotion/styled",
        "@firebase/crashlytics",
        "@liquidglass/react",
        "@nostr-dev-kit/ndk",
        "@nostr-dev-kit/ndk-wallet",
        "bech32",
        "buffer",
        "cashu-ts-v4",
        "firebase/ai",
        "firebase/analytics",
        "firebase/app",
        "firebase/app-check",
        "firebase/firestore",
        "framer-motion",
        "lucide-react",
        "nostr-tools",
        "qrcode.react",
        "react",
        "react-dom",
        "react-dom/client",
        "react-icons/bs",
        "react-icons/ci",
        "react-icons/fa",
        "react-icons/fa6",
        "react-icons/fi",
        "react-icons/hi2",
        "react-icons/im",
        "react-icons/io",
        "react-icons/io5",
        "react-icons/lu",
        "react-icons/md",
        "react-icons/pi",
        "react-icons/ri",
        "react-icons/rx",
        "react-icons/si",
        "react-icons/tb",
        "react-markdown",
        "react-remove-scroll",
        "react-router-dom",
        "rehype-raw",
        "rehype-sanitize",
        "remark-gfm",
        "tactus",
        "three",
        "three/addons/environments/RoomEnvironment.js",
        "tone",
        "workbox-window",
        "zustand",
      ],
    },
    server: {
      allowedHosts: [".trycloudflare.com"],
      // Never let the browser keep a Vite app shell or module response across
      // source edits. A stale HTML document can reference deleted chunks, and
      // Vite's SPA fallback then returns HTML for that JavaScript URL.
      headers: {
        "Cache-Control": "no-store",
      },
      proxy: {
        "/api/patreon": {
          target: "http://127.0.0.1:5001",
          changeOrigin: true,
          rewrite: (path) => `/${projectId}/us-central1/patreonAuth${path}`,
        },
        "/api/passes": {
          target: "http://127.0.0.1:5001",
          changeOrigin: true,
          rewrite: (path) => `/${projectId}/us-central1/invitePasses${path}`,
        },
      },
    },
    plugins: [
      react(),
      voiceRouteLogPlugin(),
      startupPreloadPlugin(shellAssetFiles),
      pwaVersionMetadataPlugin({ buildId, builtAt }),
      VitePWA({
        // AppUpdateCoordinator (src/pwa/appUpdateCoordinator.js) already
        // registers /sw.js via workbox-window. Disabling injectRegister removes
        // the redundant parser-blocking <script src="/registerSW.js"> from <head>.
        injectRegister: null,
        workbox: {
          maximumFileSizeToCacheInBytes: 5000000,
          // OAuth, API navigations, and version metadata must always reach
          // Firebase Hosting / network directly rather than the index.html fallback.
          navigateFallbackDenylist: [/^\/api(?:\/|$)/, /^\/version\.json$/],
          // Precache ONLY the minimal app shell (HTML, favicon, entry JS/CSS;
          // VitePWA automatically adds manifest.webmanifest). Route and feature
          // chunks are cached on demand by `piyali-lazy-assets` below.
          globPatterns: [
            "index.html",
            "favicon.png",
            "assets/*.{js,css}",
          ],
          globIgnores: ["**/*.map", "**/version.json", "**/stats.html"],
          manifestTransforms: [
            (manifestEntries) => {
              const allowedShellAssets = resolveShellAssetFiles();
              const manifest = manifestEntries.filter((entry) => {
                const normalized = entry.url.replace(/^\/+/, "");
                if (!normalized.startsWith("assets/")) return true;
                return allowedShellAssets.has(normalized);
              });
              return { manifest, warnings: [] };
            },
          ],
          runtimeCaching: [
            {
              urlPattern: /\/assets\/.*\.(?:js|css|webp|woff2?|png|svg)$/i,
              handler: "CacheFirst",
              options: {
                cacheName: "piyali-lazy-assets",
                expiration: {
                  maxEntries: 300,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                plugins: [
                  {
                    // Never cache an HTML page (Hosting's SPA rewrite for a
                    // missing chunk, or a captive portal) under an asset URL:
                    // CacheFirst would serve it for 30 days.
                    cacheWillUpdate: async ({ response }) => {
                      if (!response || response.status !== 200) return null;
                      const contentType = (
                        response.headers.get("content-type") || ""
                      ).toLowerCase();
                      if (contentType.includes("text/html")) return null;
                      return response;
                    },
                  },
                ],
              },
            },
          ],
        },
        manifest: {
          name: "Piyali",
          short_name: "Piyali",
          description: "Piyali",
          start_url: "./",
          display: "standalone",

          theme_color: "#000000",

          // Used for the app launch/splash background — not the icon background.
          background_color: "#f5ead8",

          icons: [
            {
              src: "https://res.cloudinary.com/dtkeyccga/image/upload/v1790678646/logos_512_x_512_px_15_aokgri.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "any",
            },
            {
              src: "https://res.cloudinary.com/dtkeyccga/image/upload/v1790678646/logos_512_x_512_px_15_aokgri.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable",
            },
          ],
        },

        registerType: "prompt",

        devOptions: {
          enabled: true,
        },
      }),
      ...(process.env.ANALYZE === "true"
        ? [
            visualizer({
              filename: "stats.html",
              open: true,
              template: "treemap",
              gzipSize: true,
              brotliSize: true,
            }),
          ]
        : []),
    ],
  };
});
