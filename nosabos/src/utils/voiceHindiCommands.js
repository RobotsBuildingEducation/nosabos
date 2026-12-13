// Hindi support-language commands. Match complete requests so words like
// "पाठ" and "कॉल" inside a practice answer do not take over the app.
const destinations = {
  home: /^(?:आज का (?:फ़ोकस|फोकस|अभ्यास)|आज के (?:काम|टास्क)|होम(?: स्क्रीन)?|घर|aaj ka focus|aaj ke kaam|home)$/,
  start_daily_focus: /^(?:आज का (?:फ़ोकस|फोकस|अभ्यास)|आज के (?:काम|टास्क)|aaj ka focus|aaj ke kaam)$/,
  next_task: /^(?:अगला (?:काम|टास्क|अभ्यास)|next task|agla task)$/,
  next_lesson: /^(?:अगला (?:पाठ|लेसन|सबक)|next lesson|agla lesson)$/,
  tutor: /^(?:ट्यूटर|टूटर|tutor)(?: (?:मोड|mode))?$/,
  tutor_lessons: /^(?:(?:ट्यूटर|tutor) (?:के |की )?(?:पाठ|लेसन|सबक|lessons?)(?: की सूची)?)$/,
  lessons: /^(?:पाठ|लेसन|सबक|पाठों की सूची|मुख्य (?:पाठ|लेसन|सबक)|मेन (?:पाठ|लेसन|lessons?)|main lessons?|lessons?)$/,
  conversations: /^(?:बातचीत|वार्तालाप|कन्वर्सेशन|conversations?)(?: (?:मोड|mode))?$/,
  conversation_settings: /^(?:(?:बातचीत|conversations?) (?:की )?(?:सेटिंग(?:्स)?|settings))$/,
  settings: /^(?:(?:ऐप|एप|सामान्य|app|general) (?:की )?)?(?:सेटिंग(?:्स)?|settings)$/,
  flashcards: /^(?:कार्ड(?:्स)?|फ्लैश\s?कार्ड(?:्स)?|flash\s?cards?|cards)$/,
  phonics: /^(?:ध्वनिकी|फ़ोनिक्स|फोनिक्स|phonics)$/,
  vocabulary: /^(?:शब्दावली|वोकैब(?:्युलरी)?|वोकैबुलरी|वोकैब्युलरी|vocab(?:ulary)?)$/,
  grammar: /^(?:व्याकरण|ग्रामर|grammar)$/,
  reading: /^(?:पठन|रीडिंग|reading)$/,
  stories: /^(?:कहानी|कहानियाँ|कहानियां|स्टोरी(?:ज़|ज)?|stories|story)$/,
  chat: /^(?:लेसन चैट|पाठ की बातचीत|चैट|lesson chat|chat)$/,
  game: /^(?:खेल|गेम|game)$/,
  notes: /^(?:नोट्स|नोट|notes)$/,
  help: /^(?:मदद|सहायता|help)$/,
  menu: /^(?:मेनू|मेन्यु|menu)$/,
  daily_goal: /^(?:दैनिक लक्ष्य|आज का लक्ष्य|daily goal)$/,
  session_timer: /^(?:टाइमर|समय मापक|timer)$/,
  activity: /^(?:दैनिक गतिविधि|आज की गतिविधि|daily activity)$/,
  companion: /^(?:साथी|कंपैनियन|companion)$/,
  achievements: /^(?:उपलब्धियाँ|उपलब्धियां|achievements)$/,
  repairs: /^(?:सुधार|रिपेयर|repairs?)$/,
  goals: /^(?:लक्ष्य|goals?)$/,
  journey: /^(?:वॉइस जर्नी|voice journey)$/,
  teams: /^(?:टीम(?:ें|्स)?|teams?)$/,
  proficiency: /^(?:(?:स्तर|प्रवीणता) (?:जाँच|जांच|टेस्ट|परीक्षा)|प्रोफिशिएंसी (?:टेस्ट|परीक्षा)|proficiency (?:test|placement))$/,
  citizenship: /^(?:नागरिकता(?: गाइड)?|citizenship(?: guide)?)$/,
};

