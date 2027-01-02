import { build, deck, fill, meet, mix, pick, report } from "../cards.js";

export default deck("es", "B2", {
  time: {
    pluperfect: [
      "helper-verb",
      fill(
        "Cuando llegué, ya [salir>habían salido].",
        "Nunca [ver>había visto] el mar antes de ese viaje.",
        "No cené porque ya [comer>había comido].",
        "Ana ya [irse>se había ido] cuando llamamos.",
      ),
    ],
    "future-perfect": [
      "helper-verb",
      fill(
        "Para junio [terminar>habré terminado].",
        "Cuando llegues, ya [salir>habremos salido].",
        "A esa hora Ana ya [llegar>habrá llegado].",
        "¿[leer>Habrás leído] el libro para el viernes?",
      ),
      { buildsOn: ["pluperfect"] },
    ],
    "future-past": [
      "whole-verb-plus-ending",
      report(
        "Ana: «Vendré pronto». > Ana dijo que… > Ana dijo que [vendría] pronto. | Dijo que vendría pronto.",
        "Luis: «Lo haré». > Luis dijo que… > Luis dijo que lo [haría]. | Dijo que lo haría.",
        "Mis padres: «Llamaremos». > mis padres dijeron que… > Mis padres dijeron que [llamarían]. | Dijeron que llamarían.",
        "Eva: «No podré ir». > Eva dijo que… > Eva dijo que no [podría] ir. | Dijo que no podría ir.",
      ),
    ],
    "past-shift": [
      "moment-or-state",
      pick(
        "Ayer por fin [supe/sabía] la verdad.",
        "Cuando me llamaste, ya [sabía/supe] la noticia.",
        "[Conocí/Conocía] a Ana en una fiesta.",
        "Se lo pedí, pero no [quiso/quería] ayudarme.",
      ),
    ],
    burst: [
      "small-word",
      pick(
        "Se puso [a/de] llorar.",
        "El tren está a punto [de/a] salir.",
        "De repente [se puso/se hizo] a llover.",
        "Estábamos a punto de [cenar/cenando] cuando llamaste.",
      ),
    ],
    gradual: [
      "ando-iendo",
      fill(
        "Voy [entender>entendiendo] el problema.",
        "Poco a poco vamos [aprender>aprendiendo].",
        "La situación va [mejorar>mejorando].",
        "Ve [poner>poniendo] la mesa, ya llego.",
      ),
    ],
  },
  people: {
    accident: [
      "thing-does-it",
      build(
        "Rompí el vaso. > se me… > [Se me rompió] el vaso.",
        "Olvidé las llaves. > se me… > [Se me olvidaron] las llaves.",
        "Perdimos los boletos. > se nos… > [Se nos perdieron] los boletos.",
        "Ana quemó la cena. > a Ana se le… > A Ana [se le quemó] la cena. | Se le quemó la cena.",
      ),
    ],
    passive: [
      "gender-number",
      build(
        "Ana construyó la casa. > la casa… > La casa [fue construida] por Ana.",
        "Mi abuelo escribió la carta. > la carta… > La carta [fue escrita] por mi abuelo.",
        "Los vecinos limpiaron las calles. > las calles… > Las calles [fueron limpiadas] por los vecinos.",
        "El alcalde abrió el museo. > el museo… > El museo [fue abierto] por el alcalde.",
      ),
    ],
    "passive-se": [
      "one-or-many",
      pick(
        "Se [venden/vende] casas.",
        "Se [alquila/alquilan] un apartamento.",
        "Se [necesitan/necesita] camareros.",
        "Aquí se [arregla/arreglan] ropa.",
      ),
    ],
    "what-you-say": [
      "no-noun",
      pick(
        "[Lo/El] que dices es cierto.",
        "Eso es [lo que/que] necesito.",
        "No me gustó [lo que/que] dijo.",
        "[Lo/La] que necesito es dormir.",
      ),
    ],
    unknown: [
      "real-or-wanted",
      pick(
        "Busco a cualquiera que [hable/habla] japonés.",
        "Conozco a alguien que [habla/hable] japonés.",
        "Necesito un apartamento que [tenga/tiene] balcón.",
        "Vivo en un apartamento que [tiene/tenga] balcón.",
      ),
      { buildsOn: ["what-you-say"] },
    ],
    front: [
      "swap",
      meet(
        "El libro lo [tengo yo].",
        "compré ayer|dejé en casa|escribió mi tía|leí anoche",
      ),
      { taughtBy: "topic" },
    ],
  },
  describe: {
    become: [
      "kind-of-change",
      pick(
        "Estudió muchos años y [se hizo/se puso] médica.",
        "[Se quedó/Se hizo] callado y no contestó.",
        "Con la noticia [se puso/se hizo] pálida.",
        "Trabajó duro y [se hizo/se quedó] rico.",
      ),
    ],
    "the-more": [
      "both-halves",
      mix(
        "Leo más + aprendo más > cuanto más… > [Cuanto más] leo, [más] aprendo.",
        "Practicas más + hablas mejor > cuanto más… > [Cuanto más] practicas, [mejor] hablas.",
        "Duermo menos + trabajo peor > cuanto menos… > [Cuanto menos] duermo, [peor] trabajo.",
        "Corro más + como más > cuanto más… > [Cuanto más] corro, [más] como.",
      ),
    ],
    "more-than": [
      "after-than",
      pick(
        "Es más difícil [de lo que/que] pensaba.",
        "Ana lee más [que/de lo que] yo.",
        "Gastamos menos [de lo que/que] creía.",
        "La película es mejor [de lo que/que] parece.",
      ),
    ],
    position: [
      "before-or-after",
      pick(
        "Fue un [gran/grande] hombre: ayudó a todos.",
        "Mide dos metros: es un hombre [grande/gran].",
        "Es un [viejo amigo/amigo viejo]: nos conocemos desde niños.",
        "¡[Pobre niño/Niño pobre]! Perdió su juguete.",
      ),
    ],
  },
  ask: {
    asked: [
      "who-is-speaking",
      report(
        "Ana: «¿Vienes?» > Ana me preguntó… > Ana me preguntó [si venía]. | Me preguntó si venía.",
        "Luis: «¿Tienes tiempo?» > Luis me preguntó… > Luis me preguntó [si tenía] tiempo. | Me preguntó si tenía tiempo.",
        "Eva: «¿Dónde vives?» > Eva me preguntó… > Eva me preguntó [dónde vivía]. | Me preguntó dónde vivía.",
        "El camarero: «¿Qué quieres?» > el camarero me preguntó… > El camarero me preguntó [qué quería]. | Me preguntó qué quería.",
      ),
    ],
    none: [
      "swapped-vowel",
      fill(
        "No hay ninguno que [funcionar>funcione].",
        "No hay nadie que lo [saber>sepa].",
        "No hay nada que me [gustar>guste].",
        "No conozco a nadie que [vivir>viva] allí.",
      ),
      { buildsOn: ["unknown"] },
    ],
    even: [
      "opening",
      build(
        "No llamó. > ni siquiera… > [Ni siquiera] llamó. | No llamó ni siquiera.",
        "No me saludó. > ni siquiera… > [Ni siquiera] me saludó.",
        "No lo intentaron. > ni siquiera… > [Ni siquiera] lo intentaron.",
        "No sé su nombre. > ni siquiera… > [Ni siquiera] sé su nombre. | No sé ni siquiera su nombre.",
      ),
    ],
    "not-saying": [
      "swapped-vowel",
      fill(
        "No digo que [ser>sea] fácil.",
        "No digo que Ana [mentir>mienta].",
        "No digo que no [tener>tengas] razón.",
        "No digo que el plan [estar>esté] mal.",
      ),
    ],
  },
  want: {
    wanted: [
      "ra-ending",
      fill(
        "Quería que [venir>vinieras].",
        "Mis padres querían que yo [estudiar>estudiara] medicina.",
        "No quería que Ana [saber>supiera] la verdad.",
        "¿Querías que [hacer>hiciéramos] la cena?",
      ),
    ],
    emotion: [
      "swapped-vowel",
      fill(
        "Me molesta que [llegar>llegues] tarde.",
        "Me alegra que [estar>estés] aquí.",
        "Siento que no [poder>puedan] venir.",
        "Nos sorprende que Ana no [llamar>llame].",
      ),
    ],
    "if-only": [
      "ra-ending",
      fill(
        "Ojalá [poder>pudiera] ir.",
        "Ojalá [estar>estuvieras] aquí.",
        "Ojalá [tener>tuviéramos] más tiempo.",
        "Ojalá no [ser>fuera] lunes.",
      ),
      { buildsOn: ["wanted"] },
    ],
    "reported-command": [
      "ra-ending",
      report(
        "El médico: «Descansa». > el médico me dijo que… > El médico me dijo que [descansara]. | Me dijo que descansara.",
        "Mi madre: «Ven temprano». > mi madre me dijo que… > Mi madre me dijo que [viniera] temprano. | Me dijo que viniera temprano.",
        "Ana: «Espérame». > Ana me dijo que… > Ana me dijo que la [esperara]. | Me dijo que la esperara.",
        "El jefe: «No digas nada». > el jefe me dijo que… > El jefe me dijo que no [dijera] nada. | Me dijo que no dijera nada.",
      ),
      { buildsOn: ["wanted"] },
    ],
    make: [
      "second-verb",
      build(
        "Esperé una hora. > me hizo… > Me hizo [esperar] una hora.",
        "Repetí el examen. > me hicieron… > Me hicieron [repetir] el examen.",
        "Lloré. > la película me hizo… > La película me hizo [llorar].",
        "Cambié de idea. > Ana me hizo… > Ana me hizo [cambiar] de idea.",
      ),
    ],
  },
  join: {
    reported: [
      "one-step-back",
      report(
        "Ana: «Estoy cansada». > Ana dijo que… > Ana dijo que [estaba] cansada. | Dijo que estaba cansada.",
        "Luis: «No tengo dinero». > Luis dijo que… > Luis dijo que no [tenía] dinero. | Dijo que no tenía dinero.",
        "Mis vecinos: «Vivimos solos». > mis vecinos dijeron que… > Mis vecinos dijeron que [vivían] solos. | Dijeron que vivían solos.",
        "Eva: «Trabajo mucho». > Eva dijo que… > Eva dijo que [trabajaba] mucho. | Dijo que trabajaba mucho.",
      ),
    ],
    "even-if": [
      "swapped-vowel",
      fill(
        "Aunque [llover>llueva], iré.",
        "Aunque no me [creer>creas], es verdad.",
        "Aunque [ser>sea] tarde, llámame.",
        "No lo haré aunque me [pagar>paguen].",
      ),
    ],
    "relative-prep": [
      "thing-described",
      pick(
        "La persona con [la/el] que hablé es médica.",
        "El edificio en [el/la] que trabajo es nuevo.",
        "Los amigos con [los/las] que viajé son de Chile.",
        "La razón por [la/lo] que vine es otra.",
      ),
    ],
    unless: [
      "swapped-vowel",
      fill(
        "No voy a menos que [venir>vengas] tú.",
        "Iremos a la playa a menos que [llover>llueva].",
        "Te lo presto con tal de que lo [cuidar>cuides].",
        "Puedes salir siempre que me [avisar>avises].",
      ),
      { buildsOn: ["even-if"] },
    ],
    "as-soon": [
      "swapped-vowel",
      fill(
        "En cuanto [llegar>llegue], te aviso.",
        "Espera hasta que [volver>vuelva] Ana.",
        "En cuanto [terminar>terminemos], salimos.",
        "No me iré hasta que me [decir>digas] la verdad.",
      ),
      { buildsOn: ["even-if"] },
    ],
    since: [
      "reason-first",
      mix(
        "No llamaste + me fui > como > [Como] no llamaste, me fui.",
        "Llovía + nos quedamos en casa > como > [Como] llovía, nos quedamos en casa.",
        "No había pan + comimos arroz > como > [Como] no había pan, comimos arroz.",
        "Es tarde + tomamos un taxi > como > [Como] es tarde, tomamos un taxi.",
      ),
    ],
    "therefore-formal": [
      "joining-word",
      mix(
        "No hay pan + no hay cena > por lo tanto > No hay pan; [por lo tanto], no hay cena.",
        "Faltan datos + no podemos decidir > por lo tanto > Faltan datos; [por lo tanto], no podemos decidir.",
        "El vuelo se canceló + saldremos mañana > por lo tanto > El vuelo se canceló; [por lo tanto], saldremos mañana.",
        "Hoy es festivo + el banco está cerrado > por lo tanto > Hoy es festivo; [por lo tanto], el banco está cerrado.",
      ),
    ],
  },
  maybe: {
    "unreal-if": [
      "ra-ending",
      fill(
        "Si [tener>tuviera] tiempo, iría.",
        "Si [poder>pudieras], ¿vivirías allí?",
        "Si no [llover>lloviera], saldríamos.",
        "Si Ana lo [saber>supiera], me lo diría.",
      ),
    ],
    "guess-past": [
      "guess-about-past",
      fill(
        "[ser>Serían] las ocho cuando llegó.",
        "—¿Dónde está Ana? —[salir>Habrá salido].",
        "No contestó; [estar>estaría] ocupado.",
        "¿Quién [llamar>habrá llamado]?",
      ),
    ],
    "hope-past": [
      "helper-verb",
      fill(
        "Espero que [comer>hayas comido].",
        "Espero que Ana [llegar>haya llegado] bien.",
        "Me alegra que todos [venir>hayan venido].",
        "No creo que lo [hacer>hayan hecho] a propósito.",
      ),
      { buildsOn: ["pluperfect"] },
    ],
    "as-if": [
      "ra-ending",
      fill(
        "Habla como si [ser>fuera] de aquí.",
        "Gasta como si [tener>tuviera] millones.",
        "Me miras como si no me [conocer>conocieras].",
        "Actúan como si no [pasar>pasara] nada.",
      ),
      { buildsOn: ["unreal-if"] },
    ],
    "if-known": [
      "swap",
      meet(
        "Si lo hubiera sabido, [habría ido].",
        "te habría llamado|habría esperado|no habría venido|habría traído comida",
      ),
      { taughtBy: "past-if" },
    ],
  },
  tone: {
    "friend-boss": [
      "who-you-talk-to",
      pick(
        "A tu jefa: ¿[Le importaría/Te importa] esperar un momento?",
        "A un amigo: ¿[Me pasas/Me pasaría usted] la sal?",
        "A una clienta: ¿[Podría firmar/Firmas] aquí, por favor?",
        "A tu hermano: ¿[Me ayudas/Sería tan amable de ayudarme] con esto?",
      ),
    ],
    quisiera: [
      "special-want",
      fill(
        "[hablar>Quisiera hablar] con usted.",
        "[reservar>Quisiera reservar] una mesa.",
        "[ver>Quisiéramos ver] la habitación.",
        "[saber>Quisiera saber] cuánto cuesta.",
      ),
    ],
    opinion: [
      "opening",
      build(
        "Es tarde. > yo diría que… > [Yo diría que] es tarde. | Diría que es tarde.",
        "Falta sal. > yo diría que… > [Yo diría que] falta sal. | Diría que falta sal.",
        "El rojo es más bonito. > yo diría que… > [Yo diría que] el rojo es más bonito. | Diría que el rojo es más bonito.",
        "No vale la pena. > yo diría que… > [Yo diría que] no vale la pena. | Diría que no vale la pena.",
      ),
    ],
    general: [
      "nobody-named",
      build(
        "Nunca sabes qué va a pasar. > uno > [Uno] nunca [sabe] qué va a pasar.",
        "Aquí comes bien. > uno > Aquí [uno] [come] bien. | Uno come bien aquí.",
        "Te acostumbras a todo. > uno > [Uno] [se acostumbra] a todo.",
        "Haces lo que puedes. > uno > [Uno] [hace] lo que [puede].",
      ),
    ],
    "formal-letter": [
      "swap",
      meet(
        "Le agradecería que [me respondiera].",
        "me llamara|confirmara la fecha|me enviara el informe|firmara el documento",
      ),
      { taughtBy: "letters" },
    ],
  },
});
