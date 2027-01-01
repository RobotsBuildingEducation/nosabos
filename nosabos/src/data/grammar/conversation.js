// A short turn or situation in the practice language. A saved reply is an
// example for grading and reveal. The learner chooses the details.
const spanish = {
  origin: "¿De dónde eres?",
  feeling: "¿Cómo estás?",
  have: "¿Qué tienes?",
  name: "¿Cómo te llamas?",
  description: "¿Cómo es?",
  what: "Pregunta qué es algo.",
  where: "Pregunta dónde está algo.",
  want: "¿Qué quieres?",
  need: "¿Qué necesitas?",
  like: "¿Qué te gusta?",
  "think-so": "¿Viene Luis?",
  order: "En un café, ¿qué pides?",
  going: "¿Qué vas a hacer?",
  now: "¿Qué estás haciendo?",
  must: "¿Qué tienes que hacer?",
  "if-you-want": "¿Qué hacemos juntos?",
  "would-like": "¿Qué te gustaría?",
  "come-in": "Dale una instrucción a un visitante.",
  ever: "Pregunta por una experiencia en la vida de tu amigo.",
  "how-long": "Pregunta cuánto tiempo lleva alguien en un lugar o haciendo algo.",
  "wish-well": "Un amigo se despide. Deséale algo bueno.",
  "hope-so": "¿Vendrá Ana? Dime qué esperas.",
  favor: "Pídele un favor a alguien que no conoces.",
  ease: "Llamas a una oficina. Inicia una petición con el imperfecto de cortesía.",
  "already-had": "Cuando llegué, ¿qué habías hecho ya?",
  oops: "Te pasó algo sin querer. Cuéntame el accidente.",
  "if-you": "Tengo un problema. ¿Qué harías en mi lugar?",
  "formal-like": "En el hotel, haz una petición formal con el imperfecto de subjuntivo.",
  front: "¿Y el libro? Empieza la respuesta con el libro y retómalo con un pronombre.",
  "if-known": "¿Qué habría cambiado si hubieras tenido esa información?",
  "formal-letter": "Escribe una petición formal en la que expreses tu agradecimiento por adelantado.",
};

// Names, food, possible meeting times and café orders. Keep the model
// response out of the question, including the name or item it uses.
const openings = {
  en: ["What's your name?", "What do you want to eat?", "What time works?", "What would you like?"],
  pt: ["Como você se chama?", "O que quer comer?", "Que horas pode ser?", "O que vai pedir?"],
  it: ["Come ti chiami?", "Cosa vuoi mangiare?", "A che ora ci vediamo?", "Cosa ordini?"],
  fr: ["Comment tu t’appelles ?", "Tu veux manger quoi ?", "On se voit à quelle heure ?", "Vous désirez ?"],
  de: ["Wie heißt du?", "Was willst du essen?", "Wann passt es?", "Was darf es sein?"],
  nl: ["Hoe heet je?", "Wat wil je eten?", "Hoe laat kun je?", "Wat wil je bestellen?"],
  ja: ["お名前は？", "何が食べたいですか。", "何時がいいですか。", "ご注文は？"],
  ru: ["Как тебя зовут?", "Что хочешь съесть?", "Во сколько встретимся?", "Что будете заказывать?"],
  pl: ["Jak masz na imię?", "Co chcesz zjeść?", "O której się spotkamy?", "Co podać?"],
  el: ["Πώς σε λένε;", "Τι θέλεις να φας;", "Τι ώρα μπορείς;", "Τι θα πάρετε;"],
  ga: ["Cad is ainm duit?", "Cad ba mhaith leat a ithe?", "Cén t-am a oireann duit?", "Cad ba mhaith leat?"],
};

export function conversationExercise(language, slug, sentence) {
  if (sentence.task !== "swap") return sentence;
  const index = ["name", "want", "maybe", "please"].indexOf(slug);
  const from = language === "es" ? spanish[slug]
    : language === "pt" && slug === "plan" ? "O que vocês pretendem fazer?"
    : openings[language]?.[index];
  if (!from) throw new Error("Missing grammar situation: " + sentence.id);
  const { change: _change, fromOffsets: _fromOffsets, ...rest } = sentence;
  return { ...rest, task: "respond", from };
}
