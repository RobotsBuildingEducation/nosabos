import React, { useEffect, useRef, useCallback, useState, useMemo } from "react";
import { Box, Text } from "@chakra-ui/react";
import * as Tone from "tone";
import useSoundSettings from "../hooks/useSoundSettings";
import { useThemeStore } from "../useThemeStore";
import useUserStore from "../hooks/useUserStore";
import { normalizePetType } from "../utils/petTypes";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  SUPPORT_LANGUAGE_CODES,
  normalizeSupportLanguage,
} from "../constants/languages";

import { drawLessonPet, LESSON_PET_CELL } from "./RPGGame/lessonPets";
import {
  bakeLoaderRoom,
  getLoaderIndicatorCanvas,
  LOADER_INDOOR_THEMES,
  LOADER_OUTDOOR_THEMES,
} from "./loaderWorldArt";

// ─── Constants ──────────────────────────────────────────────────────────────
const T = 48; // drawing units per tile, whatever the screen's resolution
const MOVE_COOLDOWN = 130;
// A hair slower than the steps, so holding a direction glides without pauses.
const GLIDE_MS = 140;
const PET_CLOCK_MS = 130;

// ─── Tile types ─────────────────────────────────────────────────────────────
const GRASS = 0;
const PATH = 1;
const WATER = 2;
const TREE = 4;
const FLOWER = 5;
const SIGN = 6;
const CHEST = 7;
const ROCK = 8;
const BRIDGE = 9;
const LAMP = 11;
const DOOR = 12;
const FLOOR = 13;
const WALL_TOP = 14;
const BOOKSHELF = 15;
const TABLE = 16;
const RUG = 17;
const FIREPLACE = 18;
const SOFA = 19;
const BED = 20;
const WINDOW_TILE = 21;
const DESK = 22;
const PLANT_POT = 23;

const SOLID_TILES = new Set([TREE, WATER, ROCK, WALL_TOP, BOOKSHELF, FIREPLACE, SOFA, BED, WINDOW_TILE, DESK]);
const INTERACT_TILES = new Set([SIGN, CHEST, LAMP, PLANT_POT, TABLE]);

