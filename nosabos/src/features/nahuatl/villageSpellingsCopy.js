// Localized context notes for each lesson's categorized alternate spellings
// (villageSpellings.js). Arabic wraps Latin tokens in LRMs so trailing hyphens
// or parentheses don't flip sides.
const spellingsCopy = {
  en: {
    introduction: {
      classical: "Colonial-era spelling uses c/qu, cu, and tz. Historical texts write tocaitl for “name.”",
      modern: "Some modern writers spell kw as ku or keep tz, and write the unpossessed form tokaitl.",
      regional: "In many Huasteca communities, “name” ends in a soft breath (tokaj, notokaj). Piyali is widely used in Central Nahuatl and modern classes.",
    },
    omitl: {
      classical: "Traditional spelling uses qu/cu for kw, c/qu for k, and z/c for s.",
      modern: "Some modern orthographies write ku instead of kw and simplify double ll/tt to single l/t.",
      regional: "Many speakers pronounce a soft breath (j) inside tlasojkamati and tlasojtla.",
    },
    centli: {
      classical: "Traditional spelling uses qu/c and z, and writes dried corn as centli.",
      classicalDone: "Traditional spelling writes centli, qu/c, and z. Proper names like Huitzilin and Weyitatah keep their recognized traditional spellings in our story.",
      modern: "Some modern orthographies write final breath with h (kemah) or write sentli.",
      modernDone: "As a common word, our lessons write witsilin (“hummingbird”) and weyitataj; other modern texts write h for j or sentli.",
      regional: "In Eastern Huasteca Nahuatl, “yes” is often kena and “no / not” is ax or axkana (Western Huasteca and Central use kema and amo).",
    },
    amatl: {
      classical: "Classical spelling uses hu for w, cu for kw, tz for ts, and z for final ‑s.",
      modern: "Some modern writers simplify double ll to l (kwali) or write the soft breath before tl (tlasojtla / tlasohtla).",
      regional: "In many Huasteca communities, nimitsiknelia is an everyday way to say “I love you,” alongside nimitstlasotla.",
    },
    huitzilin: {
      classical: "Classical standalone pronouns end in ‑huatl, and “what” is tlein.",
      modern: "Some modern systems write the soft breath with h (naha, taha) or keep hu for w.",
      regional: "In everyday Huasteca speech naja/taja shorten to na/ta. Central Nahuatl uses nejwa/tejwa (short ne/te) and often asks ¿Tlake…? instead of ¿Tlen…?",
    },
    tepeme: {
      classical: "Nextamalli keeps e from nextli (“ash, lime”); Spanish borrowed it as nixtamal.",
      modern: "Some modern writers simplify double ll to l (yowali, kwali) or write h where our lessons use j.",
      regional: "In Eastern Huasteca, “not now” is often axkana ama (for amo axkan) and “so / thus” is kiampa (for ijkon).",
    },
    iztepetl: {
      classical: "Notice ikpatl (“thread”) vs. ichkatl (“cotton, wool”). Her name stays Huitzilin, while the bird is spelled witsilin in our lessons.",
      modern: "Many modern texts write the breath sound with h (kimatih, ohtli) or spell itta with one t (xikita).",
      regional: "Another way to say “made for you” is nikchij mopampa (“for your sake”); Central Nahuatl uses yejwa where our lessons use yaja (short ya).",
    },
    itzehecayan: {
      classical: "Classical past verbs often take an o‑ prefix (oniyah); ceceya (“get cold”) grows from cetl (“cold, ice”).",
      modern: "Some modern spellings use ku instead of kw (ijkuak) and write final breath with h (niyah).",
      regional: "In Huasteca Nahuatl, “when” is often keman (for ijkwak), “I went” is niyajki, and “I’m here” is nikan niitstok.",
    },
    paniecatacoyan: {
      classical: "Toka (“follow”, short o) and toka (“plant”, long ō) look alike without length marks, though many speakers distinguish them by vowel length.",
      modern: "Some modern texts simplify chilli to chili or write plural verb endings with ‑h instead of ‑j.",
      regional: "Everyday speech often borrows Spanish ya for native ye; Central Nahuatl uses iwan (“and”) and wits (“comes”), and Huasteca often writes intokaj.",
    },
    timiminaloyan: {
      classical: "A‑miki (“water‑die”, be thirsty) follows the same pattern as apis‑miki (“starving”) from Weyitatah’s lesson.",
      modern: "Central and Sierra varieties keep a breath sound in ajsi (nikajsis, “reach”), while Huasteca pronounces asi (nikasis).",
      regional: "You’ll also hear motlapowa (“opens”) for flowers blooming; many communities use panti or nextia for “find” alongside asi.",
    },
    teocoyocualoyan: {
      classical: "The realm’s name Teyollocualoyan holds yollo(tl), “heart”—the same root as nimoyolkokoa and mitsyolewa.",
      modern: "Mixed modern drafts sometimes write ku for kw and ‑h for final breath ‑j.",
      regional: "Many communities call a school tlamachtilkalli (“house of teaching”), and say monana alongside respectful monantsin.",
    },
    apochcalolca: {
      classical: "Classical spelling writes ‑iya after i as ‑ia (ticochia), though the y glide is spoken (tikochiya).",
      modern: "Some modern texts write ku before i (nikuikaya) or keep negative ma amo separate instead of fused makamo.",
      regional: "Huasteca imperfect of kochi is often tikochiyaya, and makamo often shortens to maka (“don’t / lest”).",
    },
    chicunamictlan: {
      classical: "“Rest” is reflexive (mosewia → nimosewis); without mo‑, sewi means a fire going out or cooling down.",
      modern: "Some modern writers keep ‑h for plural (tiawih), write siawki with w, or write ajsi with j (mitsajsik).",
      regional: "Ta is short for taja (Central tejwa). Huasteca also says siajtok (“is tired”), ma wala (“let him come”), and tiyawij (“let’s go!”).",
    },
  },
  es: {
    introduction: {
      classical: "La grafía colonial usa c/qu, cu y tz. Los textos históricos escriben tocaitl para «nombre».",
      modern: "Algunas grafías modernas escriben ku en vez de kw o conservan tz, y escriben tokaitl.",
      regional: "En la Huasteca, «nombre» suele terminar con un soplo suave (tokaj, notokaj). Piyali es común en el centro y en cursos modernos.",
    },
    omitl: {
      classical: "La grafía tradicional usa qu/cu para kw, c/qu para k y z/c para s.",
      modern: "Algunas normas modernas escriben ku en lugar de kw y reducen ll/tt a una sola l/t.",
      regional: "Muchos hablantes pronuncian un soplo suave (j) dentro de tlasojkamati y tlasojtla.",
    },
    centli: {
      classical: "La grafía tradicional usa qu/c y z, y escribe centli para el maíz seco.",
      classicalDone: "La grafía tradicional usa centli, qu/c y z. Los nombres propios como Huitzilin y Weyitatah conservan su grafía tradicional en la historia.",
      modern: "Algunas grafías modernas escriben el soplo final con h (kemah) o escriben sentli.",
      modernDone: "Como palabra común, nuestras lecciones escriben witsilin («colibrí») y weyitataj; otras grafías modernas usan h en vez de j o sentli.",
      regional: "En la Huasteca oriental, «sí» suele ser kena y «no» ax o axkana (en la Huasteca occidental y el centro se usa kema y amo).",
    },
    amatl: {
      classical: "La escritura clásica usa hu para w, cu para kw, tz para ts y z para la ‑s final.",
      modern: "Algunos textos modernos simplifican ll a l (kwali) o marcan el soplo suave antes de tl (tlasojtla / tlasohtla).",
      regional: "En muchas comunidades de la Huasteca, nimitsiknelia es una forma cotidiana de decir «te quiero», junto con nimitstlasotla.",
    },
    huitzilin: {
      classical: "En náhuatl clásico los pronombres independientes terminan en ‑huatl, y «qué» es tlein.",
      modern: "Algunas grafías modernas escriben el soplo con h (naha, taha) o conservan hu para w.",
      regional: "En el habla cotidiana huasteca, naja/taja se acortan a na/ta. En el centro se dice nejwa/tejwa (ne/te) y a menudo ¿Tlake…? en vez de ¿Tlen…?",
    },
    tepeme: {
      classical: "Nextamalli conserva la e de nextli («ceniza, cal»); el español la tomó como nixtamal.",
      modern: "Algunas grafías modernas reducen ll a l (yowali, kwali) o escriben h donde aquí usamos j.",
      regional: "En la Huasteca oriental, «ahora no» suele decirse axkana ama (por amo axkan) y «así» kiampa (por ijkon).",
    },
    iztepetl: {
      classical: "Fíjate en ikpatl («hilo») frente a ichkatl («algodón, lana»). Su nombre se queda Huitzilin, pero el ave se escribe witsilin en las lecciones.",
      modern: "Muchos textos modernos escriben el soplo con h (kimatih, ohtli) o itta con una sola t (xikita).",
      regional: "Otra forma de decir «te hice» es nikchij mopampa («por ti»); en el centro se usa yejwa donde aquí usamos yaja (forma corta ya).",
    },
    itzehecayan: {
      classical: "Los verbos en pasado clásico suelen llevar el prefijo o‑ (oniyah); ceceya («enfriarse») viene de cetl («frío, hielo»).",
      modern: "Algunas grafías modernas usan ku en vez de kw (ijkuak) y h para el soplo final (niyah).",
      regional: "En náhuatl de la Huasteca, «cuando» suele ser keman (por ijkwak), «fui» niyajki y «aquí estoy» nikan niitstok.",
    },
    paniecatacoyan: {
      classical: "Toka («seguir», o corta) y toka («sembrar», ō larga) se escriben igual sin marcas de duración, pero muchos hablantes las distinguen al hablar.",
      modern: "Algunos textos modernos escriben chili con una l o marcan el plural verbal con ‑h en vez de ‑j.",
      regional: "En el habla cotidiana se usa a menudo ya (del español) por el nativo ye; en el centro se dice iwan («y») y wits («viene»), y en la Huasteca intokaj.",
    },
    timiminaloyan: {
      classical: "A‑miki («morir de agua», tener sed) sigue el mismo patrón que apis‑miki («morir de hambre») de la lección de Weyitatah.",
      modern: "Variantes del centro y la sierra conservan un soplo en ajsi (nikajsis, «alcanzar»), mientras la Huasteca dice asi (nikasis).",
      regional: "También se oye motlapowa («se abre») para flores; muchas comunidades usan panti o nextia para «encontrar» junto con asi.",
    },
    teocoyocualoyan: {
      classical: "El nombre Teyollocualoyan contiene yollo(tl), «corazón»: la misma raíz de nimoyolkokoa y mitsyolewa.",
      modern: "Algunos borradores modernos mezclan ku por kw y ‑h por el soplo final ‑j.",
      regional: "Muchas comunidades llaman a la escuela tlamachtilkalli («casa de enseñanza») y dicen monana junto al respetuoso monantsin.",
    },
    apochcalolca: {
      classical: "La grafía clásica escribe ‑iya tras i como ‑ia (ticochia), aunque la y se pronuncia (tikochiya).",
      modern: "Algunos textos modernos escriben ku antes de i (nikuikaya) o separan ma amo en vez del fundido makamo.",
      regional: "En la Huasteca el imperfecto de kochi suele ser tikochiyaya, y makamo se acorta a menudo a maka («que no»).",
    },
    chicunamictlan: {
      classical: "«Descansar» es reflexivo (mosewia → nimosewis); sin mo‑, sewi significa apagarse el fuego o enfriarse.",
      modern: "Algunos autores modernos conservan ‑h para el plural (tiawih), escriben siawki con w o ajsi con j (mitsajsik).",
      regional: "Ta es la forma corta de taja (en el centro tejwa). En la Huasteca también se dice siajtok («está cansado»), ma wala («que venga») y tiyawij («¡vámonos!»).",
    },
  },
  pt: {
    introduction: {
      classical: "A grafia colonial usa c/qu, cu e tz. Textos históricos escrevem tocaitl para «nome».",
      modern: "Algumas grafias modernas usam ku em vez de kw ou mantêm tz, e escrevem tokaitl.",
      regional: "Na Huasteca, «nome» costuma terminar com sopro suave (tokaj, notokaj). Piyali é comum no náuatle central e em cursos modernos.",
    },
    omitl: {
      classical: "A grafia tradicional usa qu/cu para kw, c/qu para k e z/c para s.",
      modern: "Algumas normas modernas escrevem ku no lugar de kw e simplificam ll/tt para l/t.",
      regional: "Muitos falantes pronunciam um sopro suave (j) em tlasojkamati e tlasojtla.",
    },
    centli: {
      classical: "A grafia tradicional usa qu/c e z, e escreve centli para o milho seco.",
      classicalDone: "A grafia tradicional usa centli, qu/c e z. Nomes próprios como Huitzilin e Weyitatah mantêm sua grafia tradicional na história.",
      modern: "Algumas grafias modernas usam h no sopro final (kemah) ou escrevem sentli.",
      modernDone: "Como palavra comum, nossas lições escrevem witsilin («beija-flor») e weyitataj; outras grafias modernas usam h ou sentli.",
      regional: "Na Huasteca oriental, «sim» costuma ser kena e «não» ax ou axkana (no oeste da Huasteca e no centro usam-se kema e amo).",
    },
    amatl: {
      classical: "A grafia clássica usa hu para w, cu para kw, tz para ts e z para ‑s final.",
      modern: "Alguns autores modernos simplificam ll para l (kwali) ou marcam o sopro antes de tl (tlasojtla / tlasohtla).",
      regional: "Em muitas comunidades da Huasteca, nimitsiknelia é um jeito cotidiano de dizer «eu te amo», ao lado de nimitstlasotla.",
    },
    huitzilin: {
      classical: "No náuatle clássico os pronomes isolados terminam em ‑huatl, e «o quê» é tlein.",
      modern: "Algumas grafias modernas escrevem o sopro com h (naha, taha) ou mantêm hu para w.",
      regional: "Na fala cotidiana da Huasteca, naja/taja encurtam para na/ta. O centro usa nejwa/tejwa (ne/te) e muitas vezes ¿Tlake…? em vez de ¿Tlen…?",
    },
    tepeme: {
      classical: "Nextamalli mantém o e de nextli («cinza, cal»); o espanhol emprestou como nixtamal.",
      modern: "Algumas grafias modernas simplificam ll para l (yowali, kwali) ou escrevem h onde aqui usamos j.",
      regional: "Na Huasteca oriental, «agora não» costuma ser axkana ama (por amo axkan) e «assim» kiampa (por ijkon).",
    },
    iztepetl: {
      classical: "Note ikpatl («fio, linha») vs. ichkatl («algodão, lã»). O nome dela permanece Huitzilin, enquanto o pássaro é grafado witsilin nas lições.",
      modern: "Muitos textos modernos escrevem o sopro com h (kimatih, ohtli) ou itta com um t (xikita).",
      regional: "Outro jeito de dizer «fiz para você» é nikchij mopampa («por você»); o centro usa yejwa onde aqui usamos yaja (forma curta ya).",
    },
    itzehecayan: {
      classical: "Verbos no passado clássico costumam levar o prefixo o‑ (oniyah); ceceya («esfriar») vem de cetl («frio, gelo»).",
      modern: "Algumas grafias modernas usam ku em vez de kw (ijkuak) e h para o sopro final (niyah).",
      regional: "Na Huasteca, «quando» costuma ser keman (por ijkwak), «fui» niyajki e «estou aqui» nikan niitstok.",
    },
    paniecatacoyan: {
      classical: "Toka («seguir», o curto) e toka («plantar», ō longo) parecem iguais sem marca de duração, mas muitos falantes os distinguem na fala.",
      modern: "Alguns textos modernos reduzem chilli para chili ou marcam o plural verbal com ‑h em vez de ‑j.",
      regional: "A fala cotidiana costuma usar o empréstimo ya no lugar do nativo ye; o centro usa iwan («e») e wits («vem»), e a Huasteca usa intokaj.",
    },
    timiminaloyan: {
      classical: "A‑miki («morrer de água», ter sede) segue o mesmo padrão de apis‑miki («morrer de fome») da lição de Weyitatah.",
      modern: "Variedades centrais mantêm um sopro em ajsi (nikajsis, «alcançar»), enquanto a Huasteca diz asi (nikasis).",
      regional: "Também se ouve motlapowa («abre-se») para flores; muitas comunidades usam panti ou nextia para «encontrar» ao lado de asi.",
    },
    teocoyocualoyan: {
      classical: "O nome Teyollocualoyan guarda yollo(tl), «coração»—a mesma raiz de nimoyolkokoa e mitsyolewa.",
      modern: "Alguns rascunhos modernos misturam ku por kw e ‑h pelo sopro final ‑j.",
      regional: "Muitas comunidades chamam a escola de tlamachtilkalli («casa de ensino») e dizem monana ao lado do respeitoso monantsin.",
    },
    apochcalolca: {
      classical: "A grafia clássica escreve ‑iya após i como ‑ia (ticochia), embora o y seja pronunciado (tikochiya).",
      modern: "Alguns textos modernos escrevem ku antes de i (nikuikaya) ou separam ma amo em vez de makamo.",
      regional: "Na Huasteca o imperfeito de kochi costuma ser tikochiyaya, e makamo frequentemente encurta para maka («que não»).",
    },
    chicunamictlan: {
      classical: "«Descansar» é reflexivo (mosewia → nimosewis); sem mo‑, sewi significa o fogo se apagar ou esfriar.",
      modern: "Alguns autores modernos mantêm ‑h no plural (tiawih), escrevem siawki com w ou ajsi com j (mitsajsik).",
      regional: "Ta é forma curta de taja (no centro tejwa). Na Huasteca também se diz siajtok («está cansado»), ma wala («que venha») e tiyawij («vamos!»).",
    },
  },
  it: {
    introduction: {
      classical: "La grafia coloniale usa c/qu, cu e tz. I testi storici scrivono tocaitl per «nome».",
      modern: "Alcune grafie moderne usano ku al posto di kw o mantengono tz, e scrivono tokaitl.",
      regional: "Nella Huasteca «nome» termina spesso con un soffio (tokaj, notokaj). Piyali è diffuso nel nahuatl centrale e nei corsi moderni.",
    },
    omitl: {
      classical: "La grafia tradizionale usa qu/cu per kw, c/qu per k e z/c per s.",
      modern: "Alcune norme moderne scrivono ku invece di kw e riducono ll/tt a una sola l/t.",
      regional: "Molti parlanti pronunciano un soffio leggero (j) in tlasojkamati e tlasojtla.",
    },
    centli: {
      classical: "La grafia tradizionale usa qu/c e z, e scrive centli per il mais secco.",
      classicalDone: "La grafia tradizionale usa centli, qu/c e z. I nomi propri come Huitzilin e Weyitatah mantengono la grafia tradizionale nella storia.",
      modern: "Alcune grafie moderne usano h per il soffio finale (kemah) o scrivono sentli.",
      modernDone: "Come parola comune, le nostre lezioni scrivono witsilin («colibrì») e weyitataj; altre grafie moderne usano h al posto di j o sentli.",
      regional: "Nella Huasteca orientale «sì» è spesso kena e «no» ax o axkana (nell’ovest e nel centro si usano kema e amo).",
    },
    amatl: {
      classical: "La grafia classica usa hu per w, cu per kw, tz per ts e z per la ‑s finale.",
      modern: "Alcuni scriventi moderni semplificano ll in l (kwali) o segnano il soffio prima di tl (tlasojtla / tlasohtla).",
      regional: "In molte comunità della Huasteca, nimitsiknelia è un modo quotidiano di dire «ti voglio bene», accanto a nimitstlasotla.",
    },
    huitzilin: {
      classical: "Nel nahuatl classico i pronomi autonomi finiscono in ‑huatl, e «che cosa» è tlein.",
      modern: "Alcune grafie moderne segnano il soffio con h (naha, taha) o tengono hu per w.",
      regional: "Nel parlato quotidiano della Huasteca naja/taja si accorciano in na/ta. Il centro usa nejwa/tejwa (ne/te) e spesso ¿Tlake…? invece di ¿Tlen…?",
    },
    tepeme: {
      classical: "Nextamalli conserva la e di nextli («cenere, calce»); lo spagnolo l’ha preso come nixtamal.",
      modern: "Alcune grafie moderne riducono ll a l (yowali, kwali) o scrivono h dove qui usiamo j.",
      regional: "Nella Huasteca orientale «non ora» è spesso axkana ama (per amo axkan) e «così» kiampa (per ijkon).",
    },
    iztepetl: {
      classical: "Nota ikpatl («filo») rispetto a ichkatl («cotone, lana»). Il nome resta Huitzilin, mentre l’uccello si scrive witsilin nelle lezioni.",
      modern: "Molti testi moderni scrivono il soffio con h (kimatih, ohtli) o itta con una sola t (xikita).",
      regional: "Un altro modo per dire «ho fatto per te» è nikchij mopampa («per te»); il centro usa yejwa dove noi usiamo yaja (forma breve ya).",
    },
    itzehecayan: {
      classical: "I verbi al passato classico prendono spesso il prefisso o‑ (oniyah); ceceya («raffreddarsi») nasce da cetl («freddo, ghiaccio»).",
      modern: "Alcune grafie moderne usano ku invece di kw (ijkuak) e h per il soffio finale (niyah).",
      regional: "Nella Huasteca «quando» è spesso keman (per ijkwak), «sono andato» niyajki e «sono qui» nikan niitstok.",
    },
    paniecatacoyan: {
      classical: "Toka («seguire», o breve) e toka («piantare», ō lunga) si scrivono uguali senza segni di durata, ma molti parlanti le distinguono nella voce.",
      modern: "Alcuni testi moderni riducono chilli a chili o segnano il plurale verbale con ‑h invece di ‑j.",
      regional: "Il parlato quotidiano usa spesso lo spagnolo ya al posto del nativo ye; il centro usa iwan («e») e wits («viene»), e la Huasteca intokaj.",
    },
    timiminaloyan: {
      classical: "A‑miki («morire d’acqua», avere sete) segue lo stesso schema di apis‑miki («morire di fame») nella lezione di Weyitatah.",
      modern: "Le varietà centrali conservano un soffio in ajsi (nikajsis, «raggiungere»), mentre la Huasteca pronuncia asi (nikasis).",
      regional: "Si sente anche motlapowa («si apre») per i fiori; molte comunità usano panti o nextia per «trovare» accanto ad asi.",
    },
    teocoyocualoyan: {
      classical: "Il nome Teyollocualoyan contiene yollo(tl), «cuore»: la stessa radice di nimoyolkokoa e mitsyolewa.",
      modern: "Alcune bozze moderne mescolano ku per kw e ‑h per il soffio finale ‑j.",
      regional: "Molte comunità chiamano la scuola tlamachtilkalli («casa d’insegnamento») e dicono monana accanto al rispettoso monantsin.",
    },
    apochcalolca: {
      classical: "La grafia classica scrive ‑iya dopo i come ‑ia (ticochia), anche se la y si pronuncia (tikochiya).",
      modern: "Alcuni testi moderni scrivono ku prima di i (nikuikaya) o separano ma amo invece di makamo.",
      regional: "Nella Huasteca l’imperfetto di kochi è spesso tikochiyaya, e makamo si accorcia spesso in maka («affinché non»).",
    },
    chicunamictlan: {
      classical: "«Riposare» è riflessivo (mosewia → nimosewis); senza mo‑, sewi significa spegnersi del fuoco o raffreddarsi.",
      modern: "Alcuni autori moderni tengono ‑h per il plurale (tiawih), scrivono siawki con w o ajsi con j (mitsajsik).",
      regional: "Ta è la forma breve di taja (al centro tejwa). Nella Huasteca si dice anche siajtok («è stanco»), ma wala («che venga») e tiyawij («andiamo!»).",
    },
  },
  fr: {
    introduction: {
      classical: "La graphie coloniale utilise c/qu, cu et tz. Les textes historiques écrivent tocaitl pour « nom ».",
      modern: "Certains usages modernes écrivent ku au lieu de kw ou gardent tz, et écrivent tokaitl.",
      regional: "Dans la Huasteca, « nom » se termine souvent par un souffle doux (tokaj, notokaj). Piyali est courant dans le centre et dans les cours modernes.",
    },
    omitl: {
      classical: "La graphie traditionnelle emploie qu/cu pour kw, c/qu pour k et z/c pour s.",
      modern: "Certaines graphies modernes écrivent ku au lieu de kw et réduisent ll/tt à un seul l/t.",
      regional: "Beaucoup de locuteurs prononcent un souffle doux (j) dans tlasojkamati et tlasojtla.",
    },
    centli: {
      classical: "La graphie traditionnelle utilise qu/c et z, et écrit centli pour le maïs sec.",
      classicalDone: "La graphie traditionnelle utilise centli, qu/c et z. Les noms propres comme Huitzilin et Weyitatah gardent leur forme traditionnelle dans l’histoire.",
      modern: "Certaines graphies modernes notent le souffle final avec h (kemah) ou écrivent sentli.",
      modernDone: "Comme nom commun, nos leçons écrivent witsilin (« colibri ») et weyitataj ; d’autres graphies modernes mettent h au lieu de j ou sentli.",
      regional: "Dans la Huasteca orientale, « oui » est souvent kena et « non » ax ou axkana (l’ouest et le centre emploient kema et amo).",
    },
    amatl: {
      classical: "La graphie classique emploie hu pour w, cu pour kw, tz pour ts et z pour le ‑s final.",
      modern: "Certains auteurs modernes simplifient ll en l (kwali) ou notent le souffle avant tl (tlasojtla / tlasohtla).",
      regional: "Dans de nombreuses communautés de la Huasteca, nimitsiknelia est une manière courante de dire « je t’aime », aux côtés de nimitstlasotla.",
    },
    huitzilin: {
      classical: "En nahuatl classique, les pronoms autonomes finissent en ‑huatl, et « quoi » se dit tlein.",
      modern: "Certaines normes modernes notent le souffle avec h (naha, taha) ou gardent hu pour w.",
      regional: "À l’oral dans la Huasteca, naja/taja se raccourcissent en na/ta. Le centre utilise nejwa/tejwa (ne/te) et souvent ¿Tlake… ? au lieu de ¿Tlen… ?",
    },
    tepeme: {
      classical: "Nextamalli garde le e de nextli (« cendre, chaux ») ; l’espagnol l’a emprunté sous la forme nixtamal.",
      modern: "Certaines graphies modernes simplifient ll en l (yowali, kwali) ou écrivent h là où nous mettons j.",
      regional: "Dans la Huasteca orientale, « pas maintenant » se dit souvent axkana ama (pour amo axkan) et « ainsi » kiampa (pour ijkon).",
    },
    iztepetl: {
      classical: "Note ikpatl (« fil ») face à ichkatl (« coton, laine »). Son prénom reste Huitzilin, tandis que l’oiseau s’écrit witsilin dans les leçons.",
      modern: "Beaucoup de textes modernes notent le souffle avec h (kimatih, ohtli) ou itta avec un seul t (xikita).",
      regional: "Une autre façon de dire « j’ai fait pour toi » est nikchij mopampa (« pour toi ») ; le centre emploie yejwa où nous utilisons yaja (forme courte ya).",
    },
    itzehecayan: {
      classical: "Les verbes au passé classique prennent souvent le préfixe o‑ (oniyah) ; ceceya (« refroidir ») vient de cetl (« froid, glace »).",
      modern: "Certaines graphies modernes écrivent ku au lieu de kw (ijkuak) et h pour le souffle final (niyah).",
      regional: "Dans la Huasteca, « quand » est souvent keman (pour ijkwak), « je suis allé » niyajki et « je suis ici » nikan niitstok.",
    },
    paniecatacoyan: {
      classical: "Toka (« suivre », o bref) et toka (« planter », ō long) s’écrivent pareil sans marque de longueur, mais beaucoup de locuteurs les distinguent à l’oral.",
      modern: "Certains textes modernes réduisent chilli à chili ou écrivent le pluriel verbal avec ‑h au lieu de ‑j.",
      regional: "Le parler quotidien emprunte souvent l’espagnol ya au lieu du natif ye ; le centre emploie iwan (« et ») et wits (« vient »), et la Huasteca intokaj.",
    },
    timiminaloyan: {
      classical: "A‑miki (« mourir d’eau », avoir soif) suit exactement le modèle d’apis‑miki (« mourir de faim ») de la leçon de Weyitatah.",
      modern: "Les variétés centrales gardent un souffle dans ajsi (nikajsis, « atteindre »), tandis que la Huasteca prononce asi (nikasis).",
      regional: "On entend aussi motlapowa (« s’ouvre ») pour les fleurs ; beaucoup de communautés emploient panti ou nextia pour « trouver » aux côtés d’asi.",
    },
    teocoyocualoyan: {
      classical: "Le nom Teyollocualoyan contient yollo(tl), « cœur » : la même racine que nimoyolkokoa et mitsyolewa.",
      modern: "Certains brouillons modernes mêlent ku pour kw et ‑h pour le souffle final ‑j.",
      regional: "De nombreuses communautés appellent l’école tlamachtilkalli (« maison d’enseignement ») et disent monana à côté du respectueux monantsin.",
    },
    apochcalolca: {
      classical: "La graphie classique écrit ‑iya après i comme ‑ia (ticochia), même si le y se prononce (tikochiya).",
      modern: "Certains textes modernes écrivent ku devant i (nikuikaya) ou séparent ma amo au lieu de makamo.",
      regional: "Dans la Huasteca l’imparfait de kochi est souvent tikochiyaya, et makamo se raccourcit souvent en maka (« pour que ne… pas »).",
    },
    chicunamictlan: {
      classical: "« Se reposer » est réfléchi (mosewia → nimosewis) ; sans mo‑, sewi veut dire s’éteindre (comme un feu) ou refroidir.",
      modern: "Certains auteurs modernes gardent ‑h pour le pluriel (tiawih), écrivent siawki avec w ou ajsi avec j (mitsajsik).",
      regional: "Ta est la forme courte de taja (au centre tejwa). La Huasteca dit aussi siajtok (« est fatigué »), ma wala (« qu’il vienne ») et tiyawij (« allons-y ! »).",
    },
  },
  de: {
    introduction: {
      classical: "Koloniale Schreibweisen nutzen c/qu, cu und tz. Historische Texte schreiben tocaitl für „Name“.",
      modern: "Manche modernen Schreibweisen nutzen ku statt kw oder behalten tz bei und schreiben tokaitl.",
      regional: "In der Huasteca endet „Name“ oft auf einen weichen Hauch (tokaj, notokaj). Piyali ist in Zentral-Nahuatl und modernen Kursen verbreitet.",
    },
    omitl: {
      classical: "Traditionelle Schreibweisen nutzen qu/cu für kw, c/qu für k und z/c für s.",
      modern: "Manche modernen Systeme schreiben ku statt kw und vereinfachen doppeltes ll/tt zu einfachem l/t.",
      regional: "Viele Sprecher sprechen in tlasojkamati und tlasojtla einen weichen Hauch (j).",
    },
    centli: {
      classical: "Traditionelle Schreibweisen nutzen qu/c und z und schreiben getrockneten Mais als centli.",
      classicalDone: "Traditionelle Schreibweisen nutzen centli, qu/c und z. Eigennamen wie Huitzilin und Weyitatah behalten in unserer Geschichte ihre gewohnte Schreibung.",
      modern: "Manche modernen Schreibweisen nutzen h für den Schluss-Hauch (kemah) oder schreiben sentli.",
      modernDone: "Als gewöhnliches Wort schreiben unsere Lektionen witsilin („Kolibri“) und weyitataj; andere moderne Texte nutzen h statt j oder sentli.",
      regional: "In der östlichen Huasteca heißt „ja“ oft kena und „nein / nicht“ ax oder axkana (West-Huasteca und Zentrum nutzen kema und amo).",
    },
    amatl: {
      classical: "Klassische Schreibung nutzt hu für w, cu für kw, tz für ts und z für ‑s am Ende.",
      modern: "Manche modernen Autoren kürzen ll zu l (kwali) oder schreiben den Hauch vor tl (tlasojtla / tlasohtla).",
      regional: "In vielen Huasteca-Gemeinden ist nimitsiknelia ein alltägliches „ich liebe dich“, neben nimitstlasotla.",
    },
    huitzilin: {
      classical: "Klassische selbstständige Pronomen enden auf ‑huatl, und „was“ heißt tlein.",
      modern: "Manche modernen Schreibweisen setzen h für den Hauch (naha, taha) oder behalten hu für w.",
      regional: "Im Huasteca-Alltag werden naja/taja zu na/ta. Zentral-Nahuatl nutzt nejwa/tejwa (ne/te) und fragt oft ¿Tlake…? statt ¿Tlen…?",
    },
    tepeme: {
      classical: "Nextamalli bewahrt das e aus nextli („Asche, Kalk“); das Spanische übernahm es als nixtamal.",
      modern: "Manche modernen Texte kürzen ll zu l (yowali, kwali) oder schreiben h statt j.",
      regional: "In der östlichen Huasteca heißt „nicht jetzt“ oft axkana ama (statt amo axkan) und „so“ kiampa (statt ijkon).",
    },
    iztepetl: {
      classical: "Beachte ikpatl („Faden“) vs. ichkatl („Baumwolle, Wolle“). Ihr Name bleibt Huitzilin, der Vogel heißt in den Lektionen witsilin.",
      modern: "Viele moderne Texte schreiben den Hauch mit h (kimatih, ohtli) oder itta mit nur einem t (xikita).",
      regional: "Eine andere Art für „ich habe für dich gemacht“ ist nikchij mopampa („deinetwegen“); im Zentrum sagt man yejwa statt yaja (kurz ya).",
    },
    itzehecayan: {
      classical: "Klassische Vergangenheitsformen tragen oft o‑ (oniyah); ceceya („kalt werden“) stammt von cetl („Kälte, Eis“).",
      modern: "Manche modernen Schreibweisen nutzen ku statt kw (ijkuak) und h am Wortende (niyah).",
      regional: "Im Huasteca-Nahuatl heißt „wenn“ oft keman (statt ijkwak), „ich ging“ niyajki und „ich bin hier“ nikan niitstok.",
    },
    paniecatacoyan: {
      classical: "Toka („folgen“, kurzes o) und toka („pflanzen“, langes ō) sehen ohne Längenzeichen gleich aus, werden aber oft durch die Vokallänge unterschieden.",
      modern: "Manche modernen Texte schreiben chili mit einem l oder setzen ‑h statt ‑j für den Verbplural.",
      regional: "Im Alltag wird oft spanisch ya statt nativem ye benutzt; im Zentrum sagt man iwan („und“) und wits („kommt“), in der Huasteca intokaj.",
    },
    timiminaloyan: {
      classical: "A‑miki („an Wasser sterben“, durstig sein) folgt genau demselben Muster wie apis‑miki („verhungern“) aus Weyitatahs Lektion.",
      modern: "Zentrale Varianten behalten in ajsi (nikajsis, „erreichen“) den Hauch, während die Huasteca asi (nikasis) spricht.",
      regional: "Für Blumen hört man auch motlapowa („öffnet sich“); für „finden“ nutzen viele Gemeinden panti oder nextia neben asi.",
    },
    teocoyocualoyan: {
      classical: "Im Namen Teyollocualoyan steckt yollo(tl), „Herz“—dieselbe Wurzel wie in nimoyolkokoa und mitsyolewa.",
      modern: "Manche modernen Entwürfe mischen ku statt kw und ‑h statt ‑j.",
      regional: "Viele Gemeinden nennen eine Schule tlamachtilkalli („Haus des Lehrens“) und sagen monana neben dem achtungsvollen monantsin.",
    },
    apochcalolca: {
      classical: "Klassische Schreibung setzt nach i nur ‑ia (ticochia), obwohl der y‑Laut mitgesprochen wird (tikochiya).",
      modern: "Manche modernen Texte schreiben ku vor i (nikuikaya) oder trennen ma amo statt makamo.",
      regional: "In der Huasteca lautet das Imperfekt von kochi oft tikochiyaya, und makamo verkürzt sich oft zu maka („damit nicht“).",
    },
    chicunamictlan: {
      classical: "„Ausruhen“ ist reflexiv (mosewia → nimosewis); ohne mo‑ bedeutet sewi, dass ein Feuer erlischt oder abkühlt.",
      modern: "Manche modernen Autoren behalten ‑h im Plural (tiawih), schreiben siawki mit w oder ajsi mit j (mitsajsik).",
      regional: "Ta ist die Kurzform von taja (Zentrum tejwa). In der Huasteca sagt man auch siajtok („ist müde“), ma wala („lass ihn kommen“) und tiyawij („los geht’s!“).",
    },
  },
  ja: {
    introduction: {
      classical: "植民地期の伝統綴りは c/qu、cu、tz を使い、「名前」は tocaitl と書かれます。",
      modern: "現代綴りでも kw を ku と書いたり tz を残したり、tokaitl と書くことがあります。",
      regional: "ワステカ地域では「名前」の語尾に軽い息が付き tokaj / notokaj となります。Piyali は中央部や現代の講座で広く使われます。",
    },
    omitl: {
      classical: "伝統綴りでは kw に qu/cu、k に c/qu、s に z/c を使います。",
      modern: "現代綴りでも kw を ku と書いたり、ll/tt を l/t に簡略化することがあります。",
      regional: "多くの話者は tlasojkamati や tlasojtla の中に軽い息（j）を発音します。",
    },
    centli: {
      classical: "伝統綴りでは qu/c と z を使い、乾燥トウモロコシを centli と書きます。",
      classicalDone: "伝統綴りでは centli、qu/c、z を使います。Huitzilin や Weyitatah のような人名は物語でも伝統綴りのままにします。",
      modern: "現代綴りでも語尾の息を h で書く（kemah）ことや、sentli と書くことがあります。",
      modernDone: "普通名詞としては witsilin（ハチドリ）や weyitataj と標準綴りで書きます。h や sentli を使う現代表記もあります。",
      regional: "東部ワステカでは「はい」が kena、「いいえ・〜ない」が ax / axkana となることが多く、西部ワステカや中央部では kema / amo を使います。",
    },
    amatl: {
      classical: "古典綴りでは w に hu、kw に cu、ts に tz、語尾の ‑s に z を使います。",
      modern: "現代綴りでも ll を l に略す（kwali）ことや、tl の前の息を書く（tlasojtla / tlasohtla）ことがあります。",
      regional: "ワステカ地域の多くのコミュニティでは、nimitstlasotla と並んで nimitsiknelia も「愛している」の日常表現として使われます。",
    },
    huitzilin: {
      classical: "古典ナワトル語の独立代名詞は ‑huatl で終わり、「何」は tlein です。",
      modern: "現代綴りでも息を h で書く（naha, taha）ことや、w に hu を残すことがあります。",
      regional: "ワステカの日常会話では naja/taja が na/ta に縮みます。中央部では nejwa/tejwa（ne/te）を使い、¿Tlen…? の代わりに ¿Tlake…? とも尋ねます。",
    },
    tepeme: {
      classical: "nextamalli は nextli（灰・石灰）の e を保っています。スペイン語には nixtamal として入りました。",
      modern: "現代表記でも ll を l に略す（yowali, kwali）ことや、j の代わりに h を使うことがあります。",
      regional: "東部ワステカでは「今ではない」を axkana ama、「そのように」を kiampa と言うことがよくあります。",
    },
    iztepetl: {
      classical: "ikpatl（糸）と ichkatl（綿・羊毛）の違いに注意。名前は Huitzilin のままにし、鳥の語はレッスンで witsilin と書きます。",
      modern: "息を h で書く（kimatih, ohtli）ことや、itta を t 一つで書く（xikita）現代テキストも多くあります。",
      regional: "「あなたのために作った」は nikchij mopampa とも言い、中央部では yaja の代わりに yejwa（短縮形 ya）を使います。",
    },
    itzehecayan: {
      classical: "古典の過去動詞は接頭辞 o‑（oniyah）が付くことが多く、ceceya（冷える）は cetl（冷気・氷）に由来します。",
      modern: "kw を ku（ijkuak）、語尾の息を h（niyah）と書く現代表記もあります。",
      regional: "ワステカでは「〜のとき」を keman、「行った」を niyajki、「ここにいる」を nikan niitstok と言うことがよくあります。",
    },
    paniecatacoyan: {
      classical: "toka（ついて行く・短い o）と toka（植える・長い ō）は長音記号がないと同じ綴りですが、母音の長さで区別する話者が多くいます。",
      modern: "chilli を chili と略したり、複数動詞語尾に ‑j ではなく ‑h を使う現代表記もあります。",
      regional: "日常会話では本来の ye の代わりにスペイン語由来の ya がよく使われます。中央部では iwan（と）や wits（来る）、ワステカでは intokaj も使われます。",
    },
    timiminaloyan: {
      classical: "a‑miki（水で死ぬ＝のどが渇く）は、Weyitatah の課の apis‑miki（飢え死ぬ＝お腹がすく）と同じ作りです。",
      modern: "中央部や山地では ajsi（nikajsis、届く）に息を保ちますが、ワステカでは asi（nikasis）と発音します。",
      regional: "花が開く意味で motlapowa も聞かれます。「見つける」には asi のほか panti や nextia を使う地域もあります。",
    },
    teocoyocualoyan: {
      classical: "層の名 Teyollocualoyan には「心」を表す yollo(tl) が入っています。nimoyolkokoa や mitsyolewa と同じ語根です。",
      modern: "kw を ku、語尾の息を ‑h と書く混在表記が見られることがあります。",
      regional: "学校を tlamachtilkalli（教えの家）と呼んだり、敬意のある monantsin と並んで monana と言う地域も多くあります。",
    },
    apochcalolca: {
      classical: "古典綴りでは i の後の ‑iya を ‑ia（ticochia）と書きますが、発音では y のわたり音（tikochiya）が入ります。",
      modern: "i の前に ku を書く（nikuikaya）ことや、融合形 makamo の代わりに ma amo と分けて書くこともあります。",
      regional: "ワステカでは kochi の未完了形が tikochiyaya となることが多く、makamo は maka に縮むことがあります。",
    },
    chicunamictlan: {
      classical: "「休む」は再帰動詞（mosewia → nimosewis）です。mo‑ がないと sewi は火が消える・冷める意味になります。",
      modern: "複数の ‑h（tiawih）、w を残す siawki、j 付きの ajsi（mitsajsik）を書く現代表記もあります。",
      regional: "ta は taja の短縮形（中央部は tejwa）です。ワステカでは siajtok（疲れている）、ma wala（来させて）、tiyawij（行こう！）もよく使われます。",
    },
  },
  hi: {
    introduction: {
      classical: "पारंपरिक औपनिवेशिक वर्तनी में c/qu, cu और tz आते हैं; पुराने ग्रंथों में «नाम» के लिए tocaitl लिखा जाता है।",
      modern: "कुछ आधुनिक लेखक kw को ku लिखते हैं या tz बनाए रखते हैं, और tokaitl लिखते हैं।",
      regional: "हुआस्तेका समुदायों में «नाम» के अंत में हल्की साँस (tokaj, notokaj) आती है। Piyali मध्य नाहुआत्ल और आधुनिक कक्षाओं में प्रचलित है।",
    },
    omitl: {
      classical: "पारंपरिक वर्तनी में kw के लिए qu/cu, k के लिए c/qu और s के लिए z/c लिखा जाता है।",
      modern: "कुछ आधुनिक वर्तनियाँ kw की जगह ku और दोहरे ll/tt की जगह एक l/t लिखती हैं।",
      regional: "कई वक्ता tlasojkamati और tlasojtla के भीतर हल्की साँस (j) बोलते हैं।",
    },
    centli: {
      classical: "पारंपरिक वर्तनी में qu/c और z आते हैं, और सूखे मक्के को centli लिखा जाता है।",
      classicalDone: "पारंपरिक वर्तनी में centli, qu/c और z आते हैं। कहानी में Huitzilin और Weyitatah जैसे नाम अपनी पारंपरिक वर्तनी में रखे गए हैं।",
      modern: "कुछ आधुनिक वर्तनियाँ अंत की साँस को h (kemah) से लिखती हैं या sentli लिखती हैं।",
      modernDone: "सामान्य शब्द के रूप में हमारे पाठ witsilin («हमिंगबर्ड») और weyitataj लिखते हैं; अन्य आधुनिक पाठों में h या sentli भी मिलता है।",
      regional: "पूर्वी हुआस्तेका में «हाँ» के लिए अक्सर kena और «नहीं» के लिए ax या axkana बोला जाता है (पश्चिमी हुआस्तेका और मध्य क्षेत्र में kema और amo)।",
    },
    amatl: {
      classical: "शास्त्रीय वर्तनी में w के लिए hu, kw के लिए cu, ts के लिए tz और अंतिम ‑s के लिए z लिखा जाता है।",
      modern: "कुछ आधुनिक लेखक ll को l (kwali) लिखते हैं या tl से पहले हल्की साँस (tlasojtla / tlasohtla) दिखाते हैं।",
      regional: "हुआस्तेका के कई समुदायों में nimitstlasotla के साथ-साथ nimitsiknelia भी «मैं तुमसे प्यार करता/करती हूँ» का रोज़मर्रा का रूप है।",
    },
    huitzilin: {
      classical: "शास्त्रीय स्वतंत्र सर्वनाम ‑huatl पर खत्म होते हैं, और «क्या» के लिए tlein आता है।",
      modern: "कुछ आधुनिक प्रणालियाँ हल्की साँस को h (naha, taha) से लिखती हैं या w के लिए hu रखती हैं।",
      regional: "रोज़मर्रा की हुआस्तेका बोली में naja/taja छोटे होकर na/ta बन जाते हैं। मध्य नाहुआत्ल में nejwa/tejwa (ne/te) और अक्सर ¿Tlen…? की जगह ¿Tlake…? बोला जाता है।",
    },
    tepeme: {
      classical: "nextamalli में nextli («राख, चूना») का e बना हुआ है; स्पेनिश में यही nixtamal बना।",
      modern: "कुछ आधुनिक लेखक दोहरे ll को l (yowali, kwali) लिखते हैं या j की जगह h रखते हैं।",
      regional: "पूर्वी हुआस्तेका में «अभी नहीं» के लिए अक्सर axkana ama और «इस तरह» के लिए kiampa बोला जाता है।",
    },
    iztepetl: {
      classical: "ikpatl («धागा») और ichkatl («कपास, ऊन») का अंतर देखें। उनका नाम Huitzilin ही रहता है, पर पाठों में पक्षी के लिए witsilin लिखा जाता है।",
      modern: "कई आधुनिक पाठों में साँस के लिए h (kimatih, ohtli) या itta में एक t (xikita) लिखा जाता है।",
      regional: "«तुम्हारे लिए बनाया» को nikchij mopampa भी कह सकते हैं; मध्य नाहुआत्ल में yaja (छोटा रूप ya) की जगह yejwa आता है।",
    },
    itzehecayan: {
      classical: "शास्त्रीय भूतकाल क्रियाओं में अक्सर o‑ उपसर्ग (oniyah) लगता है; ceceya («ठंडा होना») cetl («ठंड, बर्फ़») से बना है।",
      modern: "कुछ आधुनिक वर्तनियाँ kw की जगह ku (ijkuak) और अंत की साँस के लिए h (niyah) लिखती हैं।",
      regional: "हुआस्तेका नाहुआत्ल में «जब» के लिए अक्सर keman, «मैं गया/गई» के लिए niyajki और «मैं यहाँ हूँ» के लिए nikan niitstok आता है।",
    },
    paniecatacoyan: {
      classical: "toka («पीछे चलना», छोटा o) और toka («बोना», लंबा ō) बिना मात्रा-चिह्न के एक जैसे दिखते हैं, पर कई वक्ता इन्हें स्वर की लंबाई से अलग करते हैं।",
      modern: "कुछ आधुनिक पाठ chilli को chili लिखते हैं या बहुवचन क्रिया के अंत में ‑j की जगह ‑h लिखते हैं।",
      regional: "रोज़मर्रा की बोली में मूल ye की जगह स्पेनिश ya भी आ जाता है; मध्य में iwan («और») व wits («आता है»), और हुआस्तेका में intokaj चलता है।",
    },
    timiminaloyan: {
      classical: "a‑miki («पानी से मरना», प्यासा होना) बिल्कुल Weyitatah के पाठ के apis‑miki («भूख से मरना») जैसा रूप है।",
      modern: "मध्य और पहाड़ी बोलियों में ajsi (nikajsis, «पहुँचना») में साँस रहती है, जबकि हुआस्तेका में asi (nikasis) बोला जाता है।",
      regional: "फूल खिलने के लिए motlapowa («खुलना») भी सुनाई देता है; «ढूँढना/पाना» के लिए कई समुदाय asi के साथ panti या nextia भी बोलते हैं।",
    },
    teocoyocualoyan: {
      classical: "Teyollocualoyan के नाम में yollo(tl) यानी «दिल» छिपा है—वही जड़ जो nimoyolkokoa और mitsyolewa में है।",
      modern: "मिली-जुली आधुनिक वर्तनियों में कभी-कभी kw की जगह ku और अंतिम ‑j की जगह ‑h दिखता है।",
      regional: "कई समुदाय स्कूल को tlamachtilkalli («शिक्षा का घर») कहते हैं और सम्मानसूचक monantsin के साथ monana भी बोलते हैं।",
    },
    apochcalolca: {
      classical: "शास्त्रीय वर्तनी में i के बाद ‑iya को ‑ia (ticochia) लिखा जाता है, जबकि उच्चारण में y (tikochiya) सुनाई देता है।",
      modern: "कुछ आधुनिक पाठ i से पहले ku (nikuikaya) लिखते हैं या जुड़े हुए makamo की जगह ma amo अलग लिखते हैं।",
      regional: "हुआस्तेका में kochi का अपूर्ण भूतकाल अक्सर tikochiyaya होता है, और makamo छोटा होकर maka («ताकि न») बन जाता है।",
    },
    chicunamictlan: {
      classical: "«आराम करना» निजवाचक है (mosewia → nimosewis); बिना mo‑ के sewi का मतलब आग बुझना या ठंडा पड़ना होता है।",
      modern: "कुछ आधुनिक लेखक बहुवचन में ‑h (tiawih), w के साथ siawki या j के साथ ajsi (mitsajsik) लिखते हैं।",
      regional: "ta, taja का छोटा रूप है (मध्य में tejwa)। हुआस्तेका में siajtok («थका है»), ma wala («उसे आने दो») और tiyawij («चलो चलें!») भी बोला जाता है।",
    },
  },
  ar: {
    introduction: {
      classical: "الكتابة التقليدية بتستخدم ‎c/qu‎ و‎cu‎ و‎tz‎، والنصوص القديمة بتكتب ‎tocaitl‎ بمعنى «اسم».",
      modern: "بعض الكتّاب الحديثين بيكتبوا ‎kw‎ كـ ‎ku‎ أو يخلّوا ‎tz‎، وبيكتبوا ‎tokaitl‎.",
      regional: "في مجتمعات الهواستيكا «اسم» غالباً بينتهي بنفس خفيف ‎(tokaj, notokaj)‎، و‎Piyali‎ مشهورة في الوسط والدروس الحديثة.",
    },
    omitl: {
      classical: "الكتابة التقليدية بتستخدم ‎qu/cu‎ بدل ‎kw‎، و‎c/qu‎ بدل ‎k‎، و‎z/c‎ بدل ‎s‎.",
      modern: "بعض الأنظمة الحديثة بتكتب ‎ku‎ بدل ‎kw‎ وبتخفّف ‎ll/tt‎ لحرف واحد ‎l/t‎.",
      regional: "متحدثين كتير بينطقوا نفس خفيف ‎(j)‎ جوه ‎tlasojkamati‎ و‎tlasojtla‎.",
    },
    centli: {
      classical: "الكتابة التقليدية بتستخدم ‎qu/c‎ و‎z‎، وبتكتب الذرة الناشفة ‎centli‎.",
      classicalDone: "الكتابة التقليدية بتكتب ‎centli‎ و‎qu/c‎ و‎z‎. أما أسماء العلم زي ‎Huitzilin‎ و‎Weyitatah‎ فبتفضل بكتابتها التقليدية في القصة.",
      modern: "بعض الكتابات الحديثة بتكتب النفس الأخير بحرف ‎h‎ ‎(kemah)‎ أو بتكتب ‎sentli‎.",
      modernDone: "ككلمة عادية، دروسنا بتكتب ‎witsilin‎ («طائر الطنّان») و‎weyitataj‎؛ وفي كتابات حديثة تانية بتستخدم ‎h‎ أو ‎sentli‎.",
      regional: "في شرق الهواستيكا «أيوه» غالباً ‎kena‎ و«لأ» ‎ax‎ أو ‎axkana‎ (أما غرب الهواستيكا والوسط فبيستخدموا ‎kema‎ و‎amo‎).",
    },
    amatl: {
      classical: "الكتابة الكلاسيكية بتستخدم ‎hu‎ لـ ‎w‎، و‎cu‎ لـ ‎kw‎، و‎tz‎ لـ ‎ts‎، و‎z‎ لـ ‎‑s‎ في الآخر.",
      modern: "بعض الكتّاب الحديثين بيكتبوا ‎l‎ واحدة ‎(kwali)‎ أو يظهروا النفس الخفيف قبل ‎tl‎ ‎(tlasojtla / tlasohtla)‎.",
      regional: "في مجتمعات كتيرة من الهواستيكا، ‎nimitsiknelia‎ طريقة يومية شائعة لـ «بحبك» جنب ‎nimitstlasotla‎.",
    },
    huitzilin: {
      classical: "في الكلاسيكي الضمائر المستقلة بتنتهي بـ ‎‑huatl‎، و«إيه» بتتكتب ‎tlein‎.",
      modern: "بعض الأنظمة الحديثة بتكتب النفس الخفيف بـ ‎h‎ ‎(naha, taha)‎ أو تخلّي ‎hu‎ بدل ‎w‎.",
      regional: "في الكلام اليومي في الهواستيكا ‎naja/taja‎ بتقصر لـ ‎na/ta‎. أما الوسط فبيقول ‎nejwa/tejwa‎ ‎(ne/te)‎ وغالباً يسأل ‎¿Tlake…?‎ بدل ‎¿Tlen…?‎.",
    },
    tepeme: {
      classical: "كلمة ‎nextamalli‎ محافظة على الـ ‎e‎ من ‎nextli‎ («رماد، جير»)، ومنها جت ‎nixtamal‎ في الإسباني.",
      modern: "بعض الكتّاب الحديثين بيختصروا ‎ll‎ لـ ‎l‎ ‎(yowali, kwali)‎ أو يكتبوا ‎h‎ مكان ‎j‎.",
      regional: "في شرق الهواستيكا «مش دلوقتي» غالباً ‎axkana ama‎ (بدل ‎amo axkan‎) و«كده» ‎kiampa‎ (بدل ‎ijkon‎).",
    },
    iztepetl: {
      classical: "خلي بالك من الفرق بين ‎ikpatl‎ («خيط») و‎ichkatl‎ («قطن، صوف»). اسمها يفضل ‎Huitzilin‎، لكن الطائر في الدروس يتكتب ‎witsilin‎.",
      modern: "نصوص حديثة كتيرة بتكتب النفس بـ ‎h‎ ‎(kimatih, ohtli)‎ أو تكتب ‎itta‎ بحرف ‎t‎ واحد ‎(xikita)‎.",
      regional: "طريقة تانية لـ «عملتلك» هي ‎nikchij mopampa‎ («عشانك»)، وفي الوسط بيستخدموا ‎yejwa‎ مكان ‎yaja‎ (المختصرة ‎ya‎).",
    },
    itzehecayan: {
      classical: "أفعال الماضي الكلاسيكية غالباً بتبدأ بـ ‎o‑‎ ‎(oniyah)‎، و‎ceceya‎ («يبرد») جاية من ‎cetl‎ («برد، تلج»).",
      modern: "بعض الكتابات الحديثة بتكتب ‎ku‎ بدل ‎kw‎ ‎(ijkuak)‎ و‎h‎ للنفس الأخير ‎(niyah)‎.",
      regional: "في الهواستيكا «لما» غالباً ‎keman‎ (بدل ‎ijkwak‎)، و«رحت» ‎niyajki‎، و«أنا هنا» ‎nikan niitstok‎.",
    },
    paniecatacoyan: {
      classical: "كلمة ‎toka‎ («اتبع» بـ ‎o‎ قصيرة) و‎toka‎ («ازرع» بـ ‎ō‎ طويلة) بيتكتبوا زي بعض من غير علامة مدّ، لكن متحدثين كتير بيفرّقوا بينهم في النطق.",
      modern: "بعض النصوص الحديثة بتخفف ‎chilli‎ لـ ‎chili‎ أو تكتب جمع الفعل بـ ‎‑h‎ بدل ‎‑j‎.",
      regional: "في الكلام اليومي ناس كتير بتستعير ‎ya‎ الإسبانية مكان ‎ye‎ الأصلية؛ وفي الوسط بيقولوا ‎iwan‎ («و») و‎wits‎ («جاي»)، وفي الهواستيكا ‎intokaj‎.",
    },
    timiminaloyan: {
      classical: "فعل ‎a‑miki‎ («يموت من الميّة»، يعطش) ماشي على نفس نمط ‎apis‑miki‎ («يموت من الجوع») من درس ‎Weyitatah‎.",
      modern: "لهجات الوسط والجبل بتحتفظ بالنفس في ‎ajsi‎ ‎(nikajsis)‎، أما الهواستيكا فبتنطقها ‎asi‎ ‎(nikasis)‎.",
      regional: "ممكن تسمع كمان ‎motlapowa‎ («يتفتّح») للورد، ومجتمعات كتيرة بتستخدم ‎panti‎ أو ‎nextia‎ بمعنى «يلاقي» جنب ‎asi‎.",
    },
    teocoyocualoyan: {
      classical: "اسم العالم ‎Teyollocualoyan‎ جواه ‎yollo(tl)‎ يعني «قلب»—نفس الجذر اللي في ‎nimoyolkokoa‎ و‎mitsyolewa‎.",
      modern: "بعض المسودات الحديثة بتخلط بين ‎ku‎ بدل ‎kw‎ و‎‑h‎ بدل النفس الأخير ‎‑j‎.",
      regional: "مجتمعات كتيرة بتسمّي المدرسة ‎tlamachtilkalli‎ («بيت التعليم»)، وبتقول ‎monana‎ جنب صيغة الاحترام ‎monantsin‎.",
    },
    apochcalolca: {
      classical: "الكتابة الكلاسيكية بتكتب ‎‑iya‎ بعد ‎i‎ كـ ‎‑ia‎ ‎(ticochia)‎، رغم إن صوت الـ ‎y‎ بيتنطق ‎(tikochiya)‎.",
      modern: "بعض النصوص الحديثة بتكتب ‎ku‎ قبل ‎i‎ ‎(nikuikaya)‎ أو تفصل ‎ma amo‎ بدل المدمجة ‎makamo‎.",
      regional: "في الهواستيكا الماضي المستمر من ‎kochi‎ غالباً ‎tikochiyaya‎، و‎makamo‎ بتقصر كتير لـ ‎maka‎ («عشان ما…»).",
    },
    chicunamictlan: {
      classical: "فعل «يرتاح» انعكاسي ‎(mosewia → nimosewis)‎؛ من غير ‎mo‑‎، ‎sewi‎ معناها النار تطفي أو الحاجة تبرد.",
      modern: "بعض الكتّاب الحديثين بيخلّوا ‎‑h‎ للجمع ‎(tiawih)‎، أو يكتبوا ‎siawki‎ بالـ ‎w‎، أو ‎ajsi‎ بالـ ‎j‎ ‎(mitsajsik)‎.",
      regional: "كلمة ‎ta‎ اختصار لـ ‎taja‎ (وفي الوسط ‎tejwa‎). وفي الهواستيكا بيقولوا كمان ‎siajtok‎ («تعبان») و‎ma wala‎ («خليه ييجي») و‎tiyawij‎ («يلا بينا!»).",
    },
  },
  zh: {
    introduction: {
      classical: "殖民时期的传统拼写使用 c/qu、cu 和 tz；古籍里“名字”写作 tocaitl。",
      modern: "有些现代写法会把 kw 写成 ku，或保留 tz，也常写作 tokaitl。",
      regional: "在瓦斯特卡地区，“名字”末尾常带轻气音（tokaj、notokaj）；Piyali 在中部和现代课程中很常见。",
    },
    omitl: {
      classical: "传统拼写用 qu/cu 表示 kw，用 c/qu 表示 k，用 z/c 表示 s。",
      modern: "有些现代拼写会用 ku 代替 kw，把双写 ll/tt 简化为单写 l/t。",
      regional: "许多母语者会在 tlasojkamati 和 tlasojtla 中间读出轻气音 j。",
    },
    centli: {
      classical: "传统拼写用 qu/c 和 z，并把干玉米写作 centli。",
      classicalDone: "传统拼写用 centli、qu/c 和 z。像 Huitzilin 和 Weyitatah 这样的人名在故事里保留传统拼写。",
      modern: "有些现代拼写用 h 表示词尾气音（kemah），或写作 sentli。",
      modernDone: "作为普通名词，课程里统一写 witsilin（“蜂鸟”）和 weyitataj；其他现代文本有时用 h 或 sentli。",
      regional: "在东瓦斯特卡地区，“是”常说 kena，“不”常说 ax 或 axkana（西瓦斯特卡和中部常用 kema 和 amo）。",
    },
    amatl: {
      classical: "古典拼写用 hu 表示 w，cu 表示 kw，tz 表示 ts，词尾 ‑s 写作 z。",
      modern: "有些现代作者会把 ll 简写为 l（kwali），或标出 tl 前的气音（tlasojtla / tlasohtla）。",
      regional: "在许多瓦斯特卡社区，除了 nimitstlasotla，日常也常说 nimitsiknelia 来表达“我爱你”。",
    },
    huitzilin: {
      classical: "古典独立代词以 ‑huatl 结尾，“什么”写作 tlein。",
      modern: "有些现代体系用 h 写轻气音（naha、taha），或保留 hu 表示 w。",
      regional: "瓦斯特卡日常口语把 naja/taja 缩成 na/ta；中部常用 nejwa/tejwa（ne/te），也常问 ¿Tlake…? 而不是 ¿Tlen…?",
    },
    tepeme: {
      classical: "nextamalli 保留了 nextli（“灰、石灰”）里的 e；西班牙语借去后变成 nixtamal。",
      modern: "有些现代拼写把 ll 简写成 l（yowali、kwali），或在课程用 j 的地方写 h。",
      regional: "东瓦斯特卡地区常把“现在不行”说成 axkana ama，“这样”说成 kiampa。",
    },
    iztepetl: {
      classical: "注意 ikpatl（“线”）和 ichkatl（“棉花、羊毛”）的区别。她的名字保留 Huitzilin，但课文中表示蜂鸟的词写作 witsilin。",
      modern: "许多现代文本用 h 表示气音（kimatih、ohtli），或把 itta 写成单 t（xikita）。",
      regional: "“为你做”也可说 nikchij mopampa（“为了你”）；中部用 yejwa 代替这里的 yaja（简写 ya）。",
    },
    itzehecayan: {
      classical: "古典过去式动词常带前缀 o‑（oniyah）；ceceya（“变凉”）来自 cetl（“冷、冰”）。",
      modern: "有些现代拼写用 ku 代替 kw（ijkuak），词尾气音写作 h（niyah）。",
      regional: "瓦斯特卡地区常把“当……时”说成 keman，“我去了”说成 niyajki，“我在这里”说成 nikan niitstok。",
    },
    paniecatacoyan: {
      classical: "toka（“跟随”，短 o）和 toka（“种植”，长 ō）在不标长音时拼写相同，但许多母语者靠元音长短区分。",
      modern: "有些现代文本把 chilli 简写为 chili，或把动词复数词尾写成 ‑h 而不是 ‑j。",
      regional: "日常口语常借用西班牙语的 ya 代替本族词 ye；中部常用 iwan（“和”）与 wits（“来”），瓦斯特卡也常说 intokaj。",
    },
    timiminaloyan: {
      classical: "a‑miki（“渴死”，口渴）和 Weyitatah 那一课的 apis‑miki（“饿死”）构词方式完全一样。",
      modern: "中部与山区方言在 ajsi（nikajsis，“到达”）里保留气音，而瓦斯特卡读作 asi（nikasis）。",
      regional: "形容花开也会听到 motlapowa（“打开”）；表示“找到”时，许多社区除了 asi 还用 panti 或 nextia。",
    },
    teocoyocualoyan: {
      classical: "这一层的名字 Teyollocualoyan 里藏着 yollo(tl)“心”——和 nimoyolkokoa、mitsyolewa 同源。",
      modern: "混用现代拼写有时会把 kw 写成 ku，把词尾气音 ‑j 写成 ‑h。",
      regional: "许多社区把学校叫 tlamachtilkalli（“教学之屋”），在敬称 monantsin 之外也常说 monana。",
    },
    apochcalolca: {
      classical: "古典拼写在 i 后面把 ‑iya 写作 ‑ia（ticochia），但口语里会发出 y 的滑音（tikochiya）。",
      modern: "有些现代文本在 i 前写 ku（nikuikaya），或把合写的 makamo 分写成 ma amo。",
      regional: "瓦斯特卡方言中 kochi 的未完成过去式常为 tikochiyaya，makamo 也常缩成 maka（“免得”）。",
    },
    chicunamictlan: {
      classical: "“休息”是反身动词（mosewia → nimosewis）；没有 mo‑ 时，sewi 表示火熄灭或变凉。",
      modern: "有些现代作者复数仍写 ‑h（tiawih），带 w 写作 siawki，或把 ajsi 带 j 写作 mitsajsik。",
      regional: "ta 是 taja 的简写（中部用 tejwa）。瓦斯特卡也常说 siajtok（“累了”）、ma wala（“让他来”）和 tiyawij（“走吧！”）。",
    },
  },
};

export function getVillageSpellingsCopy(language) {
  return spellingsCopy[language] || spellingsCopy.en;
}