const navPrefix = /^(?:open|show(?: me)?|view|go to|take me to) /;
const navSuffix = /(?: (?:में|पर|पे|को|तक|की तरफ|me|mein|par|pe|ko))? (?:खोलो|खोलें|खोल दो|खोल दीजिए|दिखाओ|देखो|दिखाएँ|दिखाएं|दिखा दो|दिखाइए|जाओ|जाएँ|जाएं|चलो|ले चलो|ले जाओ|ले जाइए|kholo|khol do|kholiye|dikhao|dikha do|dikhaiye|jao|chalo|le chalo|le jao)$/;
const pause = /^(?:(?:(?:थोड़ी|थोडी) देर(?: के लिए)?|कुछ देर|ज़रा|जरा|अभी|thodi der(?: ke liye)?|abhi) )*(?:रोक(?: दो| दें| दीजिए|ो|ें)?|रुक(?: जाओ| जाएं| जाएँ|ो|ें)?|पॉ(?:ज़|ज)(?: करो| कर दो| करें)?|pause(?: karo| kar do| karein)?|rok(?: do|o|iye)?|ruk(?: jao|o)?)$/;
const start = /^(?:शुरू|स्टार्ट|start|shuru)(?: करो| कर दो| करें| कीजिए| करिए| karo| kar do| karein)?$/;
const end = /^(?:बंद|समाप्त|खत्म|ख़त्म|काट|एंड|end|band|khatam)(?: करो| कर दो| दो| करें| कीजिए| करिए| karo| kar do| karein)?$/;
const resume = /^(?:फिर से शुरू|दोबारा शुरू|जारी रखो|जारी रखें|रिज़्यूम|रिज्यूम|resume|phir se shuru|dobara shuru|jaari rakho)(?: करो| करें| karo)?$/;
const call = /^(?:(?:इस|ये|यह|हमारी|मेरी|is|ye|meri) )?(?:कॉल|बातचीत|सेशन|सत्र|call|conversation|session)(?: को| ko)? /;
const voiceMode = /^(?:वॉइस|वॉयस|वॉइस ओनली|आवाज़|आवाज|voice(?: only)?) (?:मोड|mode)(?: को| ko)? /;
const timer = /^(?:(?:इस|मेरा|मेरे|वाला|is|mera) )?(?:टाइमर|timer)(?: को| ko)? /;
const microphone = /^(?:मेरा |मेरे |mera )?(?:माइक|माइक्रोफ़ोन|माइक्रोफोन|mic|microphone)(?: को| ko)? /;
const yes = /^(?:हाँ|हां|हाँ जी|हां जी|जी हाँ|जी हां|haan|han|ji haan|haan ji|हाँ कर दो|हां कर दो)$/;
const no = /^(?:ना|नहीं|नही|नहीं धन्यवाद|मत करो|रहने दो|रद्द करो|nahin|nahi|nahi karna|rehne do|mat karo)$/;
const ready = /^(?:तैयार|तैयार हूँ|तैयार हूं|आगे बढ़ो|आगे बढ़ें|आगे चलो|अगला|अब आगे|चलिए|taiyar(?: hoon)?|tayyar(?: hoon)?|aage badho|agla|chaliye)$/;
const back = /^(?:वापस|पीछे)(?: जाओ| जाएँ| चलो| चलें)?$|^(?:wapas|wapis|peeche|pichhe)(?: jao| chalo)?$/;
const close = /^(?:(?:इसे|इसको|यह|सूची|लिस्ट|इसे अब|ise|isko|list) )?(?:बंद (?:करो|कर दो|करें|कीजिए)|band (?:karo|kar do))$/;
const pickNoun = /(?:^| )(?:पाठ(?:ों)?|लेसन|सबक|वाला|वाली|नंबर|क्रमांक|ऑप्शन|विकल्प|lesson|number|option|wala|wali)(?= |$)/g;
const numbers = [
  /^(?:एक|पहला|पहली|पहले|ek|pehla|pehli|pahla|pahli)$/,
  /^(?:दो|दूसरा|दूसरी|दूसरे|do|dusra|doosra|dusri|doosri)$/,
  /^(?:तीन|तीसरा|तीसरी|तीसरे|teen|tisra|teesra|teesri)$/,
  /^(?:चार|चौथा|चौथी|चौथे|char|chaar|chautha|chauthi)$/,
  /^(?:पाँच|पांच|पाँचवाँ|पांचवां|पाँचवीं|पांचवीं|paanch|panch|paanchva|panchva)$/,
  /^(?:छह|छः|छठा|छठी|chhah|chhe|chhatha)$/,
  /^(?:सात|सातवाँ|सातवीं|saat|saatva)$/,
  /^(?:आठ|आठवाँ|आठवीं|aath|aathva)$/,
  /^(?:नौ|नौवाँ|नौवीं|nau|nauva)$/,
  /^(?:दस|दसवाँ|दसवीं|das|dasva)$/,
];

