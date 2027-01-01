const places = "London|Dublin|Boston|Sydney";
const food = "bread|rice|cheese|soup";
const days = "Monday|Tuesday|Friday|Sunday";
const people = "Alex|Kim|Sam|Jo";
const docs = "the report|the letter|the plan|the contract";
const actions = "call|wait|stay|help";

export default {
  "Pre-A1": [
    ["live", "phrase", "I live in ~.", places],
    ["name", "phrase", "My name is ~.", people],
    ["be", "present", "~ here.", "I [am/is]|She [is/are]|We [are/is]|They [are/am]"],
    ["where", "ask", "Where ~?", "[is/are] my bag|[are/is] the keys|[is/are] the bus|[are/is] my glasses"],
    ["want", "phrase", "I want ~.", food],
    ["and", "link", "We have ~ [and] water.", food],
    ["maybe", "phrase", "Maybe on ~.", days],
    ["please", "phrase", "~, please.", "Tea|Water|Coffee|Milk"],
  ],
  "A1": [
    ["third-person", "present", "~ in London.", "She [work>works]|He [study>studies]|My dad [live>lives]|Anna [teach>teaches]"],
    ["subject", "pronoun", "~ ready.", "Ben says [he/him] is|The twins say [they/them] are|Sue says [she/her] is|We think [we/us] are"],
    ["article", "order", "I need ~.", "[an/a] apple|[a/an] coat|[an/a] umbrella|[a/an] ticket"],
    ["do", "ask", "~ work here?", "[Do/Does] you|[Does/Do] he|[Do/Does] they|[Does/Do] she", "third-person"],
    ["can", "order", "Can you ~ today?", "[call/calls]|[wait/waits]|[help/helps]|[stay/stays]"],
    ["because", "link", "I stayed in [because] ~.", "it was cold|I felt ill|it was late|it was raining"],
    ["might", "guess", "She might ~ later.", "[call/calls]|[visit/visits]|[come/comes]|[arrive/arrives]"],
    ["request", "polite", "Could I have ~, please?", food],
  ],
  "A2": [
    ["irregular", "past", "Yesterday I ~.", "[go>went] home|[eat>ate] early|[see>saw] Mia|[buy>bought] milk"],
    ["object", "pronoun", "Please give ~ the key.", "[I>me]|[he>him]|[she>her]|[they>them]"],
    ["comparatives", "compare", "This room is ~ than mine.", "[big>bigger]|[quiet>quieter]|[small>smaller]|[bright>brighter]"],
    ["did", "ask", "Did you ~ yesterday?", "[go/went]|[leave/left]|[work/worked]|[eat/ate]"],
    ["would-like", "infinitive", "I'd like [to/for] ~.", actions],
    ["when", "link", "I called [when] ~.", "I arrived|the train stopped|I got home|the shop opened"],
    ["first-if", "condition", "If it rains, we [will/would have] ~ tomorrow.", actions],
    ["imperative", "denial", "~ here.", "[Do not/Does not] park|[Don't/Doesn't] smoke|[Don't/Didn't] run|[Do not/Did not] swim"],
  ],
  "B1": [
    ["present-perfect", "auxiliary", "I have already ~.", "[write>written] back|[send>sent] it|[leave>left] work|[take>taken] a break"],
    ["reflexive", "pronoun", "~.", "I hurt [me>myself]|She hurt [her>herself]|We hurt [us>ourselves]|He hurt [him>himself]"],
    ["relative", "relative", "The ~ lives nearby.", "writer [who/which] won|woman [who/which] called|man [who/which] helped|artist [who/which] spoke"],
    ["indirect", "ask", "Do you know where ~?", "[she lives/does she live]|[he works/does he work]|[they went/did they go]|[I am/am I]"],
    ["purpose", "purpose", "I came early [to] ~.", "set up|get a seat|meet you|avoid traffic"],
    ["although", "contrast", "We went out [although] ~.", "it was cold|we were tired|it was late|it was raining"],
    ["second-if", "condition", "If I had time, I [would/will] ~.", actions],
    ["polite-ing", "polite", "Would you mind ~?", "[wait>waiting]|[help>helping]|[move>moving]|[call>calling] back"],
  ],
  "B2": [
    ["past-perfect", "auxiliary", "By noon, we had ~.", "[finish>finished]|[eat>eaten]|[go>gone] home|[meet>met] everyone"],
    ["passive", "passive", "~ was [sign>signed] yesterday.", "The contract|The letter|The agreement|The deal"],
    ["participle", "relative", "The ~ [write>written] in June was lost.", "letter|report|article|note"],
    ["tags", "ask", "~?", "You called, [didn't you/don't you]|She left, [didn't she/doesn't she]|We won, [didn't we/haven't we]|He agreed, [didn't he/isn't he]"],
    ["have-done", "order", "I had ~ yesterday.", "my car [repair>repaired]|my coat [mend>mended]|my shoes [clean>cleaned]|my lock [change>changed]"],
    ["despite", "contrast", "They kept going [despite] ~.", "the noise|the rain|the risks|the heat"],
    ["third-if", "condition", "If I had known, I would have ~.", "[wait>waited]|[help>helped]|[stay>stayed]|[call>called]"],
    ["reported", "report", "~ said they [would/will have] call the next day.", people],
  ],
  "C1": [
    ["hardly", "order", "Hardly [had we/we had] ~ when the lights went out.", "arrived|sat down|started|finished"],
    ["whoever", "pronoun", "Give ~ to [whoever/whomever] needs it.", docs],
    ["extent", "compare", "The more we ~, [the more/more] we learn.", "read|travel|ask|listen"],
    ["negative-inversion", "order", "Why [on earth/in earth] did ~ agree?", people],
    ["mandative", "subjunctive", "They insist that ~ [be/to be] present.", people],
    ["provided", "condition", "You may stay [provided that] ~.", "you keep quiet|you help out|you pay in advance|you follow the rules"],
    ["deduction", "guess", "She must have ~.", "[forget>forgotten]|[take>taken] a wrong turn|[lose>lost] her keys|[leave>left] early"],
    ["hedge", "register", "It would appear [that/what] ~ is missing.", docs],
  ],
  "C2": [
    ["no-sooner", "order", "No sooner had we ~ [than/when] the phone rang.", "arrived|finished|sat down|left"],
    ["possessive-ing", "pronoun", "I object to [their/theirs] ~ without notice.", "leaving|selling it|resigning|withdrawing"],
    ["postpositive", "order", "The ~ [responsible/responsibly] will be notified.", "parties|people|officials|agencies"],
    ["rhetorical", "ask", "What [could have/have could] prompted ~ to resign?", people],
    ["lest", "purpose", "She kept a copy [lest] ~ be lost.", docs],
    ["concessive", "contrast", "Try [as] ~ might, nothing changed.", people],
    ["inverted-if", "condition", "Had ~ [be>been] informed, this could have been avoided.", people],
    ["formal", "register", "[Be/Were] that as it may, ~.", "we must proceed|the rule stands|time is short|we still disagree"],
  ],
};
