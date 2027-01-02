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
  example: localize("Example|Ejemplo|Exemplo|Esempio|Exemple|Beispiel|例|उदाहरण|مثال|例子"),
  sample: localize("One possible answer|Una respuesta posible|Uma resposta possível|Una possibile risposta|Une réponse possible|Eine mögliche Antwort|解答例|एक संभावित जवाब|إجابة ممكنة|参考答案"),
  title: localize("Grammar|Gramática|Gramática|Grammatica|Grammaire|Grammatik|文法|व्याकरण|القواعد|语法"),
  vocabulary: localize("Vocabulary|Vocabulario|Vocabulário|Vocabolario|Vocabulaire|Wortschatz|語彙|शब्दावली|المفردات|词汇"),
  task: localize("Practice three grammar cards|Practica tres tarjetas de gramática|Pratique três cartões de gramática|Esercitati con tre schede di grammatica|Travaille trois cartes de grammaire|Übe drei Grammatikkarten|文法カードを3枚練習しよう|व्याकरण के तीन कार्ड का अभ्यास करें|اتمرّن على 3 بطاقات قواعد|练习三张语法卡"),
  meaning: localize("It should mean|Debe significar|Deve significar|Deve significare|Ça doit vouloir dire|Es soll heißen|伝えたい意味|इसका मतलब यह हो|المعنى المطلوب|要表达的意思"),

  hint: localize("Hint|Pista|Dica|Indizio|Indice|Hinweis|ヒント|संकेत|تلميح|提示"),
  starts: localize("It starts with|Empieza por|Começa com|Comincia con|Ça commence par|Es beginnt mit|出だし|शुरुआत|بتبدأ بـ|开头是"),

  misheard: localize("Not what you said? Record again or fix it below.|¿No es lo que dijiste? Graba otra vez o corrígelo abajo.|Não foi isso que você disse? Grave de novo ou corrija abaixo.|Non è quello che hai detto? Registra di nuovo o correggilo qui sotto.|Ce n'est pas ce que tu as dit ? Réenregistre ou corrige ci-dessous.|Nicht das, was du gesagt hast? Nimm es neu auf oder korrigiere es unten.|違っていたら、録音し直すか下で直してね|आपने यह नहीं कहा? फिर रिकॉर्ड करें या नीचे ठीक करें।|مش ده اللي قلته؟ سجّل تاني أو صلّحه تحت.|不是你说的？重新录音，或者在下面改。"),
  accents: localize("Almost! Check the accent marks.|¡Casi! Revisa las tildes.|Quase! Confira os acentos.|Quasi! Controlla gli accenti.|Presque ! Vérifie les accents.|Fast! Achte auf die Akzente.|惜しい！アクセント記号を見直そう|लगभग सही! एक्सेंट के निशान देखें।|قربت! راجع علامات النبر.|差一点！检查一下重音符号。"),
  yours: localize("You answered|Tu respuesta|Sua resposta|La tua risposta|Ta réponse|Deine Antwort|あなたの答え|आपका जवाब|إجابتك|你的回答"),

  first: localize("First|Primero|Antes|Prima|D'abord|Zuerst|先に|पहले|الأول|先学"),
  collected: localize("Collected|Conseguidas|Conquistadas|Ottenute|Obtenues|Gesammelt|獲得済み|जुटाए गए|اتجمّعت|已收集"),
  practice: localize("Practice|Practicar|Praticar|Esercitati|Pratiquer|Üben|練習する|अभ्यास करें|اتمرّن|练习"),
  error: localize("Something went wrong. Please try again.|Algo salió mal. Inténtalo de nuevo.|Algo deu errado. Tente de novo.|Qualcosa è andato storto. Riprova.|Un problème est survenu. Réessaie.|Etwas ist schiefgelaufen. Versuch es noch einmal.|うまくいきませんでした。もう一度試してください。|कुछ गड़बड़ हुई। फिर कोशिश करें।|في حاجة غلط حصلت. جرّب تاني.|出了点问题。请再试一次。"),
};

