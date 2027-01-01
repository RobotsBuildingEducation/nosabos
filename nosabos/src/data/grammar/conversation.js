// A short turn or situation in the practice language. A saved reply is an
// example for grading and reveal. The learner chooses the details.
const spanish = {
  origin: "¿De dónde eres?",
  feeling: "¿Cómo te sientes hoy?",
  have: "Cuéntame algo sobre tu familia o tus mascotas.",
  name: "Hola, soy Ana. ¿Y tú?",
  description: "¿Cómo es el regalo?",
  what: "No conoces una cosa. Pregunta qué es.",
  where: "Estás en un lugar nuevo. Pregunta por algo que buscas.",
  want: "¿Qué quieres?",
  need: "¿Qué necesitas en este momento?",
  like: "¿Qué te gusta?",
  "think-so": "¿Crees que vendrá Luis?",
  order: "Estás en un café. Pide algo con cortesía.",
  going: "¿Qué vas a hacer después de clase?",
  now: "¿Qué estás haciendo ahora mismo?",
  must: "¿Qué tienes que hacer hoy?",
  "if-you-want": "Hazme una propuesta y deja que yo decida.",
  "would-like": "Estás en recepción. Pide algo de forma amable.",
  "come-in": "Recibe a un visitante. Dale una indicación de usted.",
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

// Order: introduction, wants, tentative time, polite order.
const openings = {
  en: ["Hi, I'm Alex. What's your name?", "What do you want to eat?", "What time might work for you?", "You're at a café. Order something politely."],
  pt: ["Oi, sou Alex. Como você se chama?", "O que você quer comer?", "Que horas talvez dê para você?", "Você está num café. Peça algo com educação."],
  it: ["Ciao, sono Alex. Come ti chiami?", "Cosa vuoi mangiare?", "A che ora potremmo vederci?", "Sei al bar. Ordina qualcosa con cortesia."],
  fr: ["Bonjour, moi c’est Alex. Et toi ?", "Qu’est-ce que tu veux manger ?", "Vers quelle heure pourrait-on se voir ?", "Tu es au café. Commande quelque chose poliment."],
  de: ["Hallo, ich bin Alex. Wie heißt du?", "Was möchtest du essen?", "Wann könnten wir uns vielleicht treffen?", "Du bist in einem Café. Bestelle höflich etwas."],
  nl: ["Hallo, ik ben Alex. Hoe heet jij?", "Wat wil je eten?", "Hoe laat zou je misschien kunnen?", "Je bent in een café. Bestel beleefd iets."],
  ja: ["はじめまして。お名前は？", "何が食べたいですか。", "何時ごろなら会えそうですか。", "カフェで丁寧に注文してください。"],
  ru: ["Привет, я Алекс. Как тебя зовут?", "Что ты хочешь съесть?", "Во сколько мы могли бы встретиться?", "Ты в кафе. Вежливо закажи что-нибудь."],
  pl: ["Cześć, jestem Alex. Jak masz na imię?", "Co chcesz zjeść?", "O której moglibyśmy się spotkać?", "Jesteś w kawiarni. Zamów coś uprzejmie."],
  el: ["Γεια σου, είμαι ο Άλεξ. Πώς σε λένε;", "Τι θέλεις να φας;", "Τι ώρα θα μπορούσαμε να βρεθούμε;", "Είσαι σε καφέ. Παράγγειλε κάτι ευγενικά."],
  ga: ["Dia duit, is mise Alex. Cad is ainm duit?", "Cad ba mhaith leat a ithe?", "Cén t-am a d’fhéadfaimis bualadh le chéile?", "Tá tú i gcaifé. Iarr rud éigin go béasach."],
};

export function conversationExercise(language, slug, sentence) {
  if (sentence.task !== "swap") return sentence;
  const index = ["name", "want", "maybe", "please"].indexOf(slug);
  const from = language === "es" ? spanish[slug]
    : language === "pt" && slug === "plan" ? "O que vocês pretendem fazer?"
    : openings[language][index];
  if (!from) throw new Error("Missing grammar situation: " + sentence.id);
  const { change, fromOffsets: _fromOffsets, ...rest } = sentence;
  return { ...rest, task: "respond", from, idea: change };
}
