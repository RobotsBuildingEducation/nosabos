// Cuts a line into its sentences. Put back together they are the whole line, no
// more and no less: "¡", "¿" and a price like 3.50 stay where they belong.
export function splitIntoSentences(text) {
  const pieces =
    String(text || "").match(
      /.+?(?:[.!?؟।…]+["'»”’)\]*_]*(?=\s|$)|[。！？]+[」』”’）]*|$)/gsu,
    ) || [];
  return pieces.map((piece) => piece.trim()).filter(Boolean);
}

// The request behind the card's "Show in English" button. Told who is in the
// scene, the model put those names into lines that name nobody, so it only hears
// about the names that are really there.
export function translationPrompt(texts, names, language) {
  const said = names.filter((name) => texts.some((text) => text.includes(name)));
  return [
    `Translate each entry below into ${language}.`,
    said.length ? `Keep these names exactly as they are: ${said.join(", ")}.` : "",
    "Translate only what is written. Never add a name, a greeting or anything else that is not in the entry.",
    "The entries belong to one conversation, so use the others to understand each one.",
    "Output plain text only.",
    `Return exactly ${texts.length} line${texts.length > 1 ? "s" : ""}, one for each entry, in the same order.`,
    "Start each line with the number of its entry. No labels, markdown, or commentary.",
    "",
    "Entries:",
    ...texts.map((text, index) => `${index + 1}. ${text}`),
  ]
    .filter((line, index) => line || index > 2)
    .join("\n");
}

// Which entry a line of the answer belongs to. One without a number of its own
// is taken to be the `next` one.
export function readTranslatedLine(raw, next, count) {
  const [, number, text] = /^\s*(\d+)[).:-]\s+(.*)$/s.exec(raw) || [];
  const index = Number(number) - 1;
  return index >= 0 && index < count
    ? { index, text: text.trim() }
    : { index: next, text: String(raw || "").trim() };
}