const exerciseTools = [
  ["request_hint", /^(?:(?:एक|ek) )?(?:इशारा|संकेत|हिंट|hint)(?: (?:दो|दें|दीजिए|do|dijiye))?$/],
  ["request_explanation", /^(?:क्यों|क्यूँ|समझाओ|समझाइए|समझा दो|जवाब समझाओ|kyun|samjhao|samjha do)$/],
  ["play_reference_audio", /^(?:(?:ऑडियो|उच्चारण|कहानी|पाठ|संदर्भ|audio|uchcharan)(?: फिर से)? (?:सुनाओ|सुनाइए|चलाओ|चलाएँ|चलाएं|sunao|chalao)|फिर से सुनाओ|दोबारा सुनाओ|dobara sunao|phir se sunao)$/],
  ["reveal_answer", /^(?:अगला सुराग|अगला संकेत|(?:जवाब|उत्तर|अनुवाद|कार्ड|jawab|anuvad|card) (?:दिखाओ|दिखाइए|पलटो|dikhao|palto))$/],
  ["bookmark_current_item", /^(?:(?:इसे|इसको|यह|जवाब|ise|isko) (?:सेव|बुकमार्क|save|bookmark) (?:करो|कर दो|karo|kar do))$/],
  ["retry_item", /^(?:फिर से कोशिश (?:करो|करें)|दोबारा कोशिश (?:करो|करें)|phir se koshish karo|dobara koshish karo)$/],
  ["skip_item", /^(?:(?:(?:इस|यह|ये|इसको|इसे) )?(?:(?:सवाल|प्रश्न|अभ्यास)(?: को)? )?(?:छोड़ो|छोड़ दो|छोड़ दें|स्किप (?:करो|कर दो))|(?:isko |ye )?(?:skip karo|chhod do|chhodo))$/],
  ["advance_to_next_course", /^अगले (?:काम|टास्क|अभ्यास) (?:पर|पे) (?:चलो|जाओ|जाएँ)$/],
  ["next_item", /^(?:(?:अगला|अगली|अगले) (?:सवाल|प्रश्न|कार्ड|भाग|हिस्सा|प्रश्न पर चलो|सवाल पर चलो)|agla (?:sawal|card|part))$/],
];

export function isHindiSupportLanguage(code = "") {
  return String(code).trim().toLowerCase().split(/[-_]/)[0] === "hi";
}

export function hindiCommandBody(text = "") {
  return text
    .replace(/^(?:(?:कृपया|प्लीज़|प्लीज|please|kripya|मुझे|mujhe|ज़रा|जरा|zara) )+/, "")
    .replace(/ (?:कृपया|प्लीज़|प्लीज|please|kripya)$/, "");
}

export function isHindiCommandNegated(text = "") {
  return /(?:^| )(?:मत|नहीं|नही|न|अभी नहीं|mat|nahi|nahin)(?= |$)/.test(text);
}

export function hindiSpokenOrdinal(text = "") {
  const reference = hindiCommandBody(text.replace(pickNoun, " ").replace(/\s+/g, " ").trim());
  const digit = /^[0-9]+$/.test(reference) ? Number(reference) : 0;
  return digit || numbers.findIndex((pattern) => pattern.test(reference)) + 1;
}