// ─── Seeded PRNG (mulberry32) ───────────────────────────────────────────────
function createRng(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffle(rng, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ─── Room name pools ────────────────────────────────────────────────────────
const OUTDOOR_NAMES = {
  en: ["Town Plaza", "Village Green", "Forest Clearing", "Riverside Park", "Sunset Meadow",
       "Moonlit Garden", "Cobblestone Square", "Whispering Grove", "Lantern Court", "Wildflower Field"],
  es: ["Plaza del Pueblo", "Jardín del Pueblo", "Claro del Bosque", "Parque del Río", "Pradera del Atardecer",
       "Jardín de Luna", "Plaza de Adoquines", "Arboleda Susurrante", "Patio de Faroles", "Campo de Flores"],
  pt: ["Praça da Cidade", "Jardim do Vilarejo", "Clareira da Floresta", "Parque à Beira do Rio", "Prado do Pôr do Sol",
       "Jardim ao Luar", "Praça de Paralelepípedos", "Bosque Sussurrante", "Pátio das Lanternas", "Campo de Flores Silvestres"],
  it: ["Piazza del paese", "Prato del villaggio", "Radura del bosco", "Parco sul fiume", "Prato del tramonto",
       "Giardino al chiaro di luna", "Piazza di ciottoli", "Boschetto sussurrante", "Cortile delle lanterne", "Campo di fiori"],
  fr: ["Place du village", "Prairie du village", "Clairière de la forêt", "Parc de la rivière", "Prairie du couchant",
       "Jardin au clair de lune", "Place pavée", "Bosquet murmureur", "Cour des lanternes", "Champ de fleurs"],
  ja: ["町の広場", "村の緑地", "森の空き地", "川辺の公園", "夕焼けの草原",
       "月明かりの庭", "石畳の広場", "ささやく木立", "ランタンの中庭", "野花の野原"],
  hi: ["नगर चौक", "गाँव का मैदान", "जंगल की खुली जगह", "नदी किनारे का उद्यान", "सूर्यास्त का मैदान",
       "चाँदनी बगीचा", "पत्थरों वाला चौक", "फुसफुसाता उपवन", "लालटेन आँगन", "जंगली फूलों का मैदान"],
};

const INDOOR_ROOM_TYPES = [
  {
    type: "library",
    names: {
      en: ["Ancient Library", "Reading Room", "Scholar's Study", "Book Nook", "Dusty Archives"],
      es: ["Biblioteca Antigua", "Sala de Lectura", "Estudio del Erudito", "Rincón de Libros", "Archivos Polvorientos"],
      pt: ["Biblioteca Antiga", "Sala de Leitura", "Estúdio do Erudito", "Cantinho dos Livros", "Arquivos empoeirados"],
      it: ["Biblioteca antica", "Sala di lettura", "Studio dello studioso", "Angolo dei libri", "Archivi polverosi"],
      fr: ["Bibliothèque ancienne", "Salle de lecture", "Bureau du savant", "Coin des livres", "Archives poussiéreuses"],
      ja: ["古い図書館", "読書室", "学者の書斎", "本の小部屋", "ほこりっぽい資料室"],
      hi: ["प्राचीन पुस्तकालय", "पठन कक्ष", "विद्वान का अध्ययन कक्ष", "पुस्तक कोना", "धूल भरा अभिलेखागार"],
    },
    wallFurniture: [BOOKSHELF, WINDOW_TILE],
    centerFurniture: [TABLE, DESK, PLANT_POT],
    hasRug: true,
  },
  {
    type: "cabin",
    names: {
      en: ["Cozy Cabin", "Warm Cottage", "Traveler's Rest", "Fireside Lodge", "Mountain Hut"],
      es: ["Cabaña Acogedora", "Casita Cálida", "Descanso del Viajero", "Refugio junto al Fuego", "Cabaña de Montaña"],
      pt: ["Cabana Aconchegante", "Casinha Quentinha", "Descanso do Viajante", "Refúgio da Lareira", "Cabana da Montanha"],
      it: ["Baita accogliente", "Casetta calda", "Riposo del viaggiatore", "Rifugio del focolare", "Capanna di montagna"],
      fr: ["Cabane douillette", "Maison chaleureuse", "Repos du voyageur", "Refuge du foyer", "Cabane de montagne"],
      ja: ["居心地のよい小屋", "暖かなコテージ", "旅人の休憩所", "暖炉のロッジ", "山小屋"],
      hi: ["आरामदायक कुटिया", "गरमाहट भरी कुटिया", "यात्री विश्राम", "अंगीठी वाला आश्रय", "पहाड़ी झोंपड़ी"],
    },
    wallFurniture: [FIREPLACE, WINDOW_TILE, BED],
    centerFurniture: [TABLE, SOFA, PLANT_POT],
    hasRug: true,
  },
  {
    type: "workshop",
    names: {
      en: ["Artisan Workshop", "Craft Room", "Maker's Space", "Tinkerer's Lab", "Inventor's Den"],
      es: ["Taller Artesanal", "Sala de Manualidades", "Espacio Creativo", "Laboratorio del Inventor", "Guarida del Creador"],
      pt: ["Oficina Artesanal", "Sala de Artesanato", "Espaço Criativo", "Laboratório do Inventor", "Refúgio do Criador"],
      it: ["Bottega artigiana", "Stanza dei lavori manuali", "Spazio creativo", "Laboratorio dell'inventore", "Rifugio del creatore"],
      fr: ["Atelier artisanal", "Salle de création", "Espace créatif", "Laboratoire de l'inventeur", "Repaire du créateur"],
      ja: ["職人の工房", "クラフトルーム", "ものづくり空間", "発明家のラボ", "創作者の隠れ家"],
      hi: ["कारीगर कार्यशाला", "हुनर कक्ष", "निर्माता का स्थान", "जुगाड़ू की प्रयोगशाला", "आविष्कारक का अड्डा"],
    },
    wallFurniture: [BOOKSHELF, DESK, WINDOW_TILE],
    centerFurniture: [TABLE, PLANT_POT, DESK],
    hasRug: false,
  },
  {
    type: "bedroom",
    names: {
      en: ["Guest Room", "Cozy Bedroom", "Dreamer's Chamber", "Nap Room", "Rest Haven"],
      es: ["Habitación de Huéspedes", "Dormitorio Acogedor", "Cámara del Soñador", "Sala de Siesta", "Refugio de Descanso"],
      pt: ["Quarto de Hóspedes", "Quarto Aconchegante", "Quarto do Sonhador", "Sala da Soneca", "Refúgio do Descanso"],
      it: ["Camera degli ospiti", "Camera accogliente", "Stanza del sognatore", "Sala del riposo", "Rifugio tranquillo"],
      fr: ["Chambre d'amis", "Chambre douillette", "Chambre du rêveur", "Salle de sieste", "Havre de repos"],
      ja: ["客室", "居心地のよい寝室", "夢見る人の部屋", "昼寝の部屋", "休息の隠れ家"],
      hi: ["अतिथि कक्ष", "आरामदायक शयनकक्ष", "स्वप्नदर्शी का कक्ष", "झपकी कक्ष", "विश्राम आश्रय"],
    },
    wallFurniture: [BED, WINDOW_TILE, BOOKSHELF],
    centerFurniture: [DESK, PLANT_POT, TABLE],
    hasRug: true,
  },
  {
    type: "lounge",
    names: {
      en: ["Lounge", "Common Room", "Gathering Hall", "Social Corner", "Tea Room"],
      es: ["Salón", "Sala Común", "Sala de Reuniones", "Rincón Social", "Sala de Té"],
      pt: ["Sala", "Sala Comum", "Salão de Encontros", "Cantinho Social", "Sala de Chá"],
      it: ["Salotto", "Sala comune", "Sala degli incontri", "Angolo sociale", "Sala da tè"],
      fr: ["Salon", "Salle commune", "Hall de rencontre", "Coin social", "Salon de thé"],
      ja: ["ラウンジ", "談話室", "集会ホール", "交流コーナー", "ティールーム"],
      hi: ["बैठक", "सामान्य कक्ष", "मिलन सभागार", "सामाजिक कोना", "चाय कक्ष"],
    },
    wallFurniture: [WINDOW_TILE, FIREPLACE, BOOKSHELF],
    centerFurniture: [SOFA, TABLE, PLANT_POT],
    hasRug: true,
  },
];

// ─── Message pools ──────────────────────────────────────────────────────────
const SIGN_MESSAGES = {
  en: [
    "Welcome, adventurer! Explore while your game loads.",
    "Tip: Talk to NPCs in the real game to practice vocabulary!",
    "Fun fact: Language learning is like leveling up your brain.",
    "Pro tip: Complete quests to earn XP and unlock new lessons!",
    "The bridge connects two worlds... just like languages do.",
    "Try entering the doorways to discover new rooms!",
    "Every word you learn is a step on a grand adventure.",
    "The more you explore, the more you discover!",
    "Secret: some paths lead to hidden treasures...",
    "Did you know? This map changes every time you load!",
    "Languages open doors to new worlds. Literally!",
    "Keep exploring! There's always something new to find.",
  ],
  es: [
    "¡Bienvenido, aventurero! Explora mientras carga tu juego.",
    "Consejo: ¡Habla con los NPCs en el juego real para practicar!",
    "Dato curioso: Aprender idiomas es como subir de nivel tu cerebro.",
    "Consejo pro: ¡Completa misiones para ganar XP y desbloquear lecciones!",
    "El puente conecta dos mundos... igual que los idiomas.",
    "¡Intenta entrar por las puertas para descubrir nuevas salas!",
    "Cada palabra que aprendes es un paso en una gran aventura.",
    "¡Cuanto más exploras, más descubres!",
    "Secreto: algunos caminos llevan a tesoros escondidos...",
    "¿Sabías? ¡Este mapa cambia cada vez que cargas!",
    "Los idiomas abren puertas a nuevos mundos. ¡Literalmente!",
    "¡Sigue explorando! Siempre hay algo nuevo que encontrar.",
  ],
  pt: [
    "Bem-vindo, aventureiro! Explore enquanto o jogo carrega.",
    "Dica: fale com os NPCs no jogo principal para praticar!",
    "Curiosidade: aprender idiomas é como subir de nível no cérebro.",
    "Dica extra: complete missões para ganhar XP e desbloquear lições!",
    "A ponte liga dois mundos... assim como os idiomas.",
    "Tente entrar pelas portas para descobrir salas novas!",
    "Cada palavra aprendida é um passo em uma grande aventura.",
    "Quanto mais você explora, mais descobre!",
    "Segredo: alguns caminhos levam a tesouros escondidos...",
    "Sabia? Este mapa muda toda vez que você carrega!",
    "Os idiomas abrem portas para mundos novos. Literalmente!",
    "Continue explorando! Sempre há algo novo para encontrar.",
  ],
  it: [
    "Benvenuto, avventuriero! Esplora mentre il gioco carica.",
    "Consiglio: parla con i personaggi nel gioco per fare pratica.",
    "Curiosità: imparare lingue è come far salire di livello il cervello.",
    "Consiglio pro: completa missioni per guadagnare XP e sbloccare nuove lezioni.",
    "Il ponte collega due mondi... proprio come fanno le lingue.",
    "Prova a entrare dalle porte per scoprire nuove stanze.",
    "Ogni parola che impari è un passo in una grande avventura.",
    "Più esplori, più scopri.",
    "Segreto: alcuni sentieri portano a tesori nascosti...",
    "Lo sapevi? Questa mappa cambia ogni volta che carichi.",
    "Le lingue aprono porte verso nuovi mondi. Letteralmente.",
    "Continua a esplorare! C'è sempre qualcosa di nuovo da trovare.",
  ],
  fr: [
    "Bienvenue, aventurier ! Explore pendant que ton jeu charge.",
    "Astuce : parle aux PNJ dans le vrai jeu pour pratiquer le vocabulaire.",
    "Le savais-tu ? Apprendre une langue, c'est comme faire monter ton cerveau de niveau.",
    "Astuce pro : termine des quêtes pour gagner de l'XP et débloquer des leçons.",
    "Le pont relie deux mondes... comme les langues.",
    "Essaie d'entrer par les portes pour découvrir de nouvelles salles.",
    "Chaque mot appris est un pas dans une grande aventure.",
    "Plus tu explores, plus tu découvres.",
    "Secret : certains chemins mènent à des trésors cachés...",
    "Le savais-tu ? Cette carte change à chaque chargement.",
    "Les langues ouvrent des portes vers de nouveaux mondes. Littéralement.",
    "Continue à explorer ! Il y a toujours quelque chose de nouveau.",
  ],
  ja: [
    "ようこそ、冒険者！ゲームの読み込み中に探索しましょう。",
    "ヒント: 本編ではNPCと話して語彙を練習できます。",
    "豆知識: 言語学習は脳のレベルアップに似ています。",
    "プロのヒント: クエストを完了してXPを獲得し、新しいレッスンを開放しましょう。",
    "橋は2つの世界をつなぎます。言語と同じです。",
    "入口に入って新しい部屋を見つけてみましょう。",
    "覚える単語はどれも大冒険の一歩です。",
    "探索するほど、発見が増えます。",
    "秘密: 隠された宝物へ続く道もあります...",
    "知っていましたか？このマップは読み込むたびに変わります。",
    "言語は新しい世界への扉を開きます。文字通りです。",
    "探索を続けましょう！いつも新しい発見があります。",
  ],
  hi: [
    "स्वागत है, साहसी यात्री! खेल लोड होते समय घूमिए।",
    "सुझाव: असली गेम में NPC से बात करके शब्दावली का अभ्यास करें!",
    "मज़ेदार बात: भाषा सीखना अपने दिमाग को लेवल अप करने जैसा है।",
    "प्रो टिप: क्वेस्ट पूरी करके XP कमाएँ और नए पाठ खोलें!",
    "यह पुल दो दुनियाओं को जोड़ता है... ठीक भाषाओं की तरह।",
    "नई जगहें खोजने के लिए दरवाज़ों से अंदर जाएँ!",
    "आप जो भी शब्द सीखते हैं, वह एक बड़े रोमांच की ओर कदम है।",
    "जितना ज़्यादा खोजेंगे, उतना ज़्यादा पाएँगे!",
    "राज़: कुछ रास्ते छिपे खज़ानों तक ले जाते हैं...",
    "क्या आप जानते हैं? हर बार लोड होने पर यह नक्शा बदल जाता है!",
    "भाषाएँ नई दुनियाओं के दरवाज़े खोलती हैं। सचमुच!",
    "खोज जारी रखें! हमेशा कुछ नया मिलता है।",
  ],
};

const CHEST_MESSAGES = {
  en: [
    "You found a hidden treasure! ...it's knowledge!",
    "A scroll inside reads: 'Practice makes permanente'",
    "You discover a glowing rune... it says 'XP +100' (just kidding)",
    "Inside: a tiny map of all the worlds you'll explore!",
    "A golden coin! Wait... it's a vocabulary token.",
    "You found an ancient grammar scroll!",
    "The chest contains... motivation! +10 willpower.",
    "Inside you find a note: 'You're doing great!'",
  ],
  es: [
    "¡Encontraste un tesoro escondido! ...¡es conocimiento!",
    "Un pergamino dice: 'La práctica hace al maestro'",
    "Descubres una runa brillante... dice 'XP +100' (es broma)",
    "Dentro: ¡un mapa pequeño de todos los mundos que explorarás!",
    "¡Una moneda de oro! Espera... es un token de vocabulario.",
    "¡Encontraste un pergamino antiguo de gramática!",
    "El cofre contiene... ¡motivación! +10 voluntad.",
    "Dentro encuentras una nota: '¡Lo estás haciendo genial!'",
  ],
  pt: [
    "Você encontrou um tesouro escondido!... é conhecimento!",
    "Um pergaminho diz: 'a prática leva à melhora'.",
    "Você descobre uma runa brilhante... nela está escrito 'XP +100' (brincadeira).",
    "Dentro: um mapinha de todos os mundos que você vai explorar!",
    "Uma moeda de ouro! Espera... é um token de vocabulário.",
    "Você encontrou um pergaminho antigo de gramática!",
    "O baú contém... motivação! +10 de força de vontade.",
    "Lá dentro há um bilhete: 'Você está indo muito bem!'",
  ],
  it: [
    "Hai trovato un tesoro nascosto! ...è conoscenza.",
    "Una pergamena dice: 'La pratica rende perfetti'",
    "Scopri una runa luminosa... dice 'XP +100' (scherzo)",
    "Dentro c'è una piccola mappa di tutti i mondi che esplorerai.",
    "Una moneta d'oro! Aspetta... è un gettone di vocabolario.",
    "Hai trovato un'antica pergamena di grammatica.",
    "Il baule contiene... motivazione! +10 forza di volontà.",
    "Dentro trovi una nota: 'Stai andando alla grande!'",
  ],
  fr: [
    "Tu as trouvé un trésor caché ! ...c'est de la connaissance.",
    "Un parchemin indique : 'C'est en pratiquant qu'on progresse'",
    "Tu découvres une rune brillante... elle dit 'XP +100' (je plaisante)",
    "Dedans : une petite carte de tous les mondes que tu exploreras.",
    "Une pièce d'or ! Attends... c'est un jeton de vocabulaire.",
    "Tu as trouvé un ancien parchemin de grammaire.",
    "Le coffre contient... de la motivation ! +10 volonté.",
    "Dedans tu trouves une note : 'Tu t'en sors très bien !'",
  ],
  ja: [
    "隠された宝物を見つけました！それは知識です！",
    "中の巻物には「練習は力なり」と書かれています。",
    "光るルーンを見つけました...「XP +100」と書いてあります（冗談です）。",
    "中には、これから探索するすべての世界の小さな地図があります！",
    "金貨です！待って...語彙トークンでした。",
    "古代の文法の巻物を見つけました！",
    "箱の中身は...やる気です！意志力+10。",
    "中にメモがあります。「とてもよくできています！」",
  ],
  hi: [
    "आपको एक छिपा खज़ाना मिला! ...यह ज्ञान है!",
    "अंदर की पर्ची कहती है: 'अभ्यास से निपुणता आती है'",
    "आपको चमकता रून मिला... उस पर 'XP +100' लिखा है (मज़ाक कर रहे हैं)",
    "अंदर: उन सभी दुनियाओं का छोटा नक्शा जिन्हें आप खोजेंगे!",
    "एक सोने का सिक्का! ठहरिए... यह शब्दावली टोकन है।",
    "आपको व्याकरण का एक प्राचीन स्क्रॉल मिला!",
    "इस संदूक में है... प्रेरणा! +10 इच्छाशक्ति।",
    "अंदर एक नोट है: 'आप बहुत अच्छा कर रहे हैं!'",
  ],
};

const LAMP_MESSAGES = {
  en: [
    "The lamp flickers warmly. It feels cozy here.",
    "A soft glow illuminates some ancient text... illegible.",
    "The light dances like tiny fireflies.",
    "You feel a warm glow of encouragement.",
  ],
  es: [
    "La lámpara parpadea cálidamente. Se siente acogedor.",
    "Un brillo suave ilumina un texto antiguo... ilegible.",
    "La luz baila como pequeñas luciérnagas.",
    "Sientes un cálido resplandor de ánimo.",
  ],
  pt: [
    "A luminária pisca suavemente. O lugar parece aconchegante.",
    "Um brilho suave ilumina um texto antigo... ilegível.",
    "A luz dança como pequenas faíscas.",
    "Você sente um brilho caloroso de encorajamento.",
  ],
  it: [
    "La lampada tremola con calore. Qui si sta bene.",
    "Una luce soffusa illumina un testo antico... illeggibile.",
    "La luce danza come piccole scintille.",
    "Senti un caldo bagliore di incoraggiamento.",
  ],
  fr: [
    "La lampe vacille doucement. L'endroit semble accueillant.",
    "Une lueur douce éclaire un texte ancien... illisible.",
    "La lumière danse comme de petites étincelles.",
    "Tu ressens une douce lueur d'encouragement.",
  ],
  ja: [
    "ランプが暖かくゆらめいています。ここは居心地がよさそうです。",
    "柔らかな光が古い文字を照らしています...読めません。",
    "光が小さな火花のように踊っています。",
    "励ましの暖かな光を感じます。",
  ],
  hi: [
    "दीपक गरमाहट से टिमटिमा रहा है। यहाँ बहुत आरामदायक लगता है।",
    "मुलायम रोशनी किसी प्राचीन लेख को प्रकाशित कर रही है... पढ़ा नहीं जा रहा।",
    "रोशनी छोटी जुगनुओं की तरह नाच रही है।",
    "आपको हौसले की एक गरम चमक महसूस होती है।",
  ],
};

const PLANT_MESSAGES = {
  en: [
    "A happy little plant. It seems to like this spot.",
    "The leaves rustle gently as you pass by.",
    "This plant has been here longer than anyone remembers.",
    "A small flower is blooming. How nice!",
  ],
  es: [
    "Una plantita feliz. Parece que le gusta este lugar.",
    "Las hojas se mueven suavemente cuando pasas.",
    "Esta planta lleva aquí más tiempo del que nadie recuerda.",
    "Una pequeña flor está floreciendo. ¡Qué bonito!",
  ],
  pt: [
    "Uma plantinha feliz. Parece gostar deste lugar.",
    "As folhas se mexem suavemente quando você passa.",
    "Esta planta está aqui há mais tempo do que qualquer um lembra.",
    "Uma florzinha está desabrochando. Que bonito!",
  ],
  it: [
    "Una piantina felice. Sembra che le piaccia questo posto.",
    "Le foglie frusciano dolcemente mentre passi.",
    "Questa pianta è qui da più tempo di quanto chiunque ricordi.",
    "Un piccolo fiore sta sbocciando. Che bello!",
  ],
  fr: [
    "Une petite plante heureuse. Elle semble aimer cet endroit.",
    "Les feuilles frissonnent doucement quand tu passes.",
    "Cette plante est ici depuis plus longtemps que personne ne s'en souvient.",
    "Une petite fleur est en train d'éclore. Comme c'est joli !",
  ],
  ja: [
    "幸せそうな小さな植物です。この場所が気に入っているようです。",
    "通り過ぎると葉がやさしく揺れます。",
    "この植物は誰の記憶よりも長くここにあります。",
    "小さな花が咲いています。素敵ですね！",
  ],
  hi: [
    "एक खुश छोटी पौधी। लगता है इसे यह जगह पसंद है।",
    "आपके गुजरते ही पत्तियाँ धीरे-धीरे सरसराती हैं।",
    "यह पौधा यहाँ उतने समय से है जितना किसी को याद भी नहीं।",
    "एक छोटा फूल खिल रहा है। कितना सुंदर!",
  ],
};

const TABLE_MESSAGES = {
  en: [
    "A sturdy wooden table. Someone left notes about verb conjugations.",
    "The table has scratch marks from years of study sessions.",
    "Books and papers are scattered across the surface.",
    "A half-finished puzzle sits on the table.",
  ],
  es: [
    "Una mesa resistente. Alguien dejó notas sobre conjugaciones.",
    "La mesa tiene marcas de años de sesiones de estudio.",
    "Libros y papeles están esparcidos por la superficie.",
    "Un rompecabezas a medio terminar está sobre la mesa.",
  ],
  pt: [
    "Uma mesa resistente. Alguém deixou anotações sobre conjugações.",
    "A mesa tem marcas de muitos anos de estudo.",
    "Livros e papéis estão espalhados pela superfície.",
    "Há um quebra-cabeça pela metade sobre a mesa.",
  ],
  it: [
    "Un tavolo robusto. Qualcuno ha lasciato appunti sulle coniugazioni.",
    "Il tavolo porta i segni di anni di sessioni di studio.",
    "Libri e fogli sono sparsi sulla superficie.",
    "Un rompicapo a metà è appoggiato sul tavolo.",
  ],
  fr: [
    "Une table robuste. Quelqu'un a laissé des notes sur les conjugaisons.",
    "La table porte des marques de nombreuses sessions d'étude.",
    "Des livres et papiers sont éparpillés sur la surface.",
    "Un puzzle à moitié terminé est posé sur la table.",
  ],
  ja: [
    "丈夫な木のテーブルです。誰かが動詞の活用メモを残しています。",
    "テーブルには長年の勉強会でできた傷があります。",
    "本や紙が表面に散らばっています。",
    "途中まで解いたパズルがテーブルに置かれています。",
  ],
  hi: [
    "मजबूत लकड़ी की मेज़। किसी ने क्रिया-रूपों पर नोट्स छोड़ रखे हैं।",
    "इस मेज़ पर वर्षों के अध्ययन सत्रों के निशान हैं।",
    "सतह पर किताबें और कागज़ बिखरे हुए हैं।",
    "मेज़ पर आधा पूरा हुआ एक पज़ल रखा है।",
  ],
};

const ALL_MESSAGES = {
  [SIGN]: SIGN_MESSAGES,
  [CHEST]: CHEST_MESSAGES,
  [LAMP]: LAMP_MESSAGES,
  [PLANT_POT]: PLANT_MESSAGES,
  [TABLE]: TABLE_MESSAGES,
};

OUTDOOR_NAMES.ar = [
  "ميدان المدينة",
  "ساحة القرية",
  "فسحة الغابة",
  "حديقة ضفة النهر",
  "مرج الغروب",
  "حديقة ضوء القمر",
  "ساحة الحجارة",
  "البستان الهامس",
  "ساحة الفوانيس",
  "حقل الزهور البرية",
];

OUTDOOR_NAMES.de = [
  "Stadtplatz",
  "Dorfanger",
  "Waldlichtung",
  "Park am Fluss",
  "Abendwiese",
  "Mondscheingarten",
  "Kopfsteinpflasterplatz",
  "Flüsterhain",
  "Laternenhof",
  "Wildblumenfeld",
];

INDOOR_ROOM_TYPES[0].names.de = [
  "Alte Bibliothek",
  "Leseraum",
  "Studierzimmer",
  "Bücherecke",
  "Staubiges Archiv",
];
INDOOR_ROOM_TYPES[1].names.de = [
  "Gemütliche Hütte",
  "Warmes Häuschen",
  "Rast der Reisenden",
  "Kaminlodge",
  "Berghütte",
];
INDOOR_ROOM_TYPES[2].names.de = [
  "Handwerkswerkstatt",
  "Bastelraum",
  "Macherraum",
  "Tüftlerlabor",
  "Erfinderversteck",
];
INDOOR_ROOM_TYPES[3].names.de = [
  "Gästezimmer",
  "Gemütliches Schlafzimmer",
  "Traumzimmer",
  "Nickerchenraum",
  "Ruhehafen",
];
INDOOR_ROOM_TYPES[4].names.de = [
  "Lounge",
  "Gemeinschaftsraum",
  "Versammlungssaal",
  "Soziale Ecke",
  "Teeraum",
];

SIGN_MESSAGES.de = [
  "Willkommen, Abenteurer! Erkunde die Welt, während dein Spiel lädt.",
  "Tipp: Sprich im echten Spiel mit NPCs, um Wortschatz zu üben!",
  "Schon gewusst? Sprachenlernen ist wie ein Level-up fürs Gehirn.",
  "Profi-Tipp: Schließe Quests ab, um XP zu verdienen und neue Lektionen freizuschalten!",
  "Die Brücke verbindet zwei Welten... genau wie Sprachen.",
  "Betritt die Türen, um neue Räume zu entdecken!",
  "Jedes gelernte Wort ist ein Schritt in einem großen Abenteuer.",
  "Je mehr du erkundest, desto mehr entdeckst du!",
  "Geheimnis: Manche Wege führen zu verborgenen Schätzen...",
  "Wusstest du? Diese Karte ändert sich bei jedem Laden!",
  "Sprachen öffnen Türen zu neuen Welten. Buchstäblich!",
  "Erkunde weiter! Es gibt immer etwas Neues zu finden.",
];

CHEST_MESSAGES.de = [
  "Du hast einen verborgenen Schatz gefunden! ...es ist Wissen!",
  "In einer Schriftrolle steht: 'Übung macht den Meister'",
  "Du entdeckst eine leuchtende Rune... sie sagt 'XP +100' (nur Spaß)",
  "Drinnen liegt eine kleine Karte aller Welten, die du erkunden wirst!",
  "Eine Goldmünze! Moment... es ist ein Wortschatz-Token.",
  "Du hast eine alte Grammatikrolle gefunden!",
  "Die Truhe enthält... Motivation! +10 Willenskraft.",
  "Drinnen findest du eine Notiz: 'Du machst das großartig!'",
];

LAMP_MESSAGES.de = [
  "Die Lampe flackert warm. Hier fühlt es sich gemütlich an.",
  "Ein sanftes Leuchten beleuchtet alten Text... unleserlich.",
  "Das Licht tanzt wie kleine Funken.",
  "Du spürst ein warmes Leuchten der Ermutigung.",
];

PLANT_MESSAGES.de = [
  "Eine glückliche kleine Pflanze. Sie scheint diesen Platz zu mögen.",
  "Die Blätter rascheln sanft, als du vorbeigehst.",
  "Diese Pflanze ist länger hier, als sich irgendjemand erinnert.",
  "Eine kleine Blume blüht. Wie schön!",
];

TABLE_MESSAGES.de = [
  "Ein stabiler Holztisch. Jemand hat Notizen zu Verbkonjugationen dagelassen.",
  "Der Tisch trägt Kratzspuren von jahrelangen Lernsitzungen.",
  "Bücher und Papiere liegen über die Oberfläche verstreut.",
  "Ein halb gelöstes Rätsel liegt auf dem Tisch.",
];

INDOOR_ROOM_TYPES[0].names.ar = [
  "المكتبة القديمة",
  "غرفة القراءة",
  "مكتب الباحث",
  "ركن الكتب",
  "الأرشيف الترابي",
];
INDOOR_ROOM_TYPES[1].names.ar = [
  "الكوخ الدافي",
  "البيت الدافي",
  "استراحة المسافر",
  "ملجأ المدفأة",
  "كوخ الجبل",
];
INDOOR_ROOM_TYPES[2].names.ar = [
  "الورشة الحرفية",
  "غرفة الأشغال",
  "مساحة الصنع",
  "معمل المصلّح",
  "مخبأ المخترع",
];
INDOOR_ROOM_TYPES[3].names.ar = [
  "غرفة الضيوف",
  "أوضة نوم دافية",
  "غرفة الحالم",
  "غرفة القيلولة",
  "ملاذ الراحة",
];
INDOOR_ROOM_TYPES[4].names.ar = [
  "الاستراحة",
  "الغرفة المشتركة",
  "قاعة التجمع",
  "الركن الاجتماعي",
  "غرفة الشاي",
];

SIGN_MESSAGES.ar = [
  "أهلا بيك يا مغامر! استكشف لحد ما لعبتك تجهز.",
  "تلميح: كلم الشخصيات في اللعبة الأصلية عشان تتمرن على المفردات!",
  "معلومة لطيفة: تعلم اللغة شبه إنك بترفع مستوى مخك.",
  "نصيحة محترفين: خلص المهام عشان تاخد XP وتفتح دروس جديدة!",
  "الكوبري بيوصل بين عالمين... زي اللغات بالظبط.",
  "جرّب تدخل من المداخل عشان تكتشف أوض جديدة!",
  "كل كلمة بتتعلمها هي خطوة في مغامرة كبيرة.",
  "كل ما تستكشف أكتر، تكتشف أكتر!",
  "سر صغير: بعض الطرق بتودّي لكنوز مخفية...",
  "تعرف؟ الخريطة دي بتتغير كل مرة تتحمل فيها!",
  "اللغات بتفتح أبواب لعوالم جديدة. حرفيًا!",
  "كمّل استكشاف! دايمًا فيه حاجة جديدة تلاقيها.",
];

CHEST_MESSAGES.ar = [
  "لقيت كنز مخفي!... طلع معرفة!",
  "جوه ورقة مكتوب: \"التمرين بيعمل فرق\"",
  "اكتشفت رون مضيء... مكتوب عليه \"XP +100\" (بهزر)",
  "جواها خريطة صغيرة لكل العوالم اللي هتزورها!",
  "عملة دهب! استنى... ده توكن مفردات.",
  "لقيت مخطوطة قديمة في القواعد!",
  "الصندوق فيه... حماس! +10 قوة إرادة.",
  "جوه لقيت ملاحظة: \"إنت ماشي كويس جدًا!\"",
];

LAMP_MESSAGES.ar = [
  "اللمبة بتنور بنعومة. المكان هنا دافي.",
  "نور هادي بينوّر كتابة قديمة... مش مقروءة.",
  "النور بيرقص زي شرارات صغيرة.",
  "بتحس بدفا وتشجيع.",
];

PLANT_MESSAGES.ar = [
  "نبتة صغيرة سعيدة. واضح إن المكان ده عاجبها.",
  "الورق بيتحرك بهدوء وإنت ماشي.",
  "النبتة دي موجودة هنا من زمان جدًا.",
  "زهرة صغيرة بتتفتح. جميل أوي!",
];

TABLE_MESSAGES.ar = [
  "ترابيزة خشب متينة. حد سايب ملاحظات عن تصريف الأفعال.",
  "على الترابيزة آثار سنين من جلسات المذاكرة.",
  "كتب وورق متبهدلين على السطح.",
  "فيه بازل لسه مخلصش على الترابيزة.",
];

OUTDOOR_NAMES.zh = [
  "城镇广场",
  "村庄绿地",
  "森林空地",
  "河畔公园",
  "夕阳草地",
  "月光花园",
  "鹅卵石广场",
  "低语树林",
  "灯笼庭院",
  "野花田野",
];

INDOOR_ROOM_TYPES[0].names.zh = [
  "古老图书馆",
  "阅读室",
  "学者书房",
  "书本角落",
  "尘封档案室",
];
INDOOR_ROOM_TYPES[1].names.zh = [
  "温馨木屋",
  "暖和小屋",
  "旅人休息处",
  "炉边小屋",
  "山间小屋",
];
INDOOR_ROOM_TYPES[2].names.zh = [
  "工匠作坊",
  "手工室",
  "创作者空间",
  "修补实验室",
  "发明者小屋",
];
INDOOR_ROOM_TYPES[3].names.zh = [
  "客房",
  "温暖卧室",
  "梦者房间",
  "午睡房",
  "休息避风港",
];
INDOOR_ROOM_TYPES[4].names.zh = [
  "休息室",
  "公共房间",
  "聚会大厅",
  "社交角落",
  "茶室",
];

SIGN_MESSAGES.zh = [
  "欢迎你，冒险者！在游戏准备好之前先探索一下吧。",
  "提示：和主游戏里的角色对话，可以练习词汇！",
  "有趣事实：学习语言就像给大脑升级。",
  "高手提示：完成任务可以获得 XP 并解锁新课程！",
  "桥连接两个世界，语言也是这样。",
  "试试走进门里，发现新的房间！",
  "你学会的每个词，都是大冒险的一步。",
  "探索越多，发现越多！",
  "小秘密：有些路通向隐藏宝藏...",
  "你知道吗？这张地图每次加载都会变化！",
  "语言会打开通往新世界的大门。真的！",
  "继续探索，总有新东西等着你。",
];

CHEST_MESSAGES.zh = [
  "你找到了隐藏宝藏！原来是知识！",
  "里面有张纸写着：“练习真的有用。”",
  "你发现了发光符文，上面写着“XP +100”（开玩笑的）。",
  "里面有一张小地图，标着你将访问的所有世界！",
  "一枚金币！等等...其实是词汇代币。",
  "你找到了一卷古老语法卷轴！",
  "箱子里装着...动力！+10 意志力。",
  "里面有张纸条：“你做得很棒！”",
];

LAMP_MESSAGES.zh = [
  "灯柔和地亮着。这里很温暖。",
  "柔光照亮了古老文字...但看不清。",
  "灯光像小火花一样跳动。",
  "你感到一阵温暖和鼓励。",
];

PLANT_MESSAGES.zh = [
  "一株快乐的小植物。它似乎很喜欢这里。",
  "你走过时，叶子轻轻摆动。",
  "这株植物已经在这里很久很久了。",
  "一朵小花正在开放。真漂亮！",
];

TABLE_MESSAGES.zh = [
  "一张结实的木桌。有人留下了动词变位笔记。",
  "桌面上留下了多年学习时光的痕迹。",
  "书本和纸张散落在桌面上。",
  "桌上还有一个没完成的谜题。",
];

// ─── Procedural map generation ──────────────────────────────────────────────
const MAP_W = 18;
const MAP_H = 12;
const INDOOR_W = 18;
const INDOOR_H_MIN = 8;
const INDOOR_H_MAX = 10;

function generateOutdoor(rng) {
  const map = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(GRASS));

  // Border of trees
  for (let x = 0; x < MAP_W; x++) { map[0][x] = TREE; map[MAP_H - 1][x] = TREE; }
  for (let y = 0; y < MAP_H; y++) { map[y][0] = TREE; map[y][MAP_W - 1] = TREE; }

  // Main path - vertical
  const pathX = 4 + Math.floor(rng() * (MAP_W - 8));
  for (let y = 1; y < MAP_H - 1; y++) map[y][pathX] = PATH;

  // Horizontal path
  const pathY = 3 + Math.floor(rng() * (MAP_H - 6));
  for (let x = 1; x < MAP_W - 1; x++) map[pathY][x] = PATH;

  // Second horizontal path
  const pathY2 = pathY + 2 + Math.floor(rng() * 3);
  if (pathY2 < MAP_H - 1) {
    for (let x = 1; x < MAP_W - 1; x++) map[pathY2][x] = PATH;
  }

  // Pond (random position, not on paths)
  const pondW = 2 + Math.floor(rng() * 3);
  const pondH = 2;
  const pondX = 2 + Math.floor(rng() * (MAP_W - pondW - 4));
  const pondY = 2 + Math.floor(rng() * (MAP_H - pondH - 4));
  for (let py = pondY; py < pondY + pondH; py++) {
    for (let px = pondX; px < pondX + pondW; px++) {
      if (map[py][px] === GRASS) map[py][px] = WATER;
    }
  }

  // Bridges over water on path intersections
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if (map[y][x] === WATER) {
        // If path is adjacent, place bridge
        if ((x > 0 && map[y][x - 1] === PATH) || (x < MAP_W - 1 && map[y][x + 1] === PATH) ||
            (y > 0 && map[y - 1][x] === PATH) || (y < MAP_H - 1 && map[y + 1][x] === PATH)) {
          map[y][x] = BRIDGE;
        }
      }
    }
  }

  // Scatter decorations on grass tiles
  const grassTiles = [];
  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      if (map[y][x] === GRASS) grassTiles.push([x, y]);
    }
  }
  const shuffled = shuffle(rng, grassTiles);
  let idx = 0;

  // Extra trees (3-6)
  const numTrees = 3 + Math.floor(rng() * 4);
  for (let i = 0; i < numTrees && idx < shuffled.length; i++, idx++) {
    map[shuffled[idx][1]][shuffled[idx][0]] = TREE;
  }

  // Rocks (2-4)
  const numRocks = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < numRocks && idx < shuffled.length; i++, idx++) {
    map[shuffled[idx][1]][shuffled[idx][0]] = ROCK;
  }

  // Flowers (3-6)
  const numFlowers = 3 + Math.floor(rng() * 4);
  for (let i = 0; i < numFlowers && idx < shuffled.length; i++, idx++) {
    map[shuffled[idx][1]][shuffled[idx][0]] = FLOWER;
  }

  // Lamps (1-3)
  const numLamps = 1 + Math.floor(rng() * 3);
  for (let i = 0; i < numLamps && idx < shuffled.length; i++, idx++) {
    map[shuffled[idx][1]][shuffled[idx][0]] = LAMP;
  }

  // Signs (2-3)
  const numSigns = 2 + Math.floor(rng() * 2);
  for (let i = 0; i < numSigns && idx < shuffled.length; i++, idx++) {
    map[shuffled[idx][1]][shuffled[idx][0]] = SIGN;
  }

  // Chests (1-2)
  const numChests = 1 + Math.floor(rng() * 2);
  for (let i = 0; i < numChests && idx < shuffled.length; i++, idx++) {
    map[shuffled[idx][1]][shuffled[idx][0]] = CHEST;
  }

  // Place 2 doors on grass tiles adjacent to paths
  const doorCandidates = shuffled.slice(idx).filter(([x, y]) => {
    if (map[y][x] !== GRASS) return false;
    // Must be adjacent to a path
    return (
      (x > 0 && map[y][x - 1] === PATH) || (x < MAP_W - 1 && map[y][x + 1] === PATH) ||
      (y > 0 && map[y - 1][x] === PATH) || (y < MAP_H - 1 && map[y + 1][x] === PATH)
    );
  });

  const doorPositions = doorCandidates.slice(0, 2);
  for (const [dx, dy] of doorPositions) {
    map[dy][dx] = DOOR;
  }

  // Find a walkable start position near center
  let startX = Math.floor(MAP_W / 2);
  let startY = Math.floor(MAP_H / 2);
  // If center isn't walkable, search nearby
  for (let r = 0; r < 5; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const sx = startX + dx;
        const sy = startY + dy;
        if (sx > 0 && sx < MAP_W - 1 && sy > 0 && sy < MAP_H - 1) {
          const tile = map[sy][sx];
          if (!SOLID_TILES.has(tile) && !INTERACT_TILES.has(tile) && tile !== WATER && tile !== DOOR) {
            startX = sx;
            startY = sy;
            r = 99; dy = 99; break;
          }
        }
      }
    }
  }

  return { map, startX, startY, doorPositions };
}

