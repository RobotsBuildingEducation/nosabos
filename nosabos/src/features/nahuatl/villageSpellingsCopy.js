// Localized Classical Nahuatl bridge footnotes and variant notes for each
// lesson's final reference slide (villageSpellings.js), synced to the
// Chicontepec Eastern Huasteca forms taught across all 14 lessons.
// Arabic uses Egyptian Colloquial Arabic and wraps Latin tokens in LRMs.
const spellingsCopy = {
  en: {
    introduction: {
      classical: "Classical Nahuatl doesn’t use Piyalli—traditional greetings in Classical and Central Nahuatl are phrases like Ximopanolti (“please pass by”) or Cualli tonalli (“good day”). Classical writes tocaitl (“name”) and notoca without final ‑j, using c/qu, cu, and tz.",
      modern: "Many modern writers spell piyali with a single l, drop final ‑j (notoka), or write kw as ku.",
      regional: "Central Nahuatl drops the final ‑j on notoka and greets with Ximopanolti or ¿Ken tikaj? (“How are you?”).",
    },
    omitl: {
      classical: "Tlaskamati is the contracted Huasteca form of Classical tlazohcamati (“thank you,” with a soft breath h/j). Colonial spelling uses c/qu for k, cu for kw, and c/z for s, while the prefix order (ni‑k‑ / ni‑tla‑) works identically across Classical and Central Nahuatl.",
      modern: "Some modern orthographies write ku for kw, simplify double ll/tt to l/t, or keep the full form tlasojkamati.",
      regional: "Outside the Huasteca, “thank you” usually keeps its middle syllable (tlasojkamati / tlasokamati).",
    },
    centli: {
      classical: "Three key Huasteca → Classical bridges: Huasteca sintli (“corn”) is Classical & Central centli (sentli), kena (“yes”) is quema (kema), and “my grandfather” is nocoltzin (Weyitatah is a modern Huasteca compound). Huitzilin keeps its traditional spelling as a name.",
      modern: "As common words, modern spelling writes witsilin (“hummingbird”) and weyitataj; some texts write h instead of j.",
      regional: "In Chicontepec you’ll also hear ax / axkana alongside amo (“no / not”). Central Nahuatl uses kema, sentli, and nokoltsin.",
    },
    amatl: {
      classical: "Huitzilin writes in a solemn, traditional register: intla (“if”) is the Classical form (everyday Huasteca shortens it to tla), and Classical marks a soft breath in tlazohtla (tlasojtla). Colonial spelling uses hu, cu, tz, and final z.",
      modern: "Some modern writers simplify double ll to l (kwali) or mark the soft breath before tl (tlasojtla / tlasohtla).",
      regional: "In everyday Eastern Huasteca, intla shortens to tla, and many speakers say nimitsiknelia (“I love you”) alongside nimitstlasotla.",
    },
    huitzilin: {
      classical: "Huasteca na / ta (full naja / taja) correspond to Classical nehuatl / tehuatl (Central nejwa / tejwa), kena to Classical quema, and tlen (“what”) to Classical tlein. Knowing na/naja ↔ nehuatl unlocks pronouns across every Nahuatl variety.",
      modern: "Some modern systems keep hu for w (tikchihua) or write the breath sound with h (notlahtol) instead of j.",
      regional: "Full Eastern Huasteca pronouns are naja / taja (shortened here to everyday na / ta). Central Nahuatl uses nejwa / tejwa (nej / tej) and ¿Tlake…?",
    },
    tepeme: {
      classical: "Three key Huasteca → Classical bridges: (1) Huasteca doubles the imperfect to ‑yaya (nikchiwayaya), whereas Classical & Central use single ‑ya (nicchihuaya); (2) wan (“and”) is Classical & Central ihuan (iwan); and (3) sintli is centli (sentli). Nextamalli keeps e from nextli (“lime ash”).",
      modern: "Some modern writers simplify double ll to l (yowali, kwali) or write h where our lessons use j.",
      regional: "In Chicontepec you’ll also hear axkana ama (“not now”) and kiampa (“thus”). Central Nahuatl uses sentli, iwan, tejwa, and single ‑ya.",
    },
    iztepetl: {
      classical: "Three key Classical & Central bridges: (1) past verbs take an o‑ prefix (oquinmachtihqueh, onimitzchihuilih); (2) ki‑i‑ contracts (oquihtohqueh vs. Huasteca kiijtojkej); and (3) strict Classical grammar leaves hands (noma, without final ‑j) and flowers (noxochi) singular without ‑wan or ‑kin‑.",
      modern: "Many modern texts write the breath sound with h (kimatih, ohtli) or spell itta with one t (xikita).",
      regional: "Ya is the everyday short form of Huasteca yaja; speakers also say nikchij mopampa (“made for you”). Central Nahuatl uses yejwa and preterite o‑ (okijtojkej).",
    },
    itzehecayan: {
      classical: "Huasteca niyajki (“I went”) corresponds to Classical & Central oniyah (oniyaj), nikan niitstok (“I’m here,” from itstok) to Classical & Central nican nicah (nikan nikaj), and nikmatiyaya to Classical nicmatia (‑ya). Ceceya (“get cold”) comes from cetl (“ice”).",
      modern: "Some modern spellings use ku for kw (ijkuak), tz for ts (niitztok), or omit the w glide in kokoa.",
      regional: "Many Huasteca speakers use keman alongside ijkwak for “when.” Central Nahuatl uses oniyaj and nikan nikaj.",
    },
    paniecatacoyan: {
      classical: "In Classical & Central Nahuatl, ye walaw is ye huallauh (wallaw), wan is ihuan, sintli is centli, and Huasteca inintokaj (“their names”) is intoca. Toka (“follow,” short o) and toka (“plant,” long ō) look alike without length marks; strict Classical treats crops as inanimate (xictoca), while xikintoka treats the milpa as living companions.",
      modern: "Some modern texts simplify double ll (chili) or write plural verb endings with ‑h instead of ‑j (mochiwah).",
      regional: "Everyday Huasteca also uses wala or wits (“comes”). Central Nahuatl uses sentli, iwan, intoka, and tejwa iwan nejwa.",
    },
    timiminaloyan: {
      classical: "Huasteca asi (“reach, arrive” → nikasis) drops the soft breath that Classical & Central keep in ahsi (nicahciz / nikajsis). Cempohualxochitl literally means “twenty-flower,” and a‑miki (“water‑die,” be thirsty) mirrors apis‑miki from Weyitatah’s lesson.",
      modern: "Some modern texts drop w in sempoalxochitl or write the breath sound with h (ohtli, nikahsis).",
      regional: "Central Nahuatl says nikajsis and iwan. Across regions you’ll also hear motlapowa (“opens”) for flowers and panti / nextia for “find.”",
    },
    teocoyocualoyan: {
      classical: "Huasteca pampa (“because”) shortens Classical & Central ipampa, ayok (“no longer”) corresponds to Classical aoc, past verbs drop Classical & Central o‑ (onimitzilhuih, onicmachtih), and ‑yaya corresponds to Classical ‑ya. Kaltlamachtiloyan is a modern compound for “school”; Teyollocualoyan shares yollo(tl) (“heart”) with nimoyolkokowa.",
      modern: "Some modern texts write ku for kw, ‑h for final breath ‑j, or omit the glide w in nimoyolkokoa.",
      regional: "Many communities also call a school tlamachtilkalli and say monana alongside respectful monantsin. Central Nahuatl keeps ipampa and preterite o‑ (onikmachtij).",
    },
    apochcalolca: {
      classical: "Maski (“even though”) comes from Classical macihui / mazqui, nikan niitstok corresponds to Classical nican nicah, and Huasteca imperfect ‑yaya (tikochiyaya, nikwikayaya) corresponds to Classical ‑ya / ‑ia (ticochia, nicuicaya).",
      modern: "Some modern texts write ku before i (nikuikaya), use single ‑ya (tikochiya), or keep negative ma amo separate instead of fused makamo.",
      regional: "In everyday speech makamo often shortens to maka (“lest”). Central Nahuatl uses iwan, nikan nikaj, and tikochiya.",
    },
    chicunamictlan: {
      classical: "Key Huasteca → Classical bridges: ¿Akin ta? ↔ ¿Aquin tehuatl?, niweli ↔ nihueliti (“I can”), mitsasik / kinwalikak / siajki ↔ o‑ past (omitzahcic, oquinhualicac, ociyauh), and ma walaw ↔ ma huallauh. Mosewia (“rest”) is reflexive; without mo‑, sewi means a fire cooling down.",
      modern: "Some modern writers spell siawki with w, write walaw as hualau, or mark the breath in mitsahsic.",
      regional: "Everyday Huasteca also says ¿Akin taja?, siajtok (“is tired”), and ma wala. Central Nahuatl uses ¿Akin tejwa?, niweliti, and omitsajsik.",
    },
    ending: {
      classical: "In Classical & Central Nahuatl, “I was waiting for you” uses single ‑ya (nimitzchiaya, vs. Huasteca nimitschiyaya), “me too” is noihqui nehuatl (noijki nejwa), and “let’s go!” is tihuih (tiwij) or ma tiyacan (Huasteca regularizes it to tiawij). Tlami (“it ends”) is unchanged.",
      modern: "Some modern orthographies write h for the breath sound (noihki, tiawih) or mark the breath in tlasojtla.",
      regional: "Full Huasteca says noijki naja and often tiyowij (“let’s go / we’re going”). Central Nahuatl says noijki nejwa, tiwij, and ma tiyakan.",
    },
  },
  es: {
    introduction: {
      classical: "El náhuatl clásico no usa Piyalli: los saludos tradicionales del clásico y del centro son expresiones como Ximopanolti («pase usted») o Cualli tonalli («buen día»). El clásico escribe tocaitl («nombre») y notoca sin ‑j final, usando c/qu, cu y tz.",
      modern: "Muchos textos modernos escriben piyali con una sola l, omiten la ‑j final (notoka) o escriben kw como ku.",
      regional: "El náhuatl central omite la ‑j final en notoka y saluda con Ximopanolti o ¿Ken tikaj? («¿Cómo estás?»).",
    },
    omitl: {
      classical: "Tlaskamati es la forma huasteca contraída del clásico tlazohcamati («gracias», con un soplo suave h/j). La grafía colonial usa c/qu para k, cu para kw y c/z para s, mientras el orden de prefijos (ni‑k‑ / ni‑tla‑) es idéntico en clásico y náhuatl central.",
      modern: "Algunas normas modernas escriben ku por kw, reducen ll/tt a l/t o conservan la forma completa tlasojkamati.",
      regional: "Fuera de la Huasteca, «gracias» suele conservar su sílaba intermedia (tlasojkamati / tlasokamati).",
    },
    centli: {
      classical: "Tres puentes clave Huasteca → clásico: el huasteco sintli («maíz») es centli (sentli) en clásico y centro, kena («sí») es quema (kema) y «mi abuelo» es nocoltzin (Weyitatah es un compuesto moderno huasteco). Huitzilin conserva su grafía tradicional como nombre.",
      modern: "Como palabras comunes, la grafía moderna escribe witsilin («colibrí») y weyitataj; algunos textos usan h en vez de j.",
      regional: "En Chicontepec también se oye ax / axkana junto a amo («no»). El náhuatl central usa kema, sentli y nokoltsin.",
    },
    amatl: {
      classical: "Huitzilin escribe en un registro solemne y tradicional: intla («si») es la forma clásica (en la Huasteca cotidiana se acorta a tla), y el clásico marca un soplo suave en tlazohtla (tlasojtla). La grafía colonial usa hu, cu, tz y z final.",
      modern: "Algunos textos modernos simplifican ll a l (kwali) o marcan el soplo suave antes de tl (tlasojtla / tlasohtla).",
      regional: "En la Huasteca oriental cotidiana, intla se acorta a tla y muchos hablantes dicen nimitsiknelia («te quiero») junto a nimitstlasotla.",
    },
    huitzilin: {
      classical: "Los pronombres huastecos na / ta (forma plena naja / taja) corresponden al clásico nehuatl / tehuatl (centro nejwa / tejwa), kena al clásico quema y tlen («qué») al clásico tlein. Conocer na/naja ↔ nehuatl abre los pronombres en cualquier variante.",
      modern: "Algunas normas modernas conservan hu para w (tikchihua) o escriben el soplo con h (notlahtol) en vez de j.",
      regional: "Los pronombres plenos de la Huasteca oriental son naja / taja (acortados aquí a na / ta). El náhuatl central usa nejwa / tejwa (nej / tej) y ¿Tlake…?",
    },
    tepeme: {
      classical: "Tres puentes clave Huasteca → clásico: (1) la Huasteca duplica el imperfecto en ‑yaya (nikchiwayaya), mientras clásico y centro usan una sola ‑ya (nicchihuaya); (2) wan («y») es ihuan (iwan); y (3) sintli es centli (sentli). Nextamalli conserva la e de nextli («ceniza de cal»).",
      modern: "Algunas grafías modernas simplifican ll a l (yowali, kwali) o escriben h donde aquí usamos j.",
      regional: "En Chicontepec también se dice axkana ama («ahora no») y kiampa («así»). El náhuatl central usa sentli, iwan, tejwa y ‑ya simple.",
    },
    iztepetl: {
      classical: "Tres puentes clave con el clásico y el centro: (1) el pasado lleva el prefijo o‑ (oquinmachtihqueh, onimitzchihuilih); (2) ki‑i‑ se contrae (oquihtohqueh frente al huasteco kiijtojkej); y (3) la gramática clásica estricta deja en singular manos (noma, sin ‑j final) y flores (noxochi), sin ‑wan ni ‑kin‑.",
      modern: "Muchos textos modernos escriben el soplo con h (kimatih, ohtli) o itta con una sola t (xikita).",
      regional: "Ya es la forma cotidiana corta del huasteco yaja; también se dice nikchij mopampa («hecho por ti»). El centro usa yejwa y el o‑ de pasado (okijtojkej).",
    },
    itzehecayan: {
      classical: "El huasteco niyajki («fui») corresponde al clásico y central oniyah (oniyaj), nikan niitstok («aquí estoy», de itstok) a nican nicah (nikan nikaj), y nikmatiyaya al clásico nicmatia (‑ya). Ceceya («enfriarse») viene de cetl («hielo»).",
      modern: "Algunas grafías modernas usan ku por kw (ijkuak), tz por ts (niitztok) u omiten la w de enlace en kokoa.",
      regional: "Muchos hablantes de la Huasteca usan keman junto a ijkwak para «cuando». El náhuatl central dice oniyaj y nikan nikaj.",
    },
    paniecatacoyan: {
      classical: "En náhuatl clásico y central, ye walaw es ye huallauh (wallaw), wan es ihuan, sintli es centli y el huasteco inintokaj («sus nombres») es intoca. Toka («seguir», o corta) y toka («sembrar», ō larga) se ven iguales sin marcas de duración; el clásico estricto trata los cultivos como inanimados (xictoca), mientras xikintoka trata la milpa como seres vivos.",
      modern: "Algunos textos modernos simplifican ll (chili) o marcan el plural verbal con ‑h en vez de ‑j (mochiwah).",
      regional: "En la Huasteca cotidiana también se oye wala o wits («viene»). El náhuatl central usa sentli, iwan, intoka y tejwa iwan nejwa.",
    },
    timiminaloyan: {
      classical: "El huasteco asi («llegar, alcanzar» → nikasis) pierde el soplo suave que clásico y centro conservan en ahsi (nicahciz / nikajsis). Cempohualxochitl significa literalmente «veinte flores», y a‑miki («morir de agua», tener sed) imita a apis‑miki.",
      modern: "Algunos textos modernos omiten la w en sempoalxochitl o escriben el soplo con h (ohtli, nikahsis).",
      regional: "El náhuatl central dice nikajsis e iwan. En distintas regiones también se oye motlapowa («se abre») para flores y panti / nextia para «encontrar».",
    },
    teocoyocualoyan: {
      classical: "El huasteco pampa («porque») acorta el clásico y central ipampa, ayok («ya no») corresponde al clásico aoc, el pasado omite o‑ (onimitzilhuih, onicmachtih) y ‑yaya corresponde al clásico ‑ya. Kaltlamachtiloyan es un compuesto moderno para «escuela»; Teyollocualoyan comparte yollo(tl) («corazón») con nimoyolkokowa.",
      modern: "Algunos textos modernos escriben ku por kw, ‑h por el soplo final ‑j u omiten la w en nimoyolkokoa.",
      regional: "Muchas comunidades llaman también tlamachtilkalli a la escuela y dicen monana junto al respetuoso monantsin. El centro conserva ipampa y el o‑ de pasado (onikmachtij).",
    },
    apochcalolca: {
      classical: "Maski («aunque») viene del clásico macihui / mazqui, nikan niitstok corresponde al clásico nican nicah, y el imperfecto huasteco ‑yaya (tikochiyaya, nikwikayaya) corresponde al clásico ‑ya / ‑ia (ticochia, nicuicaya).",
      modern: "Algunos textos modernos escriben ku antes de i (nikuikaya), usan ‑ya simple (tikochiya) o separan ma amo en vez del fundido makamo.",
      regional: "En el habla cotidiana makamo suele acortarse a maka («que no»). El náhuatl central usa iwan, nikan nikaj y tikochiya.",
    },
    chicunamictlan: {
      classical: "Puentes clave Huasteca → clásico: ¿Akin ta? ↔ ¿Aquin tehuatl?, niweli ↔ nihueliti («puedo»), mitsasik / kinwalikak / siajki ↔ pasado con o‑ (omitzahcic, oquinhualicac, ociyauh) y ma walaw ↔ ma huallauh. Mosewia («descansar») es reflexivo; sin mo‑, sewi significa apagarse el fuego.",
      modern: "Algunos autores modernos escriben siawki con w, walaw como hualau o marcan el soplo en mitsahsic.",
      regional: "En la Huasteca cotidiana también se dice ¿Akin taja?, siajtok («está cansado») y ma wala. El náhuatl central usa ¿Akin tejwa?, niweliti y omitsajsik.",
    },
    ending: {
      classical: "En náhuatl clásico y central, «te estaba esperando» usa ‑ya simple (nimitzchiaya frente al huasteco nimitschiyaya), «yo también» es noihqui nehuatl (noijki nejwa), y «¡vámonos!» es tihuih (tiwij) o ma tiyacan (la Huasteca lo regulariza en tiawij). Tlami («termina») no cambia.",
      modern: "Algunas grafías modernas usan h para el soplo (noihki, tiawih) o marcan el soplo en tlasojtla.",
      regional: "La forma plena huasteca es noijki naja y suele decirse tiyowij («vámonos»). El náhuatl central dice noijki nejwa, tiwij y ma tiyakan.",
    },
  },
  pt: {
    introduction: {
      classical: "O náuatle clássico não usa Piyalli: as saudações tradicionais do clássico e do centro são expressões como Ximopanolti («passe adiante») ou Cualli tonalli («bom dia»). O clássico escreve tocaitl («nome») e notoca sem ‑j final, usando c/qu, cu e tz.",
      modern: "Muitos textos modernos escrevem piyali com um só l, omitem o ‑j final (notoka) ou escrevem kw como ku.",
      regional: "O náuatle central omite o ‑j final em notoka e cumprimenta com Ximopanolti ou ¿Ken tikaj? («Como vai?»).",
    },
    omitl: {
      classical: "Tlaskamati é a forma huasteca contraída do clássico tlazohcamati («obrigado», com sopro suave h/j). A grafia colonial usa c/qu para k, cu para kw e c/z para s, enquanto a ordem dos prefixos (ni‑k‑ / ni‑tla‑) é idêntica no clássico e no náuatle central.",
      modern: "Algumas normas modernas escrevem ku por kw, simplificam ll/tt para l/t ou mantêm a forma plena tlasojkamati.",
      regional: "Fora da Huasteca, «obrigado» costuma manter a sílaba do meio (tlasojkamati / tlasokamati).",
    },
    centli: {
      classical: "Três pontes-chave Huasteca → clássico: o huasteco sintli («milho») é centli (sentli) no clássico e centro, kena («sim») é quema (kema) e «meu avô» é nocoltzin (Weyitatah é um composto moderno huasteco). Huitzilin mantém sua grafia tradicional como nome.",
      modern: "Como palavras comuns, a grafia moderna escreve witsilin («beija-flor») e weyitataj; alguns textos usam h no lugar de j.",
      regional: "Em Chicontepec também se ouve ax / axkana junto de amo («não»). O náuatle central usa kema, sentli e nokoltsin.",
    },
    amatl: {
      classical: "Huitzilin escreve em tom solene e tradicional: intla («se») é a forma clássica (na Huasteca cotidiana encurta para tla), e o clássico marca o sopro suave em tlazohtla (tlasojtla). A grafia colonial usa hu, cu, tz e z final.",
      modern: "Alguns textos modernos simplificam ll para l (kwali) ou marcam o sopro suave antes de tl (tlasojtla / tlasohtla).",
      regional: "Na Huasteca oriental cotidiana, intla encurta para tla e muitos falantes dizem nimitsiknelia («eu te amo») junto de nimitstlasotla.",
    },
    huitzilin: {
      classical: "Os pronomes huastecos na / ta (plenos naja / taja) correspondem ao clássico nehuatl / tehuatl (centro nejwa / tejwa), kena ao clássico quema e tlen («o quê») ao clássico tlein. Saber na/naja ↔ nehuatl abre os pronomes em qualquer variedade.",
      modern: "Algumas normas modernas mantêm hu para w (tikchihua) ou escrevem o sopro com h (notlahtol) em vez de j.",
      regional: "Os pronomes plenos da Huasteca oriental são naja / taja (encurtados aqui para na / ta). O náuatle central usa nejwa / tejwa (nej / tej) e ¿Tlake…?",
    },
    tepeme: {
      classical: "Três pontes-chave Huasteca → clássico: (1) a Huasteca dobra o imperfeito em ‑yaya (nikchiwayaya), enquanto clássico e centro usam ‑ya simples (nicchihuaya); (2) wan («e») é ihuan (iwan); e (3) sintli é centli (sentli). Nextamalli preserva o e de nextli («cinza de cal»).",
      modern: "Algumas grafias modernas simplificam ll para l (yowali, kwali) ou escrevem h onde aqui usamos j.",
      regional: "Em Chicontepec também se diz axkana ama («agora não») e kiampa («assim»). O náuatle central usa sentli, iwan, tejwa e ‑ya simples.",
    },
    iztepetl: {
      classical: "Três pontes-chave com o clássico e o centro: (1) o passado leva o prefixo o‑ (oquinmachtihqueh, onimitzchihuilih); (2) ki‑i‑ se contrai (oquihtohqueh vs. huasteco kiijtojkej); e (3) a gramática clássica estrita deixa mãos (noma, sem ‑j final) e flores (noxochi) no singular, sem ‑wan nem ‑kin‑.",
      modern: "Muitos textos modernos escrevem o sopro com h (kimatih, ohtli) ou itta com um só t (xikita).",
      regional: "Ya é a forma cotidiana curta do huasteco yaja; também se diz nikchij mopampa («feito por você»). O centro usa yejwa e o‑ no passado (okijtojkej).",
    },
    itzehecayan: {
      classical: "O huasteco niyajki («eu fui») corresponde ao clássico e central oniyah (oniyaj), nikan niitstok («estou aqui», de itstok) a nican nicah (nikan nikaj), e nikmatiyaya ao clássico nicmatia (‑ya). Ceceya («esfriar») vem de cetl («gelo»).",
      modern: "Algumas grafias modernas usam ku por kw (ijkuak), tz por ts (niitztok) ou omitem o w de ligação em kokoa.",
      regional: "Muitos falantes da Huasteca usam keman junto de ijkwak para «quando». O náuatle central usa oniyaj e nikan nikaj.",
    },
    paniecatacoyan: {
      classical: "No náuatle clássico e central, ye walaw é ye huallauh (wallaw), wan é ihuan, sintli é centli e o huasteco inintokaj («os nomes deles») é intoca. Toka («seguir», o curto) e toka («plantar», ō longo) parecem iguais sem marcas de duração; o clássico estrito trata cultivos como inanimados (xictoca), enquanto xikintoka trata a milpa como seres vivos.",
      modern: "Alguns textos modernos simplificam ll (chili) ou marcam o plural verbal com ‑h em vez de ‑j (mochiwah).",
      regional: "Na Huasteca cotidiana também se ouve wala ou wits («vem»). O náuatle central usa sentli, iwan, intoka e tejwa iwan nejwa.",
    },
    timiminaloyan: {
      classical: "O huasteco asi («chegar, alcançar» → nikasis) perde o sopro suave que clássico e centro preservam em ahsi (nicahciz / nikajsis). Cempohualxochitl significa literalmente «vinte flores», e a‑miki («morrer de água», ter sede) espelha apis‑miki.",
      modern: "Alguns textos modernos omitem o w em sempoalxochitl ou escrevem o sopro com h (ohtli, nikahsis).",
      regional: "O náuatle central diz nikajsis e iwan. Em várias regiões também se ouve motlapowa («se abre») para flores e panti / nextia para «encontrar».",
    },
    teocoyocualoyan: {
      classical: "O huasteco pampa («porque») encurta o clássico e central ipampa, ayok («não mais») corresponde ao clássico aoc, o passado omite o‑ (onimitzilhuih, onicmachtih) e ‑yaya corresponde ao clássico ‑ya. Kaltlamachtiloyan é um composto moderno para «escola»; Teyollocualoyan partilha yollo(tl) («coração») com nimoyolkokowa.",
      modern: "Alguns textos modernos escrevem ku por kw, ‑h pelo sopro final ‑j ou omitem o w em nimoyolkokoa.",
      regional: "Muitas comunidades chamam a escola também de tlamachtilkalli e dizem monana junto ao respeitoso monantsin. O centro mantém ipampa e o‑ no passado (onikmachtij).",
    },
    apochcalolca: {
      classical: "Maski («embora») vem do clássico macihui / mazqui, nikan niitstok corresponde ao clássico nican nicah, e o imperfeito huasteco ‑yaya (tikochiyaya, nikwikayaya) corresponde ao clássico ‑ya / ‑ia (ticochia, nicuicaya).",
      modern: "Alguns textos modernos escrevem ku antes de i (nikuikaya), usam ‑ya simples (tikochiya) ou separam ma amo em vez do fundido makamo.",
      regional: "Na fala cotidiana makamo costuma encurtar para maka («para que não»). O náuatle central usa iwan, nikan nikaj e tikochiya.",
    },
    chicunamictlan: {
      classical: "Pontes-chave Huasteca → clássico: ¿Akin ta? ↔ ¿Aquin tehuatl?, niweli ↔ nihueliti («posso»), mitsasik / kinwalikak / siajki ↔ passado com o‑ (omitzahcic, oquinhualicac, ociyauh) e ma walaw ↔ ma huallauh. Mosewia («descansar») é reflexivo; sem mo‑, sewi significa o fogo esfriar.",
      modern: "Alguns autores modernos escrevem siawki com w, walaw como hualau ou marcam o sopro em mitsahsic.",
      regional: "Na Huasteca cotidiana também se diz ¿Akin taja?, siajtok («está cansado») e ma wala. O náuatle central usa ¿Akin tejwa?, niweliti e omitsajsik.",
    },
    ending: {
      classical: "No náuatle clássico e central, «eu estava esperando você» usa ‑ya simples (nimitzchiaya vs. huasteco nimitschiyaya), «eu também» é noihqui nehuatl (noijki nejwa), e «vamos!» é tihuih (tiwij) ou ma tiyacan (a Huasteca regulariza para tiawij). Tlami («termina») não muda.",
      modern: "Algumas grafias modernas usam h para o sopro (noihki, tiawih) ou marcam o sopro em tlasojtla.",
      regional: "A forma plena huasteca é noijki naja e ouve-se muito tiyowij («vamos»). O náuatle central diz noijki nejwa, tiwij e ma tiyakan.",
    },
  },
  it: {
    introduction: {
      classical: "Il nahuatl classico non usa Piyalli: i saluti tradizionali del classico e del centro sono espressioni come Ximopanolti («prego, passi») o Cualli tonalli («buon giorno»). Il classico scrive tocaitl («nome») e notoca senza ‑j finale, usando c/qu, cu e tz.",
      modern: "Molti testi moderni scrivono piyali con una sola l, omettono la ‑j finale (notoka) o scrivono kw come ku.",
      regional: "Il nahuatl centrale omette la ‑j finale in notoka e saluta con Ximopanolti o ¿Ken tikaj? («Come stai?»).",
    },
    omitl: {
      classical: "Tlaskamati è la forma huasteca contratta del classico tlazohcamati («grazie», con un soffio h/j). La grafia coloniale usa c/qu per k, cu per kw e c/z per s, mentre l’ordine dei prefissi (ni‑k‑ / ni‑tla‑) è identico nel classico e nel nahuatl centrale.",
      modern: "Alcune ortografie moderne scrivono ku per kw, riducono ll/tt a l/t o mantengono la forma piena tlasojkamati.",
      regional: "Fuori dalla Huasteca «grazie» conserva di solito la sillaba centrale (tlasojkamati / tlasokamati).",
    },
    centli: {
      classical: "Tre ponti chiave Huasteca → classico: il huasteco sintli («mais») è centli (sentli) nel classico e centro, kena («sì») è quema (kema) e «mio nonno» è nocoltzin (Weyitatah è un composto moderno huasteco). Huitzilin mantiene la grafia tradizionale come nome.",
      modern: "Come parole comuni la grafia moderna scrive witsilin («colibrì») e weyitataj; alcuni testi usano h al posto di j.",
      regional: "A Chicontepec si sente anche ax / axkana accanto ad amo («no»). Il nahuatl centrale usa kema, sentli e nokoltsin.",
    },
    amatl: {
      classical: "Huitzilin scrive in un registro solenne e tradizionale: intla («se») è la forma classica (nella Huasteca quotidiana si accorcia in tla), e il classico segna un soffio in tlazohtla (tlasojtla). La grafia coloniale usa hu, cu, tz e z finale.",
      modern: "Alcuni testi moderni semplificano ll in l (kwali) o segnano il soffio prima di tl (tlasojtla / tlasohtla).",
      regional: "Nella Huasteca orientale quotidiana intla si accorcia in tla e molti parlanti dicono nimitsiknelia («ti voglio bene») accanto a nimitstlasotla.",
    },
    huitzilin: {
      classical: "I pronomi huastechi na / ta (pieni naja / taja) corrispondono al classico nehuatl / tehuatl (centro nejwa / tejwa), kena al classico quema e tlen («che cosa») al classico tlein. Conoscere na/naja ↔ nehuatl apre i pronomi in ogni varietà.",
      modern: "Alcune norme moderne mantengono hu per w (tikchihua) o scrivono il soffio con h (notlahtol) invece di j.",
      regional: "I pronomi pieni della Huasteca orientale sono naja / taja (qui accorciati in na / ta). Il nahuatl centrale usa nejwa / tejwa (nej / tej) e ¿Tlake…?",
    },
    tepeme: {
      classical: "Tre ponti chiave Huasteca → classico: (1) la Huasteca raddoppia l’imperfetto in ‑yaya (nikchiwayaya), mentre classico e centro usano ‑ya semplice (nicchihuaya); (2) wan («e») è ihuan (iwan); e (3) sintli è centli (sentli). Nextamalli conserva la e di nextli («cenere di calce»).",
      modern: "Alcune grafie moderne riducono ll a l (yowali, kwali) o scrivono h dove qui usiamo j.",
      regional: "A Chicontepec si dice anche axkana ama («non ora») e kiampa («così»). Il nahuatl centrale usa sentli, iwan, tejwa e ‑ya semplice.",
    },
    iztepetl: {
      classical: "Tre ponti chiave con il classico e il centro: (1) il passato prende il prefisso o‑ (oquinmachtihqueh, onimitzchihuilih); (2) ki‑i‑ si contrae (oquihtohqueh vs. huasteco kiijtojkej); e (3) la grammatica classica stretta lascia al singolare mani (noma, senza ‑j finale) e fiori (noxochi), senza ‑wan né ‑kin‑.",
      modern: "Molti testi moderni scrivono il soffio con h (kimatih, ohtli) o itta con una sola t (xikita).",
      regional: "Ya è la forma quotidiana corta del huasteco yaja; si dice anche nikchij mopampa («fatto per te»). Il centro usa yejwa e o‑ al passato (okijtojkej).",
    },
    itzehecayan: {
      classical: "Il huasteco niyajki («sono andato») corrisponde al classico e centrale oniyah (oniyaj), nikan niitstok («sono qui», da itstok) a nican nicah (nikan nikaj), e nikmatiyaya al classico nicmatia (‑ya). Ceceya («raffreddarsi») viene da cetl («ghiaccio»).",
      modern: "Alcune grafie moderne usano ku per kw (ijkuak), tz per ts (niitztok) o omettono la w in kokoa.",
      regional: "Molti parlanti della Huasteca usano keman accanto a ijkwak per «quando». Il nahuatl centrale usa oniyaj e nikan nikaj.",
    },
    paniecatacoyan: {
      classical: "Nel nahuatl classico e centrale ye walaw è ye huallauh (wallaw), wan è ihuan, sintli è centli e il huasteco inintokaj («i loro nomi») è intoca. Toka («seguire», o breve) e toka («piantare», ō lunga) sembrano uguali senza segni di durata; il classico stretto tratta le piante come inanimate (xictoca), mentre xikintoka tratta la milpa come esseri vivi.",
      modern: "Alcuni testi moderni semplificano ll (chili) o segnano il plurale verbale con ‑h invece di ‑j (mochiwah).",
      regional: "Nella Huasteca quotidiana si sente anche wala o wits («viene»). Il nahuatl centrale usa sentli, iwan, intoka e tejwa iwan nejwa.",
    },
    timiminaloyan: {
      classical: "Il huasteco asi («raggiungere, arrivare» → nikasis) perde il soffio che classico e centro mantengono in ahsi (nicahciz / nikajsis). Cempohualxochitl significa letteralmente «venti fiori», e a‑miki («morire d’acqua», avere sete) ricalca apis‑miki.",
      modern: "Alcuni testi moderni omettono la w in sempoalxochitl o scrivono il soffio con h (ohtli, nikahsis).",
      regional: "Il nahuatl centrale dice nikajsis e iwan. In varie regioni si sente anche motlapowa («si apre») per i fiori e panti / nextia per «trovare».",
    },
    teocoyocualoyan: {
      classical: "Il huasteco pampa («perché») accorcia il classico e centrale ipampa, ayok («non più») corrisponde al classico aoc, il passato omette o‑ (onimitzilhuih, onicmachtih) e ‑yaya corrisponde al classico ‑ya. Kaltlamachtiloyan è un composto moderno per «scuola»; Teyollocualoyan condivide yollo(tl) («cuore») con nimoyolkokowa.",
      modern: "Alcuni testi moderni scrivono ku per kw, ‑h per il soffio finale ‑j o omettono la w in nimoyolkokoa.",
      regional: "Molte comunità chiamano la scuola anche tlamachtilkalli e dicono monana accanto al rispettoso monantsin. Il centro mantiene ipampa e o‑ al passato (onikmachtij).",
    },
    apochcalolca: {
      classical: "Maski («anche se») viene dal classico macihui / mazqui, nikan niitstok corrisponde al classico nican nicah, e l’imperfetto huasteco ‑yaya (tikochiyaya, nikwikayaya) corrisponde al classico ‑ya / ‑ia (ticochia, nicuicaya).",
      modern: "Alcuni testi moderni scrivono ku prima di i (nikuikaya), usano ‑ya semplice (tikochiya) o separano ma amo invece del fuso makamo.",
      regional: "Nel parlato makamo si accorcia spesso in maka («affinché non»). Il nahuatl centrale usa iwan, nikan nikaj e tikochiya.",
    },
    chicunamictlan: {
      classical: "Ponti chiave Huasteca → classico: ¿Akin ta? ↔ ¿Aquin tehuatl?, niweli ↔ nihueliti («posso»), mitsasik / kinwalikak / siajki ↔ passato con o‑ (omitzahcic, oquinhualicac, ociyauh) e ma walaw ↔ ma huallauh. Mosewia («riposare») è riflessivo; senza mo‑, sewi significa il fuoco che si spegne.",
      modern: "Alcuni autori moderni scrivono siawki con w, walaw come hualau o segnano il soffio in mitsahsic.",
      regional: "Nella Huasteca quotidiana si dice anche ¿Akin taja?, siajtok («è stanco») e ma wala. Il nahuatl centrale usa ¿Akin tejwa?, niweliti e omitsajsik.",
    },
    ending: {
      classical: "Nel nahuatl classico e centrale «ti aspettavo» usa ‑ya semplice (nimitzchiaya vs. huasteco nimitschiyaya), «anch’io» è noihqui nehuatl (noijki nejwa), e «andiamo!» è tihuih (tiwij) o ma tiyacan (la Huasteca lo regolarizza in tiawij). Tlami («finisce») non cambia.",
      modern: "Alcune grafie moderne usano h per il soffio (noihki, tiawih) o segnano il soffio in tlasojtla.",
      regional: "La forma piena huasteca è noijki naja e si sente spesso tiyowij («andiamo»). Il nahuatl centrale dice noijki nejwa, tiwij e ma tiyakan.",
    },
  },
  fr: {
    introduction: {
      classical: "Le nahuatl classique n’emploie pas Piyalli : les salutations traditionnelles en classique et au centre sont des formules comme Ximopanolti (« veuillez passer ») ou Cualli tonalli (« bon jour »). Le classique écrit tocaitl (« nom ») et notoca sans ‑j final, avec c/qu, cu et tz.",
      modern: "Beaucoup d’auteurs modernes écrivent piyali avec un seul l, omettent le ‑j final (notoka) ou écrivent kw comme ku.",
      regional: "Le nahuatl central omet le ‑j final dans notoka et salue avec Ximopanolti ou ¿Ken tikaj ? (« Comment vas-tu ? »).",
    },
    omitl: {
      classical: "Tlaskamati est la forme huastèque contractée du classique tlazohcamati (« merci », avec un souffle h/j). La graphie coloniale emploie c/qu pour k, cu pour kw et c/z pour s, tandis que l’ordre des préfixes (ni‑k‑ / ni‑tla‑) reste identique en classique et en nahuatl central.",
      modern: "Certaines orthographes modernes écrivent ku pour kw, simplifient ll/tt en l/t ou gardent la forme pleine tlasojkamati.",
      regional: "Hors de la Huasteca, « merci » garde généralement sa syllabe médiane (tlasojkamati / tlasokamati).",
    },
    centli: {
      classical: "Trois ponts clés Huasteca → classique : le huastèque sintli (« maïs ») est centli (sentli) en classique et au centre, kena (« oui ») est quema (kema), et « mon grand-père » est nocoltzin (Weyitatah est un composé moderne huastèque). Huitzilin garde sa graphie traditionnelle comme nom.",
      modern: "Comme noms communs, la graphie moderne écrit witsilin (« colibri ») et weyitataj ; d’autres textes emploient h au lieu de j.",
      regional: "À Chicontepec on entend aussi ax / axkana à côté d’amo (« non »). Le nahuatl central emploie kema, sentli et nokoltsin.",
    },
    amatl: {
      classical: "Huitzilin écrit dans un registre solennel et traditionnel : intla (« si ») est la forme classique (en Huasteca courante elle s’abrège en tla), et le classique note un souffle dans tlazohtla (tlasojtla). L’écriture coloniale emploie hu, cu, tz et z final.",
      modern: "Certains auteurs modernes simplifient ll en l (kwali) ou notent le souffle doux avant tl (tlasojtla / tlasohtla).",
      regional: "En Huasteca orientale courante, intla s’abrège en tla et beaucoup disent nimitsiknelia (« je t’aime ») à côté de nimitstlasotla.",
    },
    huitzilin: {
      classical: "Les pronoms huastèques na / ta (pleins naja / taja) correspondent au classique nehuatl / tehuatl (centre nejwa / tejwa), kena au classique quema et tlen (« quoi ») au classique tlein. Connaître na/naja ↔ nehuatl éclaire les pronoms dans toute variété.",
      modern: "Certaines normes modernes gardent hu pour w (tikchihua) ou notent le souffle avec h (notlahtol) au lieu de j.",
      regional: "Les pronoms pleins en Huasteca orientale sont naja / taja (abrégés ici en na / ta). Le nahuatl central emploie nejwa / tejwa (nej / tej) et ¿Tlake… ?",
    },
    tepeme: {
      classical: "Trois ponts clés Huasteca → classique : (1) la Huasteca redouble l’imparfait en ‑yaya (nikchiwayaya), alors que classique et centre utilisent ‑ya simple (nicchihuaya) ; (2) wan (« et ») est ihuan (iwan) ; et (3) sintli est centli (sentli). Nextamalli garde le e de nextli (« cendre de chaux »).",
      modern: "Certaines graphies modernes simplifient ll en l (yowali, kwali) ou écrivent h là où nous écrivons j.",
      regional: "À Chicontepec on dit aussi axkana ama (« pas maintenant ») et kiampa (« ainsi »). Le nahuatl central emploie sentli, iwan, tejwa et ‑ya simple.",
    },
    iztepetl: {
      classical: "Trois ponts clés avec le classique et le centre : (1) le passé prend le préfixe o‑ (oquinmachtihqueh, onimitzchihuilih) ; (2) ki‑i‑ se contracte (oquihtohqueh face au huastèque kiijtojkej) ; et (3) la grammaire classique stricte laisse les mains (noma, sans ‑j final) et les fleurs (noxochi) au singulier, sans ‑wan ni ‑kin‑.",
      modern: "Beaucoup de textes modernes notent le souffle avec h (kimatih, ohtli) ou écrivent itta avec un seul t (xikita).",
      regional: "Ya est la forme courante abrégée du huastèque yaja ; on dit aussi nikchij mopampa (« fait pour toi »). Le centre emploie yejwa et le o‑ du passé (okijtojkej).",
    },
    itzehecayan: {
      classical: "Le huastèque niyajki (« je suis allé ») correspond au classique et central oniyah (oniyaj), nikan niitstok (« je suis ici », de itstok) à nican nicah (nikan nikaj), et nikmatiyaya au classique nicmatia (‑ya). Ceceya (« refroidir ») vient de cetl (« glace »).",
      modern: "Certaines graphies modernes écrivent ku pour kw (ijkuak), tz pour ts (niitztok) ou omettent le w de liaison dans kokoa.",
      regional: "Beaucoup de locuteurs de la Huasteca emploient keman à côté d’ijkwak pour « quand ». Le nahuatl central emploie oniyaj et nikan nikaj.",
    },
    paniecatacoyan: {
      classical: "En classique et central, ye walaw est ye huallauh (wallaw), wan est ihuan, sintli est centli et le huastèque inintokaj (« leurs noms ») est intoca. Toka (« suivre », o bref) et toka (« planter », ō long) semblent identiques sans marque de longueur ; le classique strict traite les plantes comme inanimées (xictoca), tandis que xikintoka traite la milpa comme des êtres vivants.",
      modern: "Certains textes modernes simplifient ll (chili) ou notent le pluriel verbal par ‑h au lieu de ‑j (mochiwah).",
      regional: "Dans la Huasteca courante on entend aussi wala ou wits (« vient »). Le nahuatl central emploie sentli, iwan, intoka et tejwa iwan nejwa.",
    },
    timiminaloyan: {
      classical: "Le huastèque asi (« atteindre, arriver » → nikasis) perd le souffle que classique et centre gardent dans ahsi (nicahciz / nikajsis). Cempohualxochitl signifie littéralement « vingt fleurs », et a‑miki (« mourir d’eau », avoir soif) reflète apis‑miki.",
      modern: "Certains textes modernes omettent le w dans sempoalxochitl ou notent le souffle avec h (ohtli, nikahsis).",
      regional: "Le nahuatl central dit nikajsis et iwan. Selon les régions on entend aussi motlapowa (« s’ouvre ») pour les fleurs et panti / nextia pour « trouver ».",
    },
    teocoyocualoyan: {
      classical: "Le huastèque pampa (« parce que ») abrège le classique et central ipampa, ayok (« ne… plus ») correspond au classique aoc, le passé omet o‑ (onimitzilhuih, onicmachtih) et ‑yaya correspond au classique ‑ya. Kaltlamachtiloyan est un composé moderne pour « école » ; Teyollocualoyan partage yollo(tl) (« cœur ») avec nimoyolkokowa.",
      modern: "Certains textes modernes écrivent ku pour kw, ‑h pour le souffle final ‑j ou omettent le w dans nimoyolkokoa.",
      regional: "Beaucoup de communautés appellent aussi l’école tlamachtilkalli et disent monana à côté du respectueux monantsin. Le centre garde ipampa et le o‑ du passé (onikmachtij).",
    },
    apochcalolca: {
      classical: "Maski (« même si ») vient du classique macihui / mazqui, nikan niitstok correspond au classique nican nicah, et l’imparfait huastèque ‑yaya (tikochiyaya, nikwikayaya) correspond au classique ‑ya / ‑ia (ticochia, nicuicaya).",
      modern: "Certains textes modernes écrivent ku devant i (nikuikaya), emploient ‑ya simple (tikochiya) ou séparent ma amo au lieu du soudé makamo.",
      regional: "À l’oral makamo s’abrège souvent en maka (« de peur que »). Le nahuatl central emploie iwan, nikan nikaj et tikochiya.",
    },
    chicunamictlan: {
      classical: "Ponts clés Huasteca → classique : ¿Akin ta ? ↔ ¿Aquin tehuatl ?, niweli ↔ nihueliti (« je peux »), mitsasik / kinwalikak / siajki ↔ passé en o‑ (omitzahcic, oquinhualicac, ociyauh) et ma walaw ↔ ma huallauh. Mosewia (« se reposer ») est réfléchi ; sans mo‑, sewi désigne un feu qui s’éteint.",
      modern: "Certains auteurs modernes écrivent siawki avec w, walaw comme hualau ou notent le souffle dans mitsahsic.",
      regional: "En Huasteca courante on dit aussi ¿Akin taja ?, siajtok (« est fatigué ») et ma wala. Le nahuatl central emploie ¿Akin tejwa ?, niweliti et omitsajsik.",
    },
    ending: {
      classical: "En classique et central, « je t’attendais » utilise ‑ya simple (nimitzchiaya face au huastèque nimitschiyaya), « moi aussi » est noihqui nehuatl (noijki nejwa), et « allons-y ! » est tihuih (tiwij) ou ma tiyacan (la Huasteca le régularise en tiawij). Tlami (« c’est fini ») ne change pas.",
      modern: "Certaines graphies modernes emploient h pour le souffle (noihki, tiawih) ou notent le souffle dans tlasojtla.",
      regional: "La forme pleine huastèque est noijki naja et l’on entend souvent tiyowij (« allons-y »). Le nahuatl central dit noijki nejwa, tiwij et ma tiyakan.",
    },
  },
  de: {
    introduction: {
      classical: "Klassisches Nahuatl kennt Piyalli nicht – traditionelle Grüße im Klassischen und Zentral-Nahuatl sind Wendungen wie Ximopanolti („tritt gern ein“) oder Cualli tonalli („guter Tag“). Klassisch schreibt tocaitl („Name“) und notoca ohne auslautendes ‑j, mit c/qu, cu und tz.",
      modern: "Viele moderne Texte schreiben piyali mit einfachem l, lassen das End‑j weg (notoka) oder schreiben kw als ku.",
      regional: "Zentral-Nahuatl lässt das End‑j bei notoka weg und grüßt mit Ximopanolti oder ¿Ken tikaj? („Wie geht’s?“).",
    },
    omitl: {
      classical: "Tlaskamati ist die verkürzte Huasteca-Form von klassischem tlazohcamati („danke“, mit weichem Hauch h/j). Kolonialschreibung nutzt c/qu für k, cu für kw und c/z für s, während die Präfixfolge (ni‑k‑ / ni‑tla‑) im Klassischen und Zentral-Nahuatl identisch bleibt.",
      modern: "Manche modernen Orthografien schreiben ku statt kw, vereinfachen ll/tt zu l/t oder behalten die Vollform tlasojkamati.",
      regional: "Außerhalb der Huasteca behält „danke“ meist seine Mittelsilbe (tlasojkamati / tlasokamati).",
    },
    centli: {
      classical: "Drei zentrale Brücken Huasteca → Klassisch: Huasteca sintli („Mais“) heißt im Klassischen und Zentral-Nahuatl centli (sentli), kena („ja“) heißt quema (kema), und „mein Großvater“ heißt nocoltzin (Weyitatah ist eine moderne Huasteca-Bildung). Huitzilin behält als Name seine traditionelle Schreibung.",
      modern: "Als normale Wörter schreibt moderne Schreibung witsilin („Kolibri“) und weyitataj; manche Texte nutzen h statt j.",
      regional: "In Chicontepec hört man neben amo auch ax / axkana („nein / nicht“). Zentral-Nahuatl nutzt kema, sentli und nokoltsin.",
    },
    amatl: {
      classical: "Huitzilin schreibt in feierlichem, traditionellem Stil: intla („wenn“) ist die klassische Form (im Huasteca-Alltag kurz tla), und das Klassische markiert einen Hauch in tlazohtla (tlasojtla). Kolonialschreibung nutzt hu, cu, tz und auslautendes z.",
      modern: "Manche modernen Texte vereinfachen ll zu l (kwali) oder schreiben den Hauch vor tl (tlasojtla / tlasohtla).",
      regional: "Im Ost-Huasteca-Alltag verkürzt sich intla zu tla, und viele sagen nimitsiknelia („ich liebe dich“) neben nimitstlasotla.",
    },
    huitzilin: {
      classical: "Huasteca na / ta (voll naja / taja) entsprechen klassischem nehuatl / tehuatl (Zentral nejwa / tejwa), kena entspricht klassischem quema und tlen („was“) klassischem tlein. Mit na/naja ↔ nehuatl erkennst du Pronomen in jeder Nahuatl-Variante.",
      modern: "Manche modernen Systeme behalten hu für w (tikchihua) oder schreiben den Hauch mit h (notlahtol) statt j.",
      regional: "Die Vollformen im Ost-Huasteca sind naja / taja (hier kurz na / ta). Zentral-Nahuatl nutzt nejwa / tejwa (nej / tej) und ¿Tlake…?",
    },
    tepeme: {
      classical: "Drei zentrale Brücken Huasteca → Klassisch: (1) Huasteca verdoppelt das Imperfekt zu ‑yaya (nikchiwayaya), während Klassisch und Zentral einfaches ‑ya nutzen (nicchihuaya); (2) wan („und“) ist ihuan (iwan); und (3) sintli ist centli (sentli). Nextamalli bewahrt das e von nextli („Kalkasche“).",
      modern: "Manche modernen Texte vereinfachen ll zu l (yowali, kwali) oder schreiben h statt j.",
      regional: "In Chicontepec sagt man auch axkana ama („jetzt nicht“) und kiampa („so“). Zentral-Nahuatl nutzt sentli, iwan, tejwa und einfaches ‑ya.",
    },
    iztepetl: {
      classical: "Drei wichtige Brücken zum Klassischen und Zentral-Nahuatl: (1) Vergangenheitsverben bekommen das Präfix o‑ (oquinmachtihqueh, onimitzchihuilih); (2) ki‑i‑ verschmilzt (oquihtohqueh vs. Huasteca kiijtojkej); und (3) strenge klassische Grammatik lässt Hände (noma, ohne End‑j) und Blumen (noxochi) im Singular ohne ‑wan oder ‑kin‑.",
      modern: "Viele moderne Texte schreiben den Hauch mit h (kimatih, ohtli) oder itta mit einfachem t (xikita).",
      regional: "Ya ist die Alltagskurzform von Huasteca yaja; man sagt auch nikchij mopampa („für dich gemacht“). Zentral-Nahuatl nutzt yejwa und das Vergangenheits‑o‑ (okijtojkej).",
    },
    itzehecayan: {
      classical: "Huasteca niyajki („ich ging“) entspricht klassischem und zentralem oniyah (oniyaj), nikan niitstok („ich bin hier“, von itstok) klassischem und zentralem nican nicah (nikan nikaj), und nikmatiyaya klassischem nicmatia (‑ya). Ceceya („kalt werden“) stammt von cetl („Eis“).",
      modern: "Manche modernen Schreibungen nutzen ku für kw (ijkuak), tz für ts (niitztok) oder lassen das Gleit‑w in kokoa weg.",
      regional: "Viele Huasteca-Sprecher nutzen keman neben ijkwak für „wann / als“. Zentral-Nahuatl sagt oniyaj und nikan nikaj.",
    },
    paniecatacoyan: {
      classical: "Im Klassischen und Zentral-Nahuatl heißt ye walaw ye huallauh (wallaw), wan heißt ihuan, sintli heißt centli und Huasteca inintokaj („ihre Namen“) heißt intoca. Toka („folgen“, kurzes o) und toka („pflanzen“, langes ō) sehen ohne Längenzeichen gleich aus; streng klassisch sind Pflanzen unbelebt (xictoca), während xikintoka die Milpa als lebendige Gefährten behandelt.",
      modern: "Manche modernen Texte vereinfachen ll (chili) oder schreiben Verbplural mit ‑h statt ‑j (mochiwah).",
      regional: "Im Huasteca-Alltag hört man auch wala oder wits („kommt“). Zentral-Nahuatl nutzt sentli, iwan, intoka und tejwa iwan nejwa.",
    },
    timiminaloyan: {
      classical: "Huasteca asi („erreichen, ankommen“ → nikasis) verliert den Hauch, den Klassisch und Zentral-Nahuatl in ahsi bewahren (nicahciz / nikajsis). Cempohualxochitl bedeutet wörtlich „Zwanzig-Blume“, und a‑miki („vor Wasser sterben“, durstig sein) spiegelt apis‑miki.",
      modern: "Manche modernen Texte lassen w in sempoalxochitl weg oder schreiben den Hauch mit h (ohtli, nikahsis).",
      regional: "Zentral-Nahuatl sagt nikajsis und iwan. Regional hört man auch motlapowa („öffnet sich“) bei Blumen und panti / nextia für „finden“.",
    },
    teocoyocualoyan: {
      classical: "Huasteca pampa („weil“) verkürzt klassisches und zentrales ipampa, ayok („nicht mehr“) entspricht klassischem aoc, Vergangenheitsverben lassen o‑ weg (onimitzilhuih, onicmachtih), und ‑yaya entspricht klassischem ‑ya. Kaltlamachtiloyan ist eine moderne Bildung für „Schule“; Teyollocualoyan teilt yollo(tl) („Herz“) mit nimoyolkokowa.",
      modern: "Manche modernen Texte schreiben ku für kw, ‑h für den Auslauthauch ‑j oder lassen das w in nimoyolkokoa weg.",
      regional: "Viele Gemeinden nennen eine Schule auch tlamachtilkalli und sagen monana neben respektvollem monantsin. Zentral-Nahuatl bewahrt ipampa und das Vergangenheits‑o‑ (onikmachtij).",
    },
    apochcalolca: {
      classical: "Maski („obwohl“) stammt von klassischem macihui / mazqui, nikan niitstok entspricht klassischem nican nicah, und das Huasteca-Imperfekt ‑yaya (tikochiyaya, nikwikayaya) entspricht klassischem ‑ya / ‑ia (ticochia, nicuicaya).",
      modern: "Manche modernen Texte schreiben ku vor i (nikuikaya), nutzen einfaches ‑ya (tikochiya) oder trennen ma amo statt verschmolzenem makamo.",
      regional: "Im Alltag verkürzt sich makamo oft zu maka („damit nicht“). Zentral-Nahuatl nutzt iwan, nikan nikaj und tikochiya.",
    },
    chicunamictlan: {
      classical: "Wichtige Brücken Huasteca → Klassisch: ¿Akin ta? ↔ ¿Aquin tehuatl?, niweli ↔ nihueliti („ich kann“), mitsasik / kinwalikak / siajki ↔ Vergangenheit mit o‑ (omitzahcic, oquinhualicac, ociyauh) und ma walaw ↔ ma huallauh. Mosewia („ausruhen“) ist reflexiv; ohne mo‑ bedeutet sewi das Erlöschen eines Feuers.",
      modern: "Manche modernen Autoren schreiben siawki mit w, walaw als hualau oder markieren den Hauch in mitsahsic.",
      regional: "Im Huasteca-Alltag sagt man auch ¿Akin taja?, siajtok („ist müde“) und ma wala. Zentral-Nahuatl nutzt ¿Akin tejwa?, niweliti und omitsajsik.",
    },
    ending: {
      classical: "Im Klassischen und Zentral-Nahuatl nutzt „ich habe auf dich gewartet“ einfaches ‑ya (nimitzchiaya vs. Huasteca nimitschiyaya), „ich auch“ heißt noihqui nehuatl (noijki nejwa), und „gehen wir!“ heißt tihuih (tiwij) oder ma tiyacan (Huasteca bildet regelmäßig tiawij). Tlami („es endet“) bleibt gleich.",
      modern: "Manche modernen Orthografien schreiben h für den Hauch (noihki, tiawih) oder markieren ihn in tlasojtla.",
      regional: "Vollständig sagt man im Huasteca noijki naja und oft tiyowij („gehen wir“). Zentral-Nahuatl sagt noijki nejwa, tiwij und ma tiyakan.",
    },
  },
  ja: {
    introduction: {
      classical: "古典ナワトル語には Piyalli がなく、古典・中央ナワトル語の伝統的なあいさつは Ximopanolti（「どうぞお通りください」）や Cualli tonalli（「良い日を」）のような表現です。古典では「名前」を tocaitl、語末の ‑j なしで notoca と書き、c/qu・cu・tz を用います。",
      modern: "現代綴りでは l を1つにした piyali、語末の ‑j を省いた notoka、kw を ku とする書き方も一般的です。",
      regional: "中央ナワトル語では notoka に語末の ‑j が付かず、Ximopanolti や ¿Ken tikaj?（「お元気ですか」）とあいさつします。",
    },
    omitl: {
      classical: "Tlaskamati は古典の tlazohcamati（「ありがとう」、弱い息 h/j を含む）がワステカで縮まった形です。古典綴りは k を c/qu、kw を cu、s を c/z と書きますが、接頭辞の順番（ni‑k‑ / ni‑tla‑）は古典・中央ナワトル語でも同じです。",
      modern: "現代正書法の中には kw を ku と書き、重なった ll/tt を l/t に簡略化したり、完全形の tlasojkamati を書くものもあります。",
      regional: "ワステカ以外の地域では、中間の音節を保った tlasojkamati / tlasokamati が一般的です。",
    },
    centli: {
      classical: "ワステカ → 古典の重要な橋渡しが3つあります。sintli（「トウモロコシ」）は古典・中央では centli（sentli）、kena（「はい」）は quema（kema）、「私の祖父」は nocoltzin です（Weyitatah は現代ワステカの複合語）。Huitzilin は人名として伝統綴りを保ちます。",
      modern: "普通名詞としては witsilin（「ハチドリ」）、weyitataj と綴りますが、j の代わりに h を書く現代テキストもあります。",
      regional: "チコンテペクでは amo と並んで ax / axkana（「いいえ・〜ない」）もよく聞かれます。中央ナワトル語では kema・sentli・nokoltsin を使います。",
    },
    amatl: {
      classical: "Huitzilin の手紙は格式ある伝統的な文体です。intla（「もし」）は古典形（日常のワステカでは tla に短縮）、tlazohtla（tlasojtla）には古典の息が入ります。古典綴りは hu・cu・tz や語末の z を使います。",
      modern: "現代の書き手の中には ll を l に簡略化したり（kwali）、tl の前の息を表記したりする人もいます（tlasojtla / tlasohtla）。",
      regional: "東ワステカの日常会話では intla が tla に縮まり、nimitstlasotla と並んで nimitsiknelia（「愛している」）もよく使われます。",
    },
    huitzilin: {
      classical: "ワステカの na / ta（完全形 naja / taja）は古典の nehuatl / tehuatl（中央の nejwa / tejwa）に、kena は古典の quema に、tlen（「何」）は古典の tlein に対応します。na/naja ↔ nehuatl を知っておくとどの方言でも代名詞が読めます。",
      modern: "現代表記の中には w に hu を残すもの（tikchihua）や、息の音を j ではなく h で書くもの（notlahtol）もあります。",
      regional: "東ワステカの完全形は naja / taja（ここでは日常形の na / ta）。中央ナワトル語では nejwa / tejwa（nej / tej）や ¿Tlake…? を使います。",
    },
    tepeme: {
      classical: "ワステカ → 古典の橋渡しが3つあります。(1) ワステカは未完了過去を ‑yaya と重ねる（nikchiwayaya）のに対し、古典・中央は単一の ‑ya（nicchihuaya）、(2) wan（「と・そして」）は ihuan（iwan）、(3) sintli は centli（sentli）。Nextamalli は nextli（「石灰の灰」）の e を残しています。",
      modern: "現代綴りの中には ll を l に簡略化したり（yowali、kwali）、j の代わりに h を書くものもあります。",
      regional: "チコンテペクでは axkana ama（「今はだめ」）や kiampa（「こうして」）も使います。中央では sentli・iwan・tejwa と単一の ‑ya を使います。",
    },
    iztepetl: {
      classical: "古典・中央への重要な橋渡しが3つあります。(1) 過去動詞に接頭辞 o‑ が付く（oquinmachtihqueh、onimitzchihuilih）、(2) ki‑i‑ が縮約する（oquihtohqueh に対しワステカは kiijtojkej）、(3) 厳密な古典文法では手（語末 ‑j なしの noma）や花（noxochi）に複数 ‑wan や ‑kin‑ を付けません。",
      modern: "多くの現代テキストでは息の音を h で書き（kimatih、ohtli）、itta の t を1つにします（xikita）。",
      regional: "ya はワステカ yaja の日常短縮形で、「あなたのために作った」を nikchij mopampa とも言います。中央ナワトル語では yejwa と過去接頭辞 o‑（okijtojkej）を使います。",
    },
    itzehecayan: {
      classical: "ワステカの niyajki（「私は行った」）は古典・中央の oniyah（oniyaj）に、nikan niitstok（「ここにいる」、itstok より）は nican nicah（nikan nikaj）に、nikmatiyaya は古典の nicmatia（‑ya）に対応します。Ceceya（「冷める」）は cetl（「氷」）が語源です。",
      modern: "現代綴りの中には kw を ku（ijkuak）、ts を tz（niitztok）と書き、kokoa のわたり音 w を省くものもあります。",
      regional: "ワステカの多くの話者は「〜のとき」に ijkwak と並んで keman も使います。中央ナワトル語では oniyaj と nikan nikaj を使います。",
    },
    paniecatacoyan: {
      classical: "古典・中央では ye walaw が ye huallauh（wallaw）、wan が ihuan、sintli が centli、ワステカの inintokaj（「それらの名」）が intoca になります。toka（「追う」、短 o）と toka（「植える」、長 ō）は長音記号がないと同形です。厳密な古典では作物を無生物として xictoca としますが、xikintoka はミルパを生きた仲間として扱っています。",
      modern: "現代テキストの中には ll を簡略化したり（chili）、動詞複数を ‑j ではなく ‑h で書くものもあります（mochiwah）。",
      regional: "ワステカの日常では wala や wits（「来る」）も聞かれます。中央ナワトル語では sentli・iwan・intoka・tejwa iwan nejwa を使います。",
    },
    timiminaloyan: {
      classical: "ワステカの asi（「着く・届く」→ nikasis）は、古典・中央の ahsi（nicahciz / nikajsis）にある息の音が落ちた形です。Cempohualxochitl は文字通り「二十の花」で、a‑miki（「水で死ぬ」＝喉が渇く）は apis‑miki と同じ造語です。",
      modern: "現代テキストの中には sempoalxochitl の w を省いたり、息の音を h で書くものもあります（ohtli、nikahsis）。",
      regional: "中央ナワトル語では nikajsis と iwan を使います。地域によっては花が「開く」に motlapowa、「見つける」に panti / nextia も使われます。",
    },
    teocoyocualoyan: {
      classical: "ワステカの pampa（「なぜなら」）は古典・中央の ipampa の短縮、ayok（「もう〜ない」）は古典の aoc に対応し、過去動詞は o‑ を省き（onimitzilhuih、onicmachtih）、‑yaya は古典の ‑ya に対応します。Kaltlamachtiloyan は「学校」の現代複合語、Teyollocualoyan は nimoyolkokowa と同じ yollo(tl)（「心」）を含みます。",
      modern: "現代テキストの中には kw を ku、語末の息 ‑j を ‑h と書き、nimoyolkokoa の w を省くものもあります。",
      regional: "学校を tlamachtilkalli と呼んだり、敬意ある monantsin と並んで monana を使う地域も多くあります。中央ナワトル語では ipampa と過去接頭辞 o‑（onikmachtij）を保ちます。",
    },
    apochcalolca: {
      classical: "Maski（「〜であっても」）は古典の macihui / mazqui に由来し、nikan niitstok は古典の nican nicah に、ワステカの未完了過去 ‑yaya（tikochiyaya、nikwikayaya）は古典の ‑ya / ‑ia（ticochia、nicuicaya）に対応します。",
      modern: "現代テキストの中には i の前を ku（nikuikaya）、単一の ‑ya（tikochiya）と書き、融合形の makamo を ma amo と分けるものもあります。",
      regional: "日常会話では makamo が maka（「〜しないように」）に縮まることがあります。中央ナワトル語では iwan・nikan nikaj・tikochiya を使います。",
    },
    chicunamictlan: {
      classical: "ワステカ → 古典の重要対応：¿Akin ta? ↔ ¿Aquin tehuatl?、niweli ↔ nihueliti（「できる」）、mitsasik / kinwalikak / siajki ↔ 過去接頭辞 o‑（omitzahcic、oquinhualicac、ociyauh）、ma walaw ↔ ma huallauh。mosewia（「休む」）は再帰動詞で、mo‑ を外した sewi は火が冷める意味です。",
      modern: "現代の書き手の中には siawki に w を書いたり、walaw を hualau と綴ったり、mitsahsic に息を表記する人もいます。",
      regional: "ワステカの日常では ¿Akin taja?、siajtok（「疲れている」）、ma wala も聞かれます。中央ナワトル語では ¿Akin tejwa?・niweliti・omitsajsik を使います。",
    },
    ending: {
      classical: "古典・中央ナワトル語では「あなたを待っていた」は単一の ‑ya（nimitzchiaya に対しワステカは nimitschiyaya）、「私も」は noihqui nehuatl（noijki nejwa）、「行こう！」は tihuih（tiwij）または ma tiyacan（ワステカは規則化した tiawij）です。Tlami（「終わる」）は変わりません。",
      modern: "現代正書法の中には息の音を h で書くもの（noihki、tiawih）や、tlasojtla に息を表記するものもあります。",
      regional: "ワステカの完全形は noijki naja で、tiyowij（「行こう」）もよく使われます。中央ナワトル語では noijki nejwa・tiwij・ma tiyakan と言います。",
    },
  },
  hi: {
    introduction: {
      classical: "शास्त्रीय नाहुआत्ल में Piyalli का उपयोग नहीं होता—शास्त्रीय और मध्य नाहुआत्ल में पारंपरिक अभिवादन Ximopanolti («कृपया पधारें») या Cualli tonalli («शुभ दिन») जैसे वाक्यांश होते हैं। शास्त्रीय रूप «नाम» को tocaitl और बिना अंतिम ‑j के notoca लिखता है, और c/qu, cu, tz का प्रयोग करता है।",
      modern: "कई आधुनिक लेखक एक l से piyali लिखते हैं, अंतिम ‑j हटा देते हैं (notoka), या kw को ku लिखते हैं।",
      regional: "मध्य नाहुआत्ल notoka में अंतिम ‑j नहीं लगाता और Ximopanolti या ¿Ken tikaj? («आप कैसे हैं?») से अभिवादन करता है।",
    },
    omitl: {
      classical: "Tlaskamati शास्त्रीय tlazohcamati («धन्यवाद», हल्की साँस h/j के साथ) का हुआस्तेका संक्षिप्त रूप है। औपनिवेशिक वर्तनी k के लिए c/qu, kw के लिए cu और s के लिए c/z लिखती है, जबकि उपसर्गों का क्रम (ni‑k‑ / ni‑tla‑) शास्त्रीय और मध्य नाहुआत्ल में बिल्कुल एक जैसा रहता है।",
      modern: "कुछ आधुनिक वर्तनियाँ kw के लिए ku लिखती हैं, दोहरे ll/tt को l/t कर देती हैं, या पूरा रूप tlasojkamati रखती हैं।",
      regional: "हुआस्तेका के बाहर «धन्यवाद» में आमतौर पर बीच का अक्षर बना रहता है (tlasojkamati / tlasokamati)।",
    },
    centli: {
      classical: "तीन प्रमुख हुआस्तेका → शास्त्रीय पुल: हुआस्तेका sintli («मक्का») शास्त्रीय व मध्य में centli (sentli) है, kena («हाँ») quema (kema) है, और «मेरे दादा» nocoltzin है (Weyitatah हुआस्तेका का आधुनिक यौगिक शब्द है)। Huitzilin नाम के रूप में पारंपरिक वर्तनी रखता है।",
      modern: "सामान्य शब्दों में आधुनिक वर्तनी witsilin («हमिंगबर्ड») और weyitataj लिखती है; कुछ ग्रंथ j की जगह h लिखते हैं।",
      regional: "Chicontepec में amo के साथ ax / axkana («नहीं») भी खूब सुनाई देता है। मध्य नाहुआत्ल में kema, sentli और nokoltsin चलता है।",
    },
    amatl: {
      classical: "Huitzilin गंभीर और पारंपरिक शैली में लिखती हैं: intla («अगर») शास्त्रीय रूप है (रोज़मर्रा की हुआस्तेका में यह tla हो जाता है), और शास्त्रीय रूप tlazohtla (tlasojtla) में हल्की साँस दिखाता है। औपनिवेशिक वर्तनी hu, cu, tz और अंतिम z का उपयोग करती है।",
      modern: "कुछ आधुनिक लेखक ll को l (kwali) कर देते हैं या tl से पहले साँस दर्शाते हैं (tlasojtla / tlasohtla)।",
      regional: "रोज़मर्रा की पूर्वी हुआस्तेका में intla छोटा होकर tla हो जाता है, और कई वक्ता nimitstlasotla के साथ nimitsiknelia («मैं तुमसे प्यार करता हूँ») भी कहते हैं।",
    },
    huitzilin: {
      classical: "हुआस्तेका के na / ta (पूरा रूप naja / taja) शास्त्रीय nehuatl / tehuatl (मध्य nejwa / tejwa), kena शास्त्रीय quema, और tlen («क्या») शास्त्रीय tlein के समकक्ष हैं। na/naja ↔ nehuatl जानने से आप किसी भी बोली में सर्वनाम पहचान सकते हैं।",
      modern: "कुछ आधुनिक प्रणालियाँ w के लिए hu (tikchihua) रखती हैं या साँस की ध्वनि j की जगह h (notlahtol) से लिखती हैं।",
      regional: "पूर्वी हुआस्तेका के पूरे सर्वनाम naja / taja हैं (यहाँ बोलचाल के na / ta)। मध्य नाहुआत्ल में nejwa / tejwa (nej / tej) और ¿Tlake…? चलते हैं।",
    },
    tepeme: {
      classical: "तीन प्रमुख हुआस्तेका → शास्त्रीय पुल: (1) हुआस्तेका अपूर्ण भूतकाल को ‑yaya दोहराता है (nikchiwayaya), जबकि शास्त्रीय व मध्य में एक ‑ya आता है (nicchihuaya); (2) wan («और») ihuan (iwan) है; और (3) sintli centli (sentli) है। Nextamalli में nextli («चूने की राख») का e बना रहता है।",
      modern: "कुछ आधुनिक लेखक ll को l (yowali, kwali) कर देते हैं या j की जगह h लिखते हैं।",
      regional: "Chicontepec में axkana ama («अभी नहीं») और kiampa («इस तरह») भी बोलते हैं। मध्य नाहुआत्ल sentli, iwan, tejwa और एक ‑ya का उपयोग करता है।",
    },
    iztepetl: {
      classical: "शास्त्रीय और मध्य नाहुआत्ल से तीन अहम पुल: (1) भूतकाल क्रियाओं में उपसर्ग o‑ जुड़ता है (oquinmachtihqueh, onimitzchihuilih); (2) ki‑i‑ जुड़कर संक्षिप्त होता है (oquihtohqueh बनाम हुआस्तेका kiijtojkej); और (3) कड़े शास्त्रीय व्याकरण में हाथ (बिना अंतिम ‑j के noma) और फूल (noxochi) बिना ‑wan या ‑kin‑ के एकवचन रहते हैं।",
      modern: "कई आधुनिक ग्रंथ साँस की ध्वनि को h (kimatih, ohtli) से लिखते हैं या itta में एक t रखते हैं (xikita)।",
      regional: "ya हुआस्तेका yaja का रोज़मर्रा संक्षिप्त रूप है; «तुम्हारे लिए बनाया» को nikchij mopampa भी कहते हैं। मध्य नाहुआत्ल में yejwa और भूतकाल का o‑ (okijtojkej) आता है।",
    },
    itzehecayan: {
      classical: "हुआस्तेका का niyajki («मैं गया») शास्त्रीय व मध्य oniyah (oniyaj), nikan niitstok («मैं यहाँ हूँ», itstok से) nican nicah (nikan nikaj), और nikmatiyaya शास्त्रीय nicmatia (‑ya) के बराबर है। Ceceya («ठंडा होना») cetl («बर्फ़») से बनता है।",
      modern: "कुछ आधुनिक वर्तनियाँ kw की जगह ku (ijkuak), ts की जगह tz (niitztok) लिखती हैं या kokoa में w छोड़ देती हैं।",
      regional: "कई हुआस्तेका वक्ता «जब» के लिए ijkwak के साथ keman भी बोलते हैं। मध्य नाहुआत्ल में oniyaj और nikan nikaj चलता है।",
    },
    paniecatacoyan: {
      classical: "शास्त्रीय और मध्य नाहुआत्ल में ye walaw बनता है ye huallauh (wallaw), wan बनता है ihuan, sintli बनता है centli, और हुआस्तेका inintokaj («उनके नाम») बनता है intoca। Toka («पीछे चलना», छोटा o) और toka («बोना», लंबा ō) बिना मात्रा-चिह्न एक जैसे दिखते हैं; कड़े शास्त्रीय रूप में फ़सलें निर्जीव मानी जाती हैं (xictoca), जबकि xikintoka मिलपा को जीवित साथी मानता है।",
      modern: "कुछ आधुनिक ग्रंथ ll (chili) सरल कर देते हैं या क्रिया के बहुवचन में ‑j की जगह ‑h लिखते हैं (mochiwah)।",
      regional: "हुआस्तेका बोलचाल में wala या wits («आता है») भी सुनते हैं। मध्य नाहुआत्ल में sentli, iwan, intoka और tejwa iwan nejwa का उपयोग होता है।",
    },
    timiminaloyan: {
      classical: "हुआस्तेका की क्रिया asi («पहुँचना» → nikasis) में वह हल्की साँस नहीं होती जो शास्त्रीय और मध्य ahsi (nicahciz / nikajsis) में रहती है। Cempohualxochitl का शाब्दिक अर्थ «बीस-फूल» है, और a‑miki («पानी से मरना», प्यास लगना) apis‑miki जैसा ही रूप है।",
      modern: "कुछ आधुनिक ग्रंथ sempoalxochitl में w हटा देते हैं या साँस की ध्वनि h से लिखते हैं (ohtli, nikahsis)।",
      regional: "मध्य नाहुआत्ल में nikajsis और iwan कहा जाता है। कई क्षेत्रों में फूल खिलने के लिए motlapowa और «पाना» के लिए panti / nextia भी सुनने को मिलता है।",
    },
    teocoyocualoyan: {
      classical: "हुआस्तेका का pampa («क्योंकि») शास्त्रीय व मध्य ipampa का छोटा रूप है, ayok («अब और नहीं») शास्त्रीय aoc के बराबर है, भूतकाल क्रियाएँ o‑ छोड़ देती हैं (onimitzilhuih, onicmachtih), और ‑yaya शास्त्रीय ‑ya से मेल खाता है। Kaltlamachtiloyan «स्कूल» का आधुनिक शब्द है; Teyollocualoyan में वही yollo(tl) («दिल») है जो nimoyolkokowa में है।",
      modern: "कुछ आधुनिक ग्रंथ kw के लिए ku, अंतिम साँस ‑j के लिए ‑h लिखते हैं या nimoyolkokoa में w हटा देते हैं।",
      regional: "कई समुदाय स्कूल को tlamachtilkalli भी कहते हैं और आदरसूचक monantsin के साथ monana बोलते हैं। मध्य नाहुआत्ल ipampa और भूतकाल का o‑ (onikmachtij) बनाए रखता है।",
    },
    apochcalolca: {
      classical: "Maski («भले ही») शास्त्रीय macihui / mazqui से आया है, nikan niitstok शास्त्रीय nican nicah के बराबर है, और हुआस्तेका अपूर्ण भूतकाल ‑yaya (tikochiyaya, nikwikayaya) शास्त्रीय ‑ya / ‑ia (ticochia, nicuicaya) से मेल खाता है।",
      modern: "कुछ आधुनिक ग्रंथ i से पहले ku (nikuikaya), एक ‑ya (tikochiya) लिखते हैं या जुड़े हुए makamo के बजाय ma amo अलग लिखते हैं।",
      regional: "बोलचाल में makamo अक्सर छोटा होकर maka («ताकि न») बन जाता है। मध्य नाहुआत्ल में iwan, nikan nikaj और tikochiya चलता है।",
    },
    chicunamictlan: {
      classical: "हुआस्तेका → शास्त्रीय मुख्य पुल: ¿Akin ta? ↔ ¿Aquin tehuatl?, niweli ↔ nihueliti («मैं कर सकती हूँ»), mitsasik / kinwalikak / siajki ↔ o‑ वाला भूतकाल (omitzahcic, oquinhualicac, ociyauh), और ma walaw ↔ ma huallauh। Mosewia («आराम करना») निजवाचक है; बिना mo‑ के sewi का अर्थ आग का बुझना या ठंडा होना है।",
      modern: "कुछ आधुनिक लेखक siawki में w लिखते हैं, walaw को hualau लिखते हैं या mitsahsic में साँस दर्शाते हैं।",
      regional: "रोज़मर्रा की हुआस्तेका में ¿Akin taja?, siajtok («थका हुआ है») और ma wala भी कहा जाता है। मध्य नाहुआत्ल में ¿Akin tejwa?, niweliti और omitsajsik प्रचलित हैं।",
    },
    ending: {
      classical: "शास्त्रीय और मध्य नाहुआत्ल में «मैं तुम्हारा इंतज़ार कर रही थी» में एक ‑ya आता है (nimitzchiaya बनाम हुआस्तेका nimitschiyaya), «मैं भी» noihqui nehuatl (noijki nejwa) है, और «चलो चलें!» tihuih (tiwij) या ma tiyacan है (हुआस्तेका इसे tiawij बना देता है)। Tlami («समाप्त होता है») नहीं बदलता।",
      modern: "कुछ आधुनिक वर्तनियाँ साँस के लिए h (noihki, tiawih) लिखती हैं या tlasojtla में साँस दिखाती हैं।",
      regional: "हुआस्तेका का पूरा रूप noijki naja है और अक्सर tiyowij («चलो चलें») बोलते हैं। मध्य नाहुआत्ल में noijki nejwa, tiwij और ma tiyakan चलता है।",
    },
  },
  ar: {
    introduction: {
      classical: "الناواتل الكلاسيكي ما فيهوش ‎Piyalli‎—التحيات التقليدية في الكلاسيكي والوسط عبارات زي ‎Ximopanolti‎ («اتفضل») أو ‎Cualli tonalli‎ («نهارك سعيد»). الكلاسيكي بيكتب ‎tocaitl‎ («اسم») و‎notoca‎ من غير ‎‑j‎ في الآخر، وبيستعمل ‎c/qu‎ و‎cu‎ و‎tz‎.",
      modern: "كتّاب حديثين كتير بيكتبوا ‎piyali‎ بـ ‎l‎ واحدة، أو بيشيلوا الـ ‎‑j‎ الأخيرة ‎(notoka)‎، أو بيكتبوا ‎ku‎ بدل ‎kw‎.",
      regional: "الناواتل الوسط بيشيل الـ ‎‑j‎ الأخيرة في ‎notoka‎ وبيسلّم بـ ‎Ximopanolti‎ أو ‎¿Ken tikaj?‎ («إزيك؟»).",
    },
    omitl: {
      classical: "‎Tlaskamati‎ هي الصيغة الواستيكية المختصرة من الكلاسيكية ‎tlazohcamati‎ («شكراً»، بنفَس خفيف ‎h/j‎). الكتابة القديمة بتستعمل ‎c/qu‎ بدل ‎k‎ و‎cu‎ بدل ‎kw‎ و‎c/z‎ بدل ‎s‎، بينما ترتيب البادئات ‎(ni‑k‑ / ni‑tla‑)‎ زي ما هو في الكلاسيكي والوسط.",
      modern: "بعض الطرق الحديثة بتكتب ‎ku‎ بدل ‎kw‎، وبتبسط ‎ll/tt‎ لـ ‎l/t‎، أو بتسيب الصيغة الكاملة ‎tlasojkamati‎.",
      regional: "برّا الواستيكا، كلمة «شكراً» غالباً بتحتفظ بالمقطع اللي في النص ‎(tlasojkamati / tlasokamati)‎.",
    },
    centli: {
      classical: "تلات جسور مهمة من الواستيكا للكلاسيكي: ‎sintli‎ («دُرة») في الكلاسيكي والوسط هي ‎centli (sentli)‎، و‎kena‎ («أيوه») هي ‎quema (kema)‎، و«جدي» هو ‎nocoltzin‎ (‎Weyitatah‎ تركيب حديث من الواستيكا). و‎Huitzilin‎ بتفضل بكتابتها التقليدية كاسم.",
      modern: "ككلمات عادية، الكتابة الحديثة بتكتب ‎witsilin‎ («طائر الطنّان») و‎weyitataj‎؛ وبعض النصوص بتكتب ‎h‎ بدل ‎j‎.",
      regional: "في شيكونتيبيك هتسمع كمان ‎ax / axkana‎ جنب ‎amo‎ («لأ / مش»). والناواتل الوسط بيستعمل ‎kema‎ و‎sentli‎ و‎nokoltsin‎.",
    },
    amatl: {
      classical: "‎Huitzilin‎ كاتبة بأسلوب وقور وتقليدي: ‎intla‎ («لو») هي الصيغة الكلاسيكية (في كلام الواستيكا اليومي بتتقصر لـ ‎tla‎)، والكلاسيكي بيبيّن النفَس في ‎tlazohtla (tlasojtla)‎. والكتابة القديمة بتستعمل ‎hu‎ و‎cu‎ و‎tz‎ و‎z‎ في الآخر.",
      modern: "بعض الكتّاب بيبسّطوا ‎ll‎ لـ ‎l (kwali)‎ أو بيكتبوا النفَس قبل ‎tl (tlasojtla / tlasohtla)‎.",
      regional: "في كلام شرق الواستيكا اليومي، ‎intla‎ بتتختصر لـ ‎tla‎، وناس كتير بيقولوا ‎nimitsiknelia‎ («بحبك») جنب ‎nimitstlasotla‎.",
    },
    huitzilin: {
      classical: "ضماير الواستيكا ‎na / ta‎ (الكاملة ‎naja / taja‎) بتقابل ‎nehuatl / tehuatl‎ في الكلاسيكي (و‎nejwa / tejwa‎ في الوسط)، و‎kena‎ بتقابل ‎quema‎، و‎tlen‎ («إيه») بتقابل ‎tlein‎. معرفة ‎na/naja ↔ nehuatl‎ بتفتّحلك الضماير في أي لهجة.",
      modern: "بعض الأنظمة الحديثة بتسيب ‎hu‎ بدل ‎w (tikchihua)‎ أو بتكتب النفَس بـ ‎h (notlahtol)‎ بدل ‎j‎.",
      regional: "الضماير الكاملة في شرق الواستيكا هي ‎naja / taja‎ (مختصرة هنا لـ ‎na / ta‎). والناواتل الوسط بيستعمل ‎nejwa / tejwa (nej / tej)‎ و‎¿Tlake…?‎.",
    },
    tepeme: {
      classical: "تلات جسور مهمة من الواستيكا للكلاسيكي: (1) الواستيكا بتضاعف الماضي المستمر لـ ‎‑yaya (nikchiwayaya)‎ بينما الكلاسيكي والوسط بيستعملوا ‎‑ya‎ واحدة ‎(nicchihuaya)‎؛ (2) ‎wan‎ («و») هي ‎ihuan (iwan)‎؛ و(3) ‎sintli‎ هي ‎centli (sentli)‎. و‎Nextamalli‎ محتفظة بـ ‎e‎ من ‎nextli‎ («رماد الجير»).",
      modern: "بعض الكتابات الحديثة بتبسط ‎ll‎ لـ ‎l (yowali, kwali)‎ أو بتكتب ‎h‎ مكان ‎j‎.",
      regional: "في شيكونتيبيك بيقولوا كمان ‎axkana ama‎ («مش دلوقتي») و‎kiampa‎ («كده»). والوسط بيستعمل ‎sentli‎ و‎iwan‎ و‎tejwa‎ و‎‑ya‎ واحدة.",
    },
    iztepetl: {
      classical: "تلات جسور مهمة للكلاسيكي والوسط: (1) أفعال الماضي بتاخد بادئة ‎o‑ (oquinmachtihqueh, onimitzchihuilih)‎؛ (2) ‎ki‑i‑‎ بتندمج ‎(oquihtohqueh‎ قصاد ‎kiijtojkej‎ في الواستيكا)؛ و(3) الكلاسيكي الصارم بيسيب الإيدين ‎(noma‎ من غير ‎‑j‎) والورد ‎(noxochi)‎ مفرد من غير ‎‑wan‎ ولا ‎‑kin‑‎.",
      modern: "نصوص حديثة كتير بتكتب النفَس بحرف ‎h (kimatih, ohtli)‎ أو بتكتب ‎itta‎ بـ ‎t‎ واحدة ‎(xikita)‎.",
      regional: "‎Ya‎ هي الصيغة اليومية المختصرة من ‎yaja‎؛ وبيقولوا كمان ‎nikchij mopampa‎ («عملتها عشانك»). والوسط بيستعمل ‎yejwa‎ و‎o‑‎ الماضي ‎(okijtojkej)‎.",
    },
    itzehecayan: {
      classical: "‎niyajki‎ («رحت») في الواستيكا بتقابل ‎oniyah (oniyaj)‎ في الكلاسيكي والوسط، و‎nikan niitstok‎ («أنا هنا»، من ‎itstok‎) بتقابل ‎nican nicah (nikan nikaj)‎، و‎nikmatiyaya‎ بتقابل ‎nicmatia (‑ya)‎. و‎ceceya‎ («تبرد») جاية من ‎cetl‎ («تلج»).",
      modern: "بعض الكتابات الحديثة بتستعمل ‎ku‎ بدل ‎kw (ijkuak)‎ أو ‎tz‎ بدل ‎ts (niitztok)‎ أو بتشيل الـ ‎w‎ في ‎kokoa‎.",
      regional: "ناس كتير في الواستيكا بيستخدموا ‎keman‎ جنب ‎ijkwak‎ بمعنى «لما». والناواتل الوسط بيقول ‎oniyaj‎ و‎nikan nikaj‎.",
    },
    paniecatacoyan: {
      classical: "في الكلاسيكي والوسط، ‎ye walaw‎ هي ‎ye huallauh (wallaw)‎، و‎wan‎ هي ‎ihuan‎، و‎sintli‎ هي ‎centli‎، و‎inintokaj‎ («أساميهم») هي ‎intoca‎. ‎Toka‎ («يمشي ورا»، ‎o‎ قصيرة) و‎toka‎ («يزرع»، ‎ō‎ طويلة) شكلهم واحد من غير علامات مد؛ والكلاسيكي الصارم بيعامل المحاصيل كجماد ‎(xictoca)‎، بينما ‎xikintoka‎ بتعامل الزرع ككائنات حية.",
      modern: "بعض النصوص الحديثة بتبسط ‎ll (chili)‎ أو بتكتب جمع الفعل بـ ‎‑h‎ بدل ‎‑j (mochiwah)‎.",
      regional: "في كلام الواستيكا اليومي هتسمع كمان ‎wala‎ أو ‎wits‎ («جاي»). والوسط بيستعمل ‎sentli‎ و‎iwan‎ و‎intoka‎ و‎tejwa iwan nejwa‎.",
    },
    timiminaloyan: {
      classical: "الفعل ‎asi‎ («يوصل» → ‎nikasis‎) في الواستيكا بيشيل النفَس اللي الكلاسيكي والوسط بيحتفظوا بيه في ‎ahsi (nicahciz / nikajsis)‎. ‎Cempohualxochitl‎ حرفياً «وردة العشرين»، و‎a‑miki‎ («يموت من المية» = يعطش) على نفس وزن ‎apis‑miki‎.",
      modern: "بعض النصوص الحديثة بتشيل ‎w‎ في ‎sempoalxochitl‎ أو بتكتب النفَس بحرف ‎h (ohtli, nikahsis)‎.",
      regional: "الناواتل الوسط بيقول ‎nikajsis‎ و‎iwan‎. وفي مناطق تانية هتسمع ‎motlapowa‎ («تتفتّح») للورد و‎panti / nextia‎ بمعنى «يلاقي».",
    },
    teocoyocualoyan: {
      classical: "‎pampa‎ («عشان») اختصار لـ ‎ipampa‎ في الكلاسيكي والوسط، و‎ayok‎ («ما بقتش») بتقابل ‎aoc‎، وأفعال الماضي بتشيل بادئة ‎o‑ (onimitzilhuih, onicmachtih)‎، و‎‑yaya‎ بتقابل ‎‑ya‎. ‎Kaltlamachtiloyan‎ تركيب حديث لـ «مدرسة»، و‎Teyollocualoyan‎ فيها نفس ‎yollo(tl)‎ («قلب») اللي في ‎nimoyolkokowa‎.",
      modern: "بعض النصوص الحديثة بتكتب ‎ku‎ بدل ‎kw‎، و‎‑h‎ للنفَس الأخير بدل ‎‑j‎، أو بتشيل الـ ‎w‎ في ‎nimoyolkokoa‎.",
      regional: "مجتمعات كتير بتسمّي المدرسة كمان ‎tlamachtilkalli‎ وبتقول ‎monana‎ جنب ‎monantsin‎ الاحترامية. والوسط بيحتفظ بـ ‎ipampa‎ وبـ ‎o‑‎ الماضي ‎(onikmachtij)‎.",
    },
    apochcalolca: {
      classical: "‎Maski‎ («رغم إن») جاية من ‎macihui / mazqui‎ الكلاسيكية، و‎nikan niitstok‎ بتقابل ‎nican nicah‎، والماضي المستمر الواستيكي ‎‑yaya (tikochiyaya, nikwikayaya)‎ بيقابل ‎‑ya / ‑ia (ticochia, nicuicaya)‎ في الكلاسيكي.",
      modern: "بعض النصوص الحديثة بتكتب ‎ku‎ قبل ‎i (nikuikaya)‎، أو بتستعمل ‎‑ya‎ واحدة ‎(tikochiya)‎، أو بتفصل ‎ma amo‎ بدل المدمجة ‎makamo‎.",
      regional: "في الكلام اليومي ‎makamo‎ غالباً بتتختصر لـ ‎maka‎ («لئلا»). والوسط بيستعمل ‎iwan‎ و‎nikan nikaj‎ و‎tikochiya‎.",
    },
    chicunamictlan: {
      classical: "أهم الجسور من الواستيكا للكلاسيكي: ‎¿Akin ta? ↔ ¿Aquin tehuatl?‎، و‎niweli ↔ nihueliti‎ («أقدر»)، و‎mitsasik / kinwalikak / siajki ↔‎ الماضي بـ ‎o‑ (omitzahcic, oquinhualicac, ociyauh)‎، و‎ma walaw ↔ ma huallauh‎. ‎Mosewia‎ («يرتاح») انعكاسي؛ ومن غير ‎mo‑‎ الفعل ‎sewi‎ معناه النار تهدا وتبرد.",
      modern: "بعض الكتّاب بيكتبوا ‎siawki‎ بـ ‎w‎، أو ‎walaw‎ كـ ‎hualau‎، أو بيبيّنوا النفَس في ‎mitsahsic‎.",
      regional: "في كلام الواستيكا اليومي بيقولوا كمان ‎¿Akin taja?‎ و‎siajtok‎ («تعبان») و‎ma wala‎. والوسط بيستعمل ‎¿Akin tejwa?‎ و‎niweliti‎ و‎omitsajsik‎.",
    },
    ending: {
      classical: "في الكلاسيكي والوسط، «كنت مستنياك» بتستعمل ‎‑ya‎ واحدة ‎(nimitzchiaya‎ قصاد ‎nimitschiyaya‎)، و«أنا كمان» هي ‎noihqui nehuatl (noijki nejwa)‎، و«يلا نمشي!» هي ‎tihuih (tiwij)‎ أو ‎ma tiyacan‎ (الواستيكا بتقول ‎tiawij‎). و‎Tlami‎ («خلصت») ما بتتغيّرش.",
      modern: "بعض الكتابات الحديثة بتستعمل ‎h‎ للنفَس ‎(noihki, tiawih)‎ أو بتكتب النفَس في ‎tlasojtla‎.",
      regional: "الصيغة الكاملة في الواستيكا هي ‎noijki naja‎ وبيقولوا كتير ‎tiyowij‎ («يلا نمشي»). والوسط بيقول ‎noijki nejwa‎ و‎tiwij‎ و‎ma tiyakan‎.",
    },
  },
  zh: {
    introduction: {
      classical: "古典纳瓦特尔语不用 Piyalli——古典与中部纳瓦特尔语的传统问候是 Ximopanolti（“请过 / 您好”）或 Cualli tonalli（“祝您安好”）一类表达。古典把“名字”写作 tocaitl、不带词尾 ‑j 的 notoca，并使用 c/qu、cu 与 tz。",
      modern: "许多现代写法会把 piyali 写作单 l、省去词尾 ‑j（notoka），或用 ku 代替 kw。",
      regional: "中部纳瓦特尔语在 notoka 末尾不带 ‑j，常用 Ximopanolti 或 ¿Ken tikaj?（“你好吗？”）打招呼。",
    },
    omitl: {
      classical: "Tlaskamati 是古典 tlazohcamati（“谢谢”，含送气音 h/j）在瓦斯特卡的缩读形式。古典拼写用 c/qu 表示 k、cu 表示 kw、c/z 表示 s，而前缀顺序（ni‑k‑ / ni‑tla‑）在古典与中部纳瓦特尔语中完全相同。",
      modern: "部分现代拼写用 ku 代替 kw、把双写 ll/tt 简化成 l/t，或保留完整形式 tlasojkamati。",
      regional: "在瓦斯特卡之外，“谢谢”通常保留中间音节（tlasojkamati / tlasokamati）。",
    },
    centli: {
      classical: "三条重要的瓦斯特卡 → 古典对应：瓦斯特卡 sintli（“玉米”）在古典与中部是 centli（sentli），kena（“是”）是 quema（kema），“我的祖父”是 nocoltzin（Weyitatah 是现代瓦斯特卡复合词）。Huitzilin 作为人名保留传统拼写。",
      modern: "作为普通名词，现代拼写写作 witsilin（“蜂鸟”）与 weyitataj；部分文本用 h 代替 j。",
      regional: "在奇孔特佩克除了 amo 外也常听到 ax / axkana（“不”）。中部纳瓦特尔语用 kema、sentli 和 nokoltsin。",
    },
    amatl: {
      classical: "Huitzilin 这封信采用庄重、传统的语体：intla（“如果”）是古典形式（瓦斯特卡日常口语常缩成 tla），古典拼写也会在 tlazohtla（tlasojtla）里标出送气音，并使用 hu、cu、tz 及词尾 z。",
      modern: "部分现代作者会把双写 ll 简写为 l（kwali），或在 tl 前标出送气音（tlasojtla / tlasohtla）。",
      regional: "在东瓦斯特卡日常口语里，intla 缩为 tla，不少人除了 nimitstlasotla 外也会用 nimitsiknelia（“我爱你”）。",
    },
    huitzilin: {
      classical: "瓦斯特卡的 na / ta（完整形 naja / taja）对应古典 nehuatl / tehuatl（中部 nejwa / tejwa），kena 对应古典 quema，tlen（“什么”）对应古典 tlein。掌握 na/naja ↔ nehuatl 就能看懂各地变体的人称代词。",
      modern: "部分现代体系保留 hu 表示 w（tikchihua），或用 h 而非 j 标送气音（notlahtol）。",
      regional: "东瓦斯特卡完整人称代词是 naja / taja（这里用日常简称 na / ta）。中部纳瓦特尔语用 nejwa / tejwa（nej / tej）与 ¿Tlake…?",
    },
    tepeme: {
      classical: "三条重要的瓦斯特卡 → 古典对应：(1) 瓦斯特卡把过去未完成体叠写成 ‑yaya（nikchiwayaya），而古典与中部用单 ‑ya（nicchihuaya）；(2) wan（“和”）是 ihuan（iwan）；(3) sintli 是 centli（sentli）。Nextamalli 保留了 nextli（“石灰灰烬”）的 e。",
      modern: "部分现代拼写会把双写 ll 简化为 l（yowali、kwali），或用 h 代替这里的 j。",
      regional: "奇孔特佩克一带也说 axkana ama（“现在不行”）与 kiampa（“如此”）。中部则用 sentli、iwan、tejwa 和单 ‑ya。",
    },
    iztepetl: {
      classical: "通往古典与中部的三条重要桥梁：(1) 过去时动词加前缀 o‑（oquinmachtihqueh、onimitzchihuilih）；(2) ki‑i‑ 缩合（oquihtohqueh 对比瓦斯特卡不缩合的 kiijtojkej）；(3) 严格古典语法中，手（不带词尾 ‑j 的 noma）与花（noxochi）这类无生命名词不加复数 ‑wan 或 ‑kin‑。",
      modern: "许多现代文本用 h 标送气音（kimatih、ohtli），或把 itta 的双 t 简写成单 t（xikita）。",
      regional: "ya 是瓦斯特卡 yaja 的日常简称，也会说 nikchij mopampa（“为你而做”）。中部纳瓦特尔语用 yejwa，并在过去时前加 o‑（okijtojkej）。",
    },
    itzehecayan: {
      classical: "瓦斯特卡的 niyajki（“我去了”）对应古典与中部的 oniyah（oniyaj），nikan niitstok（“我在这里”，源自 itstok）对应 nican nicah（nikan nikaj），nikmatiyaya 对应古典 nicmatia（‑ya）。Ceceya（“变冷”）源自 cetl（“冰”）。",
      modern: "部分现代拼写用 ku 代替 kw（ijkuak）、tz 代替 ts（niitztok），或省去 kokoa 中的过渡音 w。",
      regional: "许多瓦斯特卡母语者会与 ijkwak 并用 keman 表示“当……时”。中部纳瓦特尔语说 oniyaj 和 nikan nikaj。",
    },
    paniecatacoyan: {
      classical: "在古典与中部纳瓦特尔语里，ye walaw 是 ye huallauh（wallaw），wan 是 ihuan，sintli 是 centli，瓦斯特卡的 inintokaj（“它们的名字”）是 intoca。toka（“跟随”，短 o）与 toka（“种植”，长 ō）不标长短时外形相同；严格古典把作物视作无生命（xictoca），而 xikintoka 把玉米田作物当成有生命的伙伴。",
      modern: "部分现代文本简化双写 ll（chili），或用 ‑h 而非 ‑j 表示动词复数（mochiwah）。",
      regional: "瓦斯特卡日常口语中也常听到 wala 或 wits（“来”）。中部纳瓦特尔语用 sentli、iwan、intoka 和 tejwa iwan nejwa。",
    },
    timiminaloyan: {
      classical: "瓦斯特卡的 asi（“到达” → nikasis）省去了古典与中部在 ahsi（nicahciz / nikajsis）中保留的送气音。Cempohualxochitl 字面意思是“二十之花”，a‑miki（“渴死”）与 Weyitatah 那课的 apis‑miki 构词相同。",
      modern: "部分现代文本省去 sempoalxochitl 中的 w，或用 h 标送气音（ohtli、nikahsis）。",
      regional: "中部纳瓦特尔语说 nikajsis 和 iwan。各地区也能听到用 motlapowa（“绽放”）形容花开，用 panti / nextia 表示“找到”。",
    },
    teocoyocualoyan: {
      classical: "瓦斯特卡的 pampa（“因为”）是古典与中部 ipampa 的简式，ayok（“不再”）对应古典 aoc，过去时动词省去 o‑ 前缀（onimitzilhuih、onicmachtih），‑yaya 对应古典 ‑ya。Kaltlamachtiloyan 是“学校”的现代复合词；Teyollocualoyan 与 nimoyolkokowa 共用词根 yollo(tl)（“心”）。",
      modern: "部分现代文本用 ku 表示 kw、‑h 表示词尾送气 ‑j，或省去 nimoyolkokoa 中的 w。",
      regional: "不少社区也把学校称作 tlamachtilkalli，并与尊称 monantsin 并用 monana。中部纳瓦特尔语保留 ipampa 和过去时前缀 o‑（onikmachtij）。",
    },
    apochcalolca: {
      classical: "Maski（“即使”）源自古典的 macihui / mazqui，nikan niitstok 对应古典的 nican nicah，瓦斯特卡过去未完成体 ‑yaya（tikochiyaya、nikwikayaya）对应古典的 ‑ya / ‑ia（ticochia、nicuicaya）。",
      modern: "部分现代文本在 i 前写作 ku（nikuikaya）、使用单 ‑ya（tikochiya），或把合写的 makamo 分写作 ma amo。",
      regional: "日常口语里 makamo 常缩成 maka（“免得”）。中部纳瓦特尔语用 iwan、nikan nikaj 和 tikochiya。",
    },
    chicunamictlan: {
      classical: "瓦斯特卡 → 古典关键对应：¿Akin ta? ↔ ¿Aquin tehuatl?，niweli ↔ nihueliti（“我能”），mitsasik / kinwalikak / siajki ↔ 带 o‑ 的过去时（omitzahcic、oquinhualicac、ociyauh），ma walaw ↔ ma huallauh。Mosewia（“休息”）是反身动词；去掉 mo‑ 后，sewi 指火熄灭或冷却。",
      modern: "部分现代作者在 siawki 中保留 w、把 walaw 拼作 hualau，或在 mitsahsic 中标出送气音。",
      regional: "瓦斯特卡日常口语也常说 ¿Akin taja?、siajtok（“累了”）和 ma wala。中部纳瓦特尔语用 ¿Akin tejwa?、niweliti 和 omitsajsik。",
    },
    ending: {
      classical: "在古典与中部纳瓦特尔语里，“我一直在等你”用单 ‑ya（nimitzchiaya 对比瓦斯特卡 nimitschiyaya），“我也是”是 noihqui nehuatl（noijki nejwa），“我们走吧！”是 tihuih（tiwij）或 ma tiyacan（瓦斯特卡规则化为 tiawij）。Tlami（“结束了”）保持不变。",
      modern: "部分现代拼写用 h 表示送气音（noihki、tiawih），或在 tlasojtla 中标出送气音。",
      regional: "瓦斯特卡完整说法是 noijki naja，也常说 tiyowij（“我们走吧”）。中部纳瓦特尔语说 noijki nejwa、tiwij 和 ma tiyakan。",
    },
  },
};

export function getVillageSpellingsCopy(language) {
  return spellingsCopy[language] || spellingsCopy.en;
}
