// The quest helper's words. {name} is who to see, {place} the realm.
const guideCopy = {
  en: {
    translateNote: "Translate the note for Xochitl",
    followHummingbird: "Follow the hummingbird",
    talkTo: "Talk to {name}", findBone: "Find a bone by the kitchen", bringBone: "Bring the bone to Xolotl",
    gatherCorn: "Gather corn in the milpa", bringCorn: "Bring the corn to Weyitatah", where: "in {place}",
    // The first walk: moving, Xochitl, then the portal.
    move: "Drag left or right anywhere to move", moveKeys: "Use ← → to move", walkTo: "Walk to {name}",
    tapHer: "Tap to talk to her", walkPortal: "Walk to the portal", tapPortal: "Tap the portal",
    left: "To the left", right: "To the right", here: "Right here",
  },
  es: {
    translateNote: "Tradúcele la nota a Xochitl",
    followHummingbird: "Sigue al colibrí",
    talkTo: "Habla con {name}", findBone: "Busca un hueso junto a la cocina", bringBone: "Llévale el hueso a Xolotl",
    gatherCorn: "Junta maíz en la milpa", bringCorn: "Llévale el maíz a Weyitatah", where: "en {place}",
    // The first walk: moving, Xochitl, then the portal.
    move: "Arrastra a la izquierda o derecha en cualquier lugar para moverte", moveKeys: "Usa ← → para moverte", walkTo: "Camina hasta {name}",
    tapHer: "Tócala para hablar con ella", walkPortal: "Camina hasta el portal", tapPortal: "Toca el portal",
    left: "A la izquierda", right: "A la derecha", here: "Aquí mismo",
  },
  pt: {
    translateNote: "Traduza o bilhete para Xochitl",
    followHummingbird: "Siga o beija-flor",
    talkTo: "Fale com {name}", findBone: "Encontre um osso perto da cozinha", bringBone: "Leve o osso para Xolotl",
    gatherCorn: "Colha milho na milpa", bringCorn: "Leve o milho para Weyitatah", where: "em {place}",
    // The first walk: moving, Xochitl, then the portal.
    move: "Arraste para a esquerda ou direita em qualquer lugar para andar", moveKeys: "Use ← → para andar", walkTo: "Ande até {name}",
    tapHer: "Toque nela para conversar", walkPortal: "Ande até o portal", tapPortal: "Toque no portal",
    left: "À esquerda", right: "À direita", here: "Bem aqui",
  },
  it: {
    translateNote: "Traduci il biglietto per Xochitl",
    followHummingbird: "Segui il colibrì",
    talkTo: "Parla con {name}", findBone: "Trova un osso vicino alla cucina", bringBone: "Porta l’osso a Xolotl",
    gatherCorn: "Raccogli il mais nella milpa", bringCorn: "Porta il mais a Weyitatah", where: "a {place}",
    // The first walk: moving, Xochitl, then the portal.
    move: "Trascina a sinistra o a destra ovunque per muoverti", moveKeys: "Usa ← → per muoverti", walkTo: "Cammina fino a {name}",
    tapHer: "Toccala per parlarle", walkPortal: "Cammina fino al portale", tapPortal: "Tocca il portale",
    left: "A sinistra", right: "A destra", here: "Proprio qui",
  },
  fr: {
    translateNote: "Traduis le mot pour Xochitl",
    followHummingbird: "Suis le colibri",
    talkTo: "Parle à {name}", findBone: "Trouve un os près de la cuisine", bringBone: "Apporte l’os à Xolotl",
    gatherCorn: "Ramasse du maïs dans la milpa", bringCorn: "Apporte le maïs à Weyitatah", where: "à {place}",
    // The first walk: moving, Xochitl, then the portal.
    move: "Glisse à gauche ou à droite n’importe où pour te déplacer", moveKeys: "Utilise ← → pour te déplacer", walkTo: "Marche jusqu’à {name}",
    tapHer: "Touche-la pour lui parler", walkPortal: "Marche jusqu’au portail", tapPortal: "Touche le portail",
    left: "À gauche", right: "À droite", here: "Juste ici",
  },
  de: {
    translateNote: "Übersetz Xochitl die Nachricht",
    followHummingbird: "Folge dem Kolibri",
    talkTo: "Sprich mit {name}", findBone: "Finde einen Knochen bei der Küche", bringBone: "Bring Xolotl den Knochen",
    gatherCorn: "Sammle Mais in der Milpa", bringCorn: "Bring Weyitatah den Mais", where: "in {place}",
    // The first walk: moving, Xochitl, then the portal.
    move: "Ziehe irgendwo nach links oder rechts zum Laufen", moveKeys: "Mit ← → laufen", walkTo: "Geh zu {name}",
    tapHer: "Tippe sie an, um mit ihr zu reden", walkPortal: "Geh zum Portal", tapPortal: "Tippe auf das Portal",
    left: "Nach links", right: "Nach rechts", here: "Genau hier",
  },
  ja: {
    translateNote: "Xochitl のために手紙を訳そう",
    followHummingbird: "ハチドリについて行こう",
    talkTo: "{name} に話しかけよう", findBone: "台所のそばで骨を見つけよう", bringBone: "骨を Xolotl に届けよう",
    gatherCorn: "ミルパでトウモロコシを集めよう", bringCorn: "トウモロコシを Weyitatah に届けよう", where: "{place}で",
    // The first walk: moving, Xochitl, then the portal.
    move: "どこでも左右にドラッグして移動しよう", moveKeys: "← → キーで移動しよう", walkTo: "{name} のところまで歩こう",
    tapHer: "タップして話しかけよう", walkPortal: "ポータルまで歩こう", tapPortal: "ポータルをタップしよう",
    left: "左へ", right: "右へ", here: "ここ",
  },
  hi: {
    translateNote: "Xochitl के लिए चिट्ठी का अनुवाद करें",
    followHummingbird: "हमिंगबर्ड के पीछे चलें",
    talkTo: "{name} से बात करें", findBone: "रसोई के पास एक हड्डी ढूँढें", bringBone: "हड्डी Xolotl तक ले जाएँ",
    gatherCorn: "मिल्पा में मक्का इकट्ठा करें", bringCorn: "मक्का Weyitatah तक ले जाएँ", where: "{place} में",
    // The first walk: moving, Xochitl, then the portal.
    move: "चलने के लिए कहीं भी बाएँ या दाएँ खींचें", moveKeys: "चलने के लिए ← → दबाएँ", walkTo: "{name} तक चलें",
    tapHer: "उनसे बात करने के लिए टैप करें", walkPortal: "पोर्टल तक चलें", tapPortal: "पोर्टल पर टैप करें",
    left: "बाईं ओर", right: "दाईं ओर", here: "यहीं",
  },
  ar: {
    translateNote: "ترجِم الرسالة لـ ‎Xochitl‎",
    followHummingbird: "امشي ورا الطائر الطنّان",
    talkTo: "اتكلّم مع ‎{name}‎", findBone: "دوّر على عضمة جنب المطبخ", bringBone: "ودّي العضمة لـ ‎Xolotl‎",
    gatherCorn: "لِمّ دُرة في الميلبا", bringCorn: "ودّي الدُرة لـ ‎Weyitatah‎", where: "في ‎{place}‎",
    // The first walk: moving, Xochitl, then the portal.
    move: "اسحب يمين أو شمال في أي مكان عشان تتحرّك", moveKeys: "استخدم ← → عشان تتحرّك", walkTo: "امشي لحد ‎{name}‎",
    tapHer: "دوس عشان تكلّمها", walkPortal: "امشي لحد البوابة", tapPortal: "دوس على البوابة",
    left: "على الشمال", right: "على اليمين", here: "هنا بالظبط",
  },
  zh: {
    translateNote: "为 Xochitl 翻译字条",
    followHummingbird: "跟着蜂鸟走",
    talkTo: "和 {name} 说话", findBone: "在厨房旁找一根骨头", bringBone: "把骨头带给 Xolotl",
    gatherCorn: "在米尔帕田里收集玉米", bringCorn: "把玉米带给 Weyitatah", where: "在 {place}",
    // The first walk: moving, Xochitl, then the portal.
    move: "在任意位置左右拖动来移动", moveKeys: "用 ← → 键移动", walkTo: "走到 {name} 身边",
    tapHer: "点一下和她说话", walkPortal: "走到传送门", tapPortal: "点一下传送门",
    left: "向左", right: "向右", here: "就在这里",
  },
};

export function getVillageGuideCopy(language) {
  return guideCopy[language] || guideCopy.en;
}
