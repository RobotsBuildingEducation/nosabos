// The Bitcoin intro: five steps shown once per account before its wallet,
// in NahuaStory's coin panel and in the language app (the post-lesson
// Bitcoin modal and the Bitcoin wallet in settings). One text for both.
const INTRO = {
  en: {
    back: "Back", next: "Continue", finish: "Open my wallet",
    steps: [
      { title: "Create scholarships with learning", body: [
        "What does this mean?",
      ] },
      { title: "Safety", body: [
        "This is an experimental feature. You’ll only be able to deposit between 5 and 10 cents USD worth of Bitcoin to see how it works. This will give you 100 units of Bitcoin (₿100) to use.",
      ] },
      { title: "", body: [
        "If you choose to deposit, every time you gain experience for making progress on our education apps, a unit of Bitcoin (worth about 10% of a penny or less) will be sent to a recipient you choose.",
        "These transactions are public and can be verified.",
      ] },
      { title: "", body: [
        "All it takes is having an app like Cash App and scanning a QR code with it, or sending it manually to the address we provide.",
      ] },
      { title: "", body: [
        "That’s it! Simple yet magical. I hope one day the recipients you choose can be schools in need of better support around the world.",
      ] },
    ],
  },
  es: {
    back: "Volver", next: "Continuar", finish: "Abrir mi billetera",
    steps: [
      { title: "Crea becas aprendiendo", body: [
        "¿Qué significa esto?",
      ] },
      { title: "Seguridad", body: [
        "Esta es una función experimental. Solo podrás depositar entre 5 y 10 centavos USD en Bitcoin para ver cómo funciona. Esto te dará 100 unidades de Bitcoin (₿100) para usar.",
      ] },
      { title: "", body: [
        "Si decides depositar, cada vez que ganes experiencia por avanzar en nuestras apps educativas, se enviará una unidad de Bitcoin (que vale alrededor del 10 % de un centavo o menos) al destinatario que elijas.",
        "Estas transacciones son públicas y se pueden verificar.",
      ] },
      { title: "", body: [
        "Solo necesitas una app como Cash App para escanear un código QR, o enviarlo manualmente a la dirección que te damos.",
      ] },
      { title: "", body: [
        "¡Eso es todo! Simple, pero mágico. Espero que algún día los destinatarios que elijas puedan ser escuelas de todo el mundo que necesitan más apoyo.",
      ] },
    ],
  },
  pt: {
    back: "Voltar", next: "Continuar", finish: "Abrir minha carteira",
    steps: [
      { title: "Crie bolsas de estudo aprendendo", body: [
        "O que isso significa?",
      ] },
      { title: "Segurança", body: [
        "Este é um recurso experimental. Você só poderá depositar entre 5 e 10 centavos USD em Bitcoin para ver como funciona. Isso vai te dar 100 unidades de Bitcoin (₿100) para usar.",
      ] },
      { title: "", body: [
        "Se você decidir depositar, toda vez que ganhar experiência ao avançar nos nossos apps educacionais, uma unidade de Bitcoin (que vale cerca de 10% de um centavo ou menos) será enviada ao destinatário que você escolher.",
        "Essas transações são públicas e podem ser verificadas.",
      ] },
      { title: "", body: [
        "Basta ter um app como o Cash App e escanear um QR code com ele, ou enviar manualmente para o endereço que fornecemos.",
      ] },
      { title: "", body: [
        "É isso! Simples, mas mágico. Espero que um dia os destinatários que você escolher possam ser escolas pelo mundo que precisam de mais apoio.",
      ] },
    ],
  },
  it: {
    back: "Indietro", next: "Continua", finish: "Apri il mio portafoglio",
    steps: [
      { title: "Crea borse di studio imparando", body: [
        "Che cosa significa?",
      ] },
      { title: "Sicurezza", body: [
        "Questa è una funzione sperimentale. Potrai depositare solo l’equivalente di 5–10 centesimi USD in Bitcoin, per vedere come funziona. Così avrai 100 unità di Bitcoin (₿100) da usare.",
      ] },
      { title: "", body: [
        "Se scegli di depositare, ogni volta che guadagni esperienza facendo progressi nelle nostre app educative, un’unità di Bitcoin (che vale circa il 10% di un centesimo o meno) verrà inviata al destinatario che scegli.",
        "Queste transazioni sono pubbliche e verificabili.",
      ] },
      { title: "", body: [
        "Basta avere un’app come Cash App e inquadrare un codice QR, oppure inviare manualmente all’indirizzo che ti forniamo.",
      ] },
      { title: "", body: [
        "Tutto qui! Semplice ma magico. Spero che un giorno i destinatari che scegli possano essere scuole nel mondo che hanno bisogno di più sostegno.",
      ] },
    ],
  },
  fr: {
    back: "Retour", next: "Continuer", finish: "Ouvrir mon portefeuille",
    steps: [
      { title: "Créez des bourses en apprenant", body: [
        "Qu’est-ce que ça veut dire ?",
      ] },
      { title: "Sécurité", body: [
        "C’est une fonctionnalité expérimentale. Vous pourrez seulement déposer l’équivalent de 5 à 10 centimes USD en Bitcoin, pour voir comment ça marche. Cela vous donnera 100 unités de Bitcoin (₿100) à utiliser.",
      ] },
      { title: "", body: [
        "Si vous choisissez de déposer, chaque fois que vous gagnez de l’expérience en progressant dans nos applis éducatives, une unité de Bitcoin (qui vaut environ 10 % d’un centime, voire moins) sera envoyée au destinataire de votre choix.",
        "Ces transactions sont publiques et vérifiables.",
      ] },
      { title: "", body: [
        "Il suffit d’une appli comme Cash App pour scanner un code QR, ou d’un envoi manuel à l’adresse que nous fournissons.",
      ] },
      { title: "", body: [
        "C’est tout ! Simple, mais magique. J’espère qu’un jour, les destinataires que vous choisissez pourront être des écoles du monde entier qui ont besoin de plus de soutien.",
      ] },
    ],
  },
  de: {
    back: "Zurück", next: "Weiter", finish: "Meine Wallet öffnen",
    steps: [
      { title: "Stipendien schaffen durch Lernen", body: [
        "Was bedeutet das?",
      ] },
      { title: "Sicherheit", body: [
        "Das ist eine experimentelle Funktion. Du kannst nur Bitcoin im Wert von 5 bis 10 Cent USD einzahlen, um zu sehen, wie es funktioniert. Damit hast du 100 Bitcoin-Einheiten (₿100) zur Verfügung.",
      ] },
      { title: "", body: [
        "Wenn du einzahlst, wird jedes Mal, wenn du in unseren Lern-Apps Fortschritte machst und Erfahrung sammelst, eine Bitcoin-Einheit (etwa ein Zehntel Cent wert oder weniger) an einen Empfänger deiner Wahl geschickt.",
        "Diese Transaktionen sind öffentlich und überprüfbar.",
      ] },
      { title: "", body: [
        "Du brauchst nur eine App wie Cash App, um einen QR-Code zu scannen – oder du sendest es manuell an die Adresse, die wir dir geben.",
      ] },
      { title: "", body: [
        "Das war’s! Einfach und doch magisch. Ich hoffe, dass die Empfänger, die du wählst, eines Tages Schulen auf der ganzen Welt sein können, die mehr Unterstützung brauchen.",
      ] },
    ],
  },
  ja: {
    back: "戻る", next: "続ける", finish: "ウォレットを開く",
    steps: [
      { title: "学びで奨学金をつくる", body: [
        "これってどういうこと？",
      ] },
      { title: "安全性", body: [
        "これは実験的な機能です。仕組みを試すために、入金できるのは5〜10セント（USD）相当のビットコインだけです。これで100単位のビットコイン（₿100）が使えるようになります。",
      ] },
      { title: "", body: [
        "入金すると、私たちの学習アプリで進歩して経験値を得るたびに、ビットコイン1単位（1セントの10%ほどかそれ以下の価値）が、あなたが選んだ受取人に送られます。",
        "これらの取引は公開されていて、誰でも確認できます。",
      ] },
      { title: "", body: [
        "必要なのは、Cash Appのようなアプリだけ。それでQRコードをスキャンするか、こちらが用意するアドレスに手動で送るだけです。",
      ] },
      { title: "", body: [
        "これだけです！シンプルなのに、魔法のよう。いつか、あなたが選ぶ受取人が、もっと支援を必要としている世界中の学校になればいいなと思っています。",
      ] },
    ],
  },
  hi: {
    back: "वापस", next: "आगे बढ़ें", finish: "मेरा वॉलेट खोलें",
    steps: [
      { title: "सीखते हुए छात्रवृत्तियाँ बनाइए", body: [
        "इसका क्या मतलब है?",
      ] },
      { title: "सुरक्षा", body: [
        "यह एक प्रायोगिक सुविधा है। यह कैसे काम करता है, यह देखने के लिए आप सिर्फ़ 5 से 10 सेंट USD के बराबर Bitcoin जमा कर पाएँगे। इससे आपको इस्तेमाल के लिए Bitcoin की 100 इकाइयाँ (₿100) मिलेंगी।",
      ] },
      { title: "", body: [
        "अगर आप जमा करना चुनते हैं, तो हमारे शिक्षा ऐप्स में प्रगति करके जब भी आप अनुभव कमाएँगे, Bitcoin की एक इकाई (जिसकी क़ीमत एक सेंट के लगभग 10% या उससे कम है) आपके चुने हुए प्राप्तकर्ता को भेजी जाएगी।",
        "ये लेन-देन सार्वजनिक हैं और इनकी जाँच की जा सकती है।",
      ] },
      { title: "", body: [
        "बस Cash App जैसा कोई ऐप चाहिए, जिससे आप QR कोड स्कैन करें, या हमारे दिए पते पर ख़ुद भेज दें।",
      ] },
      { title: "", body: [
        "बस इतना ही! आसान, फिर भी जादुई। मुझे उम्मीद है कि एक दिन आपके चुने हुए प्राप्तकर्ता दुनिया भर के वे स्कूल होंगे जिन्हें बेहतर मदद की ज़रूरत है।",
      ] },
    ],
  },
  ar: {
    back: "رجوع", next: "متابعة", finish: "افتح محفظتي",
    steps: [
      { title: "اصنع منحًا دراسية بالتعلّم", body: [
        "ماذا يعني ذلك؟",
      ] },
      { title: "الأمان", body: [
        "هذه ميزة تجريبية. لن تتمكن إلا من إيداع ما يعادل 5 إلى 10 سنتات USD من البيتكوين لترى كيف تعمل. وسيمنحك ذلك 100 وحدة من البيتكوين (₿100) لتستخدمها.",
      ] },
      { title: "", body: [
        "إذا اخترت الإيداع، فكلما اكتسبت خبرة بتقدّمك في تطبيقاتنا التعليمية، ستُرسَل وحدة واحدة من البيتكوين (وقيمتها نحو 10% من السنت أو أقل) إلى مستلم تختاره.",
        "هذه المعاملات علنية ويمكن التحقق منها.",
      ] },
      { title: "", body: [
        "كل ما تحتاجه هو تطبيق مثل Cash App لمسح رمز QR، أو الإرسال يدويًا إلى العنوان الذي نوفّره.",
      ] },
      { title: "", body: [
        "هذا كل شيء! بسيط لكنه ساحر. أتمنى أن يكون المستلمون الذين تختارهم يومًا ما مدارسَ حول العالم تحتاج إلى دعم أفضل.",
      ] },
    ],
  },
  zh: {
    back: "返回", next: "继续", finish: "打开我的钱包",
    steps: [
      { title: "用学习创造奖学金", body: [
        "这是什么意思？",
      ] },
      { title: "安全", body: [
        "这是一项实验性功能。你只能存入价值 5 到 10 美分（USD）的比特币，来体验它是怎么运作的。这会给你 100 个比特币单位（₿100）可以使用。",
      ] },
      { title: "", body: [
        "如果你选择存入，那么每当你在我们的教育应用中取得进步、获得经验值时，就会有一个比特币单位（价值约为一美分的 10% 或更少）发送给你选择的接收者。",
        "这些交易是公开的，可以验证。",
      ] },
      { title: "", body: [
        "你只需要一个像 Cash App 这样的应用，用它扫描二维码，或者手动发送到我们提供的地址。",
      ] },
      { title: "", body: [
        "就是这样！简单却很神奇。我希望有一天，你选择的接收者可以是世界各地需要更多支持的学校。",
      ] },
    ],
  },
};

export function getBitcoinIntroCopy(language) {
  return INTRO[language] || INTRO.en;
}