function generateIndoor(rng, roomType) {
  const h = INDOOR_H_MIN + Math.floor(rng() * (INDOOR_H_MAX - INDOOR_H_MIN + 1));
  const w = INDOOR_W;
  const map = Array.from({ length: h }, () => Array(w).fill(FLOOR));

  // Walls
  for (let x = 0; x < w; x++) { map[0][x] = WALL_TOP; map[h - 1][x] = WALL_TOP; }
  for (let y = 0; y < h; y++) { map[y][0] = WALL_TOP; map[y][w - 1] = WALL_TOP; }

  // Wall furniture along top wall
  const topSlots = [];
  for (let x = 1; x < w - 1; x++) topSlots.push(x);
  const shuffledTop = shuffle(rng, topSlots);
  // Windows live on the two-tile back wall now (loaderWorldArt), so only
  // standing furniture goes against it.
  const wallItems = shuffle(
    rng,
    roomType.wallFurniture.filter((tile) => tile !== WINDOW_TILE),
  );

  // Place wall furniture in row 1
  let wallIdx = 0;
  const numWallFurn = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < numWallFurn && wallIdx < shuffledTop.length; i++, wallIdx++) {
    if (map[1][shuffledTop[wallIdx]] === FLOOR) {
      map[1][shuffledTop[wallIdx]] = pick(rng, wallItems);
    }
  }

  // Rugs (random position)
  if (roomType.hasRug && rng() > 0.3) {
    const rugX = 3 + Math.floor(rng() * (w - 8));
    const rugY = 3 + Math.floor(rng() * (h - 6));
    const rugW = 2 + Math.floor(rng() * 3);
    const rugH = 2 + Math.floor(rng() * 2);
    for (let ry = rugY; ry < Math.min(rugY + rugH, h - 2); ry++) {
      for (let rx = rugX; rx < Math.min(rugX + rugW, w - 2); rx++) {
        if (map[ry][rx] === FLOOR) map[ry][rx] = RUG;
      }
    }
  }

  // Center furniture
  const interiorTiles = [];
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      if (map[y][x] === FLOOR || map[y][x] === RUG) interiorTiles.push([x, y]);
    }
  }
  const shuffledInterior = shuffle(rng, interiorTiles);
  const centerItems = shuffle(rng, roomType.centerFurniture);
  let iIdx = 0;

  // Tables (1-2)
  const numTables = 1 + Math.floor(rng() * 2);
  for (let i = 0; i < numTables && iIdx < shuffledInterior.length; i++, iIdx++) {
    const [x, y] = shuffledInterior[iIdx];
    if (map[y][x] === FLOOR || map[y][x] === RUG) {
      map[y][x] = pick(rng, centerItems);
    }
  }

  // Plants (1-2)
  const numPlants = 1 + Math.floor(rng() * 2);
  for (let i = 0; i < numPlants && iIdx < shuffledInterior.length; i++, iIdx++) {
    map[shuffledInterior[iIdx][1]][shuffledInterior[iIdx][0]] = PLANT_POT;
  }

  // Sign and chest
  if (iIdx < shuffledInterior.length) {
    map[shuffledInterior[iIdx][1]][shuffledInterior[iIdx][0]] = SIGN;
    iIdx++;
  }
  if (iIdx < shuffledInterior.length) {
    map[shuffledInterior[iIdx][1]][shuffledInterior[iIdx][0]] = CHEST;
    iIdx++;
  }

  // Lamp
  if (rng() > 0.4 && iIdx < shuffledInterior.length) {
    map[shuffledInterior[iIdx][1]][shuffledInterior[iIdx][0]] = LAMP;
    iIdx++;
  }

  // Door at bottom center
  const doorX = Math.floor(w / 2);
  const doorY = h - 2;
  map[doorY][doorX] = DOOR;
  // Make sure tiles around door are walkable
  if (doorY - 1 > 0 && SOLID_TILES.has(map[doorY - 1][doorX])) map[doorY - 1][doorX] = FLOOR;

  // Start position near door
  const startX = doorX;
  const startY = doorY - 1;

  return { map, startX, startY, doorX, doorY };
}

