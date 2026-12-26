/**
 * Conversation Topics Utilities
 *
 * Provides functions to extract lesson topics from the skill tree
 * for AI-powered conversation topic generation.
 */

import { loadLearningPath } from "./skillTree/index.js";

/**
 * Extract lesson topics from the skill tree for a given proficiency level
 * Returns a list of unit titles and lesson topics for AI context
 *
 * @param {string} level - CEFR level (A1, A2, B1, B2, C1, C2)
 * @param {string} targetLang - Target language code (es, en, pt, fr, it, nl, nah)
 * @returns {string[]} - Array of topic strings
 */
export async function getSkillTreeTopics(level = "A1", targetLang = "es") {
  const levels = ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"];
  const levelIndex = levels.indexOf(level);
  const effectiveIndex = levelIndex === -1 ? 0 : levelIndex;

  const topics = [];

  // Collect topics from all levels up to and including the user's level
  for (let i = 0; i <= effectiveIndex; i++) {
    const currentLevel = levels[i];
    const units = await loadLearningPath(targetLang, currentLevel);

    if (units && Array.isArray(units)) {
      units.forEach((unit) => {
        // Skip tutorial units
        if (unit.isTutorial) return;

        // Add unit title
        const unitTitle = unit.title?.en || unit.title;
        if (unitTitle) {
          topics.push(`${currentLevel}: ${unitTitle}`);
        }

        // Add lesson topics
        if (unit.lessons && Array.isArray(unit.lessons)) {
          unit.lessons.forEach((lesson) => {
            // Skip quizzes
            if (lesson.isFinalQuiz) return;

            const lessonTitle = lesson.title?.en || lesson.title;
            if (lessonTitle && !lessonTitle.includes("Quiz")) {
              topics.push(`${currentLevel}: ${lessonTitle}`);
            }
          });
        }
      });
    }
  }

  return topics;
}

/**
 * Get a random subset of skill tree topics for the AI prompt
 * This keeps the prompt size reasonable while providing variety
 *
 * @param {string} level - CEFR level
 * @param {string} targetLang - Target language code
 * @param {number} count - Number of topics to return
 * @returns {string[]} - Random subset of topics
 */
