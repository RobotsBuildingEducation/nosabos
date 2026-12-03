const labels = {
  en: {
    village: "Nahua village", settings: "Settings", language: "Support language", voice: "Voice",
    female: "Female", male: "Male", music: "Music", log: "Quest log", next: "Continue",
    account: "Nostr account", active: "In progress", learned: "Learned",
    zones: ["The kitchen", "The courtyard", "The cornfield"],
    meanings: ["dog", "flower", "water", "hummingbird", "fish", "moon", "eagle", "ear of corn", "house"],
  },
  es: {
    village: "Aldea nahua", settings: "Ajustes", language: "Idioma de apoyo", voice: "Voz",
    female: "Femenina", male: "Masculina", music: "Música", log: "Registro de misiones", next: "Continuar",
    account: "Cuenta de Nostr", active: "En curso", learned: "Aprendida",
    zones: ["La cocina", "El patio", "La milpa"],
    meanings: ["perro", "flor", "agua", "colibrí", "pez", "luna", "águila", "mazorca", "casa"],
  },
  pt: {
    village: "Aldeia nahua", settings: "Configurações", language: "Idioma de apoio", voice: "Voz",
    female: "Feminina", male: "Masculina", music: "Música", log: "Diário de missões", next: "Continuar",
    account: "Conta Nostr", active: "Em andamento", learned: "Aprendida",
    zones: ["A cozinha", "O pátio", "O milharal"],
    meanings: ["cachorro", "flor", "água", "beija-flor", "peixe", "lua", "águia", "espiga de milho", "casa"],
  },
  it: {
    village: "Villaggio nahua", settings: "Impostazioni", language: "Lingua di supporto", voice: "Voce",
    female: "Femminile", male: "Maschile", music: "Musica", log: "Diario delle missioni", next: "Continua",
    account: "Account Nostr", active: "In corso", learned: "Imparata",
    zones: ["La cucina", "Il cortile", "Il campo di mais"],
    meanings: ["cane", "fiore", "acqua", "colibrì", "pesce", "luna", "aquila", "pannocchia", "casa"],
  },
  fr: {
    village: "Village nahua", settings: "Paramètres", language: "Langue d’aide", voice: "Voix",
    female: "Féminine", male: "Masculine", music: "Musique", log: "Journal des quêtes", next: "Continuer",
    account: "Compte Nostr", active: "En cours", learned: "Appris",
    zones: ["La cuisine", "La cour", "Le champ de maïs"],
    meanings: ["chien", "fleur", "eau", "colibri", "poisson", "lune", "aigle", "épi de maïs", "maison"],
  },
  de: {
    village: "Nahua-Dorf", settings: "Einstellungen", language: "Hilfssprache", voice: "Stimme",
    female: "Weiblich", male: "Männlich", music: "Musik", log: "Questbuch", next: "Weiter",
    account: "Nostr-Konto", active: "Läuft", learned: "Gelernt",
    zones: ["Die Küche", "Der Hof", "Das Maisfeld"],
    meanings: ["Hund", "Blume", "Wasser", "Kolibri", "Fisch", "Mond", "Adler", "Maiskolben", "Haus"],
  },
  ja: {
    village: "ナワの村", settings: "設定", language: "サポート言語", voice: "音声",
    female: "女性", male: "男性", music: "音楽", log: "クエスト記録", next: "続ける",
    account: "Nostrアカウント", active: "進行中", learned: "習得済み",
    zones: ["台所", "中庭", "トウモロコシ畑"],
    meanings: ["犬", "花", "水", "ハチドリ", "魚", "月", "ワシ", "トウモロコシの穂", "家"],
  },
  hi: {
    village: "नाहुआ गाँव", settings: "सेटिंग्स", language: "सहायक भाषा", voice: "आवाज़",
    female: "महिला", male: "पुरुष", music: "संगीत", log: "मिशन डायरी", next: "आगे बढ़ें",
    account: "Nostr खाता", active: "जारी है", learned: "सीखा",
    zones: ["रसोई", "आँगन", "मक्के का खेत"],
    meanings: ["कुत्ता", "फूल", "पानी", "हमिंगबर्ड", "मछली", "चाँद", "उकाब", "मक्के का भुट्टा", "घर"],
  },
  ar: {
    village: "قرية الناهوا", settings: "الإعدادات", language: "اللغة المساعدة", voice: "الصوت",
    female: "أنثى", male: "ذكر", music: "الموسيقى", log: "سجل المهام", next: "متابعة",
    account: "حساب Nostr", active: "قيد التقدم", learned: "تم التعلّم",
    zones: ["المطبخ", "الفناء", "حقل الذرة"],
    meanings: ["كلب", "زهرة", "مياه", "طائر طنان", "سمكة", "قمر", "عقاب", "كوز ذرة", "بيت"],
  },
  zh: {
    village: "纳瓦村", settings: "设置", language: "辅助语言", voice: "语音",
    female: "女声", male: "男声", music: "音乐", log: "任务日志", next: "继续",
    account: "Nostr 账户", active: "进行中", learned: "已学会",
    zones: ["厨房", "庭院", "玉米田"],
    meanings: ["狗", "花", "水", "蜂鸟", "鱼", "月亮", "鹰", "玉米棒", "房子"],
  },
};

export function getVillageCopy(language) {
  return labels[language] || labels.en;
}
