// The time card between Act 2's notes: "3 months later…". The journey
// through Mictlan takes four years, so each note brought home moves the
// story on, and the last one closes it at four. Times are counted from the
// night she died (see `later` in mictlanLevels.js). Every support language
// gets its own plurals; Arabic follows its number rules (1, 2, 3–10).

const laterCopy = {
  en: {
    years: (n) => `${n} ${n === 1 ? "year" : "years"}`,
    months: (n) => `${n} ${n === 1 ? "month" : "months"}`,
    join: " & ",
    say: (span) => `${span} later…`,
  },
  es: {
    years: (n) => `${n} ${n === 1 ? "año" : "años"}`,
    months: (n) => `${n} ${n === 1 ? "mes" : "meses"}`,
    join: " y ",
    say: (span) => `${span} después…`,
  },
  pt: {
    years: (n) => `${n} ${n === 1 ? "ano" : "anos"}`,
    months: (n) => `${n} ${n === 1 ? "mês" : "meses"}`,
    join: " e ",
    say: (span) => `${span} depois…`,
  },
  it: {
    years: (n) => `${n} ${n === 1 ? "anno" : "anni"}`,
    months: (n) => `${n} ${n === 1 ? "mese" : "mesi"}`,
    join: " e ",
    say: (span) => `${span} dopo…`,
  },
  fr: {
    years: (n) => `${n} ${n === 1 ? "an" : "ans"}`,
    months: (n) => `${n} mois`,
    join: " et ",
    say: (span) => `${span} plus tard…`,
  },
  de: {
    years: (n) => `${n} ${n === 1 ? "Jahr" : "Jahre"}`,
    months: (n) => `${n} ${n === 1 ? "Monat" : "Monate"}`,
    join: " und ",
    say: (span) => `${span} später…`,
  },
  ja: {
    years: (n) => `${n}年`,
    months: (n) => `${n}か月`,
    join: "",
    say: (span) => `${span}後……`,
  },
  hi: {
    years: (n) => `${n} साल`,
    months: (n) => `${n} महीने`,
    join: " और ",
    say: (span) => `${span} बाद…`,
  },
  ar: {
    years: (n) => (n === 1 ? "سنة" : n === 2 ? "سنتين" : `${n} ${n <= 10 ? "سنوات" : "سنة"}`),
    months: (n) => (n === 1 ? "شهر" : n === 2 ? "شهرين" : `${n} ${n <= 10 ? "أشهر" : "شهرًا"}`),
    join: " و",
    say: (span) => `بعد ${span}…`,
  },
  zh: {
    years: (n) => `${n}年`,
    months: (n) => `${n}个月`,
    join: "",
    say: (span) => `${span}后……`,
  },
};

export function laterText(language, { years = 0, months = 0 } = {}) {
  const words = laterCopy[language] || laterCopy.en;
  const parts = [years && words.years(years), months && words.months(months)].filter(Boolean);
  return words.say(parts.join(words.join));
}
