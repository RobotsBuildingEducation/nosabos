import { build, deck, fill, mix, pick } from "../cards.js";

export default deck("es", "C2", {
  time: {
    narrative: [
      "used-to-ending",
      fill(
        "A las ocho [morir>moría] el poeta.",
        "Dos días después [caer>caía] la ciudad.",
        "En mayo de 1945 [terminar>terminaba] la guerra en Europa.",
        "Un año más tarde [nacer>nacía] su primera hija.",
      ),
    ],
    literary: [
      "ra-ending",
      fill(
        "Conoció al que [ser>fuera] presidente.",
        "Volvió a la casa que la [ver>viera] nacer.",
        "Vendió el piano que [pertenecer>perteneciera] a su abuela.",
        "Visitó el pueblo donde [pasar>pasara] su infancia.",
      ),
    ],
  },
  people: {
    "there-are": [
      "missing-noun",
      pick(
        "Entre los vecinos, [los/lo] hay que prefieren callar.",
        "De mis amigas, [las/la] hay que nunca llaman.",
        "Políticos honrados también [los/les] hay.",
        "Malas películas [las/lo] hay todos los años.",
      ),
    ],
    "le-lo": [
      "region",
      build(
        "Ayer vi a Luis. > en Bogotá… > Ayer [lo] vi. | Lo vi ayer.",
        "Ayer vi a Luis. > en Madrid… > Ayer [le] vi. | Le vi ayer.",
        "Llamé a Pablo. > en Lima… > [Lo] llamé.",
        "Esperé a mi hermano. > en Valladolid… > [Le] esperé.",
      ),
    ],
  },
  describe: {
    "all-more": [
      "after-than",
      pick(
        "Es tanto más grave [cuanto/como] que nadie avisó.",
        "Es tanto más difícil [cuanto/como] que no hay tiempo.",
        "Es tanto más extraño [cuanto/como] que él lo sabía.",
        "Es tanto más urgente [cuanto/como] que mañana cierran.",
      ),
    ],
    epithet: [
      "before-or-after",
      build(
        "la nieve blanca > la blanca… > la [blanca nieve]",
        "el mar profundo > el profundo… > el [profundo mar]",
        "la noche oscura > la oscura… > la [oscura noche]",
        "el recuerdo dulce > el dulce… > el [dulce recuerdo]",
      ),
    ],
  },
  ask: {
    "never-life": [
      "swap-never",
      build(
        "Nunca he visto algo así. > en mi vida… > [En mi vida] he visto algo así.",
        "Nunca lo había pensado. > en mi vida… > [En mi vida] lo había pensado.",
        "Nunca comí tan bien. > en mi vida… > [En mi vida] comí tan bien.",
        "Nunca he pasado tanto miedo. > en mi vida… > [En mi vida] he pasado tanto miedo.",
      ),
    ],
    "not-without": [
      "plain-verb",
      mix(
        "Se fue + se despidió > no sin antes > Se fue, [no sin antes despedirse].",
        "Firmó + leyó el contrato > no sin antes > Firmó, [no sin antes leer] el contrato.",
        "Aceptó + lo pensó mucho > no sin antes > Aceptó, [no sin antes pensarlo] mucho.",
        "Salió + miró atrás > no sin antes > Salió, [no sin antes mirar] atrás.",
      ),
    ],
    mock: [
      "ra-ending",
      fill(
        "¡Ni que [ser>fuera] tan difícil!",
        "¡Ni que [tener>tuviera] yo la culpa!",
        "¡Ni que te lo [pedir>pidiera] todos los días!",
        "¡Ni que [ser>fuéramos] millonarios!",
      ),
    ],
  },
  want: {
    whether: [
      "subjunctive-time",
      fill(
        "[querer>Quisiera] o no, tuvo que venir.",
        "Te [gustar>guste] o no, es verdad.",
        "[llover>Lloviera] o no, salíamos a correr.",
        "Lo [creer>creas] o no, funcionó.",
      ),
    ],
    "say-what": [
      "same-verb-twice",
      fill(
        "[decir>Digan] lo que digan, se queda.",
        "[hacer>Haga] lo que haga, nunca está contento.",
        "[ponerse>Te pongas] como te pongas, no vas.",
        "[ser>Fuera] quien fuera, ya se marchó.",
      ),
      { buildsOn: ["whether"] },
    ],
  },
  join: {
    "while-true": [
      "joining-word",
      mix(
        "Es caro + vale la pena > si bien > [Si bien] es caro, vale la pena.",
        "No ganó + jugó muy bien > si bien > [Si bien] no ganó, jugó muy bien.",
        "Hay riesgos + conviene intentarlo > si bien > [Si bien] hay riesgos, conviene intentarlo.",
        "El libro es breve + exige atención > si bien > [Si bien] el libro es breve, exige atención.",
      ),
    ],
    discourse: [
      "gender-number",
      fill(
        "[decir>Dicho] esto, pasemos al siguiente punto.",
        "[aclarar>Aclarada] la duda, sigamos.",
        "[ver>Vistos] los resultados, conviene esperar.",
        "[hacer>Hechas] las presentaciones, empecemos.",
      ),
    ],
  },
  maybe: {
    "had-known": [
      "drop-if",
      build(
        "Si lo hubiera sabido, no habría ido. > de haber… > [De haberlo sabido], no habría ido.",
        "Si hubiera podido, te habría llamado. > de haber… > [De haber podido], te habría llamado.",
        "Si nos hubieras avisado, te habríamos esperado. > de haber… > [De habernos avisado], te habríamos esperado.",
        "Si hubiera llovido, nos habríamos quedado. > de haber… > [De haber llovido], nos habríamos quedado.",
      ),
    ],
    "colloquial-if": [
      "present-for-past",
      build(
        "Si lo hubiera sabido, no habría venido. > si lo sé… > Si lo [sé], no [vengo].",
        "Si me hubieras avisado, habría traído pan. > si me avisas… > Si me [avisas], [traigo] pan.",
        "Si lo hubiera visto, habría frenado. > si lo veo… > Si lo [veo], [freno].",
        "Si hubiéramos corrido, habríamos llegado. > si corremos… > Si [corremos], [llegamos].",
      ),
      { buildsOn: ["had-known"] },
    ],
    "not-even": [
      "ra-ending",
      fill(
        "No iría así me [pagar>pagaran].",
        "No lo perdonaría así me lo [pedir>pidiera] de rodillas.",
        "No se mudarían así les [regalar>regalaran] la casa.",
        "No volvería así se lo [rogar>rogáramos].",
      ),
    ],
  },
  tone: {
    vos: [
      "which-you",
      build(
        "Ven, siéntate. > vos > [Vení], [sentate].",
        "Vengan, siéntense. > vosotros > [Venid], [sentaos].",
        "Dime qué quieres. > vos > [Decime] qué [querés].",
        "Díganme qué quieren. > vosotros > [Decidme] qué [queréis].",
      ),
      { accents: true },
    ],
    "three-tones": [
      "who-you-talk-to",
      pick(
        "Un cartel en el hospital: [Se ruega silencio/Cállate].",
        "A un amigo, con cariño: [¿Podrías bajar la voz?/Se ruega silencio.]",
        "A tu hermano, muy enojado: [¡Cállate ya!/¿Sería tan amable de callar?]",
        "Un correo a un cliente: [Le rogamos que espere/Espera un rato].",
      ),
    ],
    irony: [
      "opposite-words",
      pick(
        "Llega dos horas tarde. Con ironía: [¡Bonita hora de llegar!/Llegas dos horas tarde.]",
        "Se rompió otra vez. Con ironía: [¡Qué maravilla!/Se rompió de nuevo.]",
        "Perdimos el tren. Con ironía: [¡Qué suerte la nuestra!/Hemos perdido el tren.]",
        "Olvidó tu cumpleaños. Con ironía: [¡Qué detalle el suyo!/Se le olvidó por completo.]",
      ),
      { buildsOn: ["three-tones"] },
    ],
  },
});