// What the grammar on a guided card means. It stays on screen while they answer.
export const grammarTips = {
  used: localize("“used to” + verb: true before, but not now|«used to» + verbo: antes era así, ahora ya no|“used to” + verbo: antes era assim, agora não é mais|«used to» + verbo: prima era così, ora non più|« used to » + verbe : c’était vrai avant, mais plus maintenant|„used to“ + Verb: früher war es so, jetzt nicht mehr|「used to」＋動詞：前はそうだったが、今は違う|“used to” + क्रिया: पहले ऐसा था, अब नहीं|فعل بعد “used to”: حاجة كانت بتحصل زمان ودلوقتي لأ|“used to” + 动词：以前是这样，现在不是了"),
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
const colorNames = {
  blanco: localize("white|blanco|branco|bianco|blanc|Weiß|白|सफ़ेद|الأبيض|白色"),
  rojo: localize("red|rojo|vermelho|rosso|rouge|Rot|赤|लाल|الأحمر|红色"),
  negro: localize("black|negro|preto|nero|noir|Schwarz|黒|काला|الأسود|黑色"),
  azul: localize("blue|azul|azul|blu|bleu|Blau|青|नीला|الأزرق|蓝色"),
};

export const taskCopy = {
  addColor: localize("Add the color {word} and say the whole phrase|Añade el color {word} y di la frase completa|Acrescente a cor {word} e diga a expressão inteira|Aggiungi il colore {word} e di l’intera espressione|Ajoute la couleur « {word} » et dis toute l’expression|Ergänze die Farbe {word} und sag den ganzen Ausdruck|「{word}」という色を加えて、フレーズ全体を言ってください|{word} रंग जोड़कर पूरा वाक्यांश बोलें|ضيف اللون {word} وقول العبارة كاملة|加上颜色“{word}”，说出完整的短语"),
  yoursInstead: localize("Change “my” to “your” and say the whole phrase|Cambia la frase para indicar que te pertenece a ti|Mude a frase para indicar que pertence a você|Cambia la frase per indicare che appartiene a te|Modifie l’expression pour dire que c’est à toi|Sag den ganzen Ausdruck mit „dein“ statt „mein“|「私の」を「あなたの」に変えて全体を言ってください|“मेरा” की जगह “तुम्हारा” लगाकर पूरा वाक्यांश बोलें|غيّر العبارة عشان تقول إنها تخصّك إنت|把“我的”改成“你的”，说出完整的短语"),
  mineInstead: localize("Change “your” to “my” and say the whole phrase|Cambia la frase para indicar que me pertenece a mí|Mude a frase para indicar que pertence a mim|Cambia la frase per indicare che appartiene a me|Modifie l’expression pour dire que c’est à moi|Sag den ganzen Ausdruck mit „mein“ statt „dein“|「あなたの」を「私の」に変えて全体を言ってください|“तुम्हारा” की जगह “मेरा” लगाकर पूरा वाक्यांश बोलें|غيّر العبارة عشان تقول إنها تخصّني أنا|把“你的”改成“我的”，说出完整的短语"),
  subject: localize("Change the subject to “{word}” and say the whole sentence|Cambia el sujeto a «{word}» y di la oración completa|Mude o sujeito para “{word}” e diga a frase inteira|Cambia il soggetto in «{word}» e di’ la frase intera|Remplace le sujet par « {word} » et dis toute la phrase|Sag den ganzen Satz mit „{word}“ als Subjekt|主語を「{word}」に変えて文全体を言ってください|कर्ता को “{word}” में बदलकर पूरा वाक्य बोलें|غيّر الفاعل إلى «{word}» وقول الجملة كاملة|把主语换成“{word}”，说出完整的句子"),
  addressPerson: localize("Say this to {word} instead|Díselo a {word} en su lugar|Diga isso a {word}|Rivolgiti invece a {word}|Adresse-toi plutôt à {word}|Sag das stattdessen zu {word}|相手を「{word}」に変えて言ってください|यही बात अब {word} से कहें|قول الكلام ده لـ {word} بدلًا منه|换成对{word}说这句话"),
  pluralPhrase: localize("Make the whole phrase plural|Pon toda la frase en plural|Passe a expressão inteira para o plural|Metti tutta l’espressione al plurale|Mets toute l’expression au pluriel|Setze den ganzen Ausdruck in den Plural|フレーズ全体を複数形にしてください|पूरे वाक्यांश को बहुवचन में बदलें|حوّل العبارة كلها للجمع|把整个短语改为复数"),
  attachedReply: localize("Answer yes and attach the object pronoun to the infinitive|Responde que sí y une el pronombre de objeto al infinitivo|Responda que sim e ligue o pronome de objeto ao infinitivo|Rispondi di sì unendo il pronome oggetto all’infinito|Réponds oui et attache le pronom complément à l’infinitif|Antworte mit Ja und hänge das Objektpronomen an den Infinitiv an|肯定文で答え、目的語の代名詞を不定詞の末尾につけてください|हाँ में जवाब दें और कर्मवाचक सर्वनाम को क्रिया के मूल रूप के अंत में जोड़ें|جاوب بالإيجاب ووصّل ضمير المفعول بآخر الفعل في صيغة المصدر|作肯定回答，把宾语代词接在动词不定式末尾"),
  affirmative: localize("Answer yes, replacing the objects with pronouns|Responde que sí y sustituye los complementos por pronombres|Responda que sim e substitua os objetos por pronomes|Rispondi di sì sostituendo i complementi con pronomi|Réponds oui en remplaçant les compléments par des pronoms|Antworte mit Ja und ersetze die Objekte durch Pronomen|目的語を代名詞に変えて肯定文で答えてください|कर्म की जगह सर्वनाम लगाकर हाँ में जवाब दें|جاوب بالإيجاب واستبدل المفعول بضمير|用代词替换宾语，作肯定回答"),
  adjectiveFirst: localize("Move the adjective before the noun|Pon el adjetivo antes del sustantivo|Coloque o adjetivo antes do substantivo|Metti l’aggettivo prima del nome|Place l’adjectif avant le nom|Stelle das Adjektiv vor das Nomen|形容詞を名詞の前に置いてください|विशेषण को संज्ञा से पहले रखें|حط الصفة قبل الاسم|把形容词放在名词前面"),
  regionalPronoun: localize("Replace the person’s name with a pronoun as used in {word}|Sustituye el nombre por un pronombre como se usa en {word}|Substitua o nome por um pronome como se usa em {word}|Sostituisci il nome con un pronome come si usa a {word}|Remplace le nom par un pronom comme on le fait à {word}|Ersetze den Namen durch ein in {word} übliches Pronomen|{word}で使われる代名詞に名前を置き換えてください|नाम की जगह {word} में इस्तेमाल होने वाला सर्वनाम लगाएं|بدّل الاسم بضمير زي ما بيستخدموه في {word}|按{word}的用法，用代词替换人名"),
  meaning: localize("What does this mean?|¿Qué significa esto?|O que isso significa?|Che cosa significa?|Qu’est-ce que ça veut dire ?|Was bedeutet das?|これはどういう意味ですか？|इसका क्या मतलब है?|ده معناه إيه؟|这是什么意思？"),
  which: localize("Which sentence says this?|¿Qué oración dice esto?|Qual frase diz isso?|Quale frase dice questo?|Quelle phrase dit ça ?|Welcher Satz sagt das?|これを表す文はどちらですか？|कौन-सा वाक्य यह कहता है?|أنهي جملة بتقول كده؟|哪一句是这个意思？"),
  yours: localize("Finish the sentence with your own idea|Termina la oración con tu propia idea|Complete a frase com a sua própria ideia|Completa la frase con una tua idea|Termine la phrase avec ta propre idée|Beende den Satz mit deiner eigenen Idee|自分で考えて文を完成させてください|अपने मन से कुछ जोड़कर वाक्य पूरा करें|كمّل الجملة بفكرة من عندك|用你自己的想法把句子补充完整"),
  swapTo: localize("Change the marked part to “{word}” and say the whole sentence|Cambia la parte marcada por «{word}» y di la oración completa|Troque a parte marcada por “{word}” e diga a frase inteira|Cambia la parte evidenziata con «{word}» e di’ la frase intera|Remplace la partie marquée par « {word} » et dis toute la phrase|Ersetze den markierten Teil durch „{word}“ und sag den ganzen Satz|印の部分を「{word}」に変えて、文全体を言ってください|चिह्नित हिस्से को “{word}” से बदलें और पूरा वाक्य बोलें|غيّر الجزء المحدد لـ “{word}” وقول الجملة كلها|把标记的部分换成“{word}”，说出整句话"),
  joinWith: localize("Join them into one sentence with “{word}”|Únelas en una sola oración con «{word}»|Junte as duas em uma frase com “{word}”|Uniscile in una sola frase con «{word}»|Relie-les en une seule phrase avec « {word} »|Verbinde beides mit „{word}“ zu einem Satz|「{word}」を使って1つの文につなげてください|“{word}” से दोनों को एक वाक्य में जोड़ें|اربطهم في جملة واحدة بـ “{word}”|用“{word}”把它们连成一句话"),
  usedStill: localize("Does this person still work there?|¿Esta persona todavía trabaja ahí?|Essa pessoa ainda trabalha lá?|Questa persona lavora ancora lì?|Est-ce que cette personne travaille encore là ?|Arbeitet diese Person noch dort?|この人は今もそこで働いていますか？|क्या यह व्यक्ति अब भी वहाँ काम करता है?|الشخص ده لسه بيشتغل هناك؟|这个人现在还在那里工作吗？"),
  usedBefore: localize("Change this sentence: use “used to”|Cambia esta oración: usa «used to»|Mude esta frase: use “used to”|Cambia questa frase: usa «used to»|Change cette phrase : utilise « used to »|Ändere diesen Satz: Benutze „used to“|この文を「used to」を使って言い換えてください|इस वाक्य को “used to” के साथ बदलें|غيّر الجملة دي واستخدم “used to”|用“used to”改写这个句子"),
  usedReply: localize("Say no, but you did before. Use “used to”|Di que no, pero que antes sí. Usa «used to»|Diga que não, mas que antes sim. Use “used to”|Di’ di no, ma che prima sì. Usa «used to»|Réponds non, mais dis que c’était vrai avant. Utilise « used to »|Sag Nein, aber früher schon. Benutze „used to“|「いいえ、でも前はそうでした」と答えてください。「used to」を使います|कहें कि नहीं, पर पहले करते थे। “used to” का इस्तेमाल करें|قول لأ، بس زمان كنت بتشتغل هناك. استخدم “used to”|回答现在不是，但以前是。请用“used to”"),
  usedFinish: localize("Finish this with something you did before, but don’t do now|Termina la frase con algo que hacías antes, pero ya no|Complete com algo que você fazia antes, mas não faz mais|Completa la frase con qualcosa che facevi prima, ma ora non più|Termine la phrase avec quelque chose que tu faisais avant, mais plus maintenant|Beende den Satz mit etwas, das du früher gemacht hast, aber jetzt nicht mehr|前はしていたけれど今はしていないことを入れて、文を完成させてください|वाक्य को ऐसी बात से पूरा करें जो आप पहले करते थे, पर अब नहीं|كمّل الجملة بحاجة كنت بتعملها زمان ودلوقتي لأ|用一件你以前做、现在不做的事把句子补充完整"),
  correct: localize("Correct the marked part|Corrige la parte marcada|Corrija a parte marcada|Correggi la parte evidenziata|Corrige la partie indiquée|Korrigiere den markierten Teil|印の部分を直してください|चिह्नित हिस्से को ठीक करें|صحّح الجزء المحدد|改正标记的部分"),
  complete: localize("Fill the gap and say the whole sentence|Completa el espacio y di la oración entera|Preencha a lacuna e diga a frase inteira|Completa lo spazio e di’ la frase intera|Complète le blanc et dis toute la phrase|Füll die Lücke und sag den ganzen Satz|空欄を埋めて文全体を言ってください|खाली जगह भरकर पूरा वाक्य बोलें|كمّل الفراغ وقول الجملة كاملة|填空并说出完整的句子"),
  plural: localize("Say the whole phrase with {n} instead of 1|Di la frase completa con {n} en vez de 1|Diga a frase inteira com {n} em vez de 1|Di la frase intera con {n} invece di 1|Dis toute l’expression avec {n} au lieu de 1|Sag den ganzen Ausdruck mit {n} statt 1|数を1から{n}に変えて、フレーズ全体を言ってください|1 की जगह {n} लगाकर पूरा वाक्यांश बोलें|قول العبارة كاملة باستخدام {n} بدل 1|把数量从1改成{n}，说出完整的短语"),
  zeroFrequency: localize("Say this never happens|Di que esto no pasa en ningún momento|Diga que isso nunca acontece|Di che non succede mai|Dis que cela n’arrive jamais|Sag, dass das nie passiert|一度も起こらないと言ってください|कहें कि ऐसा कभी नहीं होता|قول إن ده مش بيحصل أبدًا|表达这件事从不发生"),
  negative: localize("Make this negative|Pásalo a negativo|Passe para a negativa|Metti alla forma negativa|Mets à la forme négative|Verneine den Satz|否定形にしてください|इसे नकारात्मक बनाएं|حوّل الجملة للنفي|改为否定句"),
  order: localize("Put the parts in order and say the whole sentence|Ordena las partes y di la oración completa|Coloque as partes em ordem e diga a frase inteira|Metti le parti in ordine e di’ la frase completa|Remets les éléments dans l’ordre et dis la phrase entière|Ordne die Teile und sag den ganzen Satz|正しい順番に並べて文全体を言ってください|हिस्सों को सही क्रम में लगाकर पूरा वाक्य बोलें|رتّب الأجزاء وقول الجملة كاملة|按正确顺序排列并说出完整的句子"),
  change: localize("Rewrite this using “{word}”|Reformula usando «{word}»|Reescreva usando “{word}”|Riformula usando «{word}»|Reformule avec « {word} »|Formuliere das mit „{word}“ um|「{word}」を使って言い換えてください|“{word}” का इस्तेमाल करके फिर से कहें|أعد الصياغة باستخدام «{word}»|用“{word}”改写这句话"),
  answer: localize("Answer, starting like this|Responde empezando así|Responda começando assim|Rispondi cominciando così|Réponds en commençant ainsi|Antworte und beginne so|こう始めて答えよう|इस तरह शुरू करके जवाब दें|رد وابدأ كده|这样开头来回答"),
  ask: localize("Ask the question that gets this answer|Haz la pregunta que lleva a esta respuesta|Faça a pergunta que leva a esta resposta|Fai la domanda che porta a questa risposta|Pose la question qui amène cette réponse|Stell die Frage, auf die das die Antwort ist|この答えになる質問をしよう|वह सवाल पूछें जिसका यह जवाब है|اسأل السؤال اللي دي إجابته|说出能得到这个回答的问题"),
  report: localize("Report the speech starting with “{word}”|Cuenta lo que se dijo empezando por «{word}»|Relate o que foi dito começando com “{word}”|Riferisci le parole iniziando con «{word}»|Rapporte les paroles en commençant par « {word} »|Gib die Aussage wieder und beginne mit „{word}“|「{word}」で始めて発言を伝えてください|“{word}” से शुरू करके कही गई बात बताएं|انقل الكلام وابدأ بـ «{word}»|以“{word}”开头转述这句话"),
  form: localize("Put the marked word in the right form|Pon la palabra marcada en la forma correcta|Coloque a palavra marcada na forma certa|Metti la parola evidenziata nella forma giusta|Mets le mot marqué à la bonne forme|Setz das markierte Wort in die richtige Form|印の言葉を正しい形にしよう|चिह्नित शब्द को सही रूप में बदलें|حط الكلمة المحددة في شكلها الصح|把标出的词变成正确的形式"),
  formWith: localize("Put the marked word in the right form with “{word}”|Pon la palabra marcada en la forma correcta con «{word}»|Coloque a palavra marcada na forma certa com “{word}”|Metti la parola evidenziata nella forma giusta con «{word}»|Mets le mot marqué à la bonne forme avec « {word} »|Setz das markierte Wort mit „{word}“ in die richtige Form|「{word}」を使って、印の言葉を正しい形にしよう|“{word}” के साथ चिह्नित शब्द को सही रूप में बदलें|حط الكلمة المحددة في شكلها الصح مع «{word}»|用“{word}”把标出的词变成正确的形式"),
  join: localize("Join them into one sentence|Únelas en una sola oración|Junte as duas em uma frase|Uniscile in una sola frase|Relie-les en une seule phrase|Verbinde beides zu einem Satz|1つの文につなげてください|दोनों को एक वाक्य में जोड़ें|اربطهم في جملة واحدة|把它们连成一句"),
  choose: localize("Which one fits?|¿Cuál encaja?|Qual se encaixa?|Quale va bene?|Lequel convient ?|Was passt?|どちらが合う？|कौन-सा सही बैठता है?|أنهي واحدة تنفع؟|哪个合适？"),
};

// The instruction describes the requested change. The card itself contains
// just the original phrase, both on screen and in hands-free practice.
function transformation(card, sentence, lang) {
  const { slug } = card;
  const { change } = sentence;
  const withWord = (key, word = change) => taskCopy[key][lang].replace("{word}", word);
  if (sentence.task === "report") return withWord("report");
  if (sentence.task === "answer") return (slug === "attached" ? taskCopy.attachedReply : taskCopy.affirmative)[lang];
  if (slug === "colors") return withWord("addColor", colorNames[change][lang]);
  if (slug === "plural") {
    const count = { dos: 2, tres: 3, cuatro: 4 }[change];
    return taskCopy.plural[lang].replace("{n}", count);
  }
  if (["no", "negate", "never", "negative-command"].includes(slug)) {
    return (change === "nunca" ? taskCopy.zeroFrequency : taskCopy.negative)[lang];
  }
  if (slug === "owners") return (change === "tú" ? taskCopy.yoursInstead : taskCopy.mineInstead)[lang];
  if (slug === "agree") return taskCopy.pluralPhrase[lang];
  if (slug === "epithet") return taskCopy.adjectiveFirst[lang];
  if (slug === "le-lo") return withWord("regionalPronoun", change.replace(/^en |…$/g, ""));
  if (["greeting", "offer", "address", "formal-command"].includes(slug)) return withWord("addressPerson");
  if (["present-ar", "present-er-ir", "irregular", "stem", "routine", "adjectives"].includes(slug)) {
    return withWord("subject");
  }
  return withWord("change");
}

// "Ana llamar." alone doesn't say which Spanish helper the card is about.
const helpers = {
  just: "acabar de", "near-future": "ir a", usually: "soler", became: "llegar a",
  progressive: "estar", "past-progressive": "estar", "should-have": "deber haber",
  perfect: "haber", pluperfect: "haber", "future-perfect": "haber",
  "would-have": "haber", "hope-past": "haber", "past-if": "haber",
};
export function helperVerb(card, sentence) {
  return card.language === "es" && sentence.task === "form" && !sentence.instruction ? helpers[card.slug] : undefined;
}

// The help line as plain words, for the voice and the AI.
export const tipText = ({ rule, form, means }) =>
  [rule, [form, means].filter(Boolean).join(" = ")].filter(Boolean).join(" ");

export function grammarQuestion(card, sentence, lang) {
  const { task, instruction: key, change } = sentence;
  const helper = helperVerb(card, sentence);
  const instruction = helper ? taskCopy.formWith[lang].replace("{word}", helper)
    : !key && ["change", "answer", "report"].includes(task) ? transformation(card, sentence, lang)
    : taskCopy[key || task][lang].replace("{word}", change);
  return {
    instruction,
    sentence: sentence.from,
    ...(task === "choose" && { options: sentence.options }),
    ...(card.tip && { tip: tipText(card.tip) }),
    ...(sentence.example && { example: sentence.example, ...(sentence.meaning && { exampleMeans: sentence.meaning }) }),
    // What the finished sentence should say. Left out where it is the question,
    // the answer, or up to the learner.
    ...(sentence.meaning && !sentence.open && !["meaning", "which"].includes(key)
      && { shouldMean: sentence.meaning }),
  };
}
