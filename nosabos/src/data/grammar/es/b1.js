import { build, deck, fill, meet, mix, pick, reply, report } from "../cards.js";

export default deck("es", "B1", {
  time: {
    perfect: [
      "helper-verb",
      fill(
        "Nunca [ir>he ido] a Perú.",
        "¿[ver>Has visto] mis llaves?",
        "Ya [comer>hemos comido].",
        "Ana [escribir>ha escrito] tres libros.",
      ),
    ],
    "background-event": [
      "scene-or-event",
      pick(
        "[Dormía/Dormí] cuando sonó el teléfono.",
        "Cocinaba cuando [llegó/llegará] Ana.",
        "[Llovía/Llovió] cuando salimos de casa.",
        "Caminaba por el parque cuando [vi/veía] a Luis.",
      ),
    ],
    "past-progressive": [
      "helper-verb",
      fill(
        "A las ocho [leer>estaba leyendo].",
        "[cenar>Estábamos cenando] cuando llamaste.",
        "¿Qué [hacer>estabas haciendo]?",
        "Los niños [dormir>estaban durmiendo].",
      ),
      { buildsOn: ["background-event"] },
    ],
    future: [
      "whole-verb-plus-ending",
      fill(
        "Mañana [llover>lloverá].",
        "Te [llamar>llamaré] esta noche.",
        "¿Cuándo [volver>volverás]?",
        "El año que viene [tener>tendremos] más tiempo.",
      ),
    ],
    duration: [
      "ando-iendo",
      fill(
        "Llevo dos años [vivir>viviendo] aquí.",
        "Llevamos una hora [esperar>esperando].",
        "Ana lleva meses [buscar>buscando] trabajo.",
        "¿Cuánto tiempo llevas [estudiar>estudiando] español?",
      ),
      { buildsOn: ["past-progressive"] },
    ],
    phases: [
      "small-word",
      pick(
        "Dejé [de/a] fumar.",
        "Volvió [a/en] llamar.",
        "Sigo [trabajando/trabajar] aquí.",
        "¿Cuándo vas a dejar de [gritar/gritando]?",
      ),
    ],
    usually: [
      "helper-verb",
      fill(
        "[cenar>Suelo cenar] tarde.",
        "Los domingos [salir>solemos salir] juntos.",
        "¿Qué [desayunar>sueles desayunar]?",
        "Mis vecinos [llegar>suelen llegar] temprano.",
      ),
    ],
    "already-had": [
      "swap",
      meet("Ya había [comido].", "salido|terminado|pagado|visto esa película"),
      { taughtBy: "pluperfect" },
    ],
  },
  people: {
    double: [
      "two-small-words",
      reply(
        "¿Le das el libro a Ana? > Sí, … > Sí, [se lo] doy. | Se lo doy.",
        "¿Les mandaste la carta a tus padres? > Sí, … > Sí, [se la] mandé. | Se la mandé.",
        "¿Le compraste las flores a Eva? > Sí, … > Sí, [se las] compré. | Se las compré.",
        "¿Me prestas los apuntes? > Sí, … > Sí, [te los] presto. | Te los presto.",
      ),
    ],
    impersonal: [
      "nobody-named",
      build(
        "Aquí la gente habla español. > se… > Aquí [se habla] español.",
        "En España la gente cena tarde. > se… > En España [se cena] tarde.",
        "En esta casa todos comen bien. > se… > En esta casa [se come] bien.",
        "Aquí nadie fuma. > no se… > Aquí [no se fuma].",
      ),
    ],
    "neutral-lo": [
      "no-noun",
      fill(
        "[importante>Lo importante] es descansar.",
        "[difícil>Lo difícil] es empezar.",
        "[mejor>Lo mejor] fue la comida.",
        "[bueno>Lo bueno] es que llegaste a tiempo.",
      ),
    ],
    "verb-se": [
      "meaning-shift",
      pick(
        "¡[Me voy/Voy]! Hasta mañana.",
        "El bebé [se durmió/durmió] a las ocho en punto.",
        "El bebé [durmió/se durmió] diez horas.",
        "Ana [se parece/parece] a su madre.",
      ),
    ],
    "one-with": [
      "missing-noun",
      pick(
        "—¿Qué chico es Luis? —[El/Lo] de la camisa roja.",
        "—¿Qué casa es? —[La/El] de la esquina.",
        "—¿Qué libros quieres? —[Los/Las] de Ana.",
        "—¿Qué llaves buscas? —[Las/La] del carro.",
      ),
    ],
    oops: [
      "swap",
      meet("Se me [olvidó].", "perdió el pasaporte|cayó el vaso|rompió el teléfono|olvidó tu nombre"),
      { taughtBy: "accident" },
    ],
  },
  describe: {
    meaning: [
      "is-or-now",
      pick(
        "Resuelve todo rápido: [es/está] muy lista.",
        "Dame un minuto, ya casi [estoy/soy] listo.",
        "Los niños [están/son] aburridos: no tienen nada que hacer.",
        "La película [es/está] aburrida: mejor vemos otra.",
      ),
    ],
    "mood-change": [
      "two-changes",
      fill(
        "Ana [ponerse>se puso] triste al oírlo.",
        "Siempre [ponerse>me pongo] nervioso en los exámenes.",
        "[ponerse>Nos pusimos] muy contentos con la noticia.",
        "¿Por qué [ponerse>te pusiste] rojo?",
      ),
    ],
    result: [
      "gender-number",
      fill(
        "La puerta está [abrir>abierta].",
        "Los vasos están [romper>rotos].",
        "La cena ya está [hacer>hecha].",
        "Las tiendas están [cerrar>cerradas].",
      ),
    ],
    increasing: [
      "opening",
      build(
        "Hace más frío. > cada vez… > [Cada vez] hace más frío. | Hace cada vez más frío.",
        "Hay menos tiempo. > cada vez… > [Cada vez] hay menos tiempo. | Hay cada vez menos tiempo.",
        "Hablas mejor. > cada vez… > [Cada vez] hablas mejor. | Hablas cada vez mejor.",
        "Duermo menos. > cada vez… > [Cada vez] duermo menos. | Duermo cada vez menos.",
      ),
    ],
    "so-that": [
      "next-word",
      pick(
        "Estaba [tan/tanto] cansado que me dormí.",
        "Llovió [tanto/tan] que no salimos.",
        "Había [tanta/tan] gente que no entramos.",
        "Habla [tan/tanto] rápido que no entiendo nada.",
      ),
    ],
  },
  ask: {
    "indirect-question": [
      "opening",
      build(
        "¿Dónde vive Ana? > no sé… > [No sé dónde] vive Ana.",
        "¿Qué quiere? > no sé… > [No sé qué] quiere.",
        "¿Viene Luis? > no sé… > [No sé si] viene Luis. | No sé si Luis viene.",
        "¿Cuándo llega el tren? > ¿sabes…? > ¿[Sabes cuándo] llega el tren?",
      ),
    ],
    neither: [
      "before-each-thing",
      mix(
        "No como carne. + No como pescado. > ni… ni… > No como [ni] carne [ni] pescado.",
        "No tengo tiempo. + No tengo dinero. > ni… ni… > No tengo [ni] tiempo [ni] dinero.",
        "No habla inglés. + No habla francés. > ni… ni… > No habla [ni] inglés [ni] francés.",
        "No quiero té. + No quiero café. > ni… ni… > No quiero [ni] té [ni] café.",
      ),
    ],
    yet: [
      "done-or-waiting",
      pick(
        "Sigo esperando: [todavía no/ya] ha llegado.",
        "¡[Ya/Todavía no] terminé! Podemos irnos.",
        "No puedo salir, [todavía no/ya] he terminado.",
        "Gracias, no tengo hambre: [ya/todavía no] comí.",
      ),
    ],
    instead: [
      "correct-or-add",
      pick(
        "No es té, [sino/pero] café.",
        "No es caro, [pero/sino] no lo necesito.",
        "No vino Ana, [sino/pero] Luis.",
        "No tengo hambre, [pero/sino] quiero un café.",
      ),
    ],
  },
  want: {
    "want-other": [
      "swapped-vowel",
      fill(
        "Quiero que [venir>vengas].",
        "Queremos que Ana [cantar>cante].",
        "¿Quieres que [cocinar>cocine] yo?",
        "Mi jefe quiere que [trabajar>trabajemos] el sábado.",
      ),
    ],
    hopes: [
      "swapped-vowel",
      fill(
        "Espero que [estar>estés] bien.",
        "Ojalá no [llover>llueva] mañana.",
        "Espero que te [gustar>guste].",
        "Esperamos que Ana [poder>pueda] venir.",
      ),
      { buildsOn: ["want-other"] },
    ],
    recommend: [
      "swapped-vowel",
      fill(
        "Te recomiendo que [descansar>descanses].",
        "Les recomiendo que [probar>prueben] el pescado.",
        "El médico me recomienda que [dormir>duerma] más.",
        "Te recomiendo que no [ir>vayas] solo.",
      ),
      { buildsOn: ["want-other"] },
    ],
    important: [
      "swapped-vowel",
      fill(
        "Es importante que [comer>comas] bien.",
        "Es mejor que [salir>salgamos] ya.",
        "Es necesario que todos [saber>sepan] la verdad.",
        "No es bueno que los niños [acostarse>se acuesten] tarde.",
      ),
      { buildsOn: ["want-other"] },
    ],
    "negative-command": [
      "swapped-vowel",
      build(
        "Tócalo. > no > No lo [toques].",
        "Sal ahora. > no > No [salgas] ahora.",
        "Hazlo así. > no > No lo [hagas] así.",
        "Vete. > no > No te [vayas].",
      ),
      { buildsOn: ["want-other"] },
    ],
    advice: [
      "whole-verb-plus-ending",
      fill(
        "[deber>Deberías] descansar un poco.",
        "Yo [ir>iría] temprano.",
        "Ustedes [deber>deberían] llamar a Ana.",
        "Yo no [decir>diría] nada.",
      ),
    ],
  },
  join: {
    although: [
      "joining-word",
      mix(
        "Llueve + salgo > aunque > [Aunque] llueve, salgo. | Salgo aunque llueve.",
        "Es caro + lo compro > aunque > [Aunque] es caro, lo compro. | Lo compro aunque es caro.",
        "Estoy cansada + voy a salir > aunque > [Aunque] estoy cansada, voy a salir. | Voy a salir aunque estoy cansada.",
        "Vive lejos + llega temprano > aunque > [Aunque] vive lejos, llega temprano. | Llega temprano aunque vive lejos.",
      ),
    ],
    "when-future": [
      "swapped-vowel",
      fill(
        "Cuando [llegar>llegues], llámame.",
        "Cuando [volver>vuelva] Ana, cenaremos.",
        "Te escribiré cuando [poder>pueda].",
        "Cuando [ser>sea] mayor, quiero ser médica.",
      ),
      { buildsOn: ["want-other"] },
    ],
    "so-other": [
      "swapped-vowel",
      fill(
        "Te lo explico para que [entender>entiendas].",
        "Hablo alto para que todos me [oír>oigan].",
        "Cierra la puerta para que no [entrar>entre] el frío.",
        "Te llamo para que no [olvidarse>te olvides].",
      ),
      { buildsOn: ["want-other"] },
    ],
    "where-who": [
      "place-or-person",
      pick(
        "La ciudad [donde/quien] nací es pequeña.",
        "La persona con [quien/donde] hablé es Ana.",
        "El barrio [donde/que] vivo es tranquilo.",
        "El chico [que/quien] vino es mi primo.",
      ),
    ],
    while: [
      "joining-word",
      mix(
        "Cocinas + pongo la mesa > mientras > [Mientras] cocinas, pongo la mesa. | Pongo la mesa mientras cocinas.",
        "Espero + leo > mientras > [Mientras] espero, leo. | Leo mientras espero.",
        "Ella duerme + él trabaja > mientras > [Mientras] ella duerme, él trabaja. | Él trabaja mientras ella duerme.",
        "Cocino + escucho música > mientras > [Mientras] cocino, escucho música. | Escucho música mientras cocino.",
      ),
    ],
    says: [
      "who-is-speaking",
      report(
        "Ana: «Vengo mañana». > Ana dice que… > Ana dice que [viene] mañana. | Dice que viene mañana.",
        "Luis: «Vivo aquí». > Luis dice que… > Luis dice que [vive] aquí. | Dice que vive aquí.",
        "Mis padres: «Estamos bien». > mis padres dicen que… > Mis padres dicen que [están] bien. | Dicen que están bien.",
        "Eva: «No tengo tiempo». > Eva dice que… > Eva dice que no [tiene] tiempo. | Dice que no tiene tiempo.",
      ),
    ],
    besides: [
      "same-or-against",
      pick(
        "Es caro. [Sin embargo/Además], me gusta.",
        "Es barato y, [además/sin embargo], funciona bien.",
        "Estudió mucho. [Sin embargo/Además], no aprobó.",
        "Canta, baila y, [además/sin embargo], toca el piano.",
      ),
    ],
  },
  maybe: {
    conditional: [
      "whole-verb-plus-ending",
      fill(
        "Me [gustar>gustaría] viajar más.",
        "Con más dinero, [vivir>viviría] en la playa.",
        "¿Qué [hacer>harías] tú?",
        "Nosotros [ir>iríamos] en tren.",
      ),
      { buildsOn: ["future"] },
    ],
    "guess-now": [
      "future-as-guess",
      fill(
        "¿Dónde [estar>estará] Ana?",
        "[ser>Serán] las ocho.",
        "¿Quién [ser>será] a esta hora?",
        "Luis [tener>tendrá] unos treinta años.",
      ),
      { buildsOn: ["future"] },
    ],
    doubt: [
      "swapped-vowel",
      fill(
        "No creo que Ana [venir>venga].",
        "No creo que [ser>sea] tarde.",
        "No creo que [tener>tengas] razón.",
        "No creo que los niños [estar>estén] dormidos.",
      ),
      { buildsOn: ["want-other"] },
    ],
    uncertain: [
      "swapped-vowel",
      fill(
        "Tal vez [llegar>llegue] tarde.",
        "Quizás Ana [saber>sepa] algo.",
        "Tal vez [llover>llueva] mañana.",
        "Quizás [poder>podamos] ayudarte.",
      ),
      { buildsOn: ["doubt"] },
    ],
    "if-you": [
      "swap",
      meet(
        "Si fuera tú, [no iría].",
        "esperaría|la llamaría|no diría nada|buscaría otro trabajo",
      ),
      { taughtBy: "unreal-if" },
    ],
  },
  tone: {
    request: [
      "second-verb",
      build(
        "Abre la ventana. > ¿podría…? > ¿Podría [abrir] la ventana?",
        "Repite eso. > ¿podría…? > ¿Podría [repetir] eso?",
        "Espera un momento. > ¿podría…? > ¿Podría [esperar] un momento?",
        "Habla más despacio. > ¿podría…? > ¿Podría [hablar] más despacio?",
      ),
    ],
    "formal-command": [
      "swapped-vowel",
      build(
        "Pasa, Ana. > señora > [Pase], señora.",
        "Siéntate, Luis. > doctor > [Siéntese], doctor.",
        "No te preocupes, Eva. > señor > No [se preocupe], señor.",
        "Espera aquí, Pablo. > profesora > [Espere] aquí, profesora.",
      ),
      { buildsOn: ["negative-command"] },
    ],
    "soft-past": [
      "past-to-soften",
      fill(
        "[querer>Quería] pedirle un favor.",
        "[llamar>Llamaba] para hacer una reserva.",
        "[querer>Quería] saber el precio.",
        "[necesitar>Necesitaba] hablar con usted.",
      ),
    ],
    "formal-like": [
      "swap",
      meet(
        "Quisiera [una mesa para dos].",
        "la cuenta|una habitación|cambiar dinero|un boleto a Madrid",
      ),
      { taughtBy: "quisiera" },
    ],
  },
});
