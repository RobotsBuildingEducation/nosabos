import { ask, build, deck, fill, meet, mix, pick, reply } from "../cards.js";

export default deck("es", "A2", {
  time: {
    "past-regular": [
      "verb-ending",
      fill(
        "Ayer [hablar>hablé] con Ana.",
        "Anoche [comer>comimos] aquí.",
        "El tren [salir>salió] temprano.",
        "Ana [comprar>compró] pan.",
      ),
      { accents: true },
    ],
    "past-irregular": [
      "own-form",
      fill(
        "Ayer [ir>fui] al cine.",
        "Anoche [hacer>hicimos] la cena.",
        "Ana [tener>tuvo] suerte.",
        "¿Qué te [decir>dijeron]?",
      ),
      { buildsOn: ["past-regular"] },
    ],
    "near-future": [
      "helper-verb",
      fill(
        "Mañana [cenar>vamos a cenar] juntos.",
        "Hoy [estudiar>voy a estudiar] en casa.",
        "¿A qué hora [salir>vas a salir]?",
        "Creo que [llover>va a llover].",
      ),
    ],
    progressive: [
      "helper-verb",
      fill(
        "Ahora [trabajar>estoy trabajando].",
        "Los niños [dormir>están durmiendo].",
        "¿Qué [hacer>estás haciendo]?",
        "Espera, [comer>estamos comiendo].",
      ),
    ],
    imperfect: [
      "verb-ending",
      fill(
        "Cuando era niño, [vivir>vivía] aquí.",
        "Antes Ana [cantar>cantaba] mucho.",
        "De niños, [jugar>jugábamos] en la calle.",
        "Mis abuelos [tener>tenían] una tienda.",
      ),
      { buildsOn: ["past-regular"] },
    ],
    just: [
      "helper-verb",
      fill(
        "[llegar>Acabo de llegar].",
        "Ana [llamar>acaba de llamar].",
        "[comer>Acabamos de comer].",
        "El tren [salir>acaba de salir].",
      ),
    ],
    ago: [
      "length-or-start",
      pick(
        "Llegué [hace/desde] dos días.",
        "[Hace/Desde] un año que vivo aquí.",
        "Trabajo aquí [desde/hace] enero.",
        "Ana salió [hace/desde] una hora.",
      ),
    ],
    ever: [
      "swap",
      meet(
        "¿Alguna vez has [estado en México]?",
        "visto el mar|probado el mate|viajado en barco|comido ceviche",
      ),
      { taughtBy: "perfect" },
    ],
  },
  people: {
    direct: [
      "small-word",
      reply(
        "¿Tienes el libro? > Sí, … > Sí, [lo] tengo. | Lo tengo.",
        "¿Ves la casa? > Sí, … > Sí, [la] veo. | La veo.",
        "¿Compraste las flores? > Sí, … > Sí, [las] compré. | Las compré.",
        "¿Conoces a mis hermanos? > Sí, … > Sí, [los] conozco. | Los conozco.",
      ),
    ],
    indirect: [
      "receiver",
      pick(
        "[Le/Les] doy el libro a Ana.",
        "[Les/Le] escribo a mis padres.",
        "¿[Le/Les] mandas un mensaje a Luis?",
        "Ana [les/le] lee un cuento a los niños.",
      ),
      { buildsOn: ["direct"] },
    ],
    "personal-a": [
      "person-or-thing",
      pick(
        "Conozco [a tu hermana/tu hermana].",
        "Busco [mis llaves/a mis llaves].",
        "Visito [a mis abuelos/mis abuelos].",
        "Conozco [Lima/a Lima] muy bien.",
      ),
    ],
    attached: [
      "end-of-second-verb",
      reply(
        "¿Quieres comprar el libro? > Sí, quiero… > Sí, quiero comprar[lo]. | Quiero comprarlo. | Sí, lo quiero comprar.",
        "¿Vas a leer la carta? > Sí, voy a… > Sí, voy a leer[la]. | Voy a leerla. | Sí, la voy a leer.",
        "¿Puedes abrir las ventanas? > Sí, puedo… > Sí, puedo abrir[las]. | Puedo abrirlas. | Sí, las puedo abrir.",
        "¿Necesitas ver los mapas? > Sí, necesito… > Sí, necesito ver[los]. | Necesito verlos. | Sí, los necesito ver.",
      ),
      { buildsOn: ["direct"] },
    ],
    mine: [
      "thing-owned",
      pick(
        "El bolso es [mío/mía].",
        "Esa mochila, ¿es la [tuya/tuyo]?",
        "Las llaves son [mías/míos].",
        "Estos zapatos son [tuyos/tuyas].",
      ),
    ],
    some: [
      "person-or-thing",
      pick(
        "¿Hay [alguien/algo] en casa? Llamo, pero no abren.",
        "Quiero [algo/alguien] de beber.",
        "Tengo [algunos/algo] libros en español.",
        "Compré [algunas/algunos] flores.",
      ),
    ],
    "after-preposition": [
      "after-small-word",
      fill(
        "Este regalo es para [yo>mí].",
        "Quiero ir [con + tú>contigo].",
        "Hablamos de [tú>ti].",
        "¿Vienes [con + yo>conmigo]?",
      ),
    ],
  },
  describe: {
    more: [
      "than-word",
      pick(
        "Es más alta [que/de] yo.",
        "Leo menos [que/de] tú.",
        "Hay más [de/que] cien personas.",
        "Este hotel es menos caro [que/de] el otro.",
      ),
    ],
    equal: [
      "next-word",
      pick(
        "Es [tan/tanto] caro como el otro.",
        "Trabajo [tanto/tan] como tú.",
        "Tengo [tantos/tan] libros como Ana.",
        "Mi casa es tan grande [como/que] la tuya.",
      ),
      { buildsOn: ["more"] },
    ],
    better: [
      "own-form",
      pick(
        "Mi hermano cocina [mejor/más bien] que yo.",
        "Hoy me siento [peor/más mal] que ayer.",
        "Tengo 20 años y mi hermana [mayor/menor] tiene 25.",
        "Tengo 20 años y mi hermano [menor/mayor] tiene 15.",
      ),
      { buildsOn: ["more"] },
    ],
    most: [
      "the-group",
      pick(
        "Es la más alta [de/en] la clase.",
        "Es el restaurante [más/muy] caro de la ciudad.",
        "Ana es [la/una] más joven de todas.",
        "Es el mejor día [de/que] la semana.",
      ),
      { buildsOn: ["more"] },
    ],
    too: [
      "next-word",
      pick(
        "La casa es [demasiado/demasiada] cara.",
        "Hay [demasiada/demasiado] gente.",
        "No hay [suficientes/suficiente] sillas.",
        "No tengo [suficiente/suficientes] dinero.",
      ),
    ],
  },
  ask: {
    never: [
      "before-verb",
      build(
        "Como carne. > nunca > [Nunca] como carne. | No como carne nunca. | No como nunca carne.",
        "Veo a alguien. > nadie > [No] veo a [nadie].",
        "Quiero algo. > nada > [No] quiero [nada].",
        "Alguien vino ayer. > nadie > [Nadie] vino ayer. | No vino nadie ayer. | Ayer no vino nadie.",
      ),
    ],
    which: [
      "choice-or-meaning",
      pick(
        "¿[Cuál/Cuáles] prefieres, este o ese?",
        "¿[Qué/Cuál] significa esto?",
        "¿[Cuál/Qué] es tu número?",
        "¿[Qué/Cuál] hora es?",
      ),
    ],
    "prep-question": [
      "small-word-first",
      ask(
        "Vivo con Ana. > ¿[Con quién] vives? | ¿Con quién vive?",
        "El regalo es para Luis. > ¿[Para quién] es el regalo? | ¿Para quién es?",
        "Soy de Chile. > ¿[De dónde] eres? | ¿De dónde es?",
        "Pienso en mi familia. > ¿[En quién] piensas? | ¿En qué piensas?",
      ),
    ],
    "how-long": [
      "swap",
      meet("¿Cuánto tiempo llevas [aquí]?", "en México|en esta casa|en el trabajo|esperando"),
      { taughtBy: "duration" },
    ],
  },
  want: {
    obligation: [
      "second-verb",
      build(
        "Descansas. > tienes que… > Tienes que [descansar].",
        "Esperamos aquí. > hay que… > Hay que [esperar] aquí.",
        "Duermes más. > debes… > Debes [dormir] más.",
        "Voy al banco. > tengo que… > Tengo que [ir] al banco.",
      ),
    ],
    command: [
      "command-form",
      fill(
        "Ana, [esperar>espera] aquí.",
        "Luis, [venir>ven] conmigo.",
        "Eva, [hacer>haz] la cama.",
        "Pablo, [decir>di] la verdad.",
      ),
    ],
    hurts: [
      "what-is-liked",
      pick(
        "A Ana le [encanta/encantan] bailar.",
        "Me [duele/duelen] la cabeza.",
        "Me [duelen/duele] los pies.",
        "A mis padres les [encantan/encanta] los gatos.",
      ),
    ],
    suggest: [
      "verb-ending",
      fill(
        "¿Por qué no [ir>vamos] al cine?",
        "¿Por qué no [comer>comemos] aquí?",
        "¿Por qué no [llamar>llamas] a Ana?",
        "¿Por qué no [descansar>descansas] un poco?",
      ),
    ],
    "wish-well": [
      "swap",
      meet("¡Que [te vaya bien]!", "tengas suerte|descanses|te mejores|tengas buen viaje"),
      { taughtBy: "hopes" },
    ],
  },
  join: {
    when: [
      "joining-word",
      mix(
        "Llego a casa + ceno > cuando > [Cuando] llego a casa, ceno. | Ceno cuando llego a casa.",
        "Llueve + leo > cuando > [Cuando] llueve, leo. | Leo cuando llueve.",
        "Estoy triste + canto > cuando > [Cuando] estoy triste, canto. | Canto cuando estoy triste.",
        "Hace calor + vamos a la playa > cuando > [Cuando] hace calor, vamos a la playa. | Vamos a la playa cuando hace calor.",
      ),
    ],
    relative: [
      "repeated-thing",
      mix(
        "Esta es la casa. + Compré la casa. > que > Esta es la casa [que] compré.",
        "Este es el libro. + Leí el libro. > que > Este es el libro [que] leí.",
        "Tengo un amigo. + Mi amigo vive en Lima. > que > Tengo un amigo [que] vive en Lima.",
        "Busco una tienda. + La tienda vende pan. > que > Busco una tienda [que] vende pan. | Busco una tienda que venda pan.",
      ),
    ],
    "por-para": [
      "reason-or-goal",
      pick(
        "Gracias [por/para] venir.",
        "Este regalo es [para/por] ti: ¡feliz cumpleaños!",
        "Compré pan [para/por] la cena.",
        "Caminamos [por/para] el parque una hora.",
      ),
    ],
    before: [
      "second-verb",
      mix(
        "Llamo + salgo > antes de > Llamo antes de [salir]. | Antes de salir, llamo.",
        "Descanso + como > después de > Descanso después de [comer]. | Después de comer, descanso.",
        "Leo + ceno > antes de > Leo antes de [cenar]. | Antes de cenar, leo.",
        "Bebo agua + corro > después de > Bebo agua después de [correr]. | Después de correr, bebo agua.",
      ),
    ],
    therefore: [
      "joining-word",
      mix(
        "Estoy cansado + me voy > por eso > Estoy cansado, [por eso] me voy.",
        "Llueve + no salgo > por eso > Llueve, [por eso] no salgo.",
        "No tengo dinero + no viajo > por eso > No tengo dinero, [por eso] no viajo.",
        "Es su cumpleaños + hay fiesta > por eso > Es su cumpleaños, [por eso] hay fiesta.",
      ),
    ],
  },
  maybe: {
    "real-if": [
      "after-if",
      pick(
        "Si [llueve/lloverá], no salgo.",
        "Si [tienes/tendrás] tiempo, llámame.",
        "Si [puedo/podré], voy contigo.",
        "Si [vienes/vendrás] mañana, comemos juntos.",
      ),
    ],
    looks: [
      "opening",
      build(
        "Va a llover. > parece que… > [Parece que] va a llover.",
        "Ana está cansada. > parece que… > [Parece que] Ana está cansada.",
        "No hay nadie. > parece que… > [Parece que] no hay nadie.",
        "La tienda está cerrada. > parece que… > [Parece que] la tienda está cerrada.",
      ),
    ],
    maybe: [
      "opening",
      build(
        "Ana viene mañana. > a lo mejor… > [A lo mejor] Ana viene mañana. | A lo mejor viene Ana mañana. | A lo mejor mañana viene Ana.",
        "Llueve esta tarde. > a lo mejor… > [A lo mejor] llueve esta tarde. | A lo mejor esta tarde llueve.",
        "Están en casa. > a lo mejor… > [A lo mejor] están en casa.",
        "Tienes razón. > a lo mejor… > [A lo mejor] tienes razón.",
      ),
    ],
    "hope-so": [
      "swap",
      meet("Espero que [sí].", "no|hoy sí|esta vez sí|mañana no"),
      { taughtBy: "hopes" },
    ],
  },
  tone: {
    offer: [
      "who-you-talk-to",
      build(
        "¿Te puedo ayudar, Luis? > señora > ¿[Le] puedo ayudar, señora? | ¿Puedo ayudarle, señora? | ¿La puedo ayudar, señora?",
        "¿Te traigo agua, Ana? > señor > ¿[Le] traigo agua, señor?",
        "¿Te puedo ofrecer un café, Eva? > doctora > ¿[Le] puedo ofrecer un café, doctora? | ¿Puedo ofrecerle un café, doctora?",
        "¿Te abro la puerta, mamá? > profesor > ¿[Le] abro la puerta, profesor?",
      ),
      { buildsOn: ["indirect"] },
    ],
    small: [
      "word-ending",
      fill(
        "Un [café>cafecito], por favor.",
        "Un [momento>momentito], por favor.",
        "¿Me ayudas un [poco>poquito]?",
        "Está aquí [cerca>cerquita].",
      ),
    ],
    favor: [
      "swap",
      meet("¿Podría [ayudarme]?", "esperar un momento|repetirlo|hablar más despacio|venir mañana"),
      { taughtBy: "request" },
    ],
    ease: [
      "swap",
      meet(
        "Quería [preguntarle algo].",
        "pedirle un favor|hacer una reserva|hablar con usted|saber el precio",
      ),
      { taughtBy: "soft-past" },
    ],
  },
});