function generateWorld(seed) {
  const rng = createRng(seed);

  // The same palettes the RPG game's world blueprints use.
  const outdoorTheme = pick(rng, LOADER_OUTDOOR_THEMES);

  // Generate outdoor
  const outdoor = generateOutdoor(rng);
  const outdoorName = {
    en: pick(rng, OUTDOOR_NAMES.en),
    es: pick(rng, OUTDOOR_NAMES.es),
    pt: pick(rng, OUTDOOR_NAMES.pt),
    it: pick(rng, OUTDOOR_NAMES.it),
    fr: pick(rng, OUTDOOR_NAMES.fr),
    de: pick(rng, OUTDOOR_NAMES.de),
    ja: pick(rng, OUTDOOR_NAMES.ja),
    hi: pick(rng, OUTDOOR_NAMES.hi),
    ar: pick(rng, OUTDOOR_NAMES.ar),
    zh: pick(rng, OUTDOOR_NAMES.zh),
  };

  // Pick 2 random room types for the indoor rooms
  const roomTypePool = shuffle(rng, INDOOR_ROOM_TYPES);
  const roomType1 = roomTypePool[0];
  const roomType2 = roomTypePool[1];

  const indoor1 = generateIndoor(rng, roomType1);
  const indoor1Name = {
    en: pick(rng, roomType1.names.en),
    es: pick(rng, roomType1.names.es),
    pt: pick(rng, roomType1.names.pt),
    it: pick(rng, roomType1.names.it),
    fr: pick(rng, roomType1.names.fr),
    de: pick(rng, roomType1.names.de),
    ja: pick(rng, roomType1.names.ja),
    hi: pick(rng, roomType1.names.hi),
    ar: pick(rng, roomType1.names.ar),
    zh: pick(rng, roomType1.names.zh),
  };

  const indoor2 = generateIndoor(rng, roomType2);
  const indoor2Name = {
    en: pick(rng, roomType2.names.en),
    es: pick(rng, roomType2.names.es),
    pt: pick(rng, roomType2.names.pt),
    it: pick(rng, roomType2.names.it),
    fr: pick(rng, roomType2.names.fr),
    de: pick(rng, roomType2.names.de),
    ja: pick(rng, roomType2.names.ja),
    hi: pick(rng, roomType2.names.hi),
    ar: pick(rng, roomType2.names.ar),
    zh: pick(rng, roomType2.names.zh),
  };

  // Build rooms object
  const rooms = {
    outdoor: {
      name: outdoorName,
      theme: outdoorTheme,
      map: outdoor.map,
      startX: outdoor.startX,
      startY: outdoor.startY,
      doors: [],
    },
    room1: {
      name: indoor1Name,
      theme: LOADER_INDOOR_THEMES[roomType1.type] || LOADER_INDOOR_THEMES.lounge,
      map: indoor1.map,
      startX: indoor1.startX,
      startY: indoor1.startY,
      doors: [
        { x: indoor1.doorX, y: indoor1.doorY, target: "outdoor", tx: 0, ty: 0 },
      ],
    },
    room2: {
      name: indoor2Name,
      theme: LOADER_INDOOR_THEMES[roomType2.type] || LOADER_INDOOR_THEMES.lounge,
      map: indoor2.map,
      startX: indoor2.startX,
      startY: indoor2.startY,
      doors: [
        { x: indoor2.doorX, y: indoor2.doorY, target: "outdoor", tx: 0, ty: 0 },
      ],
    },
  };

  // Wire outdoor doors to indoor rooms
  if (outdoor.doorPositions.length >= 1) {
    const [dx1, dy1] = outdoor.doorPositions[0];
    rooms.outdoor.doors.push({ x: dx1, y: dy1, target: "room1", tx: indoor1.startX, ty: indoor1.startY });
    rooms.room1.doors[0].tx = dx1;
    rooms.room1.doors[0].ty = Math.max(1, dy1 - 1);
  }
  if (outdoor.doorPositions.length >= 2) {
    const [dx2, dy2] = outdoor.doorPositions[1];
    rooms.outdoor.doors.push({ x: dx2, y: dy2, target: "room2", tx: indoor2.startX, ty: indoor2.startY });
    rooms.room2.doors[0].tx = dx2;
    rooms.room2.doors[0].ty = Math.max(1, dy2 - 1);
  }

  // Pick shuffled messages for this session
  const messages = {};
  for (const [tile, msgs] of Object.entries(ALL_MESSAGES)) {
    messages[tile] = SUPPORT_LANGUAGE_CODES.reduce((acc, lang) => {
      acc[lang] = shuffle(rng, msgs[lang] || msgs.en);
      return acc;
    }, {});
  }

  return { rooms, messages, seed };
}

