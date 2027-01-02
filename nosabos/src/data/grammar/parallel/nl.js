export const words = {
  person: "Mia|Anna|Sara|Emma|Nina",
  hour: "zes|zeven|acht|negen|tien",
  city: "Berlijn|Parijs|Londen|Rome|Madrid",
  food: "rijst|brood|kaas|soep|vis",
  action: "wachten|blijven|helpen|vertrekken|werken",
  reason: "het laat was|het regende|het koud was|het donker was|het sneeuwde",
  item: "het verslag|het plan|het contract|het bericht|het document",
};

export const frames = {
  "Pre-A1": {
    home: ["Ik [woon in] Parijs.", "Wij [wonen in] Londen.", "Sara [woont in] Rome.", "Zij [wonen in] Madrid."],
    name: "Ik heet ~.",
    here: [
      "Anna [is/zijn] hier.",
      "De sleutels [zijn/is] hier.",
      "Ik [ben/is] hier.",
      "De tas [is/zijn] hier.",
    ],
    where: "Waar [is/zijn] ~?",
    want: "Ik wil ~.",
    together: "We hebben ~ [en] water.",
    maybe: "Misschien om ~ uur.",
    please: "Wat ~, alstublieft.",
  },
  "A1": {
    work: [
      "Anna [werkt/werken] hier.",
      "Wij [zijn/is] op het werk.",
      "Hij [studeert/studeren] hier.",
      "Zij beiden [geven/geeft] hier les.",
    ],
    friend: "~ is [mijn/mij] vriendin.",
    quantity: "We hebben [veel/velen] boeken in ~.",
    when: "Wanneer [begint/beginnen] ~?",
    can: "[Kun/Kunnen] je vandaag ~?",
    because: "We bleven thuis [omdat] ~.",
    perhaps: "Misschien [moet ze/ze moet] ~.",
    request: "[Mag/Mogen] ik wat ~, alstublieft?",
  },
  "A2": {
    arrived: [
      "Anna is gisteren [aankomen>aangekomen].",
      "Wij zijn gisteren [vertrekken>vertrokken].",
      "Hij is gisteren [komen>gekomen].",
      "Ze zijn gisteren naar huis [gaan>gegaan].",
    ],
    object: "~ heeft [me/ik] gebeld.",
    more: "We hebben meer ~ nodig [dan/van] gisteren.",
    did: "[Heeft/Hebben] ~ gisteren gebeld?",
    plan: "We zijn van plan [te/tot] ~.",
    while: "~ was aan het werk [toen] ik belde.",
    tomorrow: "Als we nu vertrekken, [zijn we/we zijn] morgen in ~.",
    command: "Je [mag/mogen] hier niet ~!",
  },
  "B1": {
    since: "~ woont hier [sinds/geleden] mei.",
    self: "~ heeft [zich/zij] bezeerd.",
    relative: "De vrouw [die/dat] belde, woont in ~.",
    indirect: "Weet je waar ~ [woont/wonen]?",
    purpose: "We kwamen vroeg [om] te ~.",
    although: "We gingen naar buiten [hoewel] ~.",
    would: "Als ik kon, [zullen>zou] ik ~.",
    mind: "[Zou/Zouden] je het erg vinden om ~ te bellen?",
  },
  "B2": {
    already: "Tegen de middag was ~ al [vertrekken>vertrokken].",
    passive: "Gisteren werd ~ [ondertekenen>ondertekend].",
    participle: "Ik vond ~ [dat/wie] in mei geschreven was.",
    confirm: "~ heeft gebeld, [toch/hoewel]?",
    arrange: "We hebben ~ [laten/gelaten] vertalen.",
    despite: "[Ondanks/Ondanks van] de regen ging ~ naar buiten.",
    regret: "Als ik dat had geweten, [hebben>had] ik ~ gebeld.",
    report: "~ zei dat ze de volgende dag [zullen>zou] komen.",
  },
  "C1": {
    barely: "Nauwelijks [waren we/we waren] in ~ aangekomen of het begon te regenen.",
    whoever: "Geef ~ aan [wie/wat] het nodig heeft.",
    extent: "Hoe langer ~ wacht, [hoe/als] ongeduldiger ze wordt.",
    why: "Waarom [in hemelsnaam/op hemelsnaam] heeft ~ ingestemd?",
    insist: "Ze staan [erop/eraan] dat ~ aanwezig is.",
    provided: "Je mag ~ [mits] je je aan de regels houdt.",
    deduction: "~ moet de vergadering [vergeten zijn/is vergeten].",
    hedge: "Het [lijken>lijkt] erop dat ~ ontbreekt.",
  },
  "C2": {
    immediate: "Nog maar net was ~ aangekomen [of] de telefoon ging.",
    focus: "Het was ~ [die/dat] de kwestie aankaartte.",
    exception: "Alle kopieën [op één na/op één toe] zijn naar ~ gestuurd.",
    rhetorical: "Wat [kan/kunnen] ~ ertoe hebben gebracht om ontslag te nemen?",
    lest: "Ze bewaarde een kopie [voor het geval dat] ~ verloren zou gaan.",
    concession: "Hoezeer ~ het ook [proberen>probeerde], er veranderde niets.",
    unreal: "[Was/Zou] ~ ingelicht, dan had dit voorkomen kunnen worden.",
    formal: "[Hoe/Als] dan ook, we moeten ~.",
  },
};

// How the second idea of a "join" card reads on its own, before the joining word
// moves the verb.
export const plain = {
  because: "het regende|het was koud|het was donker|het sneeuwde",
  although: "het regende|het was koud|het was donker|het sneeuwde",
  purpose: "blijven|helpen|vertrekken|werken",
  provided: "je houdt je aan de regels",
  lest: "het plan kan verloren gaan|het contract kan verloren gaan|het bericht kan verloren gaan|het document kan verloren gaan",
};

export const rules = {
  here: "present",
  self: "reflexive",
  because: "order",
  although: "order",
  tomorrow: "order",
};
