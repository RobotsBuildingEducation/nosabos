import {
  DEFAULT_SUPPORT_LANGUAGE,
  normalizeSupportLanguage,
} from "../constants/languages";

// Copy for the app menu's "!" report-issue / feedback modal.
const APP_FEEDBACK_COPY = {
  en: {
    button: "Report issue or feedback",
    title: "Thank you for using Piyali",
    body: "Thank you for taking the time to use Piyali. If you found an issue or have feedback, message Sheilfer on Instagram or by email and share what you found.",
  },
  es: {
    button: "Reportar un problema o comentario",
    title: "Gracias por usar Piyali",
    body: "Gracias por dedicar tiempo a usar Piyali. Si encontraste un problema o tienes algún comentario, escríbele a Sheilfer por Instagram o por correo y comparte lo que encontraste.",
  },
  pt: {
    button: "Relatar um problema ou comentário",
    title: "Obrigado por usar o Piyali",
    body: "Obrigado por dedicar seu tempo ao Piyali. Se você encontrou um problema ou tem algum comentário, mande uma mensagem para Sheilfer no Instagram ou por e-mail e compartilhe o que encontrou.",
  },
  it: {
    button: "Segnala un problema o invia un commento",
    title: "Grazie per usare Piyali",
    body: "Grazie per il tempo dedicato a Piyali. Se hai trovato un problema o vuoi lasciare un commento, scrivi a Sheilfer su Instagram o via email e racconta ciò che hai riscontrato.",
  },
  fr: {
    button: "Signaler un problème ou donner votre avis",
    title: "Merci d’utiliser Piyali",
    body: "Merci d’avoir pris le temps d’utiliser Piyali. Si vous avez trouvé un problème ou souhaitez donner votre avis, écrivez à Sheilfer sur Instagram ou par e-mail et partagez ce que vous avez constaté.",
  },
  ja: {
    button: "問題やフィードバックを報告",
    title: "Piyaliをご利用いただきありがとうございます",
    body: "Piyaliをご利用いただきありがとうございます。問題を見つけた場合やご意見がある場合は、InstagramまたはメールでSheilferに連絡し、見つけた内容をお知らせください。",
  },
  hi: {
    button: "समस्या या प्रतिक्रिया रिपोर्ट करें",
    title: "Piyali का उपयोग करने के लिए धन्यवाद",
    body: "Piyali का उपयोग करने के लिए समय निकालने हेतु धन्यवाद। यदि आपको कोई समस्या मिली या आपके पास प्रतिक्रिया है, तो Instagram या ईमेल पर Sheilfer को संदेश भेजें और जो मिला उसे साझा करें।",
  },
  ar: {
    button: "الإبلاغ عن مشكلة أو إرسال ملاحظات",
    title: "شكرا لاستخدامك Piyali",
    body: "شكرا لتخصيص وقتك لاستخدام Piyali. إذا وجدت مشكلة أو كانت لديك ملاحظات، فراسل Sheilfer على Instagram أو عبر البريد الإلكتروني وشاركه ما وجدته.",
  },
  zh: {
    button: "报告问题或提供反馈",
    title: "感谢你使用 Piyali",
    body: "感谢你花时间使用 Piyali。如果你发现问题或有任何反馈，请通过 Instagram 或邮件联系 Sheilfer，并分享你的发现。",
  },
  de: {
    button: "Problem oder Feedback melden",
    title: "Danke, dass du Piyali nutzt",
    body: "Danke, dass du dir Zeit für Piyali genommen hast. Wenn du ein Problem gefunden hast oder Feedback geben möchtest, schreib Sheilfer auf Instagram oder per E-Mail und teile deine Beobachtung.",
  },
};

export function getAppFeedbackCopy(language) {
  return (
    APP_FEEDBACK_COPY[
      normalizeSupportLanguage(language, DEFAULT_SUPPORT_LANGUAGE)
    ] || APP_FEEDBACK_COPY.en
  );
}

// The feedback modal's two contact buttons.
const FEEDBACK_CONTACT_LABELS = {
  en: { instagram: "Message on Instagram", email: "Contact via Email" },
  es: { instagram: "Escribir por Instagram", email: "Contactar por correo" },
  pt: { instagram: "Mensagem no Instagram", email: "Contato por e-mail" },
  it: { instagram: "Scrivi su Instagram", email: "Contatta via email" },
  fr: { instagram: "Écrire sur Instagram", email: "Contacter par e-mail" },
  de: { instagram: "Auf Instagram schreiben", email: "Per E-Mail kontaktieren" },
  ja: { instagram: "Instagramでメッセージ", email: "メールで連絡" },
  hi: { instagram: "Instagram पर संदेश भेजें", email: "ईमेल से संपर्क करें" },
  ar: { instagram: "راسله على Instagram", email: "تواصل عبر البريد الإلكتروني" },
  zh: { instagram: "在 Instagram 上留言", email: "通过邮件联系" },
};

export function getFeedbackContactLabels(language) {
  return (
    FEEDBACK_CONTACT_LABELS[
      normalizeSupportLanguage(language, DEFAULT_SUPPORT_LANGUAGE)
    ] || FEEDBACK_CONTACT_LABELS.en
  );
}