export function hindiVoiceReply(text = "") {
  if (yes.test(text)) return "yes";
  if (no.test(text)) return "no";
  if (ready.test(text)) return "ready";
  return "";
}

export function hindiFlashcardRating(text = "") {
  const bare = text.replace(/^(?:यह|ये|वह|वो|ye|yeh|woh|vo) /, "").replace(/^(?:बहुत|थोड़ा|थोडा|bahut|thoda) /, "").trim();
  if (/^(?:फिर से|दोबारा|फिर से करो|दोबारा करो|याद नहीं आया|भूल गया|भूल गई|phir se|dobara)$/.test(bare)) return "again";
  if (/^(?:मुश्किल(?: था| थी)?|कठिन(?: था| थी)?|आसान नहीं था|mushkil(?: tha)?|kathin(?: tha)?)$/.test(bare)) return "hard";
  if (/^(?:अच्छा(?: था| थी)?|ठीक(?: था| थी)?|achha(?: tha)?|accha(?: tha)?|theek(?: tha)?)$/.test(bare)) return "good";
  if (/^(?:आसान(?: था| थी)?|बहुत आसान(?: था| थी)?|aasaan(?: tha)?|asan(?: tha)?)$/.test(bare)) return "easy";
  return "";
}

export function hindiNavigationObject(body = "") {
  return body.replace(navPrefix, "").replace(navSuffix, "").trim();
}

export function hindiPickerIntent(text = "") {
  const body = hindiCommandBody(text);
  if (isHindiCommandNegated(body)) return null;
  if (back.test(body) || close.test(body)) return { action: "close" };
  const startRequest = /(?:^| )(?:शुरू|स्टार्ट|shuru|start)(?: करो| करें| कर दो| कीजिए| karo| kar do)?$/;
  if (startRequest.test(body)) {
    const object = body.replace(startRequest, "").replace(/ (?:को|ko)$/, "").trim();
    return { action: "start", object: /^(?:इस(?:े|को)?|यह|ये|ise|isko|ye|यह वाला|इस पाठ)$/.test(object) ? "" : object };
  }
  const object = hindiNavigationObject(body);
  return { action: "preview", object, directed: object !== body };
}

