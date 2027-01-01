import { deck, order } from "./cards.js";
import { orderSyllabus } from "./orderSyllabus.js";
import { rules } from "./rules.js";

const read = (lang) => import(`./order/${lang}.js`);

// Each language marks its own phrase boundaries. Never tokenize Japanese by
// spaces or move a German verb into the position used in the translation.
function rows(data, slug, bank) {
  const frame = data.frames[slug];
  const words = data.words[data.forms?.[slug] ?? bank].split("|");
  return words.map(word => data.render ? data.render(frame, word) : frame.replace("~", word));
}

export async function orderPatterns(language, level, supportLang) {
  const [target, support] = await Promise.all([
    read(language),
    supportLang && supportLang !== language && read(supportLang),
  ]);
  const prompts = new Set();
  return orderSyllabus[level].map(([slug, bank, thread, key], patternIndex) => {
    const examples = rows(target, slug, bank);
    const detail = target.frames[slug].split("/").findIndex(part => part.includes("~"));
    const exercise = order(examples, slug, detail, patternIndex, prompts);
    const [pattern] = deck(language, level, { [thread]: { [slug]: [key, exercise] } });
    if (!supportLang) return pattern;
    const meanings = support && rows(support, slug, bank);
    const rule = rules[key];

    return {
      ...pattern,
      name: key === "order" ? rule.title[supportLang] : rule.title[supportLang] + " · " + rules.order.title[supportLang],
      why: rule.why[supportLang] + "  " + target.frames[slug].replaceAll("/", "").replace("~", "…"),
      hint: rules.order.hint[supportLang],
      sentences: pattern.sentences.map((s, i) => ({
        ...s, meaning: meanings ? meanings[i].replaceAll("/", "") : "",
      })),
    };
  });
}
