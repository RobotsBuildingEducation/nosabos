// Guest Pass copy for every support language. Placeholders such as
// {inviteDays} hold a whole localized phrase ("15 days", "15 يومًا"), so plurals
// are always right; write sentences around the phrase, not around a number.
// "Today's Focus" must match PLATE_TITLE_COPY, the label learners see on screen.

export const INVITE_PASSES_COPY = {
  en: {
    invitedFriendTitle: "+{bonusDays} for your friend",
    invitedFriendBody:
      "A thank-you for inviting you. They get it once you complete a daily focus task.",
    invitedPassesTitle: "+{guestPasses} guest passes",
    invitedPassesBody:
      "Get them after completing your daily focus task. Each friend gets {inviteDays} free, and you get +{bonusDays} when they complete a daily focus task too.",
    bothAppsTitle: "Works on 2 apps",
    bothAppsBody:
      "Your free days also work on Robots Building Education, our app for learning to code. Just log in using the same secret key.",
    copySecretKey: "Copy secret key",
    secretKeyCopied: "Secret key copied. Keep it private.",
    thanksLabel: "Thanks!",
    rewardStarterTitle: "{starterDays} of full access unlocked!",
    welcomeTitle: "{inviteDays} of full access unlocked!",
    rewardActivatedTitle: "{guestPasses} Guest Passes unlocked!",
    rewardBody:
      "Give a friend {inviteDays} free. When they complete a daily focus task, you get {bonusDays} more.",
    subscriberTitle: "A gift for being a subscriber!",
    subscriberBody:
      "Thank you for your support! Each pass gives a friend {inviteDays} of full access.",
    subscriberBodyBoth:
      "Thank you for your support! Each pass gives a friend {inviteDays} of full access to Piyali and Robots Building Education.",
    savedTitle: "{days} saved for you",
    savedWhen: "They start if your subscription ever ends.",
    savedMore:
      "You get {bonusDays} more for each friend who completes a daily focus task.",
    passesHeading: "{guestPasses} Guest Passes, one for each friend",
    passesNote: "Your passes are saved in Settings, under Subscription.",
    sharePass: "Share a Guest Pass",
    continueLabel: "Continue",
    shareText:
      "I’m learning languages with Piyali. Here’s {inviteDays} free for you:",
    shareTextBoth:
      "I’m learning languages with Piyali. Here’s {inviteDays} free for you. They also work on Robots Building Education, where you can learn to code:",
    passName: "Guest Pass",
    passesTitle: "Guest Passes",
    stateAvailable: "Ready to share",
    stateSent: "Sent",
    stateWaiting: "Joined, bonus pending",
    stateJoined: "Joined",
    stateCredited: "You earned {bonusDays}",
    stateExpired: "Expired",
    share: "Share",
    copyLink: "Copy link",
    copyCode: "Copy code",
    linkCopied: "Link copied",
    codeCopied: "Code copied",
    copyFailed: "Couldn’t copy. Try again.",
    earned: "Bonuses earned: {count} of {max}",
    signupName: "Your display name (optional)",
    close: "Close",
    codeToggle: "Have an invite code?",
    codeLabel: "Invite code",
    codeSubmit: "Unlock",
    codeAdd: "Add",
    codeAdded: "Invite code added",
    errorInvalid: "That code doesn’t look right. Check it and try again.",
    errorUsed: "That code was already used. Ask your friend for another one.",
    errorExpired: "That code has expired. Ask your friend for a new one.",
    errorOwn: "That’s your own code. Send it to a friend.",
    errorNotEligible:
      "Invite codes are for new accounts, and this one already had a free pass.",
    errorWrongApp:
      "That code is for Robots Building Education. Use it there with the same secret key.",
    errorNetwork: "We couldn’t check that code. Try again in a moment.",
    redeemedTitle: "Your free pass is unlocked!",
    redeemedBody:
      "You have {inviteDays} of full access. Complete a daily focus task to reward your friend and get {guestPasses} Guest Passes.",
    passActive: "Free pass active",
    daysLeft: "{days} left",
    passUntil: "Full access until {date}.",
    crossApp:
      "It also works on Robots Building Education with the same secret key.",
    paywallPassesTitle: "Guest Passes left: {count}",
    paywallPassesBody:
      "Invite a friend. When they complete a daily focus task, you get {bonusDays} more.",
  },
  es: {
    invitedFriendTitle: "+{bonusDays} para tu amigo",
    invitedFriendBody:
      "Un agradecimiento por invitarte. Los recibe cuando completes una tarea del Enfoque de hoy.",
    invitedPassesTitle: "+{guestPasses} pases de invitado",
    invitedPassesBody:
      "Los recibes al completar tu tarea del Enfoque de hoy. Cada amigo recibe {inviteDays} gratis y tú recibes +{bonusDays} cuando también complete una tarea del Enfoque de hoy.",
    bothAppsTitle: "Funciona en 2 apps",
    bothAppsBody:
      "Tus días gratis también sirven en Robots Building Education, nuestra app para aprender a programar. Solo inicia sesión con la misma clave secreta.",
    copySecretKey: "Copiar clave secreta",
    secretKeyCopied: "Clave secreta copiada. No la compartas.",
    thanksLabel: "¡Gracias!",
    rewardStarterTitle: "¡Desbloqueaste {starterDays} de acceso completo!",
    welcomeTitle: "¡Desbloqueaste {inviteDays} de acceso completo!",
    rewardActivatedTitle: "¡Desbloqueaste {guestPasses} pases de invitado!",
    rewardBody:
      "Regálale a un amigo {inviteDays} gratis. Cuando complete una tarea del Enfoque de hoy, tú recibes {bonusDays} más.",
    subscriberTitle: "¡Un regalo por tu suscripción!",
    subscriberBody:
      "¡Gracias por tu apoyo! Cada pase le da a un amigo {inviteDays} de acceso completo.",
    subscriberBodyBoth:
      "¡Gracias por tu apoyo! Cada pase le da a un amigo {inviteDays} de acceso completo a Piyali y Robots Building Education.",
    savedTitle: "Guardamos {days} para ti",
    savedWhen: "Empiezan si algún día termina tu suscripción.",
    savedMore:
      "Recibes {bonusDays} más por cada amigo que complete una tarea del Enfoque de hoy.",
    passesHeading: "{guestPasses} pases de invitado, uno para cada amigo",
    passesNote: "Tus pases se guardan en Configuración, en Suscripción.",
    sharePass: "Compartir un pase",
    continueLabel: "Continuar",
    shareText:
      "Estoy aprendiendo idiomas con Piyali. Aquí tienes {inviteDays} gratis:",
    shareTextBoth:
      "Estoy aprendiendo idiomas con Piyali. Aquí tienes {inviteDays} gratis. También sirven en Robots Building Education, para aprender a programar:",
    passName: "Pase de invitado",
    passesTitle: "Pases de invitado",
    stateAvailable: "Listo para compartir",
    stateSent: "Enviado",
    stateWaiting: "Se unió, bono pendiente",
    stateJoined: "Se unió",
    stateCredited: "Ganaste {bonusDays}",
    stateExpired: "Vencido",
    share: "Compartir",
    copyLink: "Copiar enlace",
    copyCode: "Copiar código",
    linkCopied: "Enlace copiado",
    codeCopied: "Código copiado",
    copyFailed: "No se pudo copiar. Inténtalo de nuevo.",
    earned: "Bonos ganados: {count} de {max}",
    signupName: "Tu nombre para mostrar (opcional)",
    close: "Cerrar",
    codeToggle: "¿Tienes un código de invitación?",
    codeLabel: "Código de invitación",
    codeSubmit: "Activar",
    codeAdd: "Agregar",
    codeAdded: "Código de invitación agregado",
    errorInvalid:
      "Ese código no parece correcto. Revísalo e inténtalo de nuevo.",
    errorUsed: "Ese código ya se usó. Pídele otro a tu amigo.",
    errorExpired: "Ese código venció. Pídele uno nuevo a tu amigo.",
    errorOwn: "Ese código es tuyo. Envíaselo a un amigo.",
    errorNotEligible:
      "Los códigos son para cuentas nuevas y esta ya tuvo un pase gratis.",
    errorWrongApp:
      "Ese código es de Robots Building Education. Úsalo allí con la misma clave secreta.",
    errorNetwork: "No pudimos verificar el código. Inténtalo en un momento.",
    redeemedTitle: "¡Tu pase gratis está activo!",
    redeemedBody:
      "Tienes {inviteDays} de acceso completo. Completa una tarea del Enfoque de hoy para premiar a tu amigo y recibir {guestPasses} pases de invitado.",
    passActive: "Pase gratis activo",
    daysLeft: "Tiempo restante: {days}",
    passUntil: "Acceso completo hasta el {date}.",
    crossApp:
      "También funciona en Robots Building Education con la misma clave secreta.",
    paywallPassesTitle: "Pases de invitado disponibles: {count}",
    paywallPassesBody:
      "Invita a un amigo. Cuando complete una tarea del Enfoque de hoy, recibes {bonusDays} más.",
  },
  pt: {
    invitedFriendTitle: "+{bonusDays} para seu amigo",
    invitedFriendBody:
      "Um agradecimento por convidar você. Ele recebe quando você concluir uma tarefa do Foco de hoje.",
    invitedPassesTitle: "+{guestPasses} passes de convidado",
    invitedPassesBody:
      "Você os recebe ao concluir sua tarefa do Foco de hoje. Cada amigo ganha {inviteDays} grátis, e você ganha +{bonusDays} quando ele também concluir uma tarefa do Foco de hoje.",
    bothAppsTitle: "Funciona em 2 apps",
    bothAppsBody:
      "Seus dias grátis também valem no Robots Building Education, nosso app para aprender a programar. Basta entrar com a mesma chave secreta.",
    copySecretKey: "Copiar chave secreta",
    secretKeyCopied: "Chave secreta copiada. Não compartilhe com ninguém.",
    thanksLabel: "Valeu!",
    rewardStarterTitle: "Você desbloqueou {starterDays} de acesso completo!",
    welcomeTitle: "Você desbloqueou {inviteDays} de acesso completo!",
    rewardActivatedTitle: "Você desbloqueou {guestPasses} passes de convidado!",
    rewardBody:
      "Dê {inviteDays} grátis a um amigo. Quando ele concluir uma tarefa do Foco de hoje, você ganha mais {bonusDays}.",
    subscriberTitle: "Um presente por ser assinante!",
    subscriberBody:
      "Agradecemos o seu apoio! Cada passe dá a um amigo {inviteDays} de acesso completo.",
    subscriberBodyBoth:
      "Agradecemos o seu apoio! Cada passe dá a um amigo {inviteDays} de acesso completo ao Piyali e ao Robots Building Education.",
    savedTitle: "Guardamos {days} para você",
    savedWhen: "Eles começam se um dia sua assinatura terminar.",
    savedMore:
      "Você ganha mais {bonusDays} por cada amigo que concluir uma tarefa do Foco de hoje.",
    passesHeading: "{guestPasses} passes de convidado, um para cada amigo",
    passesNote: "Seus passes ficam salvos em Configurações, em Assinatura.",
    sharePass: "Compartilhar um passe",
    continueLabel: "Continuar",
    shareText:
      "Estou aprendendo idiomas com o Piyali. Aqui estão {inviteDays} grátis para você:",
    shareTextBoth:
      "Estou aprendendo idiomas com o Piyali. Aqui estão {inviteDays} grátis para você. Também valem no Robots Building Education, para aprender a programar:",
    passName: "Passe de convidado",
    passesTitle: "Passes de convidado",
    stateAvailable: "Pronto para compartilhar",
    stateSent: "Enviado",
    stateWaiting: "Entrou, bônus pendente",
    stateJoined: "Entrou",
    stateCredited: "Você ganhou {bonusDays}",
    stateExpired: "Expirado",
    share: "Compartilhar",
    copyLink: "Copiar link",
    copyCode: "Copiar código",
    linkCopied: "Link copiado",
    codeCopied: "Código copiado",
    copyFailed: "Não foi possível copiar. Tente de novo.",
    earned: "Bônus ganhos: {count} de {max}",
    signupName: "Seu nome de exibição (opcional)",
    close: "Fechar",
    codeToggle: "Tem um código de convite?",
    codeLabel: "Código de convite",
    codeSubmit: "Ativar",
    codeAdd: "Adicionar",
    codeAdded: "Código de convite adicionado",
    errorInvalid: "Esse código não parece certo. Confira e tente de novo.",
    errorUsed: "Esse código já foi usado. Peça outro ao seu amigo.",
    errorExpired: "Esse código expirou. Peça um novo ao seu amigo.",
    errorOwn: "Esse código é seu. Envie para um amigo.",
    errorNotEligible:
      "Os códigos são para contas novas, e esta já teve um passe grátis.",
    errorWrongApp:
      "Esse código é do Robots Building Education. Use-o lá com a mesma chave secreta.",
    errorNetwork: "Não foi possível verificar o código. Tente daqui a pouco.",
    redeemedTitle: "Seu passe grátis está ativo!",
    redeemedBody:
      "Você tem {inviteDays} de acesso completo. Conclua uma tarefa do Foco de hoje para recompensar seu amigo e ganhar {guestPasses} passes de convidado.",
    passActive: "Passe grátis ativo",
    daysLeft: "Tempo restante: {days}",
    passUntil: "Acesso completo até {date}.",
    crossApp:
      "Também funciona no Robots Building Education com a mesma chave secreta.",
    paywallPassesTitle: "Passes de convidado disponíveis: {count}",
    paywallPassesBody:
      "Convide um amigo. Quando ele concluir uma tarefa do Foco de hoje, você ganha mais {bonusDays}.",
  },
  it: {
    invitedFriendTitle: "+{bonusDays} per il tuo amico",
    invitedFriendBody:
      "Un grazie per l’invito. Li riceve quando completi un’attività di Focus di oggi.",
    invitedPassesTitle: "+{guestPasses} pass ospite",
    invitedPassesBody:
      "Li ricevi dopo aver completato la tua attività di Focus di oggi. Ogni amico riceve {inviteDays} gratis e tu ricevi +{bonusDays} quando anche lui completa un’attività di Focus di oggi.",
    bothAppsTitle: "Vale per 2 app",
    bothAppsBody:
      "I tuoi giorni gratis valgono anche su Robots Building Education, la nostra app per imparare a programmare. Basta accedere con la stessa chiave segreta.",
    copySecretKey: "Copia chiave segreta",
    secretKeyCopied: "Chiave segreta copiata. Non condividerla.",
    thanksLabel: "Grazie!",
    rewardStarterTitle: "Hai sbloccato {starterDays} di accesso completo!",
    welcomeTitle: "Hai sbloccato {inviteDays} di accesso completo!",
    rewardActivatedTitle: "Hai sbloccato {guestPasses} pass ospite!",
    rewardBody:
      "Regala a un amico {inviteDays} gratis. Quando completa un’attività di Focus di oggi, ricevi altri {bonusDays}.",
    subscriberTitle: "Un regalo per il tuo abbonamento!",
    subscriberBody:
      "Grazie per il tuo sostegno! Ogni pass dà a un amico {inviteDays} di accesso completo.",
    subscriberBodyBoth:
      "Grazie per il tuo sostegno! Ogni pass dà a un amico {inviteDays} di accesso completo a Piyali e Robots Building Education.",
    savedTitle: "{days} messi da parte per te",
    savedWhen: "Iniziano se un giorno il tuo abbonamento finisce.",
    savedMore:
      "Ricevi altri {bonusDays} per ogni amico che completa un’attività di Focus di oggi.",
    passesHeading: "{guestPasses} pass ospite, uno per ogni amico",
    passesNote: "I tuoi pass sono salvati in Impostazioni, sotto Abbonamento.",
    sharePass: "Condividi un pass ospite",
    continueLabel: "Continua",
    shareText:
      "Sto imparando le lingue con Piyali. Ecco {inviteDays} gratis per te:",
    shareTextBoth:
      "Sto imparando le lingue con Piyali. Ecco {inviteDays} gratis per te. Valgono anche su Robots Building Education, per imparare a programmare:",
    passName: "Pass ospite",
    passesTitle: "Pass ospite",
    stateAvailable: "Pronto da condividere",
    stateSent: "Inviato",
    stateWaiting: "Iscritto, bonus in attesa",
    stateJoined: "Iscritto",
    stateCredited: "Hai ottenuto {bonusDays}",
    stateExpired: "Scaduto",
    share: "Condividi",
    copyLink: "Copia link",
    copyCode: "Copia codice",
    linkCopied: "Link copiato",
    codeCopied: "Codice copiato",
    copyFailed: "Copia non riuscita. Riprova.",
    earned: "Bonus ottenuti: {count} di {max}",
    signupName: "Il tuo nome visualizzato (facoltativo)",
    close: "Chiudi",
    codeToggle: "Hai un codice d’invito?",
    codeLabel: "Codice d’invito",
    codeSubmit: "Attiva",
    codeAdd: "Aggiungi",
    codeAdded: "Codice d’invito aggiunto",
    errorInvalid: "Il codice non sembra corretto. Controllalo e riprova.",
    errorUsed:
      "Questo codice è già stato usato. Chiedine un altro al tuo amico.",
    errorExpired: "Questo codice è scaduto. Chiedine uno nuovo al tuo amico.",
    errorOwn: "Questo codice è tuo. Invialo a un amico.",
    errorNotEligible:
      "I codici sono per i nuovi account e questo ha già avuto un pass gratuito.",
    errorWrongApp:
      "Questo codice è di Robots Building Education. Usalo lì con la stessa chiave segreta.",
    errorNetwork:
      "Non è stato possibile verificare il codice. Riprova tra poco.",
    redeemedTitle: "Il tuo pass gratuito è attivo!",
    redeemedBody:
      "Hai {inviteDays} di accesso completo. Completa un’attività di Focus di oggi per premiare il tuo amico e ricevere {guestPasses} pass ospite.",
    passActive: "Pass gratuito attivo",
    daysLeft: "Tempo rimasto: {days}",
    passUntil: "Accesso completo fino al {date}.",
    crossApp:
      "Funziona anche su Robots Building Education con la stessa chiave segreta.",
    paywallPassesTitle: "Pass ospite disponibili: {count}",
    paywallPassesBody:
      "Invita un amico. Quando completa un’attività di Focus di oggi, ricevi altri {bonusDays}.",
  },
  fr: {
    invitedFriendTitle: "+{bonusDays} pour ton ami",
    invitedFriendBody:
      "Un merci pour son invitation. Ton ami les reçoit quand tu termines une tâche du Focus du jour.",
    invitedPassesTitle: "+{guestPasses} pass invité",
    invitedPassesBody:
      "Tu les reçois après avoir terminé ta tâche du Focus du jour. Chaque ami reçoit {inviteDays} gratuits, et tu reçois +{bonusDays} quand il termine aussi une tâche du Focus du jour.",
    bothAppsTitle: "Valable sur 2 applis",
    bothAppsBody:
      "Tes jours gratuits fonctionnent aussi sur Robots Building Education, notre appli pour apprendre à coder. Connecte-toi simplement avec la même clé secrète.",
    copySecretKey: "Copier la clé secrète",
    secretKeyCopied: "Clé secrète copiée. Ne la partage pas.",
    thanksLabel: "Merci !",
    rewardStarterTitle: "Tu as débloqué {starterDays} d’accès complet !",
    welcomeTitle: "Tu as débloqué {inviteDays} d’accès complet !",
    rewardActivatedTitle: "Tu as débloqué {guestPasses} pass invité !",
    rewardBody:
      "Offre {inviteDays} gratuits à un ami. Quand il termine une tâche du Focus du jour, tu reçois {bonusDays} de plus.",
    subscriberTitle: "Un cadeau pour ton abonnement !",
    subscriberBody:
      "Merci pour ton soutien ! Chaque pass offre à un ami {inviteDays} d’accès complet.",
    subscriberBodyBoth:
      "Merci pour ton soutien ! Chaque pass offre à un ami {inviteDays} d’accès complet à Piyali et à Robots Building Education.",
    savedTitle: "{days} gardés pour toi",
    savedWhen: "Ils commencent si ton abonnement prend fin un jour.",
    savedMore:
      "Tu reçois {bonusDays} de plus pour chaque ami qui termine une tâche du Focus du jour.",
    passesHeading: "{guestPasses} pass invité, un par ami",
    passesNote: "Tes pass sont enregistrés dans Paramètres, sous Abonnement.",
    sharePass: "Partager un pass invité",
    continueLabel: "Continuer",
    shareText:
      "J’apprends les langues avec Piyali. Voici {inviteDays} gratuits pour toi :",
    shareTextBoth:
      "J’apprends les langues avec Piyali. Voici {inviteDays} gratuits pour toi. Ils fonctionnent aussi sur Robots Building Education, pour apprendre à coder :",
    passName: "Pass invité",
    passesTitle: "Pass invité",
    stateAvailable: "Prêt à partager",
    stateSent: "Envoyé",
    stateWaiting: "Inscrit, bonus en attente",
    stateJoined: "Inscrit",
    stateCredited: "Tu as gagné {bonusDays}",
    stateExpired: "Expiré",
    share: "Partager",
    copyLink: "Copier le lien",
    copyCode: "Copier le code",
    linkCopied: "Lien copié",
    codeCopied: "Code copié",
    copyFailed: "Copie impossible. Réessaie.",
    earned: "Bonus gagnés : {count} sur {max}",
    signupName: "Ton nom d’affichage (facultatif)",
    close: "Fermer",
    codeToggle: "Tu as un code d’invitation ?",
    codeLabel: "Code d’invitation",
    codeSubmit: "Activer",
    codeAdd: "Ajouter",
    codeAdded: "Code d’invitation ajouté",
    errorInvalid: "Ce code ne semble pas correct. Vérifie-le et réessaie.",
    errorUsed: "Ce code a déjà été utilisé. Demandes-en un autre à ton ami.",
    errorExpired: "Ce code a expiré. Demandes-en un nouveau à ton ami.",
    errorOwn: "C’est ton propre code. Envoie-le à un ami.",
    errorNotEligible:
      "Les codes sont réservés aux nouveaux comptes, et celui-ci a déjà eu un pass gratuit.",
    errorWrongApp:
      "Ce code est pour Robots Building Education. Utilise-le là-bas avec la même clé secrète.",
    errorNetwork: "Impossible de vérifier ce code. Réessaie dans un instant.",
    redeemedTitle: "Ton pass gratuit est activé !",
    redeemedBody:
      "Tu as {inviteDays} d’accès complet. Termine une tâche du Focus du jour pour récompenser ton ami et recevoir {guestPasses} pass invité.",
    passActive: "Pass gratuit actif",
    daysLeft: "Temps restant : {days}",
    passUntil: "Accès complet jusqu’au {date}.",
    crossApp:
      "Il fonctionne aussi sur Robots Building Education avec la même clé secrète.",
    paywallPassesTitle: "Pass invité disponibles : {count}",
    paywallPassesBody:
      "Invite un ami. Quand il termine une tâche du Focus du jour, tu reçois {bonusDays} de plus.",
  },
  de: {
    invitedFriendTitle: "+{bonusDays} für deinen Freund",
    invitedFriendBody:
      "Als Dank für die Einladung. Dein Freund bekommt sie, wenn du eine Aufgabe unter „Heutiger Fokus“ schaffst.",
    invitedPassesTitle: "+{guestPasses} Gästepässe",
    invitedPassesBody:
      "Du bekommst sie, wenn du deine Aufgabe unter „Heutiger Fokus“ schaffst. Jeder Freund bekommt {inviteDays} gratis, und du bekommst +{bonusDays}, wenn er auch eine Aufgabe unter „Heutiger Fokus“ schafft.",
    bothAppsTitle: "Gilt für 2 Apps",
    bothAppsBody:
      "Deine Gratistage gelten auch bei Robots Building Education, unserer App zum Programmierenlernen. Melde dich einfach mit demselben geheimen Schlüssel an.",
    copySecretKey: "Schlüssel kopieren",
    secretKeyCopied: "Geheimer Schlüssel kopiert. Teile ihn mit niemandem.",
    thanksLabel: "Danke!",
    rewardStarterTitle: "{starterDays} voller Zugang freigeschaltet!",
    welcomeTitle: "{inviteDays} voller Zugang freigeschaltet!",
    rewardActivatedTitle: "{guestPasses} Gästepässe freigeschaltet!",
    rewardBody:
      "Schenke einem Freund {inviteDays} gratis. Wenn er eine Aufgabe unter „Heutiger Fokus“ schafft, bekommst du {bonusDays} dazu.",
    subscriberTitle: "Ein Geschenk für dein Abo!",
    subscriberBody:
      "Danke für deine Unterstützung! Jeder Pass gibt einem Freund {inviteDays} vollen Zugang.",
    subscriberBodyBoth:
      "Danke für deine Unterstützung! Jeder Pass gibt einem Freund {inviteDays} vollen Zugang zu Piyali und Robots Building Education.",
    savedTitle: "{days} für dich aufgehoben",
    savedWhen: "Sie starten, falls dein Abo einmal endet.",
    savedMore:
      "Für jeden Freund, der eine Aufgabe unter „Heutiger Fokus“ schafft, bekommst du {bonusDays} dazu.",
    passesHeading: "{guestPasses} Gästepässe, einer pro Freund",
    passesNote:
      "Deine Pässe sind in den Einstellungen unter „Abonnement“ gespeichert.",
    sharePass: "Gästepass teilen",
    continueLabel: "Weiter",
    shareText:
      "Ich lerne Sprachen mit Piyali. Hier sind {inviteDays} gratis für dich:",
    shareTextBoth:
      "Ich lerne Sprachen mit Piyali. Hier sind {inviteDays} gratis für dich. Sie gelten auch bei Robots Building Education, wo du programmieren lernen kannst:",
    passName: "Gästepass",
    passesTitle: "Gästepässe",
    stateAvailable: "Bereit zum Teilen",
    stateSent: "Gesendet",
    stateWaiting: "Dabei, Bonus steht noch aus",
    stateJoined: "Dabei",
    stateCredited: "Du hast {bonusDays} bekommen",
    stateExpired: "Abgelaufen",
    share: "Teilen",
    copyLink: "Link kopieren",
    copyCode: "Code kopieren",
    linkCopied: "Link kopiert",
    codeCopied: "Code kopiert",
    copyFailed: "Kopieren fehlgeschlagen. Versuch es noch einmal.",
    earned: "Erhaltene Boni: {count} von {max}",
    signupName: "Dein Anzeigename (optional)",
    close: "Schließen",
    codeToggle: "Hast du einen Einladungscode?",
    codeLabel: "Einladungscode",
    codeSubmit: "Freischalten",
    codeAdd: "Hinzufügen",
    codeAdded: "Einladungscode hinzugefügt",
    errorInvalid:
      "Der Code stimmt nicht. Prüfe ihn und versuch es noch einmal.",
    errorUsed:
      "Dieser Code wurde schon benutzt. Bitte deinen Freund um einen anderen.",
    errorExpired:
      "Dieser Code ist abgelaufen. Bitte deinen Freund um einen neuen.",
    errorOwn: "Das ist dein eigener Code. Schick ihn einem Freund.",
    errorNotEligible:
      "Codes sind für neue Konten, und dieses hatte schon einen Gratis-Pass.",
    errorWrongApp:
      "Dieser Code gehört zu Robots Building Education. Nutze ihn dort mit demselben geheimen Schlüssel.",
    errorNetwork:
      "Der Code konnte nicht geprüft werden. Versuch es gleich noch einmal.",
    redeemedTitle: "Dein Gratis-Pass ist aktiv!",
    redeemedBody:
      "Du hast {inviteDays} vollen Zugang. Schließe eine Aufgabe unter „Heutiger Fokus“ ab, um deinen Freund zu belohnen und {guestPasses} Gästepässe zu bekommen.",
    passActive: "Gratis-Pass aktiv",
    daysLeft: "Noch {days}",
    passUntil: "Voller Zugang bis {date}.",
    crossApp:
      "Er gilt auch bei Robots Building Education mit demselben geheimen Schlüssel.",
    paywallPassesTitle: "Verfügbare Gästepässe: {count}",
    paywallPassesBody:
      "Lade einen Freund ein. Wenn er eine Aufgabe unter „Heutiger Fokus“ schafft, bekommst du {bonusDays} dazu.",
  },
  ja: {
    invitedFriendTitle: "友だちに+{bonusDays}",
    invitedFriendBody: "招待してくれたお礼です。あなたが「今日のフォーカス」のタスクを1つ終えると、友だちに届きます。",
    invitedPassesTitle: "ゲストパス+{guestPasses}枚",
    invitedPassesBody:
      "「今日のフォーカス」のタスクを終えるともらえます。友だちは{inviteDays}間無料になり、友だちも「今日のフォーカス」のタスクを1つ終えると、あなたに+{bonusDays}。",
    bothAppsTitle: "2つのアプリで使えます",
    bothAppsBody:
      "無料期間は、プログラミングを学べるRobots Building Educationでも使えます。同じシークレットキーでログインするだけです。",
    copySecretKey: "シークレットキーをコピー",
    secretKeyCopied: "シークレットキーをコピーしました。誰にも教えないでください。",
    thanksLabel: "ありがとう！",
    rewardStarterTitle: "{starterDays}間のフルアクセスを獲得！",
    welcomeTitle: "{inviteDays}間のフルアクセスを獲得！",
    rewardActivatedTitle: "ゲストパス{guestPasses}枚を獲得！",
    rewardBody:
      "友だちに{inviteDays}間無料をプレゼント。友だちが「今日のフォーカス」のタスクを1つ終えると、あなたも{bonusDays}延長されます。",
    subscriberTitle: "サブスクリプション会員へのギフトです！",
    subscriberBody: "いつもご支援ありがとうございます！パス1枚で、友だち1人が{inviteDays}間フルアクセスできます。",
    subscriberBodyBoth:
      "いつもご支援ありがとうございます！パス1枚で、友だち1人がPiyaliとRobots Building Educationに{inviteDays}間フルアクセスできます。",
    savedTitle: "あなたのために{days}分を保管中",
    savedWhen: "サブスクリプションが終了したときに始まります。",
    savedMore: "「今日のフォーカス」のタスクを終えた友だち1人につき、{bonusDays}分が追加されます。",
    passesHeading: "ゲストパス{guestPasses}枚（友だち1人につき1枚）",
    passesNote: "パスは「設定」の「サブスクリプション」に保存されます。",
    sharePass: "ゲストパスを贈る",
    continueLabel: "続ける",
    shareText:
      "Piyaliで語学を勉強しています。{inviteDays}間無料のパスをどうぞ：",
    shareTextBoth:
      "Piyaliで語学を勉強しています。{inviteDays}間無料のパスをどうぞ。プログラミングを学べるRobots Building Educationでも使えます：",
    passName: "ゲストパス",
    passesTitle: "ゲストパス",
    stateAvailable: "共有できます",
    stateSent: "送信済み",
    stateWaiting: "参加済み・ボーナス待ち",
    stateJoined: "参加済み",
    stateCredited: "{bonusDays}獲得",
    stateExpired: "期限切れ",
    share: "共有",
    copyLink: "リンクをコピー",
    copyCode: "コードをコピー",
    linkCopied: "リンクをコピーしました",
    codeCopied: "コードをコピーしました",
    copyFailed: "コピーできませんでした。もう一度お試しください。",
    earned: "獲得したボーナス：{count} / {max}",
    signupName: "表示名（任意）",
    close: "閉じる",
    codeToggle: "招待コードをお持ちですか？",
    codeLabel: "招待コード",
    codeSubmit: "使う",
    codeAdd: "追加",
    codeAdded: "招待コードを追加しました",
    errorInvalid:
      "コードが正しくないようです。確認してもう一度お試しください。",
    errorUsed:
      "このコードは使用済みです。友だちに別のコードをもらってください。",
    errorExpired:
      "このコードは期限切れです。友だちに新しいコードをもらってください。",
    errorOwn: "これはあなた自身のコードです。友だちに送りましょう。",
    errorNotEligible:
      "招待コードは新しいアカウント用です。このアカウントは無料パスを利用済みです。",
    errorWrongApp:
      "これはRobots Building Educationのコードです。同じシークレットキーを使ってそちらで入力してください。",
    errorNetwork:
      "コードを確認できませんでした。少し待ってからお試しください。",
    redeemedTitle: "無料パスが有効になりました！",
    redeemedBody:
      "{inviteDays}間フルアクセスできます。「今日のフォーカス」のタスクを1つ終えると、友だちにお礼が届き、ゲストパスが{guestPasses}枚もらえます。",
    passActive: "無料パス利用中",
    daysLeft: "残り{days}",
    passUntil: "{date}までフルアクセスできます。",
    crossApp: "同じシークレットキーでRobots Building Educationでも使えます。",
    paywallPassesTitle: "残りのゲストパス：{count}枚",
    paywallPassesBody:
      "友だちを招待しましょう。友だちが「今日のフォーカス」のタスクを1つ終えると、{bonusDays}延長されます。",
  },
  hi: {
    invitedFriendTitle: "आपके दोस्त के लिए +{bonusDays}",
    invitedFriendBody:
      "आपको बुलाने का शुक्रिया। जब आप “आज का फ़ोकस” का एक कार्य पूरा करेंगे, तब उन्हें ये दिन मिलेंगे।",
    invitedPassesTitle: "+{guestPasses} गेस्ट पास",
    invitedPassesBody:
      "“आज का फ़ोकस” का अपना कार्य पूरा करने पर ये आपको मिलेंगे। हर दोस्त को {inviteDays} मुफ़्त मिलेंगे, और जब वे भी “आज का फ़ोकस” का एक कार्य पूरा करेंगे, आपको +{bonusDays} मिलेंगे।",
    bothAppsTitle: "2 ऐप पर चलता है",
    bothAppsBody:
      "आपके मुफ़्त दिन Robots Building Education पर भी चलेंगे, जो कोडिंग सीखने का हमारा ऐप है। बस उसी गुप्त कुंजी से लॉग इन करें।",
    copySecretKey: "गुप्त कुंजी कॉपी करें",
    secretKeyCopied: "गुप्त कुंजी कॉपी हो गई। इसे किसी को न दें।",
    thanksLabel: "धन्यवाद!",
    rewardStarterTitle: "{starterDays} का पूरा एक्सेस मिल गया!",
    welcomeTitle: "{inviteDays} का पूरा एक्सेस मिल गया!",
    rewardActivatedTitle: "{guestPasses} गेस्ट पास मिल गए!",
    rewardBody:
      "किसी दोस्त को {inviteDays} मुफ़्त दें। जब वे “आज का फ़ोकस” का एक कार्य पूरा करेंगे, आपको {bonusDays} और मिलेंगे।",
    subscriberTitle: "सदस्य होने के लिए एक तोहफ़ा!",
    subscriberBody:
      "आपके साथ के लिए धन्यवाद! हर पास से एक दोस्त को {inviteDays} का पूरा एक्सेस मिलता है।",
    subscriberBodyBoth:
      "आपके साथ के लिए धन्यवाद! हर पास से एक दोस्त को Piyali और Robots Building Education पर {inviteDays} का पूरा एक्सेस मिलता है।",
    savedTitle: "आपके लिए {days} बचाकर रखे हैं",
    savedWhen: "ये तभी शुरू होंगे जब आपकी सदस्यता ख़त्म होगी।",
    savedMore:
      "“आज का फ़ोकस” का एक कार्य पूरा करने वाले हर दोस्त के लिए आपको {bonusDays} और मिलेंगे।",
    passesHeading: "{guestPasses} गेस्ट पास, हर दोस्त के लिए एक",
    passesNote: "आपके गेस्ट पास सेटिंग्स में “सदस्यता” के अंदर सेव रहते हैं।",
    sharePass: "गेस्ट पास भेजें",
    continueLabel: "जारी रखें",
    shareText: "मेरे साथ Piyali पर भाषाएँ सीखें। आपके लिए {inviteDays} मुफ़्त:",
    shareTextBoth:
      "मेरे साथ Piyali पर भाषाएँ सीखें। आपके लिए {inviteDays} मुफ़्त। ये Robots Building Education पर भी चलेंगे, जहाँ आप कोडिंग सीख सकते हैं:",
    passName: "गेस्ट पास",
    passesTitle: "गेस्ट पास",
    stateAvailable: "भेजने के लिए तैयार",
    stateSent: "भेज दिया",
    stateWaiting: "जुड़ गए, बोनस बाकी",
    stateJoined: "जुड़ गए",
    stateCredited: "आपको {bonusDays} मिले",
    stateExpired: "अवधि ख़त्म",
    share: "भेजें",
    copyLink: "लिंक कॉपी करें",
    copyCode: "कोड कॉपी करें",
    linkCopied: "लिंक कॉपी हो गया",
    codeCopied: "कोड कॉपी हो गया",
    copyFailed: "कॉपी नहीं हो सका। फिर कोशिश करें।",
    earned: "मिले हुए बोनस: {max} में से {count}",
    signupName: "आपका प्रदर्शित नाम (वैकल्पिक)",
    close: "बंद करें",
    codeToggle: "क्या आपके पास आमंत्रण कोड है?",
    codeLabel: "आमंत्रण कोड",
    codeSubmit: "अनलॉक करें",
    codeAdd: "जोड़ें",
    codeAdded: "आमंत्रण कोड जुड़ गया",
    errorInvalid: "यह कोड सही नहीं लगता। जाँचकर फिर कोशिश करें।",
    errorUsed: "यह कोड इस्तेमाल हो चुका है। अपने दोस्त से दूसरा माँगें।",
    errorExpired: "इस कोड की अवधि ख़त्म हो गई है। अपने दोस्त से नया माँगें।",
    errorOwn: "यह आपका अपना कोड है। इसे किसी दोस्त को भेजें।",
    errorNotEligible: "कोड नए खातों के लिए हैं और इस खाते को मुफ़्त पास मिल चुका है।",
    errorWrongApp:
      "यह कोड Robots Building Education का है। वहाँ उसी गुप्त कुंजी के साथ इसका इस्तेमाल करें।",
    errorNetwork: "कोड की जाँच नहीं हो सकी। थोड़ी देर में फिर कोशिश करें।",
    redeemedTitle: "आपका मुफ़्त पास चालू हो गया!",
    redeemedBody:
      "आपके पास {inviteDays} का पूरा एक्सेस है। “आज का फ़ोकस” का एक कार्य पूरा करें: आपके दोस्त को इनाम मिलेगा और आपको {guestPasses} गेस्ट पास।",
    passActive: "मुफ़्त पास चालू है",
    daysLeft: "{days} बाकी",
    passUntil: "{date} तक पूरा एक्सेस।",
    crossApp: "यह उसी गुप्त कुंजी से Robots Building Education पर भी चलता है।",
    paywallPassesTitle: "बचे हुए गेस्ट पास: {count}",
    paywallPassesBody:
      "किसी दोस्त को बुलाएँ। जब वे “आज का फ़ोकस” का एक कार्य पूरा करेंगे, आपको {bonusDays} और मिलेंगे।",
  },
  ar: {
    invitedFriendTitle: "+{bonusDays} لصديقك",
    invitedFriendBody:
      "شكرًا له على دعوتك. يحصل عليها عندما تكمل مهمة من «تركيز اليوم».",
    invitedPassesTitle: "بطاقات ضيوف: +{guestPasses}",
    invitedPassesBody:
      "تحصل عليها بعد إكمال مهمتك من «تركيز اليوم». يحصل كل صديق على {inviteDays} مجانًا، وتحصل أنت على +{bonusDays} عندما يكمل هو أيضًا مهمة من «تركيز اليوم».",
    bothAppsTitle: "يعمل على تطبيقين",
    bothAppsBody:
      "أيامك المجانية تعمل أيضًا على Robots Building Education، تطبيقنا لتعلّم البرمجة. فقط سجّل الدخول بالمفتاح السري نفسه.",
    copySecretKey: "نسخ المفتاح السري",
    secretKeyCopied: "نُسخ المفتاح السري. لا تشاركه مع أحد.",
    thanksLabel: "شكرًا!",
    rewardStarterTitle: "حصلت على {starterDays} من الوصول الكامل!",
    welcomeTitle: "حصلت على {inviteDays} من الوصول الكامل!",
    rewardActivatedTitle: "حصلت على بطاقات ضيوف! العدد: {guestPasses}",
    rewardBody:
      "امنح صديقًا {inviteDays} مجانًا. وعندما يكمل مهمة من «تركيز اليوم» تحصل على {bonusDays} إضافية.",
    subscriberTitle: "هدية لمشتركينا!",
    subscriberBody:
      "شكرًا لدعمك! كل بطاقة تمنح صديقًا {inviteDays} من الوصول الكامل.",
    subscriberBodyBoth:
      "شكرًا لدعمك! كل بطاقة تمنح صديقًا {inviteDays} من الوصول الكامل إلى Piyali وRobots Building Education.",
    savedTitle: "حفظنا لك {days}",
    savedWhen: "تبدأ إذا انتهى اشتراكك يومًا ما.",
    savedMore:
      "وتحصل على {bonusDays} إضافية عن كل صديق يكمل مهمة من «تركيز اليوم».",
    passesHeading: "عدد بطاقات الضيوف: {guestPasses}، واحدة لكل صديق",
    passesNote: "بطاقاتك محفوظة في الإعدادات، ضمن «الاشتراك».",
    sharePass: "شارك بطاقة ضيف",
    continueLabel: "متابعة",
    shareText: "أتعلّم اللغات مع Piyali. هذه {inviteDays} مجانًا لك:",
    shareTextBoth:
      "أتعلّم اللغات مع Piyali. هذه {inviteDays} مجانًا لك. وتعمل أيضًا على Robots Building Education لتعلّم البرمجة:",
    passName: "بطاقة ضيف",
    passesTitle: "بطاقات الضيوف",
    stateAvailable: "جاهزة للمشاركة",
    stateSent: "أُرسلت",
    stateWaiting: "انضم، المكافأة قيد الانتظار",
    stateJoined: "انضم",
    stateCredited: "حصلت على {bonusDays}",
    stateExpired: "منتهية الصلاحية",
    share: "مشاركة",
    copyLink: "نسخ الرابط",
    copyCode: "نسخ الرمز",
    linkCopied: "نُسخ الرابط",
    codeCopied: "نُسخ الرمز",
    copyFailed: "تعذّر النسخ. حاول مرة أخرى.",
    earned: "المكافآت المكتسبة: {count} من {max}",
    signupName: "اسمك المعروض (اختياري)",
    close: "إغلاق",
    codeToggle: "هل لديك رمز دعوة؟",
    codeLabel: "رمز الدعوة",
    codeSubmit: "تفعيل",
    codeAdd: "إضافة",
    codeAdded: "تمت إضافة رمز الدعوة",
    errorInvalid: "الرمز لا يبدو صحيحًا. تحقق منه وحاول مرة أخرى.",
    errorUsed: "هذا الرمز مستخدم. اطلب من صديقك رمزًا آخر.",
    errorExpired: "انتهت صلاحية هذا الرمز. اطلب من صديقك رمزًا جديدًا.",
    errorOwn: "هذا رمزك أنت. أرسله إلى صديق.",
    errorNotEligible:
      "رموز الدعوة للحسابات الجديدة، وهذا الحساب حصل على بطاقة مجانية من قبل.",
    errorWrongApp:
      "هذا الرمز خاص بـ Robots Building Education. استخدمه هناك بالمفتاح السري نفسه.",
    errorNetwork: "تعذّر التحقق من الرمز. حاول بعد قليل.",
    redeemedTitle: "بطاقتك المجانية مفعّلة!",
    redeemedBody:
      "لديك {inviteDays} من الوصول الكامل. أكمل مهمة من «تركيز اليوم» لتكافئ صديقك وتحصل على بطاقات ضيوف (العدد: {guestPasses}).",
    passActive: "البطاقة المجانية مفعّلة",
    daysLeft: "المتبقي: {days}",
    passUntil: "وصول كامل حتى {date}.",
    crossApp: "تعمل أيضًا على Robots Building Education بالمفتاح السري نفسه.",
    paywallPassesTitle: "بطاقات الضيوف المتبقية: {count}",
    paywallPassesBody:
      "ادعُ صديقًا. عندما يكمل مهمة من «تركيز اليوم» تحصل على {bonusDays} إضافية.",
  },
  zh: {
    invitedFriendTitle: "朋友再得{bonusDays}",
    invitedFriendBody: "感谢朋友邀请你。你完成一项“今日重点”任务后，朋友就会收到。",
    invitedPassesTitle: "+{guestPasses}张好友体验券",
    invitedPassesBody:
      "完成你的“今日重点”任务后即可获得。每位朋友可免费使用{inviteDays}；朋友也完成一项“今日重点”任务后，你再得{bonusDays}。",
    bothAppsTitle: "两个应用都能用",
    bothAppsBody: "你的免费天数也可用于 Robots Building Education，这是我们的编程学习应用。使用同一个密钥登录即可。",
    copySecretKey: "复制密钥",
    secretKeyCopied: "密钥已复制，请勿告诉他人。",
    thanksLabel: "谢谢！",
    rewardStarterTitle: "已解锁{starterDays}完整使用权！",
    welcomeTitle: "已解锁{inviteDays}完整使用权！",
    rewardActivatedTitle: "已解锁{guestPasses}张好友体验券！",
    rewardBody: "送朋友{inviteDays}免费使用。朋友完成一项“今日重点”任务后，你再得{bonusDays}。",
    subscriberTitle: "订阅者专属礼物！",
    subscriberBody: "感谢你的支持！每张体验券可让一位朋友获得{inviteDays}完整使用权。",
    subscriberBodyBoth:
      "感谢你的支持！每张体验券可让一位朋友获得 Piyali 和 Robots Building Education 的{inviteDays}完整使用权。",
    savedTitle: "已为你保留{days}",
    savedWhen: "订阅结束后才会开始计算。",
    savedMore: "每有一位朋友完成一项“今日重点”任务，你再得{bonusDays}。",
    passesHeading: "{guestPasses}张好友体验券，每位朋友一张",
    passesNote: "体验券保存在“设置”的“订阅”中。",
    sharePass: "分享好友体验券",
    continueLabel: "继续",
    shareText: "我在用 Piyali 学语言。送你{inviteDays}免费使用：",
    shareTextBoth:
      "我在用 Piyali 学语言。送你{inviteDays}免费使用，也可用于学习编程的 Robots Building Education：",
    passName: "好友体验券",
    passesTitle: "好友体验券",
    stateAvailable: "可以分享",
    stateSent: "已发送",
    stateWaiting: "已加入，奖励待发放",
    stateJoined: "已加入",
    stateCredited: "你获得了{bonusDays}",
    stateExpired: "已过期",
    share: "分享",
    copyLink: "复制链接",
    copyCode: "复制邀请码",
    linkCopied: "链接已复制",
    codeCopied: "邀请码已复制",
    copyFailed: "复制失败，请重试。",
    earned: "已获得奖励：{count}/{max}",
    signupName: "你的显示名称（可选）",
    close: "关闭",
    codeToggle: "有邀请码吗？",
    codeLabel: "邀请码",
    codeSubmit: "解锁",
    codeAdd: "添加",
    codeAdded: "已添加邀请码",
    errorInvalid: "邀请码好像不对，请检查后重试。",
    errorUsed: "这个邀请码已被使用，请向朋友再要一个。",
    errorExpired: "这个邀请码已过期，请向朋友要一个新的。",
    errorOwn: "这是你自己的邀请码，发给朋友吧。",
    errorNotEligible: "邀请码仅限新账户使用，此账户已用过免费体验。",
    errorWrongApp:
      "这是 Robots Building Education 的邀请码，请用同一个密钥在那里使用。",
    errorNetwork: "暂时无法验证邀请码，请稍后再试。",
    redeemedTitle: "你的免费体验已解锁！",
    redeemedBody:
      "你有{inviteDays}完整使用权。完成一项“今日重点”任务，即可回馈朋友，并获得{guestPasses}张好友体验券。",
    passActive: "免费体验进行中",
    daysLeft: "剩余{days}",
    passUntil: "{date}前可使用全部内容。",
    crossApp: "使用同一个密钥，也可在 Robots Building Education 使用。",
    paywallPassesTitle: "剩余好友体验券：{count}张",
    paywallPassesBody: "邀请一位朋友。朋友完成一项“今日重点”任务后，你再得{bonusDays}。",
  },
};