// ─── World art (shared with the RPG game) ────────────────────────────────────
// Tile codes → semantic kinds for loaderWorldArt, which bakes each room with
// the game's own painters. Collision still uses the codes above.
const KIND_BY_TILE = {
  [GRASS]: "grass",
  [PATH]: "path",
  [WATER]: "water",
  [TREE]: "tree",
  [FLOWER]: "flower",
  [SIGN]: "sign",
  [CHEST]: "chest",
  [ROCK]: "rock",
  [BRIDGE]: "bridge",
  [LAMP]: "lamp",
  [FLOOR]: "floor",
  [WALL_TOP]: "wall",
  [BOOKSHELF]: "bookshelf",
  [TABLE]: "table",
  [RUG]: "rug",
  [FIREPLACE]: "fireplace",
  [SOFA]: "sofa",
  [BED]: "bed",
  [WINDOW_TILE]: "plant",
  [DESK]: "desk",
  [PLANT_POT]: "plant",
};

// Rooms are painted the first time they are entered, behind the door's fade,
// so the loader itself appears without waiting for rooms nobody visits.
function bakeWorldArt(world) {
  const art = {};
  Object.entries(world.rooms).forEach(([key, room], index) => {
    const indoor = key !== "outdoor";
    const kinds = room.map.map((row) =>
      row.map((tile) =>
        tile === DOOR ? (indoor ? "exit" : "door") : KIND_BY_TILE[tile] || (indoor ? "floor" : "grass"),
      ),
    );
    let baked = null;
    Object.defineProperty(art, key, {
      get() {
        baked ??= bakeLoaderRoom({
          kinds,
          indoor,
          theme: room.theme,
          seed: (world.seed + index * 7919) % 2147483647,
        });
        return baked;
      },
    });
  });
  return art;
}

