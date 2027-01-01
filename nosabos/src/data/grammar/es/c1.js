import { build, deck, fill, mix, pick } from "../cards.js";

export default deck("es", "C1", {
  time: {
    historical: [
      "present-for-past",
      fill(
        "En 1810 [empezar>empieza] la guerra.",
        "En 1969 el ser humano [llegar>llega] a la Luna.",
        "Colón [morir>muere] en 1506.",
        "Dos años después [caer>cae] el gobierno.",
      ),
    ],
    absolute: [
      "gender-number",
      fill(
        "[terminar>Terminada] la cena, salimos.",
        "[cerrar>Cerradas] las puertas, empezó el concierto.",
        "[resolver>Resuelto] el problema, pudimos descansar.",
        "[firmar>Firmados] los papeles, nos dieron las llaves.",
      ),
    ],
    became: [
      "helper-verb",
      fill(
        "Con los años [ser>llegó a ser] presidenta.",
        "Nunca [conocer>llegué a conocer] a mi abuelo.",
        "Con el tiempo [ser>llegaron a ser] grandes amigos.",
        "Al final [entenderlo>llegamos a entenderlo].",
      ),
    ],
    "would-have": [
      "helper-verb",
      fill(
        "Yo [ir>habría ido] contigo.",
        "¿Qué [hacer>habrías hecho] tú?",
        "Ana [venir>habría venido], pero tenía que trabajar.",
        "Nos [gustar>habría gustado] verte.",
      ),
    ],
  },
  people: {
    topic: [
      "small-word",
      build(
        "Ya leí ese libro. > ese libro… > Ese libro ya [lo] leí.",
        "Envié la carta ayer. > la carta… > La carta [la] envié ayer.",
        "Compré los zapatos en Roma. > los zapatos… > Los zapatos [los] compré en Roma.",
        "Dejé las llaves en casa. > las llaves… > Las llaves [las] dejé en casa.",
      ),
    ],
    whose: [
      "thing-owned",
      mix(
        "Es el autor. + Leí su libro. > cuyo… > Es el autor [cuyo] libro leí.",
        "Es una poeta. + Admiro su obra. > cuyo… > Es una poeta [cuya] obra admiro.",
        "Tengo un vecino. + Sus hijos son músicos. > cuyo… > Tengo un vecino [cuyos] hijos son músicos.",
        "Es una ciudad. + Sus calles son famosas. > cuyo… > Es una ciudad [cuyas] calles son famosas.",
      ),
    ],
    "which-surprised": [
      "whole-idea",
      mix(
        "No vino + me sorprendió > lo cual > No vino, [lo cual] me sorprendió. | No vino, lo que me sorprendió.",
        "Llovió todo el día + arruinó el viaje > lo cual > Llovió todo el día, [lo cual] arruinó el viaje. | Llovió todo el día, lo que arruinó el viaje.",
        "Aceptaron el plan + nos alegró > lo cual > Aceptaron el plan, [lo cual] nos alegró. | Aceptaron el plan, lo que nos alegró.",
        "Subieron los precios + enfadó a todos > lo cual > Subieron los precios, [lo cual] enfadó a todos. | Subieron los precios, lo que enfadó a todos.",
      ),
      { buildsOn: ["whose"] },
    ],
    whole: [
      "extra-se",
      build(
        "Ana comió pizza. > toda la pizza > Ana [se comió] toda la pizza. | Se comió toda la pizza.",
        "Bebí café. > todo el café > [Me bebí] todo el café.",
        "Leímos el libro. > el libro entero > [Nos leímos] el libro entero.",
        "Gastaron dinero. > todo el dinero > [Se gastaron] todo el dinero.",
      ),
    ],
  },
  describe: {
    "how-hard": [
      "opening",
      build(
        "Es muy difícil. > no sabes… > No sabes [lo difícil que] es.",
        "Está muy alta. > mira… > Mira [lo alta que] está.",
        "Viven muy lejos. > no te imaginas… > No te imaginas [lo lejos que] viven.",
        "Canta muy bien. > me encanta… > Me encanta [lo bien que] canta.",
      ),
    ],
    extreme: [
      "swap-very",
      build(
        "Es muy raro. > de lo más… > Es [de lo más] raro.",
        "Fue muy divertido. > de lo más… > Fue [de lo más] divertido.",
        "La novela es muy interesante. > de lo más… > La novela es [de lo más] interesante.",
        "El hotel es muy tranquilo. > de lo más… > El hotel es [de lo más] tranquilo.",
      ),
    ],
    rather: [
      "opening",
      mix(
        "Es caro + es innecesario > más que… > [Más que] caro, es innecesario.",
        "Está triste + está cansada > más que… > [Más que] triste, está cansada.",
        "Siento miedo + siento respeto > más que… > [Más que] miedo, siento respeto.",
        "Es un trabajo + es una pasión > más que… > [Más que] un trabajo, es una pasión.",
      ),
    ],
  },
  ask: {
    "not-that": [
      "swapped-vowel",
      fill(
        "No es que no [querer>quiera], es que no puedo.",
        "No es que [ser>sea] caro, es que no me gusta.",
        "No es que no te [creer>crea], es que suena raro.",
        "No es que Ana [estar>esté] enojada, es que está cansada.",
      ),
    ],
    rhetorical: [
      "past-of-ir",
      fill(
        "¿Quién [ir>iba] a saberlo?",
        "¿Cómo [ir>iba] a imaginarlo?",
        "¿Qué [ir>íbamos] a hacer?",
        "¿Por qué [ir>iban] a mentir?",
      ),
    ],
    "as-far": [
      "swapped-vowel",
      fill(
        "Que yo [saber>sepa], no hay nadie.",
        "Que yo [recordar>recuerde], cerraba a las ocho.",
        "Que nosotros [saber>sepamos], sigue aquí.",
        "Que yo [ver>vea], no falta nada.",
      ),
    ],
  },
  want: {
    regret: [
      "ra-ending",
      fill(
        "Me habría gustado que [venir>vinieras].",
        "Nos habría gustado que [quedarse>se quedaran] más.",
        "Me habría encantado que mi abuela te [conocer>conociera].",
        "Habría preferido que me lo [decir>dijeras] antes.",
      ),
      { buildsOn: ["would-have"] },
    ],
    "should-have": [
      "helper-verb",
      fill(
        "[llamar>Deberías haber llamado] antes. | Debiste haber llamado antes. | Tendrías que haber llamado antes.",
        "[salir>Deberíamos haber salido] más temprano. | Debimos haber salido más temprano.",
        "No [decir>debería haber dicho] nada. | No debí haber dicho nada.",
        "Ana [avisar>debería haber avisado]. | Ana debió haber avisado.",
      ),
      { buildsOn: ["would-have"] },
    ],
    "news-order": [
      "fact-or-order",
      pick(
        "Es una orden: dice que [vengas/vienes] ya.",
        "Miró el horario: dice que el tren [sale/salga] a las seis.",
        "Mamá está enojada: dice que [apagues/apagas] la tele ahora mismo.",
        "Mira por la ventana y dice que [llueve/llueva].",
      ),
    ],
    let: [
      "swapped-vowel",
      fill(
        "¡Que [pasar>pase] el siguiente!",
        "¡Que [empezar>empiece] la fiesta!",
        "Yo no voy. ¡Que [ir>vaya] Luis!",
        "Si tienen hambre, que [comer>coman].",
      ),
      { buildsOn: ["news-order"] },
    ],
  },
  join: {
    "however-much": [
      "swapped-vowel",
      fill(
        "Por más que [insistir>insistas], no iré.",
        "Por mucho que [correr>corramos], no llegaremos.",
        "Por más que lo [intentar>intentes], no abrirá.",
        "Por mucho que [llover>llueva], saldremos.",
      ),
    ],
    whatever: [
      "same-verb-twice",
      fill(
        "Pase lo que [pasar>pase], iré.",
        "Cueste lo que [costar>cueste], volveré.",
        "Sea lo que [ser>sea], dímelo.",
        "Vayas donde [ir>vayas], llámame.",
      ),
      { buildsOn: ["however-much"] },
    ],
    opening: [
      "ando-iendo",
      fill(
        "[ser>Siendo] así, me quedo.",
        "[salir>Saliendo] ahora, llegamos a tiempo.",
        "No [tener>teniendo] otra opción, aceptó.",
        "[ver>Viendo] que llovía, volvimos.",
      ),
    ],
    hence: [
      "subjunctive-time",
      fill(
        "Estaba enfermo, de ahí que no [venir>viniera].",
        "No hay trenes, de ahí que las calles [estar>estén] llenas.",
        "Perdió el vuelo, de ahí que [llegar>llegara] tarde.",
        "Es una zona protegida, de ahí que no se [poder>pueda] construir.",
      ),
      { buildsOn: ["however-much"] },
    ],
    nominal: [
      "noun-from-verb",
      fill(
        "La [llegar>llegada] del tren nos sorprendió.",
        "La [salir>salida] se retrasó dos horas.",
        "El [cerrar>cierre] de la fábrica afectó a todos.",
        "La [abrir>apertura] del museo fue un éxito.",
      ),
    ],
  },
  maybe: {
    "past-if": [
      "helper-verb",
      fill(
        "Si lo [saber>hubiera sabido], habría ido.",
        "Si [venir>hubieras venido], te habría gustado.",
        "Si no [llover>hubiera llovido], habríamos salido.",
        "Si me lo [decir>hubieran dicho], los habría ayudado.",
      ),
      { buildsOn: ["would-have"] },
    ],
    mixed: [
      "past-then-now",
      fill(
        "Si hubiera estudiado, ahora [tener>tendría] trabajo.",
        "Si hubieras dormido, no [estar>estarías] tan cansado.",
        "Si hubiéramos salido antes, ya [estar>estaríamos] allí.",
        "Si no hubiera perdido el tren, ahora [estar>estaría] en casa.",
      ),
      { buildsOn: ["past-if"] },
    ],
    case: [
      "ra-ending",
      fill(
        "Lleva paraguas por si [llover>lloviera]. | Lleva paraguas por si llueve.",
        "Guardé comida por si [venir>vinieran].",
        "Dejé la luz encendida por si Ana [volver>volviera].",
        "Lleva dinero por si lo [necesitar>necesitaras]. | Lleva dinero por si lo necesitas.",
      ),
    ],
    warning: [
      "swapped-vowel",
      fill(
        "Como no [venir>vengas], me enojo.",
        "Como [llegar>llegues] tarde otra vez, me voy.",
        "Como no [estudiar>estudies], no apruebas.",
        "Como se lo [decir>digas] a alguien, no te cuento nada más.",
      ),
    ],
  },
  tone: {
    emphasis: [
      "person-first",
      build(
        "Ana lo hizo. > fue Ana… > Fue Ana [quien] lo hizo. | Fue Ana la que lo hizo.",
        "Ellos llamaron. > fueron ellos… > Fueron ellos [quienes] llamaron. | Fueron ellos los que llamaron.",
        "Luis rompió el vaso. > fue Luis… > Fue Luis [quien] rompió el vaso. | Fue Luis el que rompió el vaso.",
        "Nací aquí. > fue aquí… > Fue aquí [donde] nací.",
      ),
    ],
    letters: [
      "ra-ending",
      fill(
        "Le agradecería que me [enviar>enviara] los documentos.",
        "Le agradecería que [confirmar>confirmara] su asistencia.",
        "Les agradeceríamos que [responder>respondieran] antes del lunes.",
        "Le rogaría que [revisar>revisara] la factura.",
      ),
    ],
    notices: [
      "plain-verb",
      build(
        "No fumes. > se ruega… > Se ruega [no fumar].",
        "Guarda silencio. > se ruega… > Se ruega [guardar] silencio.",
        "No pises el césped. > se prohíbe… > Se prohíbe [pisar] el césped.",
        "Reserva con tiempo. > se recomienda… > Se recomienda [reservar] con tiempo.",
      ),
    ],
    hint: [
      "ra-ending",
      fill(
        "No estaría mal que [llamar>llamaras] a tu madre.",
        "No estaría de más que [revisar>revisáramos] las cuentas.",
        "No vendría mal que alguien [abrir>abriera] la ventana.",
        "No estaría mal que nos [ayudar>ayudaran].",
      ),
      { buildsOn: ["letters"] },
    ],
    "other-you": [
      "which-you",
      build(
        "¿Tú sabes? > vos > ¿Vos [sabés]?",
        "¿Ustedes saben? > vosotros > ¿Vosotros [sabéis]?",
        "¿Tú vienes? > vos > ¿Vos [venís]?",
        "¿Ustedes vienen? > vosotros > ¿Vosotros [venís]?",
      ),
      { taughtBy: "vos", accents: true },
    ],
  },
});
