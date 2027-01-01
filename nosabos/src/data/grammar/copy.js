import { SUPPORT_LANGUAGE_CODES } from "../../constants/supportLanguages.js";

// Order matches the support language registry: en es pt it fr de ja hi ar zh.
export function localize(line) {
  const values = line.split("|");
  if (values.length !== SUPPORT_LANGUAGE_CODES.length) throw new Error(line);
  return Object.fromEntries(SUPPORT_LANGUAGE_CODES.map((code, i) => [code, values[i]]));
}

export const grammarCopy = {
  backQuestion: localize("Back to question|Volver a la pregunta|Voltar à pergunta|Torna alla domanda|Revenir à la question|Zurück zur Frage|問題に戻る|सवाल पर वापस जाएँ|ارجع للسؤال|返回问题"),
  guidance: localize("Ask for help|Pedir ayuda|Pedir ajuda|Chiedi aiuto|Demander de l’aide|Um Hilfe bitten|ヒントをもらう|मदद लें|اطلب مساعدة|寻求帮助"),
  idea: localize("Optional idea|Idea opcional|Ideia opcional|Spunto facoltativo|Idée facultative|Mögliche Idee|アイデア（任意）|एक सुझाव|اقتراح اختياري|可选提示"),
  sample: localize("One possible answer|Una respuesta posible|Uma resposta possível|Una possibile risposta|Une réponse possible|Eine mögliche Antwort|解答例|एक संभावित जवाब|إجابة ممكنة|参考答案"),
  title: localize("Grammar|Gramática|Gramática|Grammatica|Grammaire|Grammatik|文法|व्याकरण|القواعد|语法"),
  vocabulary: localize("Vocabulary|Vocabulario|Vocabulário|Vocabolario|Vocabulaire|Wortschatz|語彙|शब्दावली|المفردات|词汇"),
  task: localize("Practice three grammar cards|Practica tres tarjetas de gramática|Pratique três cartões de gramática|Esercitati con tre schede di grammatica|Travaille trois cartes de grammaire|Übe drei Grammatikkarten|文法カードを3枚練習しよう|व्याकरण के तीन कार्ड का अभ्यास करें|اتمرّن على 3 بطاقات قواعد|练习三张语法卡"),
  meaning: localize("It should mean|Debe significar|Deve significar|Deve significare|Ça doit vouloir dire|Es soll heißen|伝えたい意味|इसका मतलब यह हो|المعنى المطلوب|要表达的意思"),

  hint: localize("Hint|Pista|Dica|Indizio|Indice|Hinweis|ヒント|संकेत|تلميح|提示"),
  pattern: localize("Same pattern|El mismo patrón|O mesmo padrão|Lo stesso schema|Le même modèle|Dasselbe Muster|同じパターン|वही पैटर्न|نفس النمط|同样的句型"),
  starts: localize("It starts with|Empieza por|Começa com|Comincia con|Ça commence par|Es beginnt mit|出だし|शुरुआत|بتبدأ بـ|开头是"),

  misheard: localize("Not what you said? Record again or fix it below.|¿No es lo que dijiste? Graba otra vez o corrígelo abajo.|Não foi isso que você disse? Grave de novo ou corrija abaixo.|Non è quello che hai detto? Registra di nuovo o correggilo qui sotto.|Ce n'est pas ce que tu as dit ? Réenregistre ou corrige ci-dessous.|Nicht das, was du gesagt hast? Nimm es neu auf oder korrigiere es unten.|違っていたら、録音し直すか下で直してね|आपने यह नहीं कहा? फिर रिकॉर्ड करें या नीचे ठीक करें।|مش ده اللي قلته؟ سجّل تاني أو صلّحه تحت.|不是你说的？重新录音，或者在下面改。"),
  accents: localize("Almost! Check the accent marks.|¡Casi! Revisa las tildes.|Quase! Confira os acentos.|Quasi! Controlla gli accenti.|Presque ! Vérifie les accents.|Fast! Achte auf die Akzente.|惜しい！アクセント記号を見直そう|लगभग सही! एक्सेंट के निशान देखें।|قربت! راجع علامات النبر.|差一点！检查一下重音符号。"),
  yours: localize("You answered|Tu respuesta|Sua resposta|La tua risposta|Ta réponse|Deine Antwort|あなたの答え|आपका जवाब|إجابتك|你的回答"),

  first: localize("First|Primero|Antes|Prima|D'abord|Zuerst|先に|पहले|الأول|先学"),
  collected: localize("Collected|Conseguidas|Conquistadas|Ottenute|Obtenues|Gesammelt|獲得済み|जुटाए गए|اتجمّعت|已收集"),
  practice: localize("Practice|Practicar|Praticar|Esercitati|Pratiquer|Üben|練習する|अभ्यास करें|اتمرّن|练习"),
  error: localize("Something went wrong. Please try again.|Algo salió mal. Inténtalo de nuevo.|Algo deu errado. Tente de novo.|Qualcosa è andato storto. Riprova.|Un problème est survenu. Réessaie.|Etwas ist schiefgelaufen. Versuch es noch einmal.|うまくいきませんでした。もう一度試してください。|कुछ गड़बड़ हुई। फिर कोशिश करें।|في حاجة غلط حصلت. جرّب تاني.|出了点问题。请再试一次。"),
};

