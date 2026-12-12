// The quest helper's words. {name} is who to see, {place} the realm.
const guideCopy = {
  en: {
    translateNote: "Translate the note for Xochitl",
    followHummingbird: "Follow the hummingbird",
    talkTo: "Talk to {name}", findBone: "Find a bone by the kitchen", bringBone: "Bring the bone to Xolotl",
    gatherCorn: "Gather corn in the milpa", bringCorn: "Bring the corn to Weyitatah", where: "in {place}",
    left: "To the left", right: "To the right", here: "Right here",
  },
  es: {
    translateNote: "Tradúcele la nota a Xochitl",
    followHummingbird: "Sigue al colibrí",
    talkTo: "Habla con {name}", findBone: "Busca un hueso junto a la cocina", bringBone: "Llévale el hueso a Xolotl",
    gatherCorn: "Junta maíz en la milpa", bringCorn: "Llévale el maíz a Weyitatah", where: "en {place}",
    left: "A la izquierda", right: "A la derecha", here: "Aquí mismo",
  },
  pt: {
    translateNote: "Traduza o bilhete para Xochitl",
    followHummingbird: "Siga o beija-flor",
    talkTo: "Fale com {name}", findBone: "Encontre um osso perto da cozinha", bringBone: "Leve o osso para Xolotl",
    gatherCorn: "Colha milho na milpa", bringCorn: "Leve o milho para Weyitatah", where: "em {place}",
    left: "À esquerda", right: "À direita", here: "Bem aqui",
  },
  it: {
    translateNote: "Traduci il biglietto per Xochitl",
    followHummingbird: "Segui il colibrì",
    talkTo: "Parla con {name}", findBone: "Trova un osso vicino alla cucina", bringBone: "Porta l’osso a Xolotl",
    gatherCorn: "Raccogli il mais nella milpa", bringCorn: "Porta il mais a Weyitatah", where: "a {place}",
    left: "A sinistra", right: "A destra", here: "Proprio qui",
  },
  fr: {
    translateNote: "Traduis le mot pour Xochitl",
    followHummingbird: "Suis le colibri",
    talkTo: "Parle à {name}", findBone: "Trouve un os près de la cuisine", bringBone: "Apporte l’os à Xolotl",
    gatherCorn: "Ramasse du maïs dans la milpa", bringCorn: "Apporte le maïs à Weyitatah", where: "à {place}",
    left: "À gauche", right: "À droite", here: "Juste ici",
  },
  de: {
    translateNote: "Übersetz Xochitl die Nachricht",
    followHummingbird: "Folge dem Kolibri",
    talkTo: "Sprich mit {name}", findBone: "Finde einen Knochen bei der Küche", bringBone: "Bring Xolotl den Knochen",
    gatherCorn: "Sammle Mais in der Milpa", bringCorn: "Bring Weyitatah den Mais", where: "in {place}",
    left: "Nach links", right: "Nach rechts", here: "Genau hier",
  },
  ja: {
    translateNote: "Xochitl のために手紙を訳そう",
    followHummingbird: "ハチドリについて行こう",
    talkTo: "{name} に話しかけよう", findBone: "台所のそばで骨を見つけよう", bringBone: "骨を Xolotl に届けよう",
    gatherCorn: "ミルパでトウモロコシを集めよう", bringCorn: "トウモロコシを Weyitatah に届けよう", where: "{place}で",
    left: "左へ", right: "右へ", here: "ここ",
  },
  hi: {
    translateNote: "Xochitl के लिए चिट्ठी का अनुवाद करें",
    followHummingbird: "हमिंगबर्ड के पीछे चलें",
    talkTo: "{name} से बात करें", findBone: "रसोई के पास एक हड्डी ढूँढें", bringBone: "हड्डी Xolotl तक ले जाएँ",
    gatherCorn: "मिल्पा में मक्का इकट्ठा करें", bringCorn: "मक्का Weyitatah तक ले जाएँ", where: "{place} में",
    left: "बाईं ओर", right: "दाईं ओर", here: "यहीं",
  },
  ar: {
    translateNote: "ترجِم الرسالة لـ ‎Xochitl‎",
    followHummingbird: "امشي ورا الطائر الطنّان",
    talkTo: "اتكلّم مع ‎{name}‎", findBone: "دوّر على عضمة جنب المطبخ", bringBone: "ودّي العضمة لـ ‎Xolotl‎",
    gatherCorn: "لِمّ دُرة في الميلبا", bringCorn: "ودّي الدُرة لـ ‎Weyitatah‎", where: "في ‎{place}‎",
    left: "على الشمال", right: "على اليمين", here: "هنا بالظبط",
  },
  zh: {
    translateNote: "为 Xochitl 翻译字条",
    followHummingbird: "跟着蜂鸟走",
    talkTo: "和 {name} 说话", findBone: "在厨房旁找一根骨头", bringBone: "把骨头带给 Xolotl",
    gatherCorn: "在米尔帕田里收集玉米", bringCorn: "把玉米带给 Weyitatah", where: "在 {place}",
    left: "向左", right: "向右", here: "就在这里",
  },
};

export function getVillageGuideCopy(language) {
  return guideCopy[language] || guideCopy.en;
}