export function readHindiVoiceCommand(text = "") {
  const body = hindiCommandBody(text);
  if (!body || isHindiCommandNegated(body)) return null;
  if (destinations.next_lesson.test(body) && /[\p{Script=Devanagari}]/u.test(body)) {
    return { kind: "navigate", destination: "next_lesson" };
  }
  if (back.test(body)) return { kind: "navigate", destination: "back" };
  if (close.test(body)) return { kind: "navigate", destination: "close_overlays" };
  if (/^(?:दोहराओ|फिर से बोलो|दोबारा बोलो|फिर से कहो|repeat karo|phir se bolo)$/.test(body)) return { kind: "repeat" };
  if (/^(?:धीरे बोलो|धीरे बोलिए|थोड़ा धीरे बोलो|dheere bolo|dhire bolo)$/.test(body)) return { kind: "repeat", slower: true };

  if (voiceMode.test(body)) {
    const request = body.replace(voiceMode, "");
    if (pause.test(request)) return { kind: "guide", action: "pause_voice" };
    if (end.test(request)) return { kind: "guide", action: "stop_voice" };
    return null;
  }
  if (timer.test(body)) {
    const request = body.replace(timer, "");
    if (pause.test(request)) return { kind: "timer", action: "pause" };
    if (resume.test(request)) return { kind: "timer", action: "resume" };
    if (end.test(request)) return { kind: "timer", action: "clear" };
    return null;
  }
  if (microphone.test(body)) {
    const request = body.replace(microphone, "");
    if (end.test(request) || /^(?:म्यूट|mute)(?: करो| कर दो| करें| karo| kar do)?$/.test(request)) return { kind: "activity", action: "mute" };
    if (/^(?:चालू|अनम्यूट|unmute)(?: करो| कर दो| करें| karo| kar do)?$/.test(request)) return { kind: "activity", action: "unmute" };
    return null;
  }
  if (/^(?:म्यूट|mute)(?: करो| कर दो| करें| कीजिए| karo| kar do| karein)?$/.test(body)) return { kind: "activity", action: "mute" };
  if (/^(?:अनम्यूट|unmute)(?: करो| कर दो| करें| कीजिए| karo| kar do| karein)?$/.test(body)) return { kind: "activity", action: "unmute" };
  if (call.test(body)) {
    const request = body.replace(call, "");
    if (start.test(request)) return { kind: "activity", action: "start", newConversation: /^(?:बातचीत|conversation) /.test(body) };
    if (pause.test(request)) return { kind: "activity", action: "pause" };
    if (resume.test(request)) return { kind: "activity", action: "resume" };
    if (end.test(request)) return { kind: "activity", action: "end" };
    return null;
  }
  if (pause.test(body)) return { kind: "pause" };
  if (resume.test(body)) return { kind: "activity", action: "resume" };
  if (start.test(body)) return { kind: "activity", action: "start" };

  const tool = exerciseTools.find(([, pattern]) => pattern.test(body));
  if (tool) return { kind: "tool", name: tool[0] };

  const startRequest = body.match(/^(.*?) (?:शुरू|स्टार्ट|start|shuru)(?: करो| करें| कर दो| karo| kar do)?$/);
  if (startRequest) {
    const object = startRequest[1];
    if (destinations.start_daily_focus.test(object)) return { kind: "navigate", destination: "start_daily_focus" };
    if (destinations.next_lesson.test(object)) return { kind: "navigate", destination: "next_lesson" };
    if (destinations.repairs.test(object)) return { kind: "navigate", destination: "start_repair" };
    if (destinations.goals.test(object)) return { kind: "navigate", destination: "start_goal" };
  }

  const object = hindiNavigationObject(body);
  if (object === body) return null;
  const level = object
    .replace(/(?:^| )(?:स्तर|लेवल|level)(?= |$)/g, " ")
    .trim()
    .replace(/^(?:प्री|pre) ?(?:ए|a) ?(1|एक)$/, "pre a1")
    .replace(/^(ए|बी|सी) ?(1|2|एक|दो)$/, (_, letter, number) =>
      `${{ ए: "a", बी: "b", सी: "c" }[letter]}${number === "1" || number === "एक" ? "1" : "2"}`);
  if (/^(?:pre\s*a\s*1|[abc]\s*[12])$/.test(level)) return { kind: "browse_level", level };
  const destination = Object.keys(destinations).find((key) => destinations[key].test(object));
  return destination ? { kind: "navigate", destination } : null;
}

export function hindiPanelReference(text = "") {
  const body = hindiCommandBody(text);
  const object = hindiNavigationObject(body);
  if (destinations.tutor_lessons.test(object)) return "tutor_lessons";
  if (destinations.lessons.test(object)) {
    return /^(?:मुख्य|मेन|main) /.test(object) ? "lessons" : "ambiguous_lessons";
  }
  if (destinations.conversation_settings.test(object)) return "conversation_settings";
  if (destinations.settings.test(object)) {
    return /^(?:ऐप|एप|सामान्य|app|general) /.test(object) ? "settings" : "ambiguous_settings";
  }
  return "";
}

export function mightBeHindiAppRequest(text = "") {
  return /(?:^| )(?:रोक\S*|रुक\S*|पॉ(?:ज़|ज)\S*|कॉल|ट्यूटर|यूनिट|इकाई|पाठ|लेसन|सबक|सेशन|सत्र|ब्रेक|वॉइस|वॉयस|माइक|बातचीत|कार्ड\S*|कहानी|कहानियाँ|फ़ोनिक्स|फोनिक्स|ध्वनिकी|शब्दावली|व्याकरण|रीडिंग|खोल\S*|दिखा\S*|बंद|दोबारा|शुरू|सेटिंग\S*|टाइमर|मेनू|चैट|वापस|खत्म|समाप्त|बदल\S*|छोड़\S*|rok\S*|ruk\S*|shuru|band|dikh\S*|khol\S*|wapas|aaj|agla|dikhao|dheere|dobara|chhodo|chhod|sunao|samjhao|khatam|karo|karein|kholo|dikhaiye|jao|chalo)(?= |$)/.test(text);
}
