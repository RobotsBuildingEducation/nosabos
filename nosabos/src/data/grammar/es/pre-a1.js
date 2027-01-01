import { build, deck, meet, mix, pick } from "../cards.js";

export default deck("es", "Pre-A1", {
  time: {
    origin: ["swap", meet("Soy de [México].", "Perú|Chile|España|Colombia")],
    feeling: ["swap", meet("Estoy [bien].", "mal|feliz|triste|muy bien")],
    have: ["swap", meet("Tengo [dos hermanos].", "un gato|una hermana|tres hijos|un perro")],
    name: ["swap", meet("Me llamo [Ana].", "Luis|Carmen|Diego|Sofía"), { taughtBy: "routine" }],
  },
  people: {
    articles: ["gender", pick("[el/la] café", "[la/el] mesa", "[una/un] casa", "[un/una] libro")],
    plural: [
      "ending",
      build(
        "un libro > dos > dos libro[s]",
        "una mesa > tres > tres mesa[s]",
        "un hotel > cuatro > cuatro hotel[es]",
        "una ciudad > dos > dos ciudad[es]",
      ),
      { buildsOn: ["articles"] },
    ],
    owners: [
      "owner",
      build(
        "mi mamá > tú > [tu] mamá",
        "tu casa > yo > [mi] casa",
        "mi perro > tú > [tu] perro",
        "tu nombre > yo > [mi] nombre",
      ),
    ],
  },
  describe: {
    description: ["swap", meet("Es [grande].", "pequeño|fácil|caro|importante")],
    colors: [
      "gender",
      build(
        "la casa > blanco > la casa [blanca]",
        "el coche > rojo > el coche [rojo]",
        "la mesa > negro > la mesa [negra]",
        "la puerta > azul > la puerta [azul]",
      ),
      { buildsOn: ["articles"] },
    ],
  },
  ask: {
    what: ["swap", meet("¿Qué es [esto]?", "eso|aquello|una arepa|el mate")],
    where: ["swap", meet("¿Dónde está [el baño]?", "la salida|el hotel|la estación|mi bolso")],
    no: [
      "before-verb",
      build(
        "Entiendo. > no > [No] entiendo.",
        "Quiero café. > no > [No] quiero café.",
        "Tengo hambre. > no > [No] tengo hambre.",
        "Hablo inglés. > no > [No] hablo inglés.",
      ),
    ],
  },
  want: {
    want: ["swap", meet("Quiero [agua].", "pan|un café|una manzana|una mesa")],
    need: ["swap", meet("Necesito [ayuda].", "agua|un taxi|un médico|más tiempo")],
    like: [
      "swap",
      meet("Me gusta [el café].", "la música|el chocolate|la playa|tu casa"),
      { taughtBy: "likes" },
    ],
  },
  join: {
    "and-or": [
      "joining-word",
      mix(
        "pan + café > y > pan [y] café",
        "té + café > o > ¿Té [o] café?",
        "mi mamá + mi papá > y > mi mamá [y] mi papá",
        "hoy + mañana > o > ¿Hoy [o] mañana?",
      ),
    ],
    with: [
      "joining-word",
      mix(
        "café + leche > con > café [con] leche",
        "té + azúcar > sin > té [sin] azúcar",
        "arroz + pollo > con > arroz [con] pollo",
        "agua + gas > sin > agua [sin] gas",
      ),
    ],
  },
  maybe: {
    "think-so": ["swap", meet("Creo que [sí].", "no|él sí|hoy no|mañana sí"), { taughtBy: "think" }],
  },
  tone: {
    greeting: [
      "who-you-talk-to",
      build(
        "¿Cómo estás, Ana? > señora Ruiz > ¿Cómo [está], señora Ruiz?",
        "¿Cómo está, señor López? > Luis > ¿Cómo [estás], Luis?",
        "¿Cómo estás, mamá? > profesor > ¿Cómo [está], profesor?",
        "¿Cómo está, doctora? > Pedro > ¿Cómo [estás], Pedro?",
      ),
      { taughtBy: "address" },
    ],
    order: [
      "swap",
      meet("¿Me da [un café], por favor?", "un té|la cuenta|una botella de agua|la carta"),
      { taughtBy: "indirect" },
    ],
  },
});