export async function getRandomSkillTreeTopics(
  level = "A1",
  targetLang = "es",
  count = 15
) {
  const allTopics = await getSkillTreeTopics(level, targetLang);

  // Shuffle and take a subset
  const shuffled = [...allTopics].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

/**
 * Fallback topics in case API fails
 * Simple prompts appropriate for each level, written out in every app language.
 */
export const fallbackTopics = {
  "Pre-A1": [
    { en: "Say hello", es: "Di hola", pt: "Diga olá", it: "Di' ciao", fr: "Dis bonjour", de: "Sag Hallo", ja: "こんにちはと言う", hi: "नमस्ते कहें", ar: "قول أهلًا", zh: "打个招呼" },
    { en: "Count to ten", es: "Cuenta hasta diez", pt: "Conte até dez", it: "Conta fino a dieci", fr: "Compte jusqu'à dix", de: "Zähle bis zehn", ja: "10まで数える", hi: "दस तक गिनें", ar: "عد لحد عشرة", zh: "数到十" },
    { en: "Name a color", es: "Nombra un color", pt: "Diga uma cor", it: "Nomina un colore", fr: "Nomme une couleur", de: "Nenne eine Farbe", ja: "色を1つ言う", hi: "एक रंग बताएं", ar: "سمّي لون", zh: "说出一种颜色" },
    { en: "Say your name", es: "Di tu nombre", pt: "Diga seu nome", it: "Di' il tuo nome", fr: "Dis ton nom", de: "Sag deinen Namen", ja: "自分の名前を言う", hi: "अपना नाम बताएं", ar: "قول اسمك", zh: "说出你的名字" },
    { en: "Say thank you", es: "Di gracias", pt: "Diga obrigado", it: "Di' grazie", fr: "Dis merci", de: "Sag Danke", ja: "ありがとうと言う", hi: "धन्यवाद कहें", ar: "قول شكرًا", zh: "说谢谢" },
  ],
  A1: [
    { en: "Introduce yourself", es: "Preséntate", pt: "Apresente-se", it: "Presentati", fr: "Présente-toi", de: "Stell dich vor", ja: "自己紹介する", hi: "अपना परिचय दें", ar: "عرّف نفسك", zh: "介绍一下自己" },
    { en: "Talk about your family", es: "Habla sobre tu familia", pt: "Fale sobre sua família", it: "Parla della tua famiglia", fr: "Parle de ta famille", de: "Sprich über deine Familie", ja: "家族について話す", hi: "अपने परिवार के बारे में बात करें", ar: "اتكلم عن عيلتك", zh: "谈谈你的家人" },
    { en: "Describe your daily routine", es: "Describe tu rutina diaria", pt: "Descreva sua rotina diária", it: "Descrivi la tua routine quotidiana", fr: "Décris ta routine quotidienne", de: "Beschreibe deinen Tagesablauf", ja: "日課を説明する", hi: "अपनी रोज़ की दिनचर्या बताएं", ar: "اوصف روتينك اليومي", zh: "描述你的日常作息" },
    { en: "Talk about your favorite food", es: "Habla sobre tu comida favorita", pt: "Fale sobre sua comida favorita", it: "Parla del tuo cibo preferito", fr: "Parle de ton plat préféré", de: "Sprich über dein Lieblingsessen", ja: "好きな食べ物について話す", hi: "अपने पसंदीदा खाने के बारे में बात करें", ar: "اتكلم عن أكلك المفضل", zh: "谈谈你最喜欢的食物" },
    { en: "Describe the weather today", es: "Describe el clima de hoy", pt: "Descreva o clima de hoje", it: "Descrivi il tempo di oggi", fr: "Décris la météo d'aujourd'hui", de: "Beschreibe das Wetter von heute", ja: "今日の天気を説明する", hi: "आज के मौसम का वर्णन करें", ar: "اوصف جو النهارده", zh: "描述今天的天气" },
  ],
  A2: [
    { en: "Describe your neighborhood", es: "Describe tu vecindario", pt: "Descreva seu bairro", it: "Descrivi il tuo quartiere", fr: "Décris ton quartier", de: "Beschreibe dein Viertel", ja: "近所について説明する", hi: "अपने पड़ोस का वर्णन करें", ar: "اوصف منطقتك", zh: "描述你住的社区" },
    { en: "Talk about your hobbies", es: "Habla sobre tus pasatiempos", pt: "Fale sobre seus passatempos", it: "Parla dei tuoi hobby", fr: "Parle de tes loisirs", de: "Sprich über deine Hobbys", ja: "趣味について話す", hi: "अपने शौकों के बारे में बात करें", ar: "اتكلم عن هواياتك", zh: "谈谈你的爱好" },
    { en: "Describe what you did yesterday", es: "Describe lo que hiciste ayer", pt: "Descreva o que você fez ontem", it: "Descrivi cosa hai fatto ieri", fr: "Raconte ce que tu as fait hier", de: "Erzähl, was du gestern gemacht hast", ja: "昨日したことを説明する", hi: "कल आपने क्या किया, यह बताएं", ar: "اوصف عملت إيه امبارح", zh: "说说你昨天做了什么" },
    { en: "Talk about your job or studies", es: "Habla sobre tu trabajo o estudios", pt: "Fale sobre seu trabalho ou seus estudos", it: "Parla del tuo lavoro o studio", fr: "Parle de ton travail ou de tes études", de: "Sprich über deine Arbeit oder dein Studium", ja: "仕事や勉強について話す", hi: "अपने काम या पढ़ाई के बारे में बात करें", ar: "اتكلم عن شغلك أو دراستك", zh: "谈谈你的工作或学习" },
    { en: "Make plans for the weekend", es: "Haz planes para el fin de semana", pt: "Faça planos para o fim de semana", it: "Fai piani per il weekend", fr: "Fais des projets pour le week-end", de: "Mach Pläne fürs Wochenende", ja: "週末の予定を立てる", hi: "सप्ताहांत की योजना बनाएं", ar: "خطط للويك إند", zh: "计划一下周末" },
  ],
  B1: [
    { en: "Share a memorable experience", es: "Comparte una experiencia memorable", pt: "Compartilhe uma experiência marcante", it: "Condividi un'esperienza memorabile", fr: "Partage une expérience mémorable", de: "Erzähl von einem unvergesslichen Erlebnis", ja: "思い出に残る経験を共有する", hi: "कोई यादगार अनुभव साझा करें", ar: "احكي تجربة ما بتتنسيش", zh: "分享一次难忘的经历" },
    { en: "Give advice about learning languages", es: "Da consejos sobre aprender idiomas", pt: "Dê conselhos sobre aprender idiomas", it: "Dai consigli per imparare le lingue", fr: "Donne des conseils pour apprendre les langues", de: "Gib Tipps zum Sprachenlernen", ja: "言語学習について助言する", hi: "भाषाएं सीखने पर सलाह दें", ar: "ادّي نصايح عن تعلّم اللغات", zh: "给出学习语言的建议" },
    { en: "Discuss your future goals", es: "Habla sobre tus metas futuras", pt: "Fale sobre suas metas futuras", it: "Parla dei tuoi obiettivi futuri", fr: "Parle de tes objectifs pour l'avenir", de: "Sprich über deine Ziele für die Zukunft", ja: "将来の目標について話す", hi: "अपने भविष्य के लक्ष्यों पर चर्चा करें", ar: "اتكلم عن أهدافك المستقبلية", zh: "谈谈你未来的目标" },
    { en: "Compare two places you know", es: "Compara dos lugares que conoces", pt: "Compare dois lugares que você conhece", it: "Confronta due luoghi che conosci", fr: "Compare deux endroits que tu connais", de: "Vergleiche zwei Orte, die du kennst", ja: "知っている2つの場所を比較する", hi: "अपने जाने हुए दो स्थानों की तुलना करें", ar: "قارن بين مكانين إنت تعرفهم", zh: "比较两个你熟悉的地方" },
    { en: "Talk about a person who inspires you", es: "Habla sobre una persona que te inspira", pt: "Fale sobre uma pessoa que inspira você", it: "Parla di una persona che ti ispira", fr: "Parle d'une personne qui t'inspire", de: "Sprich über einen Menschen, der dich inspiriert", ja: "尊敬する人について話す", hi: "ऐसे व्यक्ति के बारे में बात करें जो आपको प्रेरित करता है", ar: "اتكلم عن شخص بيلهمك", zh: "谈谈一个激励你的人" },
  ],
  B2: [
    { en: "Discuss the impact of technology", es: "Habla sobre el impacto de la tecnología", pt: "Discuta o impacto da tecnologia", it: "Discuti l'impatto della tecnologia", fr: "Parle de l'impact de la technologie", de: "Sprich über die Auswirkungen der Technologie", ja: "テクノロジーの影響について話し合う", hi: "तकनीक के प्रभाव पर चर्चा करें", ar: "ناقش تأثير التكنولوجيا", zh: "讨论科技的影响" },
    { en: "Debate work-life balance", es: "Debate el equilibrio trabajo-vida", pt: "Debata o equilíbrio entre trabalho e vida", it: "Dibatti l'equilibrio lavoro-vita", fr: "Débats de l'équilibre entre vie professionnelle et vie personnelle", de: "Diskutiere über die Balance zwischen Arbeit und Privatleben", ja: "仕事と生活のバランスについて議論する", hi: "काम और जीवन के संतुलन पर बहस करें", ar: "ناقش التوازن بين الشغل والحياة", zh: "讨论工作与生活的平衡" },
    { en: "Analyze a current event", es: "Analiza un evento actual", pt: "Analise um acontecimento atual", it: "Analizza un evento attuale", fr: "Analyse un fait d'actualité", de: "Analysiere ein aktuelles Ereignis", ja: "時事問題を分析する", hi: "किसी वर्तमान घटना का विश्लेषण करें", ar: "حلّل حدثًا جاريًا", zh: "分析一个时事话题" },
    { en: "Discuss environmental challenges", es: "Habla sobre desafíos ambientales", pt: "Discuta desafios ambientais", it: "Discuti le sfide ambientali", fr: "Parle des défis environnementaux", de: "Sprich über Herausforderungen für die Umwelt", ja: "環境問題について話し合う", hi: "पर्यावरणीय चुनौतियों पर चर्चा करें", ar: "ناقش التحديات البيئية", zh: "讨论环境方面的挑战" },
    { en: "Share your views on education", es: "Comparte tus opiniones sobre la educación", pt: "Compartilhe sua opinião sobre educação", it: "Condividi le tue opinioni sull'istruzione", fr: "Donne ton avis sur l'éducation", de: "Teile deine Ansichten zur Bildung", ja: "教育について意見を共有する", hi: "शिक्षा पर अपने विचार साझा करें", ar: "شارك رأيك في التعليم", zh: "分享你对教育的看法" },
  ],
  C1: [
    { en: "Analyze ethical implications of AI", es: "Analiza las implicaciones éticas de la IA", pt: "Analise as implicações éticas da IA", it: "Analizza le implicazioni etiche dell'IA", fr: "Analyse les implications éthiques de l'IA", de: "Analysiere die ethischen Folgen von KI", ja: "AIの倫理的影響を分析する", hi: "AI के नैतिक प्रभावों का विश्लेषण करें", ar: "حلّل الآثار الأخلاقية للذكاء الاصطناعي", zh: "分析人工智能的伦理影响" },
    { en: "Discuss cultural identity", es: "Habla sobre identidad cultural", pt: "Discuta identidade cultural", it: "Discuti l'identità culturale", fr: "Parle de l'identité culturelle", de: "Sprich über kulturelle Identität", ja: "文化的アイデンティティについて話し合う", hi: "सांस्कृतिक पहचान पर चर्चा करें", ar: "ناقش الهوية الثقافية", zh: "讨论文化认同" },
    { en: "Critique a social policy", es: "Critica una política social", pt: "Critique uma política social", it: "Critica una politica sociale", fr: "Critique une politique sociale", de: "Bewerte eine sozialpolitische Maßnahme kritisch", ja: "社会政策を批評する", hi: "किसी सामाजिक नीति की समालोचना करें", ar: "قدّم نقدًا لسياسة اجتماعية", zh: "评析一项社会政策" },
    { en: "Debate privacy in the digital age", es: "Debate la privacidad en la era digital", pt: "Debata a privacidade na era digital", it: "Dibatti la privacy nell'era digitale", fr: "Débats de la vie privée à l'ère numérique", de: "Diskutiere über Privatsphäre im digitalen Zeitalter", ja: "デジタル時代のプライバシーを議論する", hi: "डिजिटल युग में गोपनीयता पर बहस करें", ar: "ناقش الخصوصية في العصر الرقمي", zh: "讨论数字时代的隐私" },
    { en: "Discuss economic inequality", es: "Habla sobre la desigualdad económica", pt: "Discuta a desigualdade econômica", it: "Discuti la disuguaglianza economica", fr: "Parle des inégalités économiques", de: "Sprich über wirtschaftliche Ungleichheit", ja: "経済的不平等について話し合う", hi: "आर्थिक असमानता पर चर्चा करें", ar: "ناقش عدم المساواة الاقتصادية", zh: "讨论经济不平等" },
  ],
  C2: [
    { en: "Explore the nature of consciousness", es: "Explora la naturaleza de la conciencia", pt: "Explore a natureza da consciência", it: "Esplora la natura della coscienza", fr: "Explore la nature de la conscience", de: "Erkunde das Wesen des Bewusstseins", ja: "意識の本質を探る", hi: "चेतना के स्वभाव का अन्वेषण करें", ar: "استكشف طبيعة الوعي", zh: "探讨意识的本质" },
    { en: "Analyze media influence on society", es: "Analiza la influencia de los medios en la sociedad", pt: "Analise a influência da mídia na sociedade", it: "Analizza l'influenza dei media sulla società", fr: "Analyse l'influence des médias sur la société", de: "Analysiere den Einfluss der Medien auf die Gesellschaft", ja: "メディアが社会に与える影響を分析する", hi: "समाज पर मीडिया के प्रभाव का विश्लेषण करें", ar: "حلّل تأثير الإعلام على المجتمع", zh: "分析媒体对社会的影响" },
    { en: "Discuss philosophical perspectives on truth", es: "Habla sobre perspectivas filosóficas de la verdad", pt: "Discuta perspectivas filosóficas sobre a verdade", it: "Discuti prospettive filosofiche sulla verità", fr: "Parle des différentes visions philosophiques de la vérité", de: "Sprich über philosophische Sichtweisen auf die Wahrheit", ja: "真理に関する哲学的視点を話し合う", hi: "सत्य पर दार्शनिक दृष्टिकोणों पर चर्चा करें", ar: "ناقش الرؤى الفلسفية للحقيقة", zh: "讨论关于真理的哲学观点" },
    { en: "Debate the future of human agency", es: "Debate el futuro de la agencia humana", pt: "Debata o futuro da ação humana", it: "Dibatti il futuro dell'agire umano", fr: "Débats de l'avenir de la capacité d'agir humaine", de: "Diskutiere über die Zukunft menschlicher Selbstbestimmung", ja: "人間の主体性の未来を議論する", hi: "मानव स्वायत्तता के भविष्य पर बहस करें", ar: "ناقش مستقبل الفاعلية الإنسانية", zh: "讨论人类自主性的未来" },
    { en: "Analyze geopolitical trends", es: "Analiza tendencias geopolíticas", pt: "Analise tendências geopolíticas", it: "Analizza tendenze geopolitiche", fr: "Analyse les tendances géopolitiques", de: "Analysiere geopolitische Entwicklungen", ja: "地政学的な傾向を分析する", hi: "भूराजनीतिक रुझानों का विश्लेषण करें", ar: "حلّل الاتجاهات الجيوسياسية", zh: "分析地缘政治趋势" },
  ],
};

/**
 * Get a random fallback topic for the given level
 *
 * @param {string} level - CEFR level
 * @returns {{ en: string, es: string }}
 */
export function getRandomFallbackTopic(level = "A1") {
  const topics = fallbackTopics[level] || fallbackTopics.A1;
  const randomIndex = Math.floor(Math.random() * topics.length);
  return topics[randomIndex];
}