function drawPropSprite(ctx, prop) {
  const { visual, tx, ty, canvas } = prop;
  ctx.drawImage(
    canvas,
    (tx + 0.5 - visual.width / 2) * T,
    (ty + 1 - visual.yOffset - visual.height / 2) * T,
    visual.width * T,
    visual.height * T,
  );
}

// The drawing helpers below take a steady `beat`: sixty per second on every
// screen, however fast it refreshes.
function drawWaterShimmer(ctx, cells, beat) {
  ctx.lineCap = "round";
  ctx.lineWidth = 2;
  cells.forEach(({ x, y }) => {
    [
      [14, 9, 0],
      [32, 7, 2.6],
    ].forEach(([rowY, reach, offset]) => {
      const phase = beat * 0.02 + x * 1.7 + y * 2.3 + offset;
      const cx = x * T + T / 2 + Math.sin(phase) * 9;
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.28 + Math.sin(phase * 1.6) * 0.18})`;
      ctx.beginPath();
      ctx.moveTo(cx - reach, y * T + rowY);
      ctx.quadraticCurveTo(cx - reach / 2, y * T + rowY - 3, cx, y * T + rowY);
      ctx.quadraticCurveTo(cx + reach / 2, y * T + rowY + 3, cx + reach, y * T + rowY);
      ctx.stroke();
    });
  });
}

// A warm glow that breathes over the fire painted into the fireplace.
function drawFireGlow(ctx, fireplaces, beat) {
  fireplaces.forEach(({ x, y }) => {
    const flicker = 1 + Math.sin(beat * 0.17) * 0.06 + Math.sin(beat * 0.41) * 0.04;
    const cx = (x + 0.5) * T;
    const cy = (y + 0.72) * T;
    [
      [20, 0.12],
      [11, 0.2],
    ].forEach(([radius, alpha]) => {
      ctx.fillStyle = `rgba(255, 196, 84, ${alpha})`;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * flicker, 0, Math.PI * 2);
      ctx.fill();
    });
  });
}

function drawExitGlow(ctx, exits, beat) {
  exits.forEach(({ x, y }) => {
    const cx = x * T + T / 2;
    const by = y * T + T;
    ctx.fillStyle = `rgba(120, 210, 255, ${0.28 + Math.sin(beat * 0.06) * 0.14})`;
    ctx.beginPath();
    ctx.ellipse(cx, by - 6, 17, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Arrow pointing down: the way out.
    const top = by - 36 + Math.sin(beat * 0.08) * 3;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(cx, top);
    ctx.lineTo(cx, top + 17);
    ctx.moveTo(cx - 7, top + 10);
    ctx.lineTo(cx, top + 17);
    ctx.lineTo(cx + 7, top + 10);
    ctx.lineWidth = 9;
    ctx.strokeStyle = "rgba(51, 32, 60, 0.75)";
    ctx.stroke();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = "#fffaf0";
    ctx.stroke();
  });
}

// The companion is painted straight onto the scene, feet on its tile, with
// the same moves as in the game.
function drawLoaderPet(ctx, petType, tileX, tileY, dir, pose) {
  ctx.save();
  ctx.translate(tileX * T + T / 2, (tileY + 1) * T);
  ctx.scale(T / 16, T / 16);
  ctx.translate(-LESSON_PET_CELL.width / 2, -LESSON_PET_CELL.footY - 2);
  drawLessonPet(ctx, petType, dir, pose);
  ctx.restore();
}

function drawInteractHint(ctx, tileX, tileY, beat) {
  const size = (12 / 16) * T;
  ctx.drawImage(
    getLoaderIndicatorCanvas(),
    tileX * T + T / 2 - size / 2,
    tileY * T - size * 0.95 + Math.sin(beat * 0.08) * 3,
    size,
    size,
  );
}

function drawTransition(ctx, w, h, progress) {
  ctx.fillStyle = "#000";
  ctx.globalAlpha = progress < 0.5 ? progress * 2 : 2 - progress * 2;
  ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
}

// ─── Main component ─────────────────────────────────────────────────────────
export default function LoadingMiniGame({ supportLang = "en" }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const { playSound, warmupAudio } = useSoundSettings();
  const themeMode = useThemeStore((s) => s.themeMode);
  const isLightTheme = themeMode === "light";
  const dailyGoalPetType = useUserStore((s) => s.user?.dailyGoalPetType);
  const resolvedPetType = normalizePetType(dailyGoalPetType);
  const petTypeRef = useRef(resolvedPetType);
  useEffect(() => {
    petTypeRef.current = resolvedPetType;
  }, [resolvedPetType]);
  const loaderPanelBg = isLightTheme
    ? "rgba(255, 250, 241, 0.98)"
    : "rgba(250, 244, 232, 0.96)";
  const loaderPanelBorder = isLightTheme ? "rgba(224, 180, 116, 0.9)" : "orange.200";
  const loaderTextColor = isLightTheme ? "#5b4430" : "gray.800";
  const loaderShadow = isLightTheme
    ? "0 12px 24px rgba(84, 62, 36, 0.16)"
    : "0 18px 38px rgba(0,0,0,0.52)";

  // Generate world once on mount with random seed
  const world = useMemo(() => generateWorld(Date.now()), []);
  // Bake every room once with the RPG game's painters (floor, walls, props).
  const worldArt = useMemo(() => bakeWorldArt(world), [world]);

  const stateRef = useRef({
    px: world.rooms.outdoor.startX,
    py: world.rooms.outdoor.startY,
    dir: "down",
    lastMove: 0,
    keysDown: new Set(),
    touchStart: null,
    currentRoom: "outdoor",
    msgIdx: {},
    transitioning: false,
    transitionProgress: 0,
    transitionTarget: null,
  });

  const [message, setMessage] = useState(null);
  const [roomName, setRoomName] = useState(null);
  const [, setObjectsFound] = useState(new Set());
  const messageTimeoutRef = useRef(null);
  const roomNameTimeoutRef = useRef(null);

  const playGameSound = useCallback(
    (name) => { void (async () => { await warmupAudio(); await playSound(name); })(); },
    [playSound, warmupAudio],
  );

  useEffect(() => {
    const unlockAudio = () => {
      // Run Tone.start() during the gesture so iOS/mobile treat audio as user initiated.
      Tone.start();
      void warmupAudio();
    };

    window.addEventListener("touchstart", unlockAudio, {
      passive: true,
      once: true,
    });
    window.addEventListener("pointerdown", unlockAudio, {
      passive: true,
      once: true,
    });

    return () => {
      window.removeEventListener("touchstart", unlockAudio);
      window.removeEventListener("pointerdown", unlockAudio);
    };
  }, [warmupAudio]);

  const showMessage = useCallback((text) => {
    setMessage(text);
    if (messageTimeoutRef.current) clearTimeout(messageTimeoutRef.current);
    messageTimeoutRef.current = setTimeout(() => setMessage(null), 4000);
  }, []);

  const showRoomName = useCallback((name) => {
    setRoomName(name);
    if (roomNameTimeoutRef.current) clearTimeout(roomNameTimeoutRef.current);
    roomNameTimeoutRef.current = setTimeout(() => setRoomName(null), 2000);
  }, []);

  const handleInteract = useCallback(
    (tileX, tileY) => {
      const s = stateRef.current;
      const room = world.rooms[s.currentRoom];
      const tile = room.map[tileY]?.[tileX];
      if (!tile || !world.messages[tile]) return;

      const lang = normalizeSupportLanguage(supportLang, DEFAULT_SUPPORT_LANGUAGE);
      const msgs = world.messages[tile][lang] || world.messages[tile].en || [];
      const key = `${s.currentRoom}:${tileX},${tileY}`;
      const idxKey = `${tile}`;
      if (!s.msgIdx[idxKey]) s.msgIdx[idxKey] = 0;
      showMessage(msgs[s.msgIdx[idxKey] % msgs.length]);
      s.msgIdx[idxKey]++;
      setObjectsFound((prev) => new Set(prev).add(key));
      playGameSound("rpgDialogueOpen");
    },
    [supportLang, showMessage, playGameSound, world],
  );

  const tryInteract = useCallback(() => {
    const s = stateRef.current;
    if (s.transitioning) return;
    const dx = { left: -1, right: 1, up: 0, down: 0 }[s.dir];
    const dy = { left: 0, right: 0, up: -1, down: 1 }[s.dir];
    const tx = s.px + dx; const ty = s.py + dy;
    const room = world.rooms[s.currentRoom];
    if (tx >= 0 && tx < room.map[0].length && ty >= 0 && ty < room.map.length && INTERACT_TILES.has(room.map[ty][tx])) {
      handleInteract(tx, ty);
    }
  }, [handleInteract, world]);

  const enterDoor = useCallback(
    (door) => {
      const s = stateRef.current;
      if (s.transitioning) return;
      s.transitioning = true; s.transitionProgress = 0; s.transitionTarget = door;
      playGameSound("rpgDialogueSelect");
    },
    [playGameSound],
  );

  const tryMove = useCallback(
    (dir) => {
      const now = Date.now(); const s = stateRef.current;
      s.dir = dir;
      if (s.transitioning) return false;
      if (now - s.lastMove < MOVE_COOLDOWN) return false;
      const room = world.rooms[s.currentRoom];
      const mapW = room.map[0].length; const mapH = room.map.length;
      const dx = { left: -1, right: 1, up: 0, down: 0 }[dir];
      const dy = { left: 0, right: 0, up: -1, down: 1 }[dir];
      const nx = s.px + dx; const ny = s.py + dy;
      if (nx < 0 || nx >= mapW || ny < 0 || ny >= mapH) return false;
      const targetTile = room.map[ny][nx];
      if (targetTile === DOOR) {
        const door = room.doors.find((d) => d.x === nx && d.y === ny);
        if (door) {
          enterDoor(door);
          s.lastMove = now;
          return true;
        }
      }
      if (SOLID_TILES.has(targetTile) || INTERACT_TILES.has(targetTile)) {
        return false;
      }
      s.px = nx; s.py = ny; s.lastMove = now;
      playGameSound("rpgStep");
      return true;
    },
    [enterDoor, playGameSound, world],
  );

  const faceTowardTile = useCallback((tileX, tileY) => {
    const s = stateRef.current;
    const diffX = tileX - s.px;
    const diffY = tileY - s.py;
    if (Math.abs(diffX) > Math.abs(diffY)) {
      s.dir = diffX > 0 ? "right" : "left";
    } else if (diffY !== 0) {
      s.dir = diffY > 0 ? "down" : "up";
    }
  }, []);

  const moveOneStepToward = useCallback((tileX, tileY) => {
    const s = stateRef.current;
    const diffX = tileX - s.px;
    const diffY = tileY - s.py;
    if (diffX === 0 && diffY === 0) return false;

    const primaryDir =
      Math.abs(diffX) >= Math.abs(diffY)
        ? diffX > 0
          ? "right"
          : "left"
        : diffY > 0
          ? "down"
          : "up";
    const secondaryDir =
      Math.abs(diffX) >= Math.abs(diffY)
        ? diffY === 0
          ? null
          : diffY > 0
            ? "down"
            : "up"
        : diffX === 0
          ? null
          : diffX > 0
            ? "right"
            : "left";

    if (tryMove(primaryDir)) return true;
    if (secondaryDir) return tryMove(secondaryDir);
    return false;
  }, [tryMove]);

  const resolveTileAtClientPoint = useCallback((clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const s = stateRef.current;
    const room = world.rooms[s.currentRoom];
    const rect = canvas.getBoundingClientRect();
    const pixelX = (clientX - rect.left) * (canvas.width / rect.width);
    const pixelY = (clientY - rect.top) * (canvas.height / rect.height);
    const worldX = (pixelX - (s.camX || 0)) / (s.scaleVal || 1);
    const worldY = (pixelY - (s.camY || 0)) / (s.scaleVal || 1);
    const topRows = worldArt[s.currentRoom]?.topRows || 0;
    const tileX = Math.floor(worldX / T);
    const tileY = Math.floor(worldY / T) - topRows;
    const mapW = room.map[0].length;
    const mapH = room.map.length;

    if (tileX < 0 || tileX >= mapW || tileY < 0 || tileY >= mapH) return null;
    return { tileX, tileY, room };
  }, [world, worldArt]);

  const handleTileSelection = useCallback((tileX, tileY, room) => {
    const s = stateRef.current;
    if (s.transitioning) return;

    const targetRoom = room || world.rooms[s.currentRoom];
    const tile = targetRoom.map[tileY]?.[tileX];
    if (tile == null) return;

    const distance = Math.abs(tileX - s.px) + Math.abs(tileY - s.py);
    faceTowardTile(tileX, tileY);

    if (INTERACT_TILES.has(tile)) {
      if (distance === 1) {
        handleInteract(tileX, tileY);
      } else {
        moveOneStepToward(tileX, tileY);
      }
      return;
    }

    if (tile === DOOR) {
      const door = targetRoom.doors.find((entry) => entry.x === tileX && entry.y === tileY);
      if (!door) return;
      if (distance === 1) {
        enterDoor(door);
      } else {
        moveOneStepToward(tileX, tileY);
      }
      return;
    }

    moveOneStepToward(tileX, tileY);
  }, [enterDoor, faceTowardTile, handleInteract, moveOneStepToward, world]);

  const handleCanvasClick = useCallback(
    (e) => {
      const target = resolveTileAtClientPoint(e.clientX, e.clientY);
      if (!target) return;
      handleTileSelection(target.tileX, target.tileY, target.room);
    },
    [handleTileSelection, resolveTileAtClientPoint],
  );

  // Keyboard
  useEffect(() => {
    const onKeyDown = (e) => {
      const key = e.key.toLowerCase();
      stateRef.current.keysDown.add(key);
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(key)) e.preventDefault();
      if (key === "e" || key === "enter" || key === " ") { e.preventDefault(); tryInteract(); }
    };
    const onKeyUp = (e) => { stateRef.current.keysDown.delete(e.key.toLowerCase()); };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => { window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); };
  }, [tryInteract]);

  // Touch
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onTouchStart = (e) => { e.preventDefault(); stateRef.current.touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
    const onTouchEnd = (e) => {
      e.preventDefault();
      if (!stateRef.current.touchStart) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - stateRef.current.touchStart.x;
      const dy = t.clientY - stateRef.current.touchStart.y;
      stateRef.current.touchStart = null;
      if (Math.sqrt(dx * dx + dy * dy) < 15) {
        const target = resolveTileAtClientPoint(t.clientX, t.clientY);
        if (target) {
          handleTileSelection(target.tileX, target.tileY, target.room);
        }
        return;
      }
      if (Math.abs(dx) > Math.abs(dy)) tryMove(dx > 0 ? "right" : "left");
      else tryMove(dy > 0 ? "down" : "up");
    };
    canvas.addEventListener("touchstart", onTouchStart, { passive: false });
    canvas.addEventListener("touchend", onTouchEnd, { passive: false });
    return () => { canvas.removeEventListener("touchstart", onTouchStart); canvas.removeEventListener("touchend", onTouchEnd); };
  }, [handleTileSelection, resolveTileAtClientPoint, tryMove]);

  // Game loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";

    let animId;
    let lastTime = 0;
    // Where the companion is drawn, gliding after its logical tile.
    const walker = { room: "", x: 0, y: 0, step: 0, moving: 0 };
    const loop = (time) => {
      const s = stateRef.current;
      const delta = Math.min(100, Math.max(0, time - (lastTime || time)));
      lastTime = time;
      const beat = time * 0.06;

      const container = containerRef.current;
      if (!container) { animId = requestAnimationFrame(loop); return; }
      const cRect = container.getBoundingClientRect();
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const cw = Math.round(cRect.width * ratio); const ch = Math.round(cRect.height * ratio);
      if (cw === 0 || ch === 0) { animId = requestAnimationFrame(loop); return; }
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw; canvas.height = ch; ctx.imageSmoothingQuality = "high";
      }

      if (s.transitioning) {
        s.transitionProgress += 0.04;
        if (s.transitionProgress >= 0.5 && s.transitionTarget) {
          const door = s.transitionTarget;
          s.currentRoom = door.target; s.px = door.tx; s.py = door.ty;
          s.transitionTarget = null;
          const lang = normalizeSupportLanguage(
            supportLang,
            DEFAULT_SUPPORT_LANGUAGE,
          );
          const roomName =
            world.rooms[s.currentRoom].name[lang] ||
            world.rooms[s.currentRoom].name.en;
          showRoomName(roomName);
        }
        if (s.transitionProgress >= 1) { s.transitioning = false; s.transitionProgress = 0; }
      }

      const keys = s.keysDown;
      if (keys.has("arrowup") || keys.has("w")) tryMove("up");
      else if (keys.has("arrowdown") || keys.has("s")) tryMove("down");
      else if (keys.has("arrowleft") || keys.has("a")) tryMove("left");
      else if (keys.has("arrowright") || keys.has("d")) tryMove("right");

      const room = world.rooms[s.currentRoom];
      const art = worldArt[s.currentRoom];
      const mapW = room.map[0].length; const mapH = room.map.length;
      const topRows = art.topRows;
      const mapPixelW = mapW * T; const mapPixelH = (mapH + topRows) * T;

      if (walker.room !== s.currentRoom) {
        walker.room = s.currentRoom; walker.x = s.px; walker.y = s.py;
      }
      const gapX = s.px - walker.x; const gapY = s.py - walker.y;
      const gap = Math.hypot(gapX, gapY);
      const glide = Math.min(gap, (delta / GLIDE_MS) * Math.max(1, gap));
      if (gap > 0) {
        walker.x += (gapX / gap) * glide; walker.y += (gapY / gap) * glide;
      }
      walker.step += glide * Math.PI;
      walker.moving = glide > 0
        ? Math.min(1, walker.moving + delta / 110)
        : Math.max(0, walker.moving - delta / 110);

      // A tile is a whole number of screen pixels, so the floor stays sharp.
      const tilePixels = Math.ceil(Math.max(cw / mapW, ch / (mapH + topRows)));
      const scaleVal = tilePixels / T;
      const playerCenterX = (walker.x + 0.5) * T * scaleVal;
      const playerCenterY = (walker.y + topRows + 0.5) * T * scaleVal;
      const scaledMapW = mapPixelW * scaleVal; const scaledMapH = mapPixelH * scaleVal;
      const camX = Math.round(Math.min(0, Math.max(cw - scaledMapW, cw / 2 - playerCenterX)));
      const camY = Math.round(Math.min(0, Math.max(ch - scaledMapH, ch / 2 - playerCenterY)));
      s.camX = camX; s.camY = camY; s.scaleVal = scaleVal;

      ctx.clearRect(0, 0, cw, ch);
      ctx.fillStyle = "#1a1a2e"; ctx.fillRect(0, 0, cw, ch);

      ctx.save(); ctx.translate(camX, camY); ctx.scale(scaleVal, scaleVal);
      ctx.drawImage(art.floor, 0, 0, mapPixelW, mapPixelH);
      ctx.translate(0, topRows * T);
      drawWaterShimmer(ctx, art.water, beat);
      drawExitGlow(ctx, art.exits, beat);

      // Props and the companion share one depth order (by map row).
      const drawables = art.props.map((prop) => ({
        row: prop.ty,
        draw: () => drawPropSprite(ctx, prop),
      }));
      const pt = petTypeRef.current;
      drawables.push({
        row: walker.y + 0.5,
        draw: () => drawLoaderPet(ctx, pt, walker.x, walker.y, s.dir, {
          clock: time / PET_CLOCK_MS,
          step: walker.step,
          moving: walker.moving,
        }),
      });
      drawables.sort((a, b) => a.row - b.row).forEach((d) => d.draw());
      drawFireGlow(ctx, art.fireplaces, beat);

      const fdx = { left: -1, right: 1, up: 0, down: 0 }[s.dir];
      const fdy = { left: 0, right: 0, up: -1, down: 1 }[s.dir];
      const fx = s.px + fdx; const fy = s.py + fdy;
      if (fx >= 0 && fx < mapW && fy >= 0 && fy < mapH && INTERACT_TILES.has(room.map[fy][fx])) {
        drawInteractHint(ctx, fx, fy, beat);
      }
      ctx.restore();

      if (s.transitioning) drawTransition(ctx, cw, ch, s.transitionProgress);
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [tryMove, supportLang, showRoomName, world, worldArt]);

  useEffect(() => {
    return () => {
      if (messageTimeoutRef.current) clearTimeout(messageTimeoutRef.current);
      if (roomNameTimeoutRef.current) clearTimeout(roomNameTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const lang = normalizeSupportLanguage(supportLang, DEFAULT_SUPPORT_LANGUAGE);
    showRoomName(world.rooms.outdoor.name[lang] || world.rooms.outdoor.name.en);
  }, [supportLang, showRoomName, world]);

  return (
    <Box
      ref={containerRef}
      position="relative"
      w="100%"
      h="100%"
      bg={isLightTheme ? "var(--app-bg)" : "#1a1a2e"}
      overflow="hidden"
    >
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
        tabIndex={0}
      />

      {roomName && (
        <Box
          position="absolute" top="50%" left="50%" transform="translate(-50%, -50%)"
          bg={loaderPanelBg}
          border="2px solid"
          borderColor={loaderPanelBorder}
          borderRadius="xl" px={5} py={2} pointerEvents="none"
          boxShadow={loaderShadow}
          sx={{
            animation: "roomFadeIn 0.4s ease-out",
            "@keyframes roomFadeIn": {
              "0%": { opacity: 0, transform: "translate(-50%, -50%) scale(0.95)" },
              "100%": { opacity: 1, transform: "translate(-50%, -50%) scale(1)" },
            },
          }}
        >
          <Text
            fontSize="md"
            fontWeight="bold"
            color={loaderTextColor}
            fontFamily="monospace"
            whiteSpace="nowrap"
            textShadow={isLightTheme ? "0 1px 0 rgba(255,255,255,0.45)" : "none"}
          >
            {roomName}
          </Text>
        </Box>
      )}

      {message && (
        <Box
          position="absolute" bottom="12px" left="12px" right="12px"
          bg={loaderPanelBg}
          border="2px solid"
          borderColor={loaderPanelBorder}
          borderRadius="xl" px={4} py={3} pointerEvents="none"
          boxShadow={loaderShadow}
          sx={{
            animation: "msgSlideUp 0.3s ease-out",
            "@keyframes msgSlideUp": {
              "0%": { opacity: 0, transform: "translateY(8px)" },
              "100%": { opacity: 1, transform: "translateY(0)" },
            },
          }}
        >
          <Text
            fontSize="sm"
            color={loaderTextColor}
            fontFamily="monospace"
            textShadow={isLightTheme ? "0 1px 0 rgba(255,255,255,0.42)" : "none"}
          >
            {message}
          </Text>
        </Box>
      )}
    </Box>
  );
}

