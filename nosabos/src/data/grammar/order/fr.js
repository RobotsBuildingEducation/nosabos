export const words = {
  object: "mon téléphone|mon sac|ma clé|mon passeport|mon billet|mon stylo|mon parapluie|mon livre|mon manteau|ma montre|mon portefeuille|mon appareil photo|mon ordinateur portable|ma carte|mon cahier|ma valise",
  place: "à la gare|au marché|à la bibliothèque|au musée|à l’école|à l’aéroport|à l’hôtel|à l’hôpital|à la banque|au café|au bureau|au théâtre|au parc|à la plage|au restaurant|au magasin",
  action: "lire les instructions|écrire une lettre|téléphoner au médecin|réserver une chambre|acheter un billet|vérifier l’adresse|apprendre les règles|préparer le dîner|ouvrir la fenêtre|faire une pause|annuler la réunion|demander de l’aide|payer l’addition|envoyer un message|changer la date|recommencer",
  reason: "le train était en retard|la porte était verrouillée|le magasin était fermé|le prix avait augmenté|le téléphone était cassé|la route était bloquée|les billets étaient épuisés|la chambre était vide|le bus était plein|le vol avait été annulé|la clé avait disparu|le plan avait changé|l’équipe était fatiguée|la réunion était terminée|le délai était dépassé|le courant était coupé",
};

export const frames = {
  bag: "J’ai /avec moi /~.",
  at: "Nous /sommes /~.",
  find: "Où /est /~ ?",
  need: "Il /me faut /~.",
  lost: "Hier, /j’ai perdu /~.",
  ours: "C’est /bien /~.",
  outside: "Je ne /suis pas /~.",
  able: "Est-ce que /je peux /~ ?",
  prefer: "Je /préfère /~.",
  also: "J’ai /aussi /~.",
  later: "On /se verra peut-être /~.",
  permission: "Puis-je /s’il vous plaît /~ ?",
  used: "Avant, /je travaillais /~.",
  borrow: "Elle /a emprunté /~.",
  still: "Ils /sont encore /~.",
  last: "Quand /as-tu vu ~ /pour la dernière fois ?",
  promise: "Je /promets de /~.",
  cause: "Nous avons attendu /parce que /~.",
  intend: "Je /vais /~.",
  advice: "Je /devrais /~.",
  never: "Nous /ne nous sommes jamais vus /~.",
  returned: "Il /m’a rendu /~.",
  decided: "J’ai /décidé de /~.",
  offered: "Je /lui ai proposé /~.",
  belong: "La personne /qui a appelé /travaille ~.",
  wonder: "Je me demande /où /est ~.",
  effort: "J’ai /réussi à /~.",
  even: "Nous avons continué /même si /~.",
  possible: "Je devrai /peut-être /~.",
  suggest: "Pourquoi /ne pas se retrouver /~ ?",
  knew: "Je savais /que /~.",
  unless: "Si nécessaire, /je vais /~.",
  expected: "J’étais /censé /~.",
  rumor: "On disait /que /~.",
  left: "J’ai retrouvé /~ /au même endroit.",
  doubt: "Est-il vrai /que /~ ?",
  wish: "Si j’avais le temps, /je pourrais /~.",
  given: "Puisque /~, /nous avons dû improviser.",
  might: "Nous /nous sommes peut-être rencontrés /~.",
  rather: "Je préférerais /ne pas /~.",
  rare: "Rarement /ai-je vu /autant de monde ~.",
  admit: "Certes, /~, /mais nous avions d’autres options.",
  only: "Ce n’est qu’alors /que j’ai pu /~.",
  fact: "On savait que /~, /mais cela ne changeait rien.",
  risk: "Je pouvais à peine /me permettre de /~.",
  nor: "À aucun moment /je n’ai eu l’intention de /~.",
  evidence: "Tout /laissait penser que /~.",
  irony: "C’est justement ~ /que nous nous sommes /enfin rencontrés.",
};

// Keep the elided article attached to the vowel-initial verb in the cue.
export function render(frame, word) {
  if (frame.includes(" de /~") && /^[aeioué]/i.test(word)) {
    return frame.replace(" de /~", " /d’" + word);
  }
  return frame.replace("~", word);
}
