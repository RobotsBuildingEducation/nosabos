// Shared by the top-bar update button and the screens shown when a file is
// missing, so learners always see the same "Update App" button.
export const UPDATE_COPY = {
  en: {
    updateApp: "Update App",
    updating: "Updating…",
    title: "Piyali needs a quick update",
    description: "Tap below to get the latest version.",
    section: "This section needs a quick update.",
    failed: "The update didn't finish. Check your connection and try again.",
  },
  es: {
    updateApp: "Actualizar app",
    updating: "Actualizando…",
    title: "Piyali necesita una actualización rápida",
    description: "Toca abajo para obtener la última versión.",
    section: "Esta sección necesita una actualización rápida.",
    failed: "La actualización no terminó. Revisa tu conexión e inténtalo de nuevo.",
  },
  pt: {
    updateApp: "Atualizar app",
    updating: "Atualizando…",
    title: "Piyali precisa de uma atualização rápida",
    description: "Toque abaixo para obter a versão mais recente.",
    section: "Esta seção precisa de uma atualização rápida.",
    failed: "A atualização não terminou. Verifique sua conexão e tente novamente.",
  },
  it: {
    updateApp: "Aggiorna app",
    updating: "Aggiornamento…",
    title: "Piyali ha bisogno di un rapido aggiornamento",
    description: "Tocca qui sotto per avere l'ultima versione.",
    section: "Questa sezione ha bisogno di un rapido aggiornamento.",
    failed: "L'aggiornamento non è terminato. Controlla la connessione e riprova.",
  },
  fr: {
    updateApp: "Mettre à jour l'app",
    updating: "Mise à jour…",
    title: "Piyali a besoin d'une petite mise à jour",
    description: "Appuie ci-dessous pour obtenir la dernière version.",
    section: "Cette section a besoin d'une petite mise à jour.",
    failed: "La mise à jour n'a pas abouti. Vérifie ta connexion et réessaie.",
  },
  de: {
    updateApp: "App aktualisieren",
    updating: "Wird aktualisiert…",
    title: "Piyali braucht ein kurzes Update",
    description: "Tippe unten, um die neueste Version zu laden.",
    section: "Dieser Bereich braucht ein kurzes Update.",
    failed: "Das Update wurde nicht abgeschlossen. Prüfe deine Verbindung und versuche es erneut.",
  },
  ja: {
    updateApp: "アプリを更新",
    updating: "更新中…",
    title: "Piyaliの更新が必要です",
    description: "下のボタンをタップして最新版を入手してください。",
    section: "このセクションは更新が必要です。",
    failed: "更新が完了しませんでした。接続を確認して、もう一度お試しください。",
  },
  hi: {
    updateApp: "ऐप अपडेट करें",
    updating: "अपडेट हो रहा है…",
    title: "Piyali को एक छोटे अपडेट की ज़रूरत है",
    description: "नया वर्शन पाने के लिए नीचे टैप करें।",
    section: "इस हिस्से को एक छोटे अपडेट की ज़रूरत है।",
    failed: "अपडेट पूरा नहीं हुआ। अपना कनेक्शन जाँचें और फिर कोशिश करें।",
  },
  ar: {
    updateApp: "تحديث التطبيق",
    updating: "جارٍ التحديث…",
    title: "يحتاج Piyali إلى تحديث سريع",
    description: "اضغط أدناه للحصول على أحدث إصدار.",
    section: "يحتاج هذا القسم إلى تحديث سريع.",
    failed: "لم يكتمل التحديث. تحقق من اتصالك وحاول مرة أخرى.",
  },
  zh: {
    updateApp: "更新应用",
    updating: "正在更新…",
    title: "Piyali 需要快速更新",
    description: "点击下方获取最新版本。",
    section: "此部分需要快速更新。",
    failed: "更新未完成。请检查网络连接后重试。",
  },
};

export function getUpdateCopy(language = "en") {
  return UPDATE_COPY[language] || UPDATE_COPY.en;
}
