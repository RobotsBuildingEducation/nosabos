// The username field on the second onboarding step, for accounts without a name.
const ONBOARDING_USERNAME_COPY = {
  en: {
    title: "Username",
    description: "Choose the name other learners will see. It's also your Nostr name.",
    placeholder: "Enter your username",
    secretKey: "That looks like your secret key. Keep it private and enter a name instead.",
  },
  es: {
    title: "Nombre de usuario",
    description: "Elige el nombre que verán los demás. También será tu nombre en Nostr.",
    placeholder: "Ingresa tu nombre de usuario",
    secretKey: "Eso parece tu clave secreta. Mantenla en privado y escribe un nombre.",
  },
  pt: {
    title: "Nome de usuário",
    description: "Escolha o nome que os outros vão ver. Ele também será seu nome no Nostr.",
    placeholder: "Digite seu nome de usuário",
    secretKey: "Isso parece ser sua chave secreta. Mantenha-a em segredo e digite um nome.",
  },
  it: {
    title: "Nome utente",
    description: "Scegli il nome che vedranno gli altri. Sarà anche il tuo nome su Nostr.",
    placeholder: "Inserisci il tuo nome utente",
    secretKey: "Sembra la tua chiave segreta. Tienila privata e inserisci un nome.",
  },
  fr: {
    title: "Nom d’utilisateur",
    description: "Choisis le nom que les autres verront. Ce sera aussi ton nom sur Nostr.",
    placeholder: "Entre ton nom d’utilisateur",
    secretKey: "On dirait ta clé secrète. Garde-la privée et entre plutôt un nom.",
  },
  de: {
    title: "Benutzername",
    description: "Wähle den Namen, den andere sehen. Er ist auch dein Name auf Nostr.",
    placeholder: "Gib deinen Benutzernamen ein",
    secretKey: "Das sieht nach deinem geheimen Schlüssel aus. Halte ihn geheim und gib einen Namen ein.",
  },
  ja: {
    title: "ユーザー名",
    description: "ほかの学習者に表示される名前です。Nostrでの名前にもなります。",
    placeholder: "ユーザー名を入力",
    secretKey: "シークレットキーのようです。キーは公開せず、名前を入力してください。",
  },
  hi: {
    title: "उपयोगकर्ता नाम",
    description: "वह नाम चुनें जो दूसरों को दिखेगा। यही Nostr पर भी आपका नाम होगा।",
    placeholder: "अपना उपयोगकर्ता नाम दर्ज करें",
    secretKey: "यह आपकी सीक्रेट कुंजी लगती है। इसे निजी रखें और इसकी जगह कोई नाम लिखें।",
  },
  ar: {
    title: "اسم المستخدم",
    description: "اختر الاسم الذي سيراه الآخرون. سيكون أيضًا اسمك على Nostr.",
    placeholder: "اكتب اسم المستخدم",
    secretKey: "يبدو أن هذا مفتاحك السري. احتفظ به لنفسك واكتب اسمًا بدلًا منه.",
  },
  zh: {
    title: "用户名",
    description: "选择其他学习者会看到的名字，它也是你在 Nostr 上的名字。",
    placeholder: "输入用户名",
    secretKey: "这看起来是你的私密密钥。请妥善保管，并改为输入一个名字。",
  },
};

export const onboardingUsernameCopy = (lang) =>
  ONBOARDING_USERNAME_COPY[lang] || ONBOARDING_USERNAME_COPY.en;
