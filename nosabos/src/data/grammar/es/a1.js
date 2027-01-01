import { ask, build, deck, meet, mix, pick } from "../cards.js";

export default deck("es", "A1", {
  time: {
    "present-ar": [
      "verb-ending",
      build(
        "Yo hablo español. > ella > Ella habl[a] español.",
        "Tú bailas bien. > yo > Yo bail[o] bien.",
        "Ana trabaja aquí. > nosotros > Nosotros trabaj[amos] aquí.",
        "Yo canto en casa. > tú > Tú cant[as] en casa.",
      ),
    ],
    "present-er-ir": [
      "verb-ending",
      build(
        "Yo como pan. > nosotros > Nosotros com[emos] pan.",
        "Ella vive aquí. > ellos > Ellos viv[en] aquí.",
        "Tú bebes agua. > yo > Yo beb[o] agua.",
        "Yo escribo mucho. > nosotros > Nosotros escrib[imos] mucho.",
      ),
      { buildsOn: ["present-ar"] },
    ],
    irregular: [
      "own-form",
      build(
        "Ella va a casa. > yo > Yo [voy] a casa.",
        "Tú haces la cena. > yo > Yo [hago] la cena.",
        "Ana tiene dos gatos. > yo > Yo [tengo] dos gatos.",
        "Ellos salen temprano. > yo > Yo [salgo] temprano.",
      ),
      { buildsOn: ["present-er-ir"] },
    ],
    stem: [
      "middle-of-verb",
      build(
        "Nosotros podemos ir. > yo > Yo p[ue]do ir.",
        "Nosotros queremos té. > ella > Ella qu[ie]re té.",
        "Nosotros dormimos aquí. > ellos > Ellos d[ue]rmen aquí.",
        "Nosotros jugamos hoy. > tú > Tú j[ue]gas hoy.",
      ),
      { buildsOn: ["present-er-ir"] },
    ],
    routine: [
      "two-changes",
      build(
        "Me levanto a las siete. > tú > [Te] levant[as] a las siete.",
        "Te llamas Ana. > ella > [Se] llam[a] Ana.",
        "Se ducha por la noche. > yo > [Me] duch[o] por la noche.",
        "Me acuesto tarde. > Luis > Luis [se] acuest[a] tarde.",
      ),
      { buildsOn: ["present-ar"] },
    ],
    hours: [
      "clock-or-day",
      pick(
        "Ceno a [las/la] ocho.",
        "Trabajo [los/en] lunes.",
        "El tren sale a [la/las] una.",
        "No trabajo [el/en] domingo.",
      ),
    ],
    going: [
      "swap",
      meet("Voy a [comer].", "salir|dormir|estudiar|llamar a Ana"),
      { taughtBy: "near-future" },
    ],
    now: [
      "swap",
      meet("Estoy [comiendo].", "trabajando|leyendo|cocinando|esperando el bus"),
      { taughtBy: "progressive" },
    ],
  },
  people: {
    gender: ["exception", pick("[un/una] problema", "[una/un] mano", "[un/una] día", "[una/un] foto")],
    agree: [
      "every-word",
      build(
        "el libro rojo > los > los libro[s] rojo[s]",
        "la casa blanca > las > las casa[s] blanca[s]",
        "un gato negro > unos > unos gato[s] negro[s]",
        "una calle larga > unas > unas calle[s] larga[s]",
      ),
      { buildsOn: ["gender"] },
    ],
    possessive: [
      "thing-owned",
      pick(
        "Nosotros vivimos aquí. Es [nuestra/nuestro] casa.",
        "Ana busca [sus/su] llaves.",
        "Ellos pasean a [su/sus] perro.",
        "Luis y yo leemos [nuestros/nuestras] libros.",
      ),
      { buildsOn: ["gender"] },
    ],
    "this-that": [
      "gender-number",
      pick(
        "[Este/Esta] libro es mío.",
        "[Esa/Ese] mesa es cara.",
        "[Estos/Estas] zapatos son nuevos.",
        "[Esas/Esos] llaves son de Ana.",
      ),
      { buildsOn: ["gender"] },
    ],
    of: [
      "thing-first",
      mix(
        "el carro + Ana > de > el carro [de] Ana",
        "la casa + mis padres > de > la casa [de] mis padres",
        "el teléfono + Luis > de > el teléfono [de] Luis",
        "la hermana + Eva > de > la hermana [de] Eva",
      ),
    ],
  },
  describe: {
    "ser-vs-estar": [
      "is-or-now",
      pick(
        "Ana [está/es] cansada hoy.",
        "Pablo [es/está] médico.",
        "La sopa [está/es] fría.",
        "Mi hermano [es/está] alto.",
      ),
    ],
    hay: [
      "new-or-known",
      pick(
        "[Hay/Está] un banco en la plaza.",
        "El banco [está/hay] allí.",
        "¿[Hay/Está] una farmacia cerca?",
        "¿Dónde [está/hay] la farmacia?",
      ),
    ],
    adjectives: [
      "gender-number",
      build(
        "Juan es alto. > Ana > Ana es alt[a].",
        "Ana es simpática. > ellos > Ellos [son] simpátic[os].",
        "El gato es pequeño. > la gata > La gata es pequeñ[a].",
        "La casa es bonita. > las casas > Las casas [son] bonita[s].",
      ),
      { buildsOn: ["agree"] },
    ],
    very: [
      "next-word",
      pick(
        "Es [muy/mucho] caro.",
        "Hay [mucha/muy] gente.",
        "Tengo [muchos/muy] amigos.",
        "Está [muy/mucho] lejos.",
      ),
    ],
  },
  ask: {
    questions: [
      "read-the-answer",
      pick(
        "—¿[Cuándo/Quién] llegas? —A las ocho.",
        "—¿[Quién/Cuándo] es? —Es Luis.",
        "—¿[Dónde/Qué] vives? —En Lima.",
        "—¿[Cómo/Dónde] vas? —En tren.",
      ),
    ],
    "yes-no": [
      "ask-back",
      ask(
        "Sí, hablo español. > ¿Habl[as] español? | ¿Habla español?",
        "Sí, vivo aquí. > ¿Viv[es] aquí? | ¿Vive aquí?",
        "Sí, trabajo hoy. > ¿Trabaj[as] hoy? | ¿Trabaja hoy?",
        "Sí, tengo hermanos. > ¿[Tienes] hermanos? | ¿Tiene hermanos?",
      ),
      { buildsOn: ["present-ar"] },
    ],
    negate: [
      "before-verb",
      build(
        "Trabajo los lunes. > no > [No] trabajo los lunes. | Los lunes no trabajo.",
        "Me levanto tarde. > no > [No] me levanto tarde.",
        "Mi hermana come carne. > no > Mi hermana [no] come carne.",
        "Me gusta el frío. > no > [No] me gusta el frío.",
      ),
    ],
    also: [
      "yes-or-no",
      pick(
        "—No como carne. —Yo [tampoco/también].",
        "—Vivo aquí. —Yo [también/tampoco].",
        "—No bailo. —Ana [tampoco/también].",
        "—Tengo hambre. —Nosotros [también/tampoco].",
      ),
      { buildsOn: ["negate"] },
    ],
  },
  want: {
    "want-action": [
      "second-verb",
      build(
        "Como algo. > quiero… > Quiero [comer] algo.",
        "Salimos temprano. > queremos… > Queremos [salir] temprano.",
        "Ana viaja sola. > quiere… > Ana quiere [viajar] sola. | Quiere viajar sola.",
        "¿Bailas conmigo? > ¿quieres…? > ¿Quieres [bailar] conmigo?",
      ),
    ],
    likes: [
      "what-is-liked",
      pick(
        "Me [gustan/gusta] los perros.",
        "Nos [gusta/gustan] bailar.",
        "¿Te [gusta/gustan] el té?",
        "A Ana le [gustan/gusta] las flores.",
      ),
    ],
    "can-need": [
      "second-verb",
      build(
        "Entro ahora. > puedo… > Puedo [entrar] ahora.",
        "Duermo más. > necesito… > Necesito [dormir] más.",
        "¿Pago con tarjeta? > ¿puedo…? > ¿Puedo [pagar] con tarjeta?",
        "Llamamos a Ana. > necesitamos… > Necesitamos [llamar] a Ana.",
      ),
      { buildsOn: ["want-action"] },
    ],
    must: [
      "swap",
      meet("Tengo que [irme].", "trabajar|estudiar|comer algo|llamar a mi mamá"),
      { taughtBy: "obligation" },
    ],
  },
  join: {
    but: [
      "joining-word",
      mix(
        "Quiero ir + no puedo > pero > Quiero ir, [pero] no puedo.",
        "Es caro + me gusta > pero > Es caro, [pero] me gusta.",
        "Hablo poco + entiendo todo > pero > Hablo poco, [pero] entiendo todo.",
        "Tengo café + no tengo leche > pero > Tengo café, [pero] no tengo leche.",
      ),
    ],
    because: [
      "joining-word",
      mix(
        "Como + tengo hambre > porque > Como [porque] tengo hambre.",
        "No voy + estoy cansada > porque > No voy [porque] estoy cansada.",
        "Estudio + tengo un examen > porque > Estudio [porque] tengo un examen.",
        "Corro + llego tarde > porque > Corro [porque] llego tarde.",
      ),
    ],
    purpose: [
      "second-verb",
      mix(
        "Estudio + viajo > para > Estudio [para viajar].",
        "Ahorro + compro una casa > para > Ahorro [para comprar] una casa.",
        "Leo + aprendo > para > Leo [para aprender].",
        "Llamo + pido una mesa > para > Llamo [para pedir] una mesa.",
      ),
      { buildsOn: ["want-action"] },
    ],
    first: [
      "order-of-events",
      mix(
        "como + salgo > primero… después… > [Primero] como, [después] salgo. | Primero como y después salgo.",
        "estudio + descanso > primero… después… > [Primero] estudio, [después] descanso. | Primero estudio y después descanso.",
        "cocino + cenamos > primero… después… > [Primero] cocino, [después] cenamos. | Primero cocino y después cenamos.",
        "pago + entro > primero… después… > [Primero] pago, [después] entro. | Primero pago y después entro.",
      ),
    ],
  },
  maybe: {
    think: [
      "opening",
      build(
        "Está abierto. > creo que… > [Creo que] está abierto.",
        "Ana viene hoy. > creo que… > [Creo que] Ana viene hoy. | Creo que hoy viene Ana.",
        "Tienes razón. > creo que… > [Creo que] tienes razón.",
        "Es muy tarde. > creo que… > [Creo que] es muy tarde.",
      ),
    ],
    "if-you-want": [
      "swap",
      meet("Si quieres, [vamos].", "salimos|comemos aquí|te llamo|te ayudo"),
      { taughtBy: "real-if" },
    ],
  },
  tone: {
    address: [
      "who-you-talk-to",
      build(
        "¿Tienes hora, Luis? > señor > ¿[Tiene] hora, señor?",
        "¿Quiere café, señora? > Ana > ¿[Quieres] café, Ana?",
        "¿Dónde vives, Eva? > doctor > ¿Dónde [vive], doctor?",
        "¿Habla inglés, señora? > Pablo > ¿[Hablas] inglés, Pablo?",
      ),
    ],
    "would-like": [
      "swap",
      meet("Me gustaría [un café].", "una mesa|una habitación|pagar|hablar con Ana"),
      { taughtBy: "conditional" },
    ],
    "come-in": [
      "swap",
      meet("[Pase], por favor.", "Siéntese|Espere|Venga|Entre"),
      { taughtBy: "formal-command" },
    ],
  },
});
