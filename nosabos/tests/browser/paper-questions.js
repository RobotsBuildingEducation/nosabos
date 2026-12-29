// Placeholder stories for trying out the questions: what is asked in each of
// the twelve places, and when. "errand" is one stage of its gather quest
// (paper-quests.js); how a question goes is in paper/quiz.js.
//
//   who      who asks, or the thing it comes from
//   ask      [line, in English]        hear   the same, but only spoken
//   options  the right one first: [text, in English, what they say to it, in English]
//            or { pic } for one of the things that can be picked up
//   fields   [[name, in English], [word, in English], ...], the right one first
//   go, use  for a thing: what the slip of paper says, and the yellow tag
const opt = (o, i) => ({ ...(Array.isArray(o) ? { text: o[0], help: o[1], reply: o[2] && [o[2], o[3]] } : o), right: i === 0 });
const q = (kind, who, ask, more) => ({
  kind, who, ask, yes: ["¡Muy bien!", "Very good!"], no: ["Mmm, no. Mira otra vez.", "Hmm, no. Look again."], ...more,
  ...(more.options ? { options: more.options.map(opt) } : {}),
  ...(more.fields ? { fields: more.fields.map(([name, ...words]) => ({ name, options: words.map(opt) })) } : {}),
});
const pic = (id, text, no, noHelp) => ({ pic: id, text, reply: no && [no, noHelp] });

