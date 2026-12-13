import test from "node:test";
import assert from "node:assert/strict";

import {
  ACCOUNT_LOAD_COPY_LANGUAGES,
  getAccountLoadCopy,
} from "./accountLoadCopy.js";
import { SUPPORT_LANGUAGE_CODES } from "../constants/supportLanguages.js";

test("account-load retry copy covers every support language", () => {
  for (const lang of SUPPORT_LANGUAGE_CODES) {
    assert.ok(
      ACCOUNT_LOAD_COPY_LANGUAGES.includes(lang),
      `missing account-load copy for ${lang}`,
    );
    const copy = getAccountLoadCopy(lang);
    for (const key of ["title", "body", "retry"]) {
      assert.equal(typeof copy[key], "string", `${lang}.${key}`);
      assert.ok(copy[key].trim(), `${lang}.${key} is empty`);
    }
    if (lang !== "en") {
      assert.notEqual(
        copy.title,
        getAccountLoadCopy("en").title,
        `${lang} title is untranslated`,
      );
    }
  }
});

test("account-load retry copy resolves regional tags and falls back to English", () => {
  assert.equal(getAccountLoadCopy("es-MX"), getAccountLoadCopy("es"));
  assert.equal(getAccountLoadCopy("pt_BR"), getAccountLoadCopy("pt"));
  assert.equal(getAccountLoadCopy("nah"), getAccountLoadCopy("en"));
  assert.equal(getAccountLoadCopy(undefined), getAccountLoadCopy("en"));
});
