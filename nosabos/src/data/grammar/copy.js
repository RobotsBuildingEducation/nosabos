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
  subject: localize("Change the subject to “{word}” and say the whole sentence|Cambia el sujeto a «{word}» y di la oración completa|Mude o sujeito para “{word}” e diga a frase inteira|Cambia il soggetto in «{word}» e di la frase intera|Remplace le sujet par « {word} » et dis toute la phrase|Sag den ganzen Satz mit „{word}“ als Subjekt|主語を「{word}」に変えて文全体を言ってください|कर्ता को “{word}” में बदलकर पूरा वाक्य बोलें|غيّر الفاعل إلى «{word}» وقول الجملة كاملة|把主语换成“{word}”，说出完整的句子"),
  addressPerson: localize("Say this to {word} instead|Díselo a {word} en su lugar|Diga isso a {word}|Rivolgiti invece a {word}|Adresse-toi plutôt à {word}|Sag das stattdessen zu {word}|相手を「{word}」に変えて言ってください|यही बात अब {word} से कहें|قول الكلام ده لـ {word} بدلًا منه|换成对{word}说这句话"),
  pluralPhrase: localize("Make the whole phrase plural|Pon toda la frase en plural|Passe a expressão inteira para o plural|Metti tutta l’espressione al plurale|Mets toute l’expression au pluriel|Setze den ganzen Ausdruck in den Plural|フレーズ全体を複数形にしてください|पूरे वाक्यांश को बहुवचन में बदलें|حوّل العبارة كلها للجمع|把整个短语改为复数"),
  attachedReply: localize("Answer yes and attach the object pronoun to the infinitive|Responde que sí y une el pronombre de objeto al infinitivo|Responda que sim e ligue o pronome de objeto ao infinitivo|Rispondi di sì unendo il pronome oggetto all’infinito|Réponds oui et attache le pronom complément à l’infinitif|Antworte mit Ja und hänge das Objektpronomen an den Infinitiv an|肯定文で答え、目的語の代名詞を不定詞の末尾につけてください|हाँ में जवाब दें और कर्मवाचक सर्वनाम को क्रिया के मूल रूप के अंत में जोड़ें|جاوب بالإيجاب ووصّل ضمير المفعول بآخر الفعل في صيغة المصدر|作肯定回答，把宾语代词接在动词不定式末尾"),
  affirmative: localize("Answer yes, replacing the objects with pronouns|Responde que sí y sustituye los complementos por pronombres|Responda que sim e substitua os objetos por pronomes|Rispondi di sì sostituendo i complementi con pronomi|Réponds oui en remplaçant les compléments par des pronoms|Antworte mit Ja und ersetze die Objekte durch Pronomen|目的語を代名詞に変えて肯定文で答えてください|कर्म की जगह सर्वनाम लगाकर हाँ में जवाब दें|جاوب بالإيجاب واستبدل المفعول بضمير|用代词替换宾语，作肯定回答"),
  adjectiveFirst: localize("Move the adjective before the noun|Pon el adjetivo antes del sustantivo|Coloque o adjetivo antes do substantivo|Metti l’aggettivo prima del nome|Place l’adjectif avant le nom|Stelle das Adjektiv vor das Nomen|形容詞を名詞の前に置いてください|विशेषण को संज्ञा से पहले रखें|حط الصفة قبل الاسم|把形容词放在名词前面"),
  regionalPronoun: localize("Replace the person’s name with a pronoun as used in {word}|Sustituye el nombre por un pronombre como se usa en {word}|Substitua o nome por um pronome como se usa em {word}|Sostituisci il nome con un pronome come si usa a {word}|Remplace le nom par un pronom comme on le fait à {word}|Ersetze den Namen durch ein in {word} übliches Pronomen|{word}で使われる代名詞に名前を置き換えてください|नाम की जगह {word} में इस्तेमाल होने वाला सर्वनाम लगाएं|بدّل الاسم بضمير زي ما بيستخدموه في {word}|按{word}的用法，用代词替换人名"),
  correct: localize("Correct the marked part|Corrige la parte marcada|Corrija a parte marcada|Correggi la parte evidenziata|Corrige la partie indiquée|Korrigiere den markierten Teil|印の部分を直してください|चिह्नित हिस्से को ठीक करें|صحّح الجزء المحدد|改正标记的部分"),
  followUp: localize("Ask a follow-up question|Haz una pregunta sobre lo que te dijeron|Faça uma pergunta sobre o que ouviu|Fai una domanda su quello che hai sentito|Pose une question sur ce qu’on vient de te dire|Stell eine Rückfrage|相手の話について質問してください|इस बात पर एक और सवाल पूछें|اسأل سؤال عن الكلام ده|根据对方的话追问一句"),
  indirect: localize("Report what Alex said using indirect speech|Cuenta lo que dijo Alex en estilo indirecto|Conte o que Alex disse em discurso indireto|Riferisci le parole di Alex in forma indiretta|Rapporte les paroles d’Alex au discours indirect|Gib Alex’ Worte in indirekter Rede wieder|アレックスの言葉を間接話法で伝えてください|एलेक्स की बात को अप्रत्यक्ष कथन में बताएं|انقل كلام أليكس بأسلوب غير مباشر|用间接引语转述亚历克斯的话"),
  yourTurn: localize("Reply with a similar fact about yourself|Responde con algo parecido sobre ti|Responda com algo parecido sobre você|Rispondi con un fatto simile su di te|Réponds en disant quelque chose de similaire sur toi|Sag etwas Ähnliches über dich selbst|同じように自分のことを答えてください|इसी तरह अपने बारे में कुछ बताएं|رد بحاجة مشابهة عن نفسك|仿照对方的话说说自己"),
  reasonReply: localize("Reply and give a reason for your response|Responde y explica por qué|Responda e diga por quê|Rispondi e spiega perché|Réponds et explique pourquoi|Antworte und begründe deine Antwort|理由を添えて返事をしてください|जवाब दें और उसका कारण बताएं|رد ووضّح السبب|回答并说明理由"),
  detail: localize("Change one detail but keep the same sentence pattern|Cambia un detalle sin cambiar la estructura|Mude um detalhe mantendo a estrutura|Cambia un dettaglio mantenendo la struttura|Change un détail en gardant la même structure|Ändere ein Detail und behalte den Satzbau bei|文の形を保って内容を一つ変えてください|वाक्य की बनावट वही रखकर एक बात बदलें|غيّر تفصيلة واحدة بنفس تركيب الجملة|保持句型不变，换一个细节"),
  addIdea: localize("Add one more idea using a joining word|Añade otra idea con una palabra de enlace|Acrescente outra ideia com um conectivo|Aggiungi un’altra idea con una congiunzione|Ajoute une idée avec un mot de liaison|Ergänze mit einem Bindewort eine weitere Idee|接続表現でもう一つの内容をつないでください|जोड़ने वाले शब्द से एक और बात जोड़ें|ضيف فكرة تانية بأداة ربط|用连接词再加一个意思"),
  linkReason: localize("Extend this sentence by adding a reason|Amplía la oración añadiendo una razón|Complete a frase acrescentando uma razão|Estendi la frase aggiungendo un motivo|Prolonge la phrase en ajoutant une raison|Erweitere den Satz um eine Begründung|理由を加えて一文にしてください|इसी वाक्य में एक कारण जोड़ें|ضيف سبب في نفس الجملة|在同一句话中补充原因"),
  contrast: localize("Add a contrasting idea in the same sentence|Añade una idea opuesta en la misma oración|Adicione uma ideia contrastante na mesma frase|Aggiungi un contrasto nella stessa frase|Ajoute une idée opposée dans la même phrase|Ergänze im selben Satz einen Gegensatz|反対の内容を加えて一文にしてください|इसी वाक्य में एक विपरीत विचार जोड़ें|ضيف فكرة معاكسة في نفس الجملة|在同一句话中补充一个相反的意思"),
  finishPhrase: localize("Fill the gap and say the whole phrase|Completa el espacio y di la frase entera|Preencha a lacuna e diga a expressão inteira|Completa lo spazio e di tutta l’espressione|Complète le blanc et dis toute l’expression|Füll die Lücke und sag den ganzen Ausdruck|空欄を埋めてフレーズ全体を言ってください|खाली जगह भरकर पूरा वाक्यांश बोलें|كمّل الفراغ وقول العبارة كاملة|填空并说出完整的短语"),
  complete: localize("Fill the gap and say the whole sentence|Completa el espacio y di la oración entera|Preencha a lacuna e diga a frase inteira|Completa lo spazio e di la frase intera|Complète le blanc et dis toute la phrase|Füll die Lücke und sag den ganzen Satz|空欄を埋めて文全体を言ってください|खाली जगह भरकर पूरा वाक्य बोलें|كمّل الفراغ وقول الجملة كاملة|填空并说出完整的句子"),
  compose: localize("Use both parts in a sentence of your own|Crea una oración con las dos partes|Crie uma frase com as duas partes|Crea una frase con entrambe le parti|Fais une phrase avec les deux éléments|Bilde mit beiden Teilen einen eigenen Satz|両方の語句を使って自分で文を作ってください|दोनों हिस्सों से अपना वाक्य बनाएं|كوّن جملة من عندك باستخدام الجزأين|用这两部分自己造句"),
  plural: localize("Say the whole phrase with {n} instead of 1|Di la frase completa con {n} en vez de 1|Diga a frase inteira com {n} em vez de 1|Di la frase intera con {n} invece di 1|Dis toute l’expression avec {n} au lieu de 1|Sag den ganzen Ausdruck mit {n} statt 1|数を1から{n}に変えて、フレーズ全体を言ってください|1 की जगह {n} लगाकर पूरा वाक्यांश बोलें|قول العبارة كاملة باستخدام {n} بدل 1|把数量从1改成{n}，说出完整的短语"),
  zeroFrequency: localize("Say this never happens|Di que esto no pasa en ningún momento|Diga que isso nunca acontece|Di che non succede mai|Dis que cela n’arrive jamais|Sag, dass das nie passiert|一度も起こらないと言ってください|कहें कि ऐसा कभी नहीं होता|قول إن ده مش بيحصل أبدًا|表达这件事从不发生"),
  negative: localize("Make this negative|Pásalo a negativo|Passe para a negativa|Metti alla forma negativa|Mets à la forme négative|Verneine den Satz|否定形にしてください|इसे नकारात्मक बनाएं|حوّل الجملة للنفي|改为否定句"),
  fullReply: localize("Answer in a full sentence|Responde con una oración completa|Responda com uma frase completa|Rispondi con una frase completa|Réponds par une phrase complète|Antworte in einem ganzen Satz|文で答えてください|पूरे वाक्य में जवाब दें|جاوب بجملة كاملة|用完整的句子回答"),
  respond: localize("Reply in your own words|Responde con tus propias palabras|Responda com suas palavras|Rispondi con parole tue|Réponds avec tes propres mots|Antworte mit eigenen Worten|自分の言葉で答えてください|अपने शब्दों में जवाब दें|جاوب بطريقتك|用自己的话回答"),
  order: localize("Put the parts in order and say the whole sentence|Ordena las partes y di la oración completa|Coloque as partes em ordem e diga a frase inteira|Metti le parti in ordine e di la frase completa|Remets les éléments dans l’ordre et dis la phrase entière|Ordne die Teile und sag den ganzen Satz|正しい順番に並べて文全体を言ってください|हिस्सों को सही क्रम में लगाकर पूरा वाक्य बोलें|رتّب الأجزاء وقول الجملة كاملة|按正确顺序排列并说出完整的句子"),
  swap: localize("Swap the marked part for this|Cambia lo marcado por esto|Troque a parte marcada por isto|Sostituisci la parte evidenziata con questo|Remplace la partie marquée par ceci|Ersetze den markierten Teil hiermit|色の部分をこれに変えよう|रंगीन हिस्से की जगह यह लगाएँ|بدّل الجزء المتعلّم بده|把标出的部分换成这个"),
  change: localize("Rewrite this using “{word}”|Reformula usando «{word}»|Reescreva usando “{word}”|Riformula usando «{word}»|Reformule avec « {word} »|Formuliere das mit „{word}“ um|「{word}」を使って言い換えてください|“{word}” का इस्तेमाल करके फिर से कहें|أعد الصياغة باستخدام «{word}»|用“{word}”改写这句话"),
  answer: localize("Answer, starting like this|Responde empezando así|Responda começando assim|Rispondi cominciando così|Réponds en commençant ainsi|Antworte und beginne so|こう始めて答えよう|इस तरह शुरू करके जवाब दें|رد وابدأ كده|这样开头来回答"),
  ask: localize("Ask the question that gets this answer|Haz la pregunta que lleva a esta respuesta|Faça a pergunta que leva a esta resposta|Fai la domanda che porta a questa risposta|Pose la question qui amène cette réponse|Stell die Frage, auf die das die Antwort ist|この答えになる質問をしよう|वह सवाल पूछें जिसका यह जवाब है|اسأل السؤال اللي دي إجابته|说出能得到这个回答的问题"),
  report: localize("Report the speech starting with “{word}”|Cuenta lo que se dijo empezando por «{word}»|Relate o que foi dito começando com “{word}”|Riferisci le parole iniziando con «{word}»|Rapporte les paroles en commençant par « {word} »|Gib die Aussage wieder und beginne mit „{word}“|「{word}」で始めて発言を伝えてください|“{word}” से शुरू करके कही गई बात बताएं|انقل الكلام وابدأ بـ «{word}»|以“{word}”开头转述这句话"),
  form: localize("Put the marked word in the right form|Pon la palabra marcada en la forma correcta|Coloque a palavra marcada na forma certa|Metti la parola evidenziata nella forma giusta|Mets le mot marqué à la bonne forme|Setz das markierte Wort in die richtige Form|色の言葉を正しい形にしよう|रंगीन शब्द को सही रूप में बदलें|حط الكلمة المتعلّمة في شكلها الصح|把标出的词变成正确的形式"),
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

export function grammarQuestion(card, sentence, lang) {
  const task = sentence.instruction || (card.slug === "home" ? "fullReply" : sentence.task);
  const transform = !sentence.instruction && ["change", "answer", "report"].includes(sentence.task);
  return {
    instruction: transform ? transformation(card, sentence, lang) : taskCopy[task][lang],
    sentence: sentence.from,
    ...(sentence.task === "choose" && { options: sentence.options }),
  };
}