const ERROR_KEYS = {
  invalid_code: "errorInvalid",
  code_used: "errorUsed",
  code_expired: "errorExpired",
  own_code: "errorOwn",
  not_eligible: "errorNotEligible",
  wrong_app: "errorWrongApp",
};

function formatDays(lang, days) {
  const locale = lang === "ar" ? "ar-u-nu-latn" : lang;
  const text = new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "day",
    unitDisplay: "long",
  }).format(days);
  return lang === "ja" ? text.replace(/\s/g, "") : text;
}

export function formatPassDate(lang, timestampMs) {
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-u-nu-latn" : lang, {
    day: "numeric",
    month: "long",
  }).format(new Date(timestampMs));
}

// Returns t(key, extraValues) with the current reward sizes already filled in.
export function invitePassesCopy(lang, status) {
  const copy = INVITE_PASSES_COPY[lang] || INVITE_PASSES_COPY.en;
  const language = INVITE_PASSES_COPY[lang] ? lang : "en";
  const values = {
    starterDays: formatDays(language, status.starterDays),
    inviteDays: formatDays(language, status.inviteDays),
    bonusDays: formatDays(language, status.referralBonusDays),
    guestPasses: status.guestPasses,
  };
  return (key, extra = {}) => {
    const all = {
      ...values,
      ...extra,
      ...(extra.days === undefined
        ? {}
        : { days: formatDays(language, extra.days) }),
    };
    return copy[key].replace(/\{(\w+)\}/g, (match, name) =>
      all[name] === undefined ? match : String(all[name]),
    );
  };
}

export const inviteErrorKey = (code) => ERROR_KEYS[code] || "errorNetwork";