export const threadCopy = {
  time: localize("Actions and time|Acciones y tiempo|Ações e tempo|Azioni e tempo|Actions et temps|Handlung und Zeit|動きと時間|काम और समय|الأفعال والوقت|动作和时间"),
  people: localize("People and things|Personas y cosas|Pessoas e coisas|Persone e cose|Personnes et choses|Menschen und Dinge|人と物|लोग और चीज़ें|الناس والحاجات|人和事物"),
  describe: localize("Describing|Describir|Descrever|Descrivere|Décrire|Beschreiben|説明する|वर्णन करना|الوصف|描述"),
  ask: localize("Asking and saying no|Preguntar y negar|Perguntar e negar|Domande e negazioni|Questions et négations|Fragen und verneinen|質問と否定|पूछना और मना करना|السؤال والنفي|提问和否定"),
  want: localize("Wanting and advising|Querer y aconsejar|Querer e aconselhar|Volere e consigliare|Vouloir et conseiller|Wünschen und raten|希望とアドバイス|चाहना और सलाह देना|الطلب والنصيحة|想要和建议"),
  join: localize("Joining ideas|Unir ideas|Ligar ideias|Collegare le idee|Relier les idées|Gedanken verbinden|文をつなぐ|विचार जोड़ना|ربط الأفكار|连接想法"),
  maybe: localize("Maybe and what if|Quizás y si…|Talvez e se…|Forse e se…|Peut-être et si…|Vielleicht und wenn|たぶんともしも|शायद और अगर|يمكن ولو|也许和如果"),
  tone: localize("Tone and politeness|Tono y cortesía|Tom e cortesia|Tono e cortesia|Ton et politesse|Ton und Höflichkeit|話し方とていねいさ|लहजा और शिष्टता|النبرة والذوق|语气和礼貌"),
};

// What to do on each kind of card. The words to use are shown right after these.
export const taskCopy = {
  fullReply: localize("Answer in a full sentence|Responde con una oración completa|Responda com uma frase completa|Rispondi con una frase completa|Réponds par une phrase complète|Antworte in einem ganzen Satz|文で答えてください|पूरे वाक्य में जवाब दें|جاوب بجملة كاملة|用完整的句子回答"),
  respond: localize("Reply in your own words|Responde con tus propias palabras|Responda com suas palavras|Rispondi con parole tue|Réponds avec tes propres mots|Antworte mit eigenen Worten|自分の言葉で答えてください|अपने शब्दों में जवाब दें|جاوب بطريقتك|用自己的话回答"),
  order: localize("Put the parts in order and say the whole sentence|Ordena las partes y di la oración completa|Coloque as partes em ordem e diga a frase inteira|Metti le parti in ordine e di la frase completa|Remets les éléments dans l’ordre et dis la phrase entière|Ordne die Teile und sag den ganzen Satz|正しい順番に並べて文全体を言ってください|हिस्सों को सही क्रम में लगाकर पूरा वाक्य बोलें|رتّب الأجزاء وقول الجملة كاملة|按正确顺序排列并说出完整的句子"),
  swap: localize("Swap the marked part for this|Cambia lo marcado por esto|Troque a parte marcada por isto|Sostituisci la parte evidenziata con questo|Remplace la partie marquée par ceci|Ersetze den markierten Teil hiermit|色の部分をこれに変えよう|रंगीन हिस्से की जगह यह लगाएँ|بدّل الجزء المتعلّم بده|把标出的部分换成这个"),
  change: localize("Say it again with this|Dilo de nuevo con esto|Diga de novo com isto|Ripetilo con questo|Redis-le avec ceci|Sag es noch einmal hiermit|これを使って言い直そう|इसके साथ फिर से कहें|قولها تاني بده|用这个再说一遍"),
  answer: localize("Answer, starting like this|Responde empezando así|Responda começando assim|Rispondi cominciando così|Réponds en commençant ainsi|Antworte und beginne so|こう始めて答えよう|इस तरह शुरू करके जवाब दें|رد وابدأ كده|这样开头来回答"),
  ask: localize("Ask the question that gets this answer|Haz la pregunta que lleva a esta respuesta|Faça a pergunta que leva a esta resposta|Fai la domanda che porta a questa risposta|Pose la question qui amène cette réponse|Stell die Frage, auf die das die Antwort ist|この答えになる質問をしよう|वह सवाल पूछें जिसका यह जवाब है|اسأل السؤال اللي دي إجابته|说出能得到这个回答的问题"),
  report: localize("Pass on what was said, starting like this|Cuenta lo que se dijo, empezando así|Conte o que foi dito, começando assim|Riferisci cosa è stato detto, cominciando così|Rapporte ce qui a été dit, en commençant ainsi|Gib weiter, was gesagt wurde, und beginne so|言われたことを、こう始めて伝えよう|कही गई बात इस तरह शुरू करके बताएँ|احكي اللي اتقال وابدأ كده|这样开头，转述说过的话"),
  form: localize("Put the marked word in the right form|Pon la palabra marcada en la forma correcta|Coloque a palavra marcada na forma certa|Metti la parola evidenziata nella forma giusta|Mets le mot marqué à la bonne forme|Setz das markierte Wort in die richtige Form|色の言葉を正しい形にしよう|रंगीन शब्द को सही रूप में बदलें|حط الكلمة المتعلّمة في شكلها الصح|把标出的词变成正确的形式"),
  join: localize("Join them into one sentence|Únelas en una sola oración|Junte as duas em uma frase|Uniscile in una sola frase|Relie-les en une seule phrase|Verbinde beides zu einem Satz|1つの文につなげてください|दोनों को एक वाक्य में जोड़ें|اربطهم في جملة واحدة|把它们连成一句"),
  choose: localize("Which one fits?|¿Cuál encaja?|Qual se encaixa?|Quale va bene?|Lequel convient ?|Was passt?|どちらが合う？|कौन-सा सही बैठता है?|أنهي واحدة تنفع؟|哪个合适？"),
};
