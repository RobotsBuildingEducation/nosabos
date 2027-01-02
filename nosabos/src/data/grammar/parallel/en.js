export const words = {
  person: "Mia|Anna|Sara|Emma|Nina",
  hour: "six|seven|eight|nine|ten",
  city: "Berlin|Paris|London|Rome|Madrid",
  food: "rice|bread|cheese|soup|fish",
  action: "wait|stay|help|leave|work",
  reason: "it was late|it was raining|it was cold|it was dark|it was snowing",
  item: "the report|the plan|the contract|the letter|the document",
};

export const frames = {
  "Pre-A1": {
    home: ["I [live in] Paris.", "We [live in] London.", "Sara [lives in] Rome.", "They [live in] Madrid."],
    name: "My name is ~.",
    here: [
      "Anna [is/are] here.",
      "The keys [are/is] here.",
      "I [am/is] here.",
      "The bag [is/are] here.",
    ],
    where: "Where [is/are] ~?",
    want: "I want ~.",
    together: "We have ~ [and] water.",
    maybe: "Maybe at ~.",
    please: "Some ~, please.",
  },
  "A1": {
    work: [
      "Anna [works/work] here.",
      "We [are/is] at work.",
      "He [studies/study] here.",
      "They [teach/teaches] here.",
    ],
    friend: "~ is [my/me] friend.",
    quantity: "We have [many/much] books in ~.",
    when: "When [does/do] ~ start?",
    can: "[Can you/Do you can] ~ today?",
    because: "We stayed home [because] ~.",
    perhaps: "She might [have to/has to] ~.",
    request: "Could I [have/has] some ~, please?",
  },
  "A2": {
    arrived: [
      "Anna [arrive>arrived] yesterday.",
      "We [leave>left] yesterday.",
      "He [come>came] yesterday.",
      "They [go>went] home yesterday.",
    ],
    object: "~ called [me/I].",
    more: "We need [more/many] ~ than yesterday.",
    did: "[Did/Does] ~ call yesterday?",
    plan: "We [plan/plans] to ~.",
    while: "~ was working [when] I called.",
    tomorrow: "If we leave now, we [will/would have] be in ~ tomorrow.",
    command: "[Don't/Doesn't] ~ here!",
  },
  "B1": {
    since: "~ has [live>lived] here since May.",
    self: "~ hurt [herself/himself].",
    relative: "The woman [who/which] called lives in ~.",
    indirect: "Do you know where ~ [lives/does live]?",
    purpose: "We came early [to] ~.",
    although: "We went out [although] ~.",
    would: "If I could, I [would/would to] ~.",
    mind: "Would you mind [call>calling] ~?",
  },
  "B2": {
    already: "By noon, ~ had [leave>left].",
    passive: "Yesterday, ~ was [sign>signed].",
    participle: "I found ~ [write>written] in May.",
    confirm: "~ called, [didn't she/doesn't she]?",
    arrange: "We had ~ [translate>translated].",
    despite: "[Despite/Despite of] the rain, ~ went out.",
    regret: "If I had known, I [would have/will have] called ~.",
    report: "~ said she [would/will have] come the next day.",
  },
  "C1": {
    barely: "Hardly [had we/we had] arrived in ~ when it started raining.",
    whoever: "Give ~ to [whoever/whomever] needs it.",
    extent: "The longer ~ waits, [the more/more] impatient she gets.",
    why: "Why [on earth/in earth] did ~ agree?",
    insist: "They insist that ~ [be/to be] present.",
    provided: "You may ~ [provided that] you follow the rules.",
    deduction: "~ must have [forget>forgotten] the meeting.",
    hedge: "It would appear [that/what] ~ is missing.",
  },
  "C2": {
    immediate: "No sooner had ~ arrived [than] the phone rang.",
    focus: "It was ~ [who/whom] raised the issue.",
    exception: "All the copies [but/although] one were sent to ~.",
    rhetorical: "What [could have/have could] prompted ~ to resign?",
    lest: "She kept a copy [lest] ~ be lost.",
    concession: "Try [as/than] ~ might, nothing changed.",
    unreal: "Had ~ [be>been] informed, this could have been avoided.",
    formal: "[Be/Were] that as it may, we must ~.",
  },
};

// How the second idea of a "join" card reads on its own.
export const plain = {
  lest: "the plan might get lost|the contract might get lost|the letter might get lost|the document might get lost",
};

export const rules = {
  here: "present",
  friend: "pronoun",
  self: "pronoun",
};
