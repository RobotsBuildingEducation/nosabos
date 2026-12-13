// Copy for the boot screen shown when the signed-in account couldn't be read
// (slow or offline connection). Bundled with the app shell on purpose: this
// screen appears when the network is failing, so it must not depend on a
// lazily loaded locale chunk.
const ACCOUNT_LOAD_COPY = {
  en: {
    title: "We couldn't load your account",
    body: "Your connection may be slow or offline. Your account and progress are safe — nothing was changed.",
    retry: "Try again",
  },
  es: {
    title: "No pudimos cargar tu cuenta",
    body: "Tu conexión puede estar lenta o sin internet. Tu cuenta y tu progreso están a salvo: no se cambió nada.",
    retry: "Intentar de nuevo",
  },
  pt: {
    title: "Não conseguimos carregar sua conta",
    body: "Sua conexão pode estar lenta ou offline. Sua conta e seu progresso estão seguros — nada foi alterado.",
    retry: "Tentar novamente",
  },
  it: {
    title: "Non siamo riusciti a caricare il tuo account",
    body: "La connessione potrebbe essere lenta o assente. Il tuo account e i tuoi progressi sono al sicuro: non è stato modificato nulla.",
    retry: "Riprova",
  },
  fr: {
    title: "Impossible de charger ton compte",
    body: "Ta connexion est peut-être lente ou coupée. Ton compte et ta progression sont en sécurité : rien n’a été modifié.",
    retry: "Réessayer",
  },
  de: {
    title: "Wir konnten dein Konto nicht laden",
    body: "Deine Verbindung ist vielleicht langsam oder offline. Dein Konto und dein Fortschritt sind sicher – es wurde nichts geändert.",
    retry: "Erneut versuchen",
  },
  ja: {
    title: "アカウントを読み込めませんでした",
    body: "接続が遅いか、オフラインになっている可能性があります。アカウントと学習の進捗は安全で、何も変更されていません。",
    retry: "もう一度試す",
  },
  hi: {
    title: "हम आपका खाता लोड नहीं कर सके",
    body: "आपका कनेक्शन धीमा या ऑफ़लाइन हो सकता है। आपका खाता और प्रगति सुरक्षित हैं — कुछ भी नहीं बदला गया।",
    retry: "फिर से कोशिश करें",
  },
  ar: {
    title: "ما قدرناش نحمّل حسابك",
    body: "ممكن يكون الاتصال بطيء أو مقطوع. حسابك وتقدّمك في أمان — ما اتغيّرش أي حاجة.",
    retry: "جرّب تاني",
  },
  zh: {
    title: "无法加载你的账户",
    body: "你的网络可能较慢或已断开。你的账户和学习进度都很安全，没有任何更改。",
    retry: "重试",
  },
};

export const ACCOUNT_LOAD_COPY_LANGUAGES = Object.freeze(
  Object.keys(ACCOUNT_LOAD_COPY),
);

// Accepts "es", "es-MX", "pt_BR", etc.; anything unsupported reads English.
export function getAccountLoadCopy(language) {
  const code = String(language || "")
    .trim()
    .toLowerCase()
    .split(/[-_]/)[0];
  return ACCOUNT_LOAD_COPY[code] || ACCOUNT_LOAD_COPY.en;
}
