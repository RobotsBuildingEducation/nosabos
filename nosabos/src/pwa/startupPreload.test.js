import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {
  buildStartupPreloadMap,
  buildStartupPreloadScript,
  resolveStartupPreloadKey,
} from "./startupPreload.js";

test("resolveStartupPreloadKey maps public and authenticated routes", () => {
  assert.equal(resolveStartupPreloadKey("/", false), "landing");
  assert.equal(resolveStartupPreloadKey("/", true), "app");
  assert.equal(resolveStartupPreloadKey("/onboarding/step-1", true), "app");
  assert.equal(resolveStartupPreloadKey("/subscribe", true), "app");
  assert.equal(resolveStartupPreloadKey("/links", false), "links");
  assert.equal(resolveStartupPreloadKey("/links/", true), "links");
  assert.equal(resolveStartupPreloadKey("/proficiency", true), null);
});

test("buildStartupPreloadMap excludes shell chunks and non-JS assets", () => {
  const bundle = {
    "assets/main.js": {
      type: "chunk",
      fileName: "assets/main.js",
      facadeModuleId: "/repo/src/main.jsx",
      imports: ["assets/shared.js"],
      viteMetadata: { importedCss: ["assets/index.css"] },
    },
    "assets/shared.js": {
      type: "chunk",
      fileName: "assets/shared.js",
      imports: [],
    },
    "assets/landing.js": {
      type: "chunk",
      fileName: "assets/landing.js",
      facadeModuleId: "/repo/src/components/LandingPage.jsx",
      imports: ["assets/shared.js"],
      viteMetadata: { importedCss: ["assets/landing.css"] },
    },
    "assets/app.js": {
      type: "chunk",
      fileName: "assets/app.js",
      facadeModuleId: "/repo/src/App.jsx",
      imports: ["assets/app-core.js", "assets/shared.js"],
    },
    "assets/app-core.js": {
      type: "chunk",
      fileName: "assets/app-core.js",
      imports: [],
    },
    "assets/links.js": {
      type: "chunk",
      fileName: "assets/links.js",
      facadeModuleId: "/repo/src/components/LinksPage.jsx",
      imports: [],
    },
  };

  assert.deepEqual(buildStartupPreloadMap(bundle, "/"), {
    landing: ["/assets/landing.js"],
    app: ["/assets/app.js", "/assets/app-core.js"],
    links: ["/assets/links.js"],
  });
});

test("buildStartupPreloadScript injects route-specific modulepreloads and language direction", () => {
  const appended = [];
  const existingLink = { getAttribute: () => "/assets/app.js" };
  const documentElement = { lang: "en", dir: "ltr" };
  const sandbox = {
    location: { pathname: "/" },
    localStorage: {
      getItem: (key) => (key === "local_nsec" ? "nsec1test" : key === "appLanguage" ? "ar" : null),
    },
    document: {
      documentElement,
      head: {
        querySelectorAll: () => [existingLink],
        appendChild: (node) => appended.push(node),
      },
      createElement: (tag) => ({ tag }),
    },
  };

  const script = buildStartupPreloadScript({
    landing: ["/assets/landing.js"],
    app: ["/assets/app.js", "/assets/app-core.js"],
    links: ["/assets/links.js"],
  });

  vm.runInNewContext(script, sandbox);

  assert.equal(documentElement.lang, "ar");
  assert.equal(documentElement.dir, "rtl");
  assert.deepEqual(appended, [
    { tag: "link", rel: "modulepreload", href: "/assets/app-core.js" },
  ]);
});

test("buildStartupPreloadMap adds non-English UI locale chunks for the app", () => {
  const bundle = {
    "assets/main.js": {
      type: "chunk",
      fileName: "assets/main.js",
      facadeModuleId: "/repo/src/main.jsx",
      imports: [],
    },
    "assets/app.js": {
      type: "chunk",
      fileName: "assets/app.js",
      facadeModuleId: "/repo/src/App.jsx",
      imports: ["assets/chakra.js"],
    },
    "assets/chakra.js": { type: "chunk", fileName: "assets/chakra.js", imports: [] },
    "assets/es-abc.js": {
      type: "chunk",
      fileName: "assets/es-abc.js",
      facadeModuleId: "/repo/src/utils/translations/es.jsx",
      imports: ["assets/chakra.js"],
    },
    "assets/ar-def.js": {
      type: "chunk",
      fileName: "assets/ar-def.js",
      facadeModuleId: "/repo/src/utils/translations/ar.jsx",
      imports: ["assets/ar-static.js"],
    },
    "assets/ar-static.js": { type: "chunk", fileName: "assets/ar-static.js", imports: [] },
    "assets/en-xyz.js": {
      type: "chunk",
      fileName: "assets/en-xyz.js",
      facadeModuleId: "/repo/src/utils/translations/en.jsx",
      imports: [],
    },
  };

  assert.deepEqual(buildStartupPreloadMap(bundle, "/").locales, {
    es: ["/assets/es-abc.js"],
    ar: ["/assets/ar-def.js", "/assets/ar-static.js"],
  });
});

test("buildStartupPreloadScript preloads only the signed-in learner's UI locale", () => {
  const run = ({ appLanguage, authenticated }) => {
    const appended = [];
    const sandbox = {
      location: { pathname: "/" },
      navigator: { languages: ["en-US"] },
      localStorage: {
        getItem: (key) =>
          key === "local_nsec"
            ? authenticated
              ? "nsec1test"
              : null
            : key === "appLanguage"
              ? appLanguage
              : null,
      },
      document: {
        documentElement: { lang: "en", dir: "ltr" },
        head: {
          querySelectorAll: () => [],
          appendChild: (node) => appended.push(node.href),
        },
        createElement: () => ({}),
      },
    };
    const script = buildStartupPreloadScript({
      landing: ["/assets/landing.js"],
      app: ["/assets/app.js"],
      links: [],
      locales: { es: ["/assets/es-abc.js"], fr: ["/assets/fr-abc.js"] },
    });
    vm.runInNewContext(script, sandbox);
    return appended;
  };

  assert.deepEqual(run({ appLanguage: "es", authenticated: true }), [
    "/assets/app.js",
    "/assets/es-abc.js",
  ]);
  assert.deepEqual(run({ appLanguage: "en", authenticated: true }), [
    "/assets/app.js",
  ]);
  assert.deepEqual(run({ appLanguage: "es", authenticated: false }), [
    "/assets/landing.js",
  ]);
});
