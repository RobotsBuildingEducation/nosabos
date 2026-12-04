import {
  hindiFlashcardRating, hindiPanelReference, hindiPickerIntent, hindiSpokenOrdinal, hindiVoiceReply,
  isHindiCommandNegated, isHindiSupportLanguage, mightBeHindiAppRequest, readHindiVoiceCommand,
} from "./voiceHindiCommands.js";

export function normalizeVoiceText(value = "") {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u064b-\u0652]/g, "")
    .normalize("NFC")
    .replace(/[०-९٠-٩۰-۹]/g, (digit) => String("०१२३४५६७८९٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹".indexOf(digit) % 10))
    .toLowerCase()
    .replace(/[’‘“”]/g, " ")
    .replace(/[¿¡?!.,;:"'()[\]{}—–।॥-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const BASE_ORDINALS = [
  "first|one|1st|primero|primera|uno|una",
  "second|two|2nd|segundo|segunda|dos",
  "third|three|3rd|tercero|tercera|tres",
  "fourth|four|4th|cuarto|cuarta|cuatro",
  "fifth|five|5th|quinto|quinta|cinco",
  "sixth|six|6th|sexto|sexta|seis",
  "seventh|seven|7th|septimo|septima|siete",
  "eighth|eight|8th|octavo|octava|ocho",
  "ninth|nine|9th|noveno|novena|nueve",
  "tenth|ten|10th|decimo|decima|diez",
];

const profiles = {
  pt: {
    open: /^(?:abra|abre|abrir|mostre me|mostre|ver|va para|ir para|leve me para) /,
    start: /^(?:inicie|iniciar|comece|comecar|comecar a) /,
    negation: /\b(?:nao|nunca)\b/,
    clue: /\b(?:pausa|pausar|pare|encerrar|licao|licoes|chamada|aula|cartoes|tutor|conversa|voz|configuracoes|temporizador|abrir|abra|mostre|iniciar|continuar|retomar|microfone)\b/,
    targets: {
      home: "início|página inicial|foco de hoje", lessons: "lições|aulas", tutor_lessons: "lições do tutor|aulas do tutor",
      mainLessons: "lições principais|aulas principais|árvore de lições", tutor: "tutor", conversations: "conversas|modo conversa",
      flashcards: "cartões|flashcards", phonics: "fonética", vocabulary: "vocabulário", grammar: "gramática", reading: "leitura",
      stories: "histórias", chat: "chat da lição|chat", game: "jogo", settings: "configurações|ajustes",
      appSettings: "configurações do aplicativo|configurações gerais", conversation_settings: "configurações da conversa",
      notes: "notas", help: "ajuda", menu: "menu", session_timer: "temporizador|cronômetro",
      proficiency: "teste de proficiência", citizenship: "cidadania|guia de cidadania",
      goals: "metas|metas de aprendizagem", repairs: "revisão de erros|reparações",
    },
    yes: "sim|sim por favor", no: "não|cancelar", ready: "pronto|pronta|vamos|próximo|próxima pergunta|continuar|pode continuar",
    ordinal: [
      "primeiro|primeira|um|uma", "segundo|segunda|dois|duas", "terceiro|terceira|três",
      "quarto|quarta|quatro", "quinto|quinta|cinco", "sexto|sexta|seis",
      "sétimo|sétima|sete", "oitavo|oitava|oito", "nono|nona|nove", "décimo|décima|dez",
    ],
  },
  it: {
    open: /^(?:apri|aprire|mostrami|fammi vedere|vedi|vai a|vai al|vai alla|portami a|portami al) /,
    start: /^(?:avvia|inizia|comincia) /,
    negation: /\b(?:non|mai)\b/,
    clue: /\b(?:pausa|ferma|chiudi|lezioni|lezione|chiamata|tutor|conversazioni|voce|impostazioni|timer|apri|mostrami|riprendi|microfono|muta)\b/,
    targets: {
      home: "home|schermata iniziale|obiettivo di oggi", lessons: "lezioni|le lezioni", tutor_lessons: "lezioni del tutor|le lezioni del tutor",
      mainLessons: "lezioni principali|le lezioni principali", tutor: "tutor|il tutor", conversations: "conversazioni|le conversazioni",
      flashcards: "schede|le schede|flashcard", phonics: "fonetica|la fonetica", vocabulary: "vocabolario|il vocabolario", grammar: "grammatica|la grammatica",
      reading: "lettura|la lettura", stories: "storie|le storie", chat: "chat della lezione|la chat della lezione", game: "gioco|il gioco",
      settings: "impostazioni|le impostazioni", appSettings: "impostazioni generali|impostazioni dell'app", conversation_settings: "impostazioni della conversazione",
      notes: "note|le note", help: "aiuto", menu: "menu|il menu", session_timer: "timer|il timer",
      proficiency: "test di livello|test di competenza", citizenship: "guida alla cittadinanza|cittadinanza",
      goals: "obiettivi|gli obiettivi", repairs: "ripasso degli errori|correzioni",
    },
    yes: "sì|certo", no: "no|annulla", ready: "pronto|pronta|andiamo|avanti|va bene|prossima domanda|continua",
    ordinal: [
      "primo|prima|uno", "secondo|seconda|due", "terzo|terza|tre",
      "quarto|quarta|quattro", "quinto|quinta|cinque", "sesto|sesta|sei",
      "settimo|settima|sette", "ottavo|ottava|otto", "nono|nona|nove", "decimo|decima|dieci",
    ],
  },
  fr: {
    open: /^(?:ouvre|ouvrir|montre(?: moi)?|affiche|va (?:au|a|aux)|emmene moi (?:au|a|aux)) /,
    start: /^(?:commence|commencer|lance|lancer) /,
    negation: /\b(?:ne|jamais|n)\b.*\b(?:pas|jamais)\b/,
    clue: /\b(?:pause|arrete|raccroche|lecons?|cours|appel|tuteur|conversation|vocale?|parametres|minuteur|ouvre|montre|reprends|micro|muet)\b/,
    targets: {
      home: "accueil|l'accueil|objectif du jour", lessons: "leçons|les leçons|cours", tutor_lessons: "leçons du tuteur|les leçons du tuteur",
      mainLessons: "leçons principales|les leçons principales", tutor: "tuteur|le tuteur", conversations: "conversations|les conversations",
      flashcards: "cartes|les cartes|fiches|flashcards", phonics: "phonétique|la phonétique", vocabulary: "vocabulaire|le vocabulaire", grammar: "grammaire|la grammaire",
      reading: "lecture|la lecture", stories: "histoires|les histoires", chat: "chat de la leçon|discussion de la leçon", game: "jeu|le jeu",
      settings: "paramètres|les paramètres", appSettings: "paramètres de l'application|paramètres généraux", conversation_settings: "paramètres de conversation",
      notes: "notes|les notes", help: "aide|l'aide", menu: "menu|le menu", session_timer: "minuteur|le minuteur",
      proficiency: "test de niveau|le test de niveau", citizenship: "guide de citoyenneté|citoyenneté",
      goals: "objectifs|les objectifs", repairs: "révision des erreurs|corrections",
    },
    yes: "oui|oui s'il te plaît|oui s'il vous plaît", no: "non|annule", ready: "prêt|prête|allons-y|suivant|on continue|continue|prochaine question|d’accord",
    ordinal: [
      "premier|première|un|une", "deuxième|second|seconde|deux", "troisième|trois",
      "quatrième|quatre", "cinquième|cinq", "sixième|six",
      "septième|sept", "huitième|huit", "neuvième|neuf", "dixième|dix",
    ],
  },
  de: {
    open: /^(?:offne|zeige(?: mir)?|zeig(?: mir)?|geh (?:zu|zum|zur)|wechsle (?:zu|zum|zur)) /,
    openEnd: / (?:offnen|anzeigen|zeigen)$/,
    start: /^(?:starte|beginne) /,
    negation: /\b(?:nicht|niemals|kein(?:e|en)?)\b/,
    clue: /\b(?:pause|pausiere|beende|anruf|gesprach|lektionen?|tutor|karten|einstellungen|stimme|timer|offne|zeige|fortsetzen|mikrofon|stumm)\b/,
    targets: {
      home: "startseite|die startseite|heutiger fokus", lessons: "lektionen|die lektionen", tutor_lessons: "tutor-lektionen|lektionen des tutors",
      mainLessons: "hauptlektionen|die hauptlektionen", tutor: "tutor|den tutor", conversations: "gespräche|die gespräche|konversation",
      flashcards: "lernkarten|die lernkarten|karten", phonics: "phonetik|die phonetik", vocabulary: "wortschatz|den wortschatz", grammar: "grammatik|die grammatik",
      reading: "lesen|leseübung", stories: "geschichten|die geschichten", chat: "lektionschat|den lektionschat", game: "spiel|das spiel",
      settings: "einstellungen|die einstellungen", appSettings: "app-einstellungen|allgemeine einstellungen", conversation_settings: "gesprächseinstellungen",
      notes: "notizen|die notizen", help: "hilfe|die hilfe", menu: "menü|das menü", session_timer: "timer|den timer",
      proficiency: "einstufungstest|den einstufungstest", citizenship: "einbürgerung|einbürgerungsleitfaden",
      goals: "lernziele|die lernziele", repairs: "fehlertraining|das fehlertraining",
    },
    yes: "ja|ja bitte", no: "nein|abbrechen", ready: "bereit|weiter|los geht's|nächste|nächste frage|in ordnung",
    ordinal: [
      "erste|erster|erstes|eins", "zweite|zweiter|zweites|zwei", "dritte|dritter|drittes|drei",
      "vierte|vierter|viertes|vier", "fünfte|fünfter|fünftes|fünf", "sechste|sechster|sechstes|sechs",
      "siebte|siebter|siebtes|sieben", "achte|achter|achtes|acht", "neunte|neunter|neuntes|neun",
      "zehnte|zehnter|zehntes|zehn",
    ],
  },
  ja: {
    open: /^(?:開く|表示する)/,
    openEnd: /(?:を|に|へ)?(?:開いてください|開いて|開く|見せてください|見せて|表示して|移動して|切り替えて|行って)$/,
    startEnd: /(?:を)?(?:始めてください|始めて|開始して)$/,
    negation: /(?:ないで|やめておいて|しない|まだいい)/,
    clue: /(?:一時停止|止め|通話|レッスン|チューター|会話|音声|カード|設定|タイマー|開いて|見せて|中断|再開|マイク|ミュート)/,
    targets: {
      home: "ホーム|今日のフォーカス", lessons: "レッスン|レッスン一覧", tutor_lessons: "チューターのレッスン|チューターレッスン",
      mainLessons: "メインのレッスン|メインレッスン", tutor: "チューター|先生", conversations: "会話|会話モード",
      flashcards: "カード|フラッシュカード", phonics: "フォニックス", vocabulary: "語彙|単語", grammar: "文法", reading: "読解|リーディング",
      stories: "物語|ストーリー", chat: "レッスンチャット|チャット", game: "ゲーム", settings: "設定", appSettings: "アプリ設定|アプリの設定",
      conversation_settings: "会話設定|会話の設定", notes: "ノート", help: "ヘルプ", menu: "メニュー", session_timer: "タイマー",
      proficiency: "レベルテスト", citizenship: "市民権ガイド",
      goals: "学習目標", repairs: "間違いの復習",
    },
    yes: "はい|はいお願いします", no: "いいえ|キャンセル", ready: "準備できた|次へ|次|次の問題|進めて|続けて",
    ordinal: [
      "一番|一つ目|一番目|最初", "二番|二つ目|二番目", "三番|三つ目|三番目",
      "四番|四つ目|四番目", "五番|五つ目|五番目", "六番|六つ目|六番目",
      "七番|七つ目|七番目", "八番|八つ目|八番目", "九番|九つ目|九番目", "十番|十個目|十番目",
    ],
  },
  ar: {
    open: /^(?:افتح|أفتح|أرني|ارني|اعرض|اذهب (?:إلى|الى)|انتقل (?:إلى|الى)) /,
    start: /^(?:ابدأ|ابدا|شغل) /,
    negation: /(?:^| )(?:لا|لم|لن|ليس)(?= |$)/,
    clue: /(?:أوقف|اوقف|توقف|مؤقت|درس|دروس|مكالمة|مدرس|محادثة|الصوت|الإعدادات|اعدادات|افتح|أرني|استأنف|ميكروفون|اكتم)/,
    targets: {
      home: "الرئيسية|الصفحة الرئيسية|تركيز اليوم", lessons: "الدروس|قائمة الدروس", tutor_lessons: "دروس المدرس|دروس المعلم",
      mainLessons: "الدروس الرئيسية|شجرة الدروس", tutor: "المدرس|المعلم", conversations: "المحادثات|المحادثة|وضع المحادثة",
      flashcards: "البطاقات|البطاقات التعليمية", phonics: "الصوتيات", vocabulary: "المفردات", grammar: "القواعد|النحو", reading: "القراءة",
      stories: "القصص", chat: "دردشة الدرس|الدردشة", game: "اللعبة|الألعاب", settings: "الإعدادات|الاعدادات",
      appSettings: "إعدادات التطبيق|الاعدادات العامة|الإعدادات العامة", conversation_settings: "إعدادات المحادثة|اعدادات المحادثة",
      notes: "الملاحظات", help: "المساعدة", menu: "القائمة", session_timer: "المؤقت", proficiency: "اختبار المستوى", citizenship: "دليل المواطنة",
      goals: "أهداف التعلم|الاهداف", repairs: "مراجعة الأخطاء|تصحيح الأخطاء",
    },
    yes: "نعم|أجل|اجل", no: "لا|إلغاء|الغاء", ready: "جاهز|جاهزة|التالي|هيا|السؤال التالي|تابع",
    ordinal: [
      "الأول|الاول|الأولى|واحد", "الثاني|الثانية|اثنان", "الثالث|الثالثة|ثلاثة",
      "الرابع|الرابعة|أربعة|اربعة", "الخامس|الخامسة|خمسة", "السادس|السادسة|ستة",
      "السابع|السابعة|سبعة", "الثامن|الثامنة|ثمانية", "التاسع|التاسعة|تسعة", "العاشر|العاشرة|عشرة",
    ],
  },
  zh: {
    open: /^(?:请)?(?:打开|显示|给我看|带我去|前往|进入|切换到|查看|去)/,
    start: /^(?:请)?(?:开始|启动)/,
    negation: /(?:不要|别|不想|不用|取消)/,
    clue: /(?:暂停|停一下|结束|挂断|课程|导师|对话|语音|卡片|设置|计时器|打开|继续|静音)/,
    targets: {
      home: "首页|主页|今日专注", lessons: "课程|课程列表", tutor_lessons: "导师课程|导师的课程",
      mainLessons: "主课程|主要课程|课程树", tutor: "导师|老师", conversations: "对话|会话|会话模式",
      flashcards: "卡片|闪卡", phonics: "自然拼读|拼读", vocabulary: "词汇|单词", grammar: "语法", reading: "阅读",
      stories: "故事", chat: "课程聊天|聊天", game: "游戏", settings: "设置", appSettings: "应用设置|通用设置",
      conversation_settings: "对话设置|会话设置", notes: "笔记", help: "帮助", menu: "菜单", session_timer: "计时器",
      proficiency: "水平测试|分级测试", citizenship: "公民入籍指南",
      goals: "学习目标", repairs: "错题复习|纠错",
    },
    yes: "是|是的|好|好的", no: "不|不是|取消", ready: "准备好了|继续|下一步|下一题|可以继续",
    ordinal: [
      "第一|第一个|一", "第二|第二个|二|两", "第三|第三个|三", "第四|第四个|四", "第五|第五个|五",
      "第六|第六个|六", "第七|第七个|七", "第八|第八个|八", "第九|第九个|九", "第十|第十个|十",
    ],
  },
};

// Exact forms for frequently used controls. Less common phrasing goes through
// the same support-language intent classifier as English and Spanish.
const actions = [
  [{ kind: "activity", action: "start" }, [
    "inicie a chamada|comece a chamada|inicie esta lição", "avvia la chiamata|inizia la chiamata|inizia questa lezione",
    "lance l'appel|démarre l'appel|commence cette leçon", "starte den anruf|beginne den anruf|starte diese lektion",
    "通話を始めて|通話を開始して|このレッスンを始めて", "ابدأ المكالمة|ابدأ هذا الدرس", "开始通话|开始这节课",
  ]],
  [{ kind: "pause" }, ["pausa|pausar", "pausa|metti in pausa", "pause|mets en pause", "pause|pausiere", "一時停止|止めて", "توقف|توقف قليلا", "暂停|停一下"]],
  [{ kind: "activity", action: "pause" }, ["pause a chamada", "metti in pausa la chiamata", "mets l'appel en pause", "pausiere den anruf", "通話を一時停止して", "أوقف المكالمة مؤقتا", "暂停通话"]],
  [{ kind: "activity", action: "resume" }, ["retome a chamada|retomar", "riprendi la chiamata|riprendi", "reprends l'appel|reprends", "setze den anruf fort", "通話を再開して", "استأنف المكالمة", "继续通话|恢复通话"]],
  [{ kind: "activity", action: "end" }, ["encerre a chamada|desligue", "termina la chiamata|riaggancia", "termine l'appel|raccroche", "beende den anruf|leg auf", "通話を終了して", "أنه المكالمة|أنهِ المكالمة", "结束通话|挂断"]],
  [{ kind: "activity", action: "mute" }, ["silencie o microfone|silenciar|mutar", "disattiva il microfono|muta|metti muto", "coupe le micro|muet|coupe le son", "schalte das mikrofon stumm|stumm|stummschalten", "マイクをミュートして|ミュート|ミュートして", "اكتم الميكروفون|اكتم الصوت|كتم الصوت", "关闭麦克风|静音"]],
  [{ kind: "activity", action: "unmute" }, ["ative o microfone|ativar microfone|dessilenciar", "riattiva il microfono|riattiva audio|togli muto", "réactive le micro|réactive le son", "aktiviere das mikrofon|ton an|stumm aus", "マイクのミュートを解除して|ミュート解除", "شغل الميكروفون|ألغ كتم الصوت", "打开麦克风|取消静音"]],
  [{ kind: "guide", action: "pause_voice" }, ["pause o modo de voz", "metti in pausa la modalità vocale", "mets le mode vocal en pause", "pausiere den sprachmodus", "音声モードを一時停止して", "أوقف الوضع الصوتي مؤقتا", "暂停语音模式"]],
  [{ kind: "guide", action: "stop_voice" }, ["encerre o modo de voz", "disattiva la modalità vocale", "arrête le mode vocal", "beende den sprachmodus", "音声モードを終了して", "أوقف الوضع الصوتي|أوقف وضع الصوت", "退出语音模式|关闭语音模式"]],
  [{ kind: "timer", action: "pause" }, ["pause o temporizador", "metti in pausa il timer", "mets le minuteur en pause", "pausiere den timer", "タイマーを一時停止して", "أوقف المؤقت مؤقتا", "暂停计时器"]],
  [{ kind: "timer", action: "resume" }, ["retome o temporizador", "riprendi il timer", "reprends le minuteur", "setze den timer fort", "タイマーを再開して", "استأنف المؤقت", "继续计时|恢复计时器"]],
  [{ kind: "navigate", destination: "back" }, ["voltar|volte", "torna indietro", "retour|reviens en arrière", "zurück|geh zurück", "戻って|戻る", "ارجع|رجوع", "返回|后退"]],
  [{ kind: "navigate", destination: "close_overlays" }, ["feche|feche isso", "chiudi|chiudilo", "ferme|ferme ça", "schließen|schließ das", "閉じて|閉じる", "أغلق|اغلق", "关闭|关掉"]],
  [{ kind: "navigate", destination: "next_lesson" }, ["próxima lição", "prossima lezione", "leçon suivante", "nächste lektion", "次のレッスン", "الدرس التالي", "下一课|下一个课程"]],
  [{ kind: "tool", name: "advance_to_next_course" }, ["próxima tarefa", "prossima attività", "tâche suivante", "nächste aufgabe", "次のタスク", "المهمة التالية", "下一个任务"]],
  [{ kind: "tool", name: "next_item" }, ["próxima pergunta|próxima parte", "prossima domanda|prossima parte", "question suivante|partie suivante", "nächste frage|nächster teil", "次の問題|次のパート", "السؤال التالي|الجزء التالي", "下一题|下一部分"]],
  [{ kind: "tool", name: "skip_item" }, ["pule|pule esta pergunta", "salta|salta la domanda", "passe|passe cette question", "überspringen|überspringe die frage", "スキップして|次の問題に飛ばして", "تخط|تخط هذا السؤال", "跳过|跳过这题"]],
  [{ kind: "tool", name: "request_hint" }, ["dica|me dê uma dica", "suggerimento|dammi un indizio", "indice|donne-moi un indice", "hinweis|gib mir einen tipp", "ヒント|ヒントをください", "تلميح|أعطني تلميحا", "提示|给我一个提示"]],
  [{ kind: "tool", name: "request_explanation" }, ["explique|por quê", "spiega|perché", "explique|pourquoi", "erkläre das|warum", "説明して|どうして", "اشرح|لماذا", "解释一下|为什么"]],
  [{ kind: "tool", name: "play_reference_audio" }, ["reproduza o áudio|toque o áudio de novo", "riproduci l'audio|riascolta", "joue l'audio|rejoue l'audio", "spiele das audio ab|wiederhole das audio", "音声を再生して|もう一度聞かせて", "شغل الصوت|أعد تشغيل الصوت", "播放音频|再播放一遍"]],
  [{ kind: "tool", name: "reveal_answer" }, ["mostre a resposta|vire o cartão", "mostra la risposta|gira la scheda", "montre la réponse|retourne la carte", "zeige die antwort|dreh die karte um", "答えを見せて|カードをめくって", "أظهر الإجابة|أظهر الترجمة", "显示答案|翻转卡片"]],
  [{ kind: "tool", name: "bookmark_current_item" }, ["salve isso|adicione aos favoritos", "salvalo|salva questo", "enregistre ça|enregistre ceci", "speichere das", "保存して", "احفظ هذا", "保存这个"]],
  [{ kind: "tool", name: "retry_item" }, ["tente novamente", "riprova", "réessaie", "versuch es nochmal", "もう一度試して|やり直す", "حاول مرة أخرى", "再试一次|重试"]],
  [{ kind: "repeat" }, ["repita|diga de novo", "ripeti|ripetilo", "répète|redis-le", "wiederhole das|sag das noch mal", "もう一度言って", "كرر|قلها مجددا", "再说一遍"]],
  [{ kind: "repeat", slower: true }, ["fale mais devagar", "parla più lentamente", "parle plus lentement", "sprich langsamer", "ゆっくり話して", "تكلم ببطء", "说慢一点"]],
];

const ratings = {
  again: ["de novo|outra vez|esqueci", "di nuovo|ancora|non ricordo", "encore|à nouveau|j'ai oublié", "nochmal|noch einmal|vergessen", "もう一度|もう一回|忘れた", "مرة أخرى|مجددا|نسيت", "再来一次|重来|忘了"],
  hard: ["difícil|foi difícil|muito difícil", "difficile|era difficile|molto difficile", "difficile|c'était difficile|très difficile", "schwer|das war schwer|schwierig", "難しい|難しかった", "صعب|كان صعبا", "困难|很难|有点难|太难了"],
  good: ["bom|boa|foi bom|tudo bem", "bene|buono|andava bene", "bien|c'était bien|bon", "gut|das war gut", "普通|よかった|大丈夫", "جيد|كان جيدا", "还可以|不错|挺好的"],
  easy: ["fácil|foi fácil|muito fácil", "facile|era facile|molto facile", "facile|c'était facile|très facile", "leicht|einfach|das war leicht|das war einfach", "簡単|簡単だった", "سهل|كان سهلا", "简单|很容易|太简单了"],
};

const codes = Object.keys(profiles);
const splitPhrases = (entry = "") => entry.split("|").map(normalizeVoiceText);
const exactActions = new Map(codes.map((code, index) => [
  code,
  new Map(actions.flatMap(([action, variants]) => splitPhrases(variants[index]).map((phrase) => [phrase, action]))),
]));
const targetsByLocale = new Map(Object.entries(profiles).map(([code, profile]) => [
  code,
  new Map(Object.entries(profile.targets).flatMap(([key, entry]) => splitPhrases(entry).map((phrase) => [phrase, key]))),
]));
const base = (locale = "") => String(locale || "").toLowerCase().split(/[-_]/)[0];
export function hasLocalizedVoiceCommands(locale) {
  return isHindiSupportLanguage(locale) || Boolean(profiles[base(locale)]);
}


function targetFor(text, locale) {
  const targets = targetsByLocale.get(locale);
  return targets.get(text) || targets.get(text.replace(/^(?:o|a|os|as|les|le|la|il|lo|die|das|den) /, ""));
}

function navigationObject(text, profile) {
  return text.replace(profile.open, "").replace(profile.openEnd || /$^/, "").trim();
}

function levelReference(text) {
  const level = text
    .replace(/(?:^| )(?:niveau|livello|nivel|stufe|level|स्तर|लेवल|المستوى)(?= |$)/g, " ")
    .replace(/レベル|级/g, "")
    .trim();
  return /^(?:pre\s*a\s*1|[abc]\s*[12])$/.test(level) ? level : "";
}

function commandBody(text, locale) {
  if (locale === "zh" || locale === "ja") return text.replace(/[\s。！？、，]+/g, "");
  return text
    .replace(/[،؛؟]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(?:por favor|per favore|bitte|s il te plait|s il vous plait|من فضلك|لو سمحت) | (?:por favor|per favore|bitte|s il te plait|s il vous plait|من فضلك|لو سمحت)$/g, "")
    .trim();
}

export function readLocalizedVoiceCommand(transcript, supportLang) {
  const text = normalizeVoiceText(transcript);
  if (isHindiSupportLanguage(supportLang)) {
    return /\p{Script=Devanagari}/u.test(text) || mightBeHindiAppRequest(text) ? readHindiVoiceCommand(text) : null;
  }
  const locale = base(supportLang);
  if (locale === "en" || locale === "es") {
    if (/^(?:please )?pause (?:the |my )?(?:(?:focus|session) )?timer(?: please)?$|^(?:por favor )?pausa(?:r)? (?:el |mi )?temporizador(?: por favor)?$/.test(text)) {
      return { kind: "timer", action: "pause" };
    }
    if (/^(?:please )?resume (?:the |my )?(?:(?:focus|session) )?timer(?: please)?$|^(?:por favor )?reanuda(?:r)? (?:el |mi )?temporizador(?: por favor)?$/.test(text)) {
      return { kind: "timer", action: "resume" };
    }
  }
  const profile = profiles[locale];
  if (!profile || !text) return null;
  const body = commandBody(text, locale);
  const exact = exactActions.get(locale).get(body);
  if (exact) return exact;
  if (profile.negation.test(body)) return null;
  const start = body.replace(profile.start || /$^/, "").replace(profile.startEnd || /$^/, "").trim();
  if (start !== body) {
    const target = targetFor(start, locale);
    if (target === "conversations") return { kind: "activity", action: "start", newConversation: true };
    if (target === "home") return { kind: "navigate", destination: "start_daily_focus" };
    if (target === "repairs") return { kind: "navigate", destination: "start_repair" };
    if (target === "goals") return { kind: "navigate", destination: "start_goal" };
  }
  const object = navigationObject(body, profile);
  if (object === body) return null;
  const level = levelReference(object);
  if (level) return { kind: "browse_level", level };
  const target = targetFor(object, locale);
  const destination = { mainLessons: "lessons", appSettings: "settings" }[target] || target;
  return destination ? { kind: "navigate", destination } : null;
}

export function localizedPanelReference(text, supportLang) {
  if (isHindiSupportLanguage(supportLang)) {
    return /\p{Script=Devanagari}/u.test(text) || mightBeHindiAppRequest(text) ? hindiPanelReference(text) : "";
  }
  const locale = base(supportLang);
  const profile = profiles[locale];
  if (!profile) return "";
  const target = targetFor(navigationObject(commandBody(text, locale), profile), locale);
  return ({
    lessons: "ambiguous_lessons", settings: "ambiguous_settings", mainLessons: "lessons",
    appSettings: "settings", tutor_lessons: "tutor_lessons", conversation_settings: "conversation_settings",
  })[target] || "";
}

export function localizedVoiceReply(text, supportLang) {
  if (isHindiSupportLanguage(supportLang)) {
    return hindiVoiceReply(text) || (hindiVoiceReply(withoutAffirmation(text, "hi")) === "ready" ? "ready" : "");
  }
  const locale = base(supportLang);
  const profile = profiles[locale];
  if (!profile) return "";
  const body = commandBody(text, locale);
  const direct = ["yes", "no", "ready"].find((reply) => splitPhrases(profile[reply]).includes(body));
  if (direct) return direct;
  return splitPhrases(profile.ready).includes(withoutAffirmation(body, locale)) ? "ready" : "";
}

function withoutAffirmation(text, locale) {
  if (locale === "hi") return text.replace(/^(?:हाँ|हां|haan|han)(?: जी| ji)? /, "");
  const separateWords = locale !== "ja" && locale !== "zh";
  const prefix = splitPhrases(profiles[locale].yes).sort((a, b) => b.length - a.length)
    .find((phrase) => text.startsWith(separateWords ? `${phrase} ` : phrase));
  return prefix ? text.slice(prefix.length).trim() : text;
}

export function localizedVoiceOrdinal(text, supportLang) {
  const norm = normalizeVoiceText(text);
  if (!norm) return 0;
  const locale = base(supportLang);
  if (locale === "hi" || /\p{Script=Devanagari}/u.test(norm)) return hindiSpokenOrdinal(norm);
  if (/^\d+$/.test(norm)) return Number(norm);
  const profile = profiles[locale];
  if (!profile) {
    const bare = norm
      .replace(/^(?:the|a|la|el|los|las) /, "")
      .replace(/^(?:option|opcion|choice|number|numero|lesson|leccion) | (?:option|opcion|choice|one|lesson|leccion)$/g, "")
      .trim();
    if (/^\d+$/.test(bare)) return Number(bare);
    return BASE_ORDINALS.findIndex((entry) => splitPhrases(entry).includes(bare)) + 1;
  }
  const reference = commandBody(norm, locale).replace(/^(?:le|la|el|il|lo|der|die|das|o|a) /, "")
    .replace(/^(?:option|opcao|opzione|opcion|choix|nummer|الخيار) | (?:option|opcao|opzione|opcion|choix|lektion)$/g, "")
    .trim();
  const digit = reference.match(/^(?:第)?(\d+)(?:番(?:目)?|个|項)?$/);
  return digit ? Number(digit[1]) : profile.ordinal.findIndex((entry) => splitPhrases(entry).includes(reference)) + 1;
}

export function isLocalizedCommandNegated(text, supportLang) {
  if (isHindiSupportLanguage(supportLang)) return isHindiCommandNegated(text);
  return profiles[base(supportLang)]?.negation.test(text) || false;
}

export function mightBeLocalizedAppRequest(text, supportLang) {
  if (isHindiSupportLanguage(supportLang)) return mightBeHindiAppRequest(text);
  return profiles[base(supportLang)]?.clue.test(text) || false;
}

export function localizedPickerIntent(text, supportLang) {
  if (isHindiSupportLanguage(supportLang)) return hindiPickerIntent(text);
  const locale = base(supportLang);
  const profile = profiles[locale];
  if (!profile || profile.negation.test(text)) return null;
  const body = commandBody(text, locale);
  const exact = exactActions.get(locale).get(body);
  if (exact?.kind === "navigate" && ["back", "close_overlays"].includes(exact.destination)) return { action: "close" };
  const object = body.replace(profile.start || /$^/, "").replace(profile.startEnd || /$^/, "").trim();
  if (object !== body) {
    const selected = /^(?:esta|essa|questa|cela|cette lecon|das|diese lektion|これ|このレッスン|هذا|هذا الدرس|这节课|这个)$/.test(object);
    return { action: "start", object: selected ? "" : object };
  }
  const reference = navigationObject(body, profile);
  return { action: "preview", object: reference, directed: reference !== body };
}

export function localizedFlashcardRating(text, supportLang) {
  const norm = normalizeVoiceText(text);
  if (!norm) return "";
  if (isHindiSupportLanguage(supportLang)) return hindiFlashcardRating(withoutAffirmation(norm, "hi"));
  const locale = base(supportLang);
  const index = codes.indexOf(locale);
  if (index < 0) return "";
  const body = commandBody(norm, locale);
  const rated = withoutAffirmation(body, locale);
  return Object.keys(ratings).find((rating) => splitPhrases(ratings[rating][index]).includes(rated)) || "";
}
