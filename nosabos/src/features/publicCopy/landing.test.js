import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const LANGUAGES = ["en", "es", "pt", "fr", "de", "it", "ja", "zh", "ar", "hi"];
const page = readFileSync(new URL("../../components/LandingPage.jsx", import.meta.url), "utf8");

test("every feature on the landing page has its text in every language", async () => {
  const keys = [...new Set(page.match(/feature_\w+/g))];
  assert.ok(keys.includes("feature_challenges_desc"));
  for (const lang of LANGUAGES) {
    const { copy } = await import(`./landing/${lang}.js`);
    assert.deepEqual(keys.filter((key) => !copy[key]?.trim()), [], `missing in ${lang}`);
  }
});
