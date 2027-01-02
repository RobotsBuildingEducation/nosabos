export const words = {
  person: "Mia|Anna|Sara|Emma|Nina",
  city: "Berlinie|Paryżu|Londynie|Rzymie|Madrycie",
  food: "ryż|chleb|ser|zupę|rybę",
  action: "czekać|zostać|pomóc|wyjść|pracować",
  reason: "było późno|padał deszcz|było zimno|było ciemno|padał śnieg",
  item: "raport|plan|kontrakt|list|dokument",
  command: "czekać|zostawać|pomagać|wychodzić|pracować",
  mind: "Mii|Anny|Sary|Emmy|Niny",
  regret: "Mii|Anny|Sary|Emmy|Niny",
  rhetorical: "Mię|Annę|Sarę|Emmę|Ninę",
  more: "ryżu|chleba|sera|zupy|ryby",
  barely: "Berlina|Paryża|Londynu|Rzymu|Madrytu",
  exception: "Berlina|Paryża|Londynu|Rzymu|Madrytu",
  arrange: "raportu|planu|kontraktu|listu|dokumentu",
  hedge: "raportu|planu|kontraktu|listu|dokumentu",
  hour: "szóstej|siódmej|ósmej|dziewiątej|dziesiątej",
};

export const frames = {
  "Pre-A1": {
    home: ["[Mieszkam w] Paryżu.", "[Mieszkamy w] Londynie.", "Sara [mieszka w] Rzymie.", "[Mieszkają w] Madrycie."],
    name: "Mam na imię ~.",
    here: [
      "Anna [jest/są] tutaj.",
      "Klucze [są/jest] tutaj.",
      "Ja [jestem/jest] tutaj.",
      "Torba [jest/są] tutaj.",
    ],
    where: "Gdzie [jest/są] ~?",
    want: "Chcę ~.",
    together: "Mamy ~ [i] wodę.",
    maybe: "Może o ~.",
    please: "Poproszę ~.",
  },
  "A1": {
    work: [
      "Anna tutaj [pracuje/pracują].",
      "Jesteśmy [w/do] pracy.",
      "On tutaj [studiuje/studiują].",
      "Oni tutaj [uczą/uczy].",
    ],
    friend: "~ jest moją [przyjaciółką/przyjaciółka].",
    quantity: "Mamy dużo [książka>książek] w ~.",
    when: "Kiedy ~ [zaczyna/zaczynają]?",
    can: "[Móc>Możesz] dziś ~?",
    because: "Zostaliśmy w domu, [bo] ~.",
    perhaps: "Być może [będzie/będą] musiała ~.",
    request: "Czy [móc>mógłbym] prosić o ~?",
  },
  "A2": {
    arrived: [
      "Anna wczoraj [przyjechać>przyjechała].",
      "Wczoraj [wyjechać>wyjechaliśmy].",
      "On wczoraj [przyjść>przyszedł].",
      "Oni wczoraj [pójść>poszli] do domu.",
    ],
    object: "~ zadzwoniła do [mnie/mi].",
    more: "Potrzebujemy więcej ~ [niż/że] wczoraj.",
    did: "Czy ~ wczoraj [dzwoniła/dzwonił]?",
    plan: "[Planować>Planujemy] ~.",
    while: "~ pracowała, [kiedy] zadzwoniłem.",
    tomorrow: "Jeśli teraz wyjedziemy, jutro [być>będziemy] w ~.",
    command: "Nie [wolno/wolny] tu ~!",
  },
  "B1": {
    since: "~ mieszka tu od [maj>maja].",
    self: "~ [się/sobie] skaleczyła.",
    relative: "Kobieta, [która/którą] dzwoniła, mieszka w ~.",
    indirect: "Czy wiesz, [gdzie/dokąd] mieszka ~?",
    purpose: "Przyszliśmy wcześnie, [żeby] ~.",
    although: "Wyszliśmy, [chociaż] ~.",
    would: "Gdybym mógł, [chcieć>chciałbym] ~.",
    mind: "Czy [móc>mógłbyś] zadzwonić do ~?",
  },
  "B2": {
    already: "Do południa ~ już [wyjechać>wyjechała].",
    passive: "Wczoraj ~ został [podpisać>podpisany].",
    participle: "Znalazłem ~ [napisać>napisany] w maju.",
    confirm: "~ dzwoniła, [prawda/prawdy]?",
    arrange: "Zleciliśmy [tłumaczyć>tłumaczenie] ~.",
    despite: "[Mimo/Pomimo że] deszczu ~ wyszła.",
    regret: "Gdybym wiedział, [zadzwonić>zadzwoniłbym] do ~.",
    report: "~ powiedziała, [że] przyjdzie następnego dnia.",
  },
  "C1": {
    barely: "Ledwie [przyjechać>przyjechaliśmy] do ~, zaczął padać deszcz.",
    whoever: "Daj ~ [temu/tego], kto go potrzebuje.",
    extent: "Im dłużej ~ czeka, [tym/im] bardziej się niecierpliwi.",
    why: "Dlaczego [właściwie/właściwy] ~ się zgodziła?",
    insist: "Nalegają, żeby ~ [być>była] obecna.",
    provided: "Możesz ~, [pod warunkiem że] będziesz przestrzegać zasad.",
    deduction: "~ [musiała/musiał] zapomnieć o spotkaniu.",
    hedge: "Zdaje się, że [brakuje/brakują] ~.",
  },
  "C2": {
    immediate: "Ledwie ~ przyjechała, [a] już zadzwonił telefon.",
    focus: "To właśnie ~ [poruszyć>poruszyła] tę kwestię.",
    exception: "Wszystkie kopie [oprócz jednej/oprócz jedną] wysłano do ~.",
    rhetorical: "Co [móc>mogło] skłonić ~ do rezygnacji?",
    lest: "Zachowała kopię [na wypadek, gdyby] ~ zaginął.",
    concession: "Jakkolwiek by ~ się [starać>starała], nic się nie zmieniło.",
    unreal: "Gdyby ~ została [poinformować>poinformowana], można by było tego uniknąć.",
    formal: "Tak [czy/że] inaczej, musimy ~.",
  },
};

export const plain = {
  lest: "plan może zaginąć|kontrakt może zaginąć|list może zaginąć|dokument może zaginąć",
};

export const rules = {
  here: "present",
  object: "case",
  quantity: "case",
  friend: "case",
  self: "reflexive",
  since: "case",
  exception: "case",
};

// What a card teaches when it differs from the rest of its pattern.
export const points = { work: { 1: ["w pracy", "atWork"] } };