export const STORIES = {
  // Prices, what somebody would like, and a good look round
  marketRush: [
    "errand",
    q("pick", "yachiru", ["La manzana cuesta dos monedas. Te doy cinco. ¿Cuántas me devuelves?", "The apple costs two coins. I'll give you five. How many do you give me back?"], {
      options: [["Tres monedas", "Three coins", "¡Exacto! Gracias por la manzana.", "Exactly! Thank you for the apple."], ["Dos monedas", "Two coins", "Dos es el precio. ¿Y cuánto sobra?", "Two is the price. And how much is left?"], ["Siete monedas", "Seven coins", "¡Eso es más de lo que te di!", "That's more than I gave you!"]],
    }),
    "errand",
    q("listen", "sheilfer", ["¿Qué quiere comer Sheilfer?", "What does Sheilfer want to eat?"], {
      hear: ["No quiero pan. Hoy quiero queso.", "I don't want bread. Today I want cheese."],
      options: [pic("cheese", "queso"), pic("bread", "pan", "No, pan no. Escucha otra vez.", "No, not bread. Listen again."), pic("fish", "pescado", "¿Pescado? ¡Eso es de Neko!", "Fish? That's Neko's!")],
      yes: ["¡Sí! ¡Queso para mí!", "Yes! Cheese for me!"],
    }),
    q("odd", "jiraiya", ["Mira bien la calle. ¿Qué frase no es verdad?", "Take a good look at the street. Which sentence isn't true?"], {
      options: [["El toldo de la tienda es azul.", "The shop's awning is blue."], ["La bicicleta tiene una cesta.", "The bicycle has a basket.", "Sí la tiene. Mírala de cerca.", "It does. Look at it up close."], ["Hay un puente en la calle.", "There is a bridge in the street.", "¡Claro que hay uno! Yo salto allí.", "Of course there is! I jump there."]],
      yes: ["¡Croac! Es rojo. ¡Buen ojo!", "Ribbit! It's red. Good eye!"],
    }),
  ],
  // Boxes, labels, and a friend's opinion
  movingDay: [
    q("pick", "jiraiya", ["En esta caja hay camisas y pantalones. ¿Adónde va?", "There are shirts and trousers in this box. Where does it go?"], {
      options: [["Al armario", "In the wardrobe", "¡Al armario! Pesa mucho...", "In the wardrobe! It's very heavy…"], ["Al estante", "On the shelf", "Allí van los libros.", "That's where the books go."], ["Al buzón", "In the letterbox", "¡Pero no es una carta!", "But it isn't a letter!"]],
    }),
    "errand",
    q("odd", "sheilfer", ["Una de estas cajas tiene mal el nombre. ¿Cuál es?", "One of these boxes has the wrong name on it. Which one is it?"], {
      look: "carton",
      options: [["BAÑO: libros y lámparas", "BATHROOM: books and lamps"], ["COCINA: platos y vasos", "KITCHEN: plates and glasses", "Los platos sí van en la cocina.", "Plates do go in the kitchen."], ["DORMITORIO: sábanas y almohadas", "BEDROOM: sheets and pillows", "Eso está bien. ¡Allí duermo yo!", "That one's right. That's where I sleep!"]],
      yes: ["¡Claro! Nadie lee en el baño. ¿O sí?", "Of course! Nobody reads in the bathroom. Or do they?"],
    }),
    q("say", "yachiru", ["¡Ya está todo! ¿Te gusta mi casa nueva?", "That's everything! Do you like my new house?"], {
      samples: ["¡Sí, me gusta mucho!", "Sí, es muy bonita", "Me encanta tu casa", "Me gusta tu casa"], sampleHelp: "Yes, I like it a lot!",
      yes: ["¡Gracias! Puedes venir cuando quieras.", "Thank you! You can come whenever you like."], no: ["¿Cómo? Dímelo otra vez.", "What was that? Tell me again."],
    }),
  ],
  // Numbers by ear, the book on the desk, and good manners
  frontDesk: [
    q("listen", "neko", ["¿Qué habitación es?", "Which room is it?"], {
      hear: ["Su habitación es la doscientos doce. Está en el segundo piso.", "Your room is number two hundred and twelve. It's on the second floor."],
      options: [["212"], ["202", undefined, "No es la doscientos dos.", "It isn't two hundred and two."], ["112", undefined, "Esa está en el primer piso.", "That one is on the first floor."]],
      yes: ["Muy bien. Aquí tiene la llave. Miau.", "Very good. Here is your key. Meow."],
    }),
    "errand",
    q("form", "neko", ["Ahora lo escribimos en el libro. ¿Me ayudas?", "Now let's write it in the book. Will you help me?"], {
      look: "ledger", title: ["Objetos perdidos", "Lost property"],
      fields: [
        [["Jiraiya", ""], ["unas gafas", "some glasses"], ["un reloj", "a watch", "El reloj no es de Jiraiya.", "The watch isn't Jiraiya's."], ["un paraguas", "an umbrella", "Jiraiya no ve bien. ¿Qué perdió?", "Jiraiya can't see well. What did they lose?"]],
        [["Yoruichi", ""], ["un paraguas", "an umbrella"], ["unas gafas", "some glasses", "Yoruichi ve muy bien. ¿Qué perdió?", "Yoruichi can see very well. What did they lose?"], ["una maleta", "a suitcase", "La maleta está allí, a la izquierda.", "The suitcase is over there, on the left."]],
        [["Estaban en", "They were on"], ["la recepción", "the front desk"], ["el ascensor", "the lift", "No estaban en el ascensor.", "They weren't in the lift."], ["la escalera", "the stairs", "No estaban en la escalera.", "They weren't on the stairs."]],
      ],
      yes: ["Todo está en el libro. Miau.", "It's all in the book. Meow."],
    }),
    q("pick", "yoruichi", ["Perdón, ¿me puede despertar a las siete?", "Excuse me, could you wake me at seven?"], {
      options: [["Claro. ¡Hasta mañana!", "Of course. See you tomorrow!", "Muchas gracias. ¡Buenas noches!", "Thank you very much. Good night!"], ["Son las siete.", "It's seven o'clock.", "¡No, no! Mañana a las siete.", "No, no! Tomorrow at seven."], ["Duermo siete horas.", "I sleep for seven hours.", "Qué bien, pero... ¿me despierta?", "That's nice, but… will you wake me?"]],
    }),
  ],
  // The board, a voice from behind the window, and selling a ticket
  ticketWindow: [
    q("pick", "yachiru", ["¡Voy al mar! ¿A qué hora sale mi tren? Mira el tablero.", "I'm going to the sea! What time does my train leave? Look at the board."], {
      options: [["A las once menos veinte", "At twenty to eleven", "¡Diez y cuarenta! Todavía hay tiempo.", "Ten forty! There's still time."], ["A las doce y diez", "At ten past twelve", "¿Tan tarde? Mira el tablero otra vez.", "That late? Look at the board again."], ["A las diez y cuarto", "At a quarter past ten", "Mmm, esa hora no está en el tablero.", "Hmm, that time isn't on the board."]],
    }),
    "errand",
    q("listen", "tickets", ["¿De qué andén sale el tren?", "Which platform does the train leave from?"], {
      go: ["Alguien habla en la taquilla. ¡Escucha!", "Somebody is speaking at the ticket window. Listen!"], use: "Listen",
      hear: ["Atención. El tren al mar no sale del andén tres. Hoy sale del andén dos.", "Attention. The train to the sea does not leave from platform three. Today it leaves from platform two."],
      options: [["Andén dos", "Platform two"], ["Andén tres", "Platform three", "Hoy no. Escuche otra vez, por favor.", "Not today. Please listen again."], ["Andén doce", "Platform twelve", "No hay andén doce.", "There is no platform twelve."]],
      yes: ["Andén dos. ¡Buen viaje!", "Platform two. Have a good trip!"],
    }),
    q("form", "yoruichi", ["Un boleto a la montaña para mañana, por favor. Ida y vuelta.", "A ticket to the mountains for tomorrow, please. There and back."], {
      look: "ticket", title: ["Boleto de tren", "Train ticket"],
      fields: [
        [["Destino", "To"], ["la montaña", "the mountains"], ["el mar", "the sea", "Al mar fui ayer. Hoy quiero otra cosa.", "I went to the sea yesterday. Today I want something else."], ["la ciudad", "the city", "¡Ya estoy en la ciudad!", "I'm already in the city!"]],
        [["Día", "Day"], ["mañana", "tomorrow"], ["hoy", "today", "Hoy no puedo viajar.", "I can't travel today."], ["ayer", "yesterday", "¿Ayer? ¡Imposible!", "Yesterday? Impossible!"]],
        [["Viaje", "Trip"], ["ida y vuelta", "there and back"], ["solo ida", "one way", "¡Pero quiero volver a casa!", "But I want to come home again!"]],
      ],
      yes: ["¡Perfecto! ¿Una carrera hasta el tren?", "Perfect! Race you to the train?"],
    }),
  ],
  // Somebody's order by ear, then on the pad, and then your own
  cafeShift: [
    q("listen", "yoruichi", ["¿Qué quiere tomar Yoruichi?", "What does Yoruichi want to drink?"], {
      hear: ["Hoy no quiero café. Un jugo de naranja, por favor.", "I don't want coffee today. An orange juice, please."],
      options: [pic("juice", "un jugo"), pic("coffee", "un café", "Café no, gracias. Hoy no.", "No coffee, thank you. Not today."), pic("milk", "leche", "La leche es para Neko.", "The milk is for Neko.")],
      yes: ["¡Eso! Con mucho hielo.", "That's it! With lots of ice."],
    }),
    "errand",
    q("form", "yoruichi", ["Para llevar: dos sándwiches y un té sin azúcar, por favor.", "To take away: two sandwiches and a tea without sugar, please."], {
      look: "pad", title: ["Pedido para llevar", "Order to take away"],
      fields: [
        [["Para comer", "To eat"], ["2 sándwiches", "2 sandwiches"], ["1 sándwich", "1 sandwich", "Uno no es suficiente. ¡Tengo hambre!", "One isn't enough. I'm hungry!"], ["2 pasteles", "2 cakes", "Hoy no quiero nada dulce.", "I don't want anything sweet today."]],
        [["Para beber", "To drink"], ["un té", "a tea"], ["un jugo", "a juice", "Ya me tomé el jugo.", "I've already had the juice."], ["un café", "a coffee", "Hoy no quiero café.", "I don't want coffee today."]],
        [["Azúcar", "Sugar"], ["no", "no"], ["sí", "yes", "Sin azúcar, por favor.", "Without sugar, please."]],
      ],
      yes: ["¡Qué rápido! Muchas gracias.", "That was quick! Thank you very much."],
    }),
    q("say", "yachiru", ["¡Buen trabajo! ¿Y tú? ¿Qué quieres tomar?", "Good work! And you? What would you like to drink?"], {
      samples: ["Un café con leche, por favor.", "Quiero un café", "Quiero un jugo, por favor", "Un té, por favor", "Un vaso de agua, por favor", "Quiero leche"], sampleHelp: "A coffee with milk, please.",
      yes: ["¡Ahora mismo! Hoy invito yo.", "Right away! Today it's on me."], no: ["Perdón, hay mucho ruido. ¿Qué quieres?", "Sorry, it's very noisy. What would you like?"],
    }),
  ],
  // What hurts, what to do when you are told, and one bad piece of advice
  clinic: [
    "errand",
    q("pick", "neko", ["Comí tres helados y ahora estoy mal. ¿Qué me duele?", "I ate three ice creams and now I feel ill. What hurts?"], {
      options: [["La barriga", "Your tummy", "Sí, la barriga. Miau...", "Yes, my tummy. Meow…"], ["La rodilla", "Your knee", "¿La rodilla? No comí con la rodilla.", "My knee? I didn't eat with my knee."], ["La espalda", "Your back", "No, la espalda está bien.", "No, my back is fine."]],
    }),
    q("listen", "yachiru", ["Ahora tú. ¿Qué haces?", "Now you. What do you do?"], {
      hear: ["Levanta la mano izquierda y cierra los ojos.", "Raise your left hand and close your eyes."],
      options: [["Mano izquierda arriba, ojos cerrados", "Left hand up, eyes closed"], ["Mano derecha arriba, ojos cerrados", "Right hand up, eyes closed", "La otra mano, por favor.", "The other hand, please."], ["Mano izquierda arriba, ojos abiertos", "Left hand up, eyes open", "¡Sin mirar!", "No peeking!"]],
      yes: ["Perfecto. ¡Qué buena salud!", "Perfect. You're in very good health!"],
    }),
    q("odd", "yachiru", ["Jiraiya tiene que descansar. ¿Qué consejo no es bueno?", "Jiraiya has to rest. Which advice isn't good?"], {
      options: [["Salta toda la noche.", "Jump all night long."], ["Duerme ocho horas.", "Sleep for eight hours.", "Dormir es muy bueno.", "Sleeping is very good."], ["Bebe mucha agua.", "Drink lots of water.", "El agua es muy buena para una rana.", "Water is very good for a frog."]],
      yes: ["Eso. Nada de saltos hasta el lunes.", "Right. No jumping until Monday."],
    }),
  ],
  // The invitation is dictated, a present is guessed, and then a toast
  partyPrep: [
    q("form", "yachiru", ["Escucha y escribe la invitación.", "Listen and write the invitation."], {
      hear: ["La fiesta es el sábado a las ocho, en la azotea. ¡Trae música!", "The party is on Saturday at eight, on the roof. Bring music!"],
      look: "card", title: ["¡Ven a la fiesta!", "Come to the party!"],
      fields: [
        [["Cuándo", "When"], ["el sábado", "on Saturday"], ["el domingo", "on Sunday", "El domingo ya estamos cansados.", "On Sunday we'll be tired already."], ["el viernes", "on Friday", "El viernes todavía trabajo.", "I'm still working on Friday."]],
        [["Hora", "Time"], ["a las ocho", "at eight"], ["a las dos", "at two", "¿A las dos? ¡Hace mucho sol!", "At two? It's far too sunny!"], ["a las doce", "at twelve", "A las doce termina la fiesta.", "The party ends at twelve."]],
        [["Dónde", "Where"], ["en la azotea", "on the roof"], ["en la calle", "in the street", "Mira dónde estamos.", "Look where we are."], ["en la playa", "at the beach", "La playa está muy lejos.", "The beach is very far away."]],
      ],
      yes: ["¡Qué bonita! Ahora, a trabajar.", "How pretty! Now, let's get to work."],
    }),
    "errand",
    q("pick", "sheilfer", ["Mi regalo tiene seis cuerdas y hace música. ¿Qué es?", "My present has six strings and makes music. What is it?"], {
      options: [pic("guitar", "una guitarra"), pic("umbrella", "un paraguas", "¿Con cuerdas? ¡No!", "With strings? No!"), pic("camera", "una cámara", "Una cámara no hace música.", "A camera doesn't make music.")],
      yes: ["¡Shhh! Es una sorpresa.", "Shhh! It's a surprise."],
    }),
    q("say", "jiraiya", ["¡Un brindis! Di algo bonito para Yachiru.", "A toast! Say something nice for Yachiru."], {
      samples: ["¡Salud, Yachiru! ¡Feliz fiesta!", "Salud", "Feliz cumpleaños, Yachiru", "Gracias por la fiesta", "Felicidades"], sampleHelp: "Cheers, Yachiru! Have a great party!",
      yes: ["¡Salud! ¡Croac!", "Cheers! Ribbit!"], no: ["¡Más fuerte! La música está muy alta.", "Louder! The music is very loud."],
    }),
  ],
  // A witness, a notebook, and somebody who says two different things
  detective: [
    q("listen", "neko", ["¿Qué llevaba la persona del muelle?", "What was the person on the pier carrying?"], {
      hear: ["Anoche salí a caminar. En el muelle vi a alguien con una maleta. No vi su cara.", "Last night I went out for a walk. On the pier I saw somebody with a suitcase. I didn't see their face."],
      options: [pic("suitcase", "una maleta"), pic("umbrella", "un paraguas", "No llovía anoche. Escucha.", "It wasn't raining last night. Listen."), pic("lamp", "una lámpara", "Estaba oscuro. No había luz.", "It was dark. There was no light.")],
      yes: ["Sí, una maleta grande. Y olía a pescado.", "Yes, a big suitcase. And it smelled of fish."],
    }),
    "errand", "errand",
    q("form", "yoruichi", ["Escribe todo en el cuaderno antes de olvidarlo.", "Write everything in the notebook before we forget it."], {
      look: "notes", title: ["El caso del puerto", "The harbour case"],
      fields: [
        [["Qué falta", "What is missing"], ["un pescado", "a fish"], ["una llave", "a key", "La llave ya la encontraste tú.", "You already found the key."], ["un barco", "a boat", "El barco sigue ahí, míralo.", "The boat is still there, look."]],
        [["Dónde estaba", "Where it was"], ["en la caseta", "in the shed"], ["en el barco", "on the boat", "¿No abriste tú la caseta?", "Didn't you open the shed?"], ["en la red", "in the net", "La red estaba vacía.", "The net was empty."]],
        [["Cuándo pasó", "When it happened"], ["anoche", "last night"], ["mañana", "tomorrow", "¡Mañana todavía no existe!", "Tomorrow doesn't exist yet!"], ["la semana pasada", "last week", "Neko vio a alguien hace pocas horas.", "Neko saw somebody a few hours ago."]],
      ],
      yes: ["Bien. Ahora, a pensar.", "Good. Now, let's think."],
    }),
    q("odd", "yoruichi", ["Tres declaraciones. Una no puede ser verdad. ¿Cuál?", "Three statements. One can't be true. Which one?"], {
      options: [["Neko: «Anoche no salí de casa».", "Neko: “I didn't leave the house last night.”"], ["Jiraiya: «Yo estaba en el agua».", "Jiraiya: “I was in the water.”", "Las ranas nadan de noche. Es posible.", "Frogs swim at night. It's possible."], ["Yo: «La caseta estaba cerrada».", "Me: “The shed was locked.”", "Es verdad. Tú tenías la llave.", "That's true. You had the key."]],
      yes: ["¡Exacto! Neko nos dijo que salió a caminar.", "Exactly! Neko told us they went out for a walk."],
    }),
  ],
  // Three cards, and what is to come
  fortuneTeller: [
    q("listen", "sheilfer", ["¿Qué necesita encontrar Sheilfer?", "What does Sheilfer need to find?"], {
      hear: ["Si encuentro una moneda, compraré palomitas para todos.", "If I find a coin, I'll buy popcorn for everybody."],
      options: [pic("coin", "una moneda"), pic("flower", "una flor", "Con una flor no se compra nada.", "You can't buy anything with a flower."), pic("ticket", "un boleto", "No quiero viajar. ¡Quiero comer!", "I don't want to travel. I want to eat!")],
      yes: ["¡Sí! Voy a mirar en el suelo.", "Yes! I'll look on the ground."],
    }),
    "errand",
    q("pick", "yoruichi", ["Una carta habla del pasado, otra del presente y otra del futuro. ¿Cuál es tu futuro?", "One card speaks of the past, one of the present and one of the future. Which is your future?"], {
      look: "fate",
      options: [["Viajarás muy lejos.", "You will travel very far.", "Un viaje muy largo... ¡y con palomitas!", "A very long journey… and with popcorn!"], ["Viajaste muy lejos.", "You travelled very far.", "Eso ya pasó.", "That has already happened."], ["Viajas muy lejos.", "You are travelling very far.", "¿Ahora? ¡Estás aquí conmigo!", "Now? You're here with me!"]],
    }),
    q("say", "yachiru", ["¿Y qué harás mañana?", "And what will you do tomorrow?"], {
      samples: ["Mañana viajaré a la playa.", "Mañana iré al cine", "Voy a dormir mucho", "Mañana comeré palomitas", "Voy a la playa", "Estudiaré español"], sampleHelp: "Tomorrow I'll travel to the beach.",
      yes: ["¡Qué buen plan! ¿Puedo ir contigo?", "What a good plan! Can I come with you?"], no: ["¿Mañana? Cuéntame más.", "Tomorrow? Tell me more."],
    }),
  ],
  // A call comes in, it becomes a headline, and then it is read out live
  newsroom: [
    q("listen", "phone", ["¿Cuándo abrirá el puente?", "When will the bridge open?"], {
      go: ["¡Suena el teléfono! Contesta.", "The phone is ringing! Answer it."], use: "Answer it",
      hear: ["Hola, soy la alcaldesa. El puente nuevo no abrirá el domingo. Lo abriremos el lunes por la mañana.", "Hello, this is the mayor. The new bridge will not open on Sunday. We'll open it on Monday morning."],
      options: [["El lunes por la mañana", "On Monday morning"], ["El domingo por la mañana", "On Sunday morning", "No, el domingo no. ¿Me oye bien?", "No, not on Sunday. Can you hear me?"], ["El lunes por la noche", "On Monday night", "De noche no, que nadie lo ve.", "Not at night, nobody would see it."]],
      yes: ["Eso es. ¡Escríbalo bien!", "That's right. Write it down properly!"],
    }),
    "errand", "errand",
    q("form", "neko", ["Necesito el titular. ¿Qué dijo la alcaldesa?", "I need the headline. What did the mayor say?"], {
      look: "news", title: ["EL DIARIO DE HOY", "TODAY'S PAPER"],
      fields: [
        [["Cuándo", "When"], ["El lunes", "On Monday"], ["El domingo", "On Sunday", "¿El domingo? Ella dijo que no.", "Sunday? She said no."], ["Ayer", "Yesterday", "Si fue ayer, ya no es noticia.", "If it was yesterday, it isn't news."]],
        [["Qué pasa", "What happens"], ["abrirá", "will open"], ["abrió", "opened", "Todavía no ha pasado.", "It hasn't happened yet."], ["cerrará", "will close", "¡Al revés!", "The other way round!"]],
        [["Qué cosa", "What"], ["el puente nuevo", "the new bridge"], ["la alcaldesa", "the mayor", "La alcaldesa no se abre.", "The mayor doesn't open."], ["el puente viejo", "the old bridge", "El viejo lleva cien años abierto.", "The old one has been open for a hundred years."]],
      ],
      yes: ["¡Qué titular! A la imprenta. Miau.", "What a headline! Off to the press. Meow."],
    }),
    q("say", "booth", ["¡Estamos en directo! Lee la noticia.", "We're live! Read the news."], {
      go: ["¡Corre al estudio! Estamos en directo.", "Run to the studio! We're live."], use: "Go on air",
      samples: ["El lunes por la mañana abrirá el puente nuevo.", "El lunes abrirá el puente nuevo"], sampleHelp: "The new bridge will open on Monday morning.",
      yes: ["Y ahora, el tiempo.", "And now, the weather."], no: ["¡Otra vez! Todavía estamos en directo.", "Again! We're still live."],
    }),
  ],
  // An argument: how it hangs together, what does not belong, and yours
  tertulia: [
    "errand",
    q("pick", "yoruichi", ["«El sol nos da calor. ___, la luna nos da calma». ¿Qué falta?", "“The sun gives us warmth. ___, the moon gives us calm.” What is missing?"], {
      options: [["En cambio", "On the other hand", "En cambio... Sí, suena muy bien.", "On the other hand… Yes, that sounds very good."], ["Por eso", "That's why", "¿La luna da calma porque el sol calienta? No.", "The moon gives calm because the sun is warm? No."], ["Es decir", "That is to say", "No es lo mismo. Son dos ideas distintas.", "It isn't the same thing. They're two different ideas."]],
    }),
    q("odd", "jiraiya", ["Yo defiendo la luna. ¿Qué argumento no me sirve?", "I'm on the moon's side. Which argument is no use to me?"], {
      options: [["Sin el sol no crecería ninguna planta.", "Without the sun no plant would grow."], ["La luna mueve las mareas.", "The moon moves the tides.", "Ese me sirve mucho. ¡Vivo en el agua!", "That one is very useful. I live in the water!"], ["Los poetas siempre han escrito sobre la luna.", "Poets have always written about the moon.", "Ese también me ayuda.", "That one helps me too."]],
      yes: ["Claro, ese se lo dejamos al sol.", "Of course, we'll leave that one to the sun."],
    }),
    q("say", "neko", ["Yo creo que el sol es más importante. ¿Qué me respondes?", "I think the sun is more important. What do you say to that?"], {
      samples: ["No estoy de acuerdo, porque la luna mueve el mar.", "No estoy de acuerdo", "Estoy de acuerdo, porque el sol nos da vida", "Creo que la luna es más importante", "Tienes razón"], sampleHelp: "I don't agree, because the moon moves the sea.",
      yes: ["Mmm... Buen argumento. Lo pensaré.", "Hmm… Good argument. I'll think about it."], no: ["¿Y por qué? Convénceme.", "And why? Convince me."],
    }),
  ],
  // A missing word in the script, the scenes in their order, and your one line
  storyWorkshop: [
    q("pick", "sheilfer", ["Falta una palabra: «El mar estaba tranquilo. De repente, el capitán ___ una isla».", "There's a word missing: “The sea was calm. Suddenly, the captain ___ an island.”"], {
      options: [["vio", "saw", "¡Vio una isla! Ese capitán soy yo.", "Saw an island! That captain is me."], ["veía", "was seeing", "Fue de repente, en un momento.", "It was sudden, in a single moment."], ["verá", "will see", "La historia ya pasó.", "The story has already happened."]],
    }),
    "errand",
    q("form", "yoruichi", ["Las escenas están mezcladas. ¿Cuál va primero?", "The scenes are all mixed up. Which comes first?"], {
      look: "script", title: ["El capitán y la isla", "The captain and the island"],
      fields: [
        [["Primero", "First"], ["El barco sale del puerto.", "The ship leaves the harbour."], ["Una tormenta rompe la vela.", "A storm tears the sail.", "¿Una tormenta en el puerto? Todavía no.", "A storm in the harbour? Not yet."], ["Llegan a la isla sin vela.", "They reach the island with no sail.", "Antes tienen que salir.", "They have to set off first."]],
        [["Después", "Then"], ["Una tormenta rompe la vela.", "A storm tears the sail."], ["El barco sale del puerto.", "The ship leaves the harbour.", "Ya salió antes.", "It has already left."], ["Llegan a la isla sin vela.", "They reach the island with no sail.", "¿Y cómo perdieron la vela?", "And how did they lose the sail?"]],
        [["Al final", "In the end"], ["Llegan a la isla sin vela.", "They reach the island with no sail."], ["El barco sale del puerto.", "The ship leaves the harbour.", "Ese es el principio.", "That's the beginning."], ["Una tormenta rompe la vela.", "A storm tears the sail.", "¡Qué final tan triste! No.", "What a sad ending! No."]],
      ],
      yes: ["¡Ahora sí se entiende! ¡Todos a su sitio!", "Now it makes sense! Places, everybody!"],
    }),
    q("say", "yachiru", ["Es tu turno. ¡Grita tu frase!", "It's your turn. Shout your line!"], {
      samples: ["¡Tierra a la vista!", "Tierra a la vista, capitán"], sampleHelp: "Land ahoy!",
      yes: ["¡Bravo! ¡Otra, otra!", "Bravo! Encore!"], no: ["¡Más fuerte! No te oyen al fondo.", "Louder! They can't hear you at the back."],
    }),
  ],
};
