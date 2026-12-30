import React, { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Search, Gift, Heart, Sparkles, Check, Plus, X, MoreHorizontal, Copy, Trash2 } from 'lucide-react'
import './Handmade.css'

const commonsImage = file => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(file) + '?width=1000'

const crafts = [
  {
    "id": 1,
    "title": "Papīra rožu pušķis",
    "category": "Dekori",
    "cost": "3–7 €",
    "materials": "Rozā un zaļš biezais papīrs, šķēres, zīmulis, līme, floristikas stieple vai koka iesmiņi, zaļā floristikas lente, dekoratīvais ietinamais papīrs.",
    "steps": [
          "Sagatavo darba vietu un materiālus. No papīra izgriez katrai rozei 8–12 ziedlapiņas trīs izmēros: mazas centram, vidējas vidusdaļai un lielākas ārējai kārtai. Izgriez arī dažas zaļas lapiņas.",
          "Ar zīmuli vai apaļu kociņu uzmanīgi ieloki katras ziedlapiņas augšējo malu uz āru. Pamatnē izveido nelielu iegriezumu, lai ziedlapiņas varētu pārklāties un iegūtu dabisku formu.",
          "No mazas papīra strēmeles satin ciešu pumpuru. Ap to pa vienai pielīmē mazākās ziedlapiņas, pēc tam vidējās un lielākās, katru nākamo kārtu nedaudz nobīdot.",
          "Piestiprini zieda pamatnei floristikas stiepli vai koka iesmiņu. Aptin kātiņu ar zaļo floristikas lenti un piestiprini izgrieztās lapas.",
          "Izgatavo vairākas rozes, ļauj līmei nožūt un sakārto ziedus dažādos augstumos. Sasien kātiņus, aptin pušķi ar dekoratīvo papīru un nostiprini ar lenti."
    ],
    "description": "Papīra rožu pušķis ir ilgtspējīga un personiska alternatīva grieztajiem ziediem. Izvēlies vienu vai vairākus toņus, veido katru rozi atsevišķi un sakārto ziedus pušķī, ko varēs saglabāt kā piemiņu.",
    "images": [commonsImage("Collection of Paper Flowers.jpg")],
    "time": "60–90 min",
    "imageCredits": [{"author":"Olugold","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Collection_of_Paper_Flowers.jpg"}],
    "stepImages": []
  },
  {
    "id": 2,
    "title": "Personalizēta apsveikuma kartīte",
    "category": "Kartītes",
    "cost": "1–3 €",
    "materials": "Biezs papīrs, krāsains kartons, līme, pildspalvas",
    "steps": [
          "Izvēlies stingru kartonu un sagriez to vajadzīgajā izmērā. Atzīmē viduslīniju ar lineālu un viegli ievelc locījuma vietu, lai locījums būtu taisns.",
          "Saloki kartīti uz pusēm un pārbaudi, vai malas sakrīt. Ja vēlies vairākslāņu dizainu, izgriez mazāku krāsaina papīra laukumu priekšpusei.",
          "Izgriez dekoratīvus elementus — ziedus, sirsniņas vai ģeometriskas formas. Pirms līmēšanas izkārto tos uz kartītes, lai atrastu līdzsvarotu kompozīciju.",
          "Pielīmē dekorus plānā līmes kārtā. Pievieno lentīti vai nelielu papīra akcentu, nepārslogojot kartītes priekšpusi.",
          "Kad līme nožuvusi, ieraksti apsveikumu iekšpusē un pārbaudi, vai kartīte brīvi aizveras."
    ],
    "description": "Ar rokām veidota apsveikuma kartīte ļauj pielāgot vēlējumu konkrētam cilvēkam. Izvēlies krāsas un motīvu, kas saņēmējam patīk, un atstāj vietu personiskam tekstam kartītes iekšpusē.",
    "images": [commonsImage("Handcrafted greeting card made by quilling red n white flowers.jpg")],
    "imageCredits": [{"author":"Mahakmittal","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Handcrafted_greeting_card_made_by_quilling_red_n_white_flowers.jpg"}],
    "stepImages": []
  },
  {
    "id": 3,
    "title": "Dekorēta stikla burciņa",
    "category": "Dekori",
    "cost": "1–4 €",
    "materials": "Tīra burciņa, aukla, krāsa, lentes",
    "steps": [
          "Noņem etiķeti, nomazgā burciņu ar siltu ūdeni un trauku mazgāšanas līdzekli. Pilnībā nosusini arī ārējo virsmu, lai līme un krāsa pieķertos vienmērīgi.",
          "Izlem, kuru daļu krāsosi un kuru aptīsi ar auklu. Ja krāso, uzklāj plānu kārtu ar stiklam piemērotu krāsu un ļauj tai nožūt atbilstoši ražotāja norādēm.",
          "Auklas sākumu nostiprini burciņas apakšējā vai vidusdaļā ar nelielu līmes pilienu. Tin auklu cieši blakus vijumam, ik pa laikam pievienojot līmi.",
          "Nostiprini auklas galu un pievieno dekoratīvu lenti, birku vai nelielu rotājumu. Pārliecinies, ka nekas neatdalās, viegli pavelkot auklu.",
          "Ļauj visiem materiāliem pilnībā sacietēt. Izmanto burciņu paredzētajam dekoratīvajam mērķim; neievieto tajā atklātu liesmu, ja materiāli nav tam īpaši paredzēti."
    ],
    "description": "Parasta stikla burciņa kļūst par vāzi, svečturi bez liesmas vai dāvanu trauku. Šajā pamācībā burciņa tiek dekorēta ar auklu un krāsu; izvēlies tikai tādus materiālus, kas paredzētajam lietojumam ir droši.",
    "images": [commonsImage("Mother's day gifts.jpg")],
    "imageCredits": [{"author":"Durova","license":"CC BY-SA 3.0","url":"https://commons.wikimedia.org/wiki/File:Mother%27s_day_gifts.jpg"}],
    "stepImages": []
  },
  {
    "id": 4,
    "title": "Pērļota rokassprādze",
    "category": "Rotas",
    "cost": "2–6 €",
    "materials": "Pērlītes, elastīgā aukla, šķēres",
    "steps": [
          "Izmēri plaukstas locītavu un pieskaiti apmēram 1–2 cm ērtai kustībai. Nogriez elastīgo auklu ar rezervi mezglam un izkārto pērlītes uz galda.",
          "Pirms vēršanas izveido vēlamo krāsu secību. Pārbaudi rakstu, saliekot pērlītes vienā rindā, un pārliecinies, ka caurumiņi der izvēlētajai auklai.",
          "Vienu auklas galu nostiprini ar līmlenti vai pirkstiem un saver pērlītes, ik pa laikam pielaikojot garumu. Nevelc auklu pārāk cieši.",
          "Kad visas pērlītes savērtas, saliec galus kopā un sasien dubultu ķirurga mezglu. Pirms nogriešanas viegli pavelc abus auklas galus, lai pārbaudītu mezgla stingrību.",
          "Paslēp mezglu tuvākās pērlītes caurumā, nogriez lieko auklu un vēlreiz pārbaudi, vai rokassprādze viegli uzvelkas un nav pārāk cieša."
    ],
    "description": "Pērļota rokassprādze ir vienkārši pielāgojama dāvana: vari izvēlēties saņēmēja iecienītākās krāsas, burtu pērlītes vai vienkāršu rakstu. Svarīgākais ir izmērīt plaukstas locītavu un stingri nostiprināt auklu.",
    "images": [commonsImage("A handmade beaded bracelets.jpg")],
    "imageCredits": [{"author":"Ccfashion16","license":"GFDL 1.2 / CC BY-SA 3.0","url":"https://commons.wikimedia.org/wiki/File:A_handmade_beaded_bracelets.jpg"}],
    "stepImages": []
  },
  {
    "id": 5,
    "title": "Foto atmiņu albums",
    "category": "Foto dāvanas",
    "cost": "4–10 €",
    "materials": "Albums, fotogrāfijas, uzlīmes, pildspalva",
    "steps": [
          "Izvēlies 10–20 fotogrāfijas un sakārto tās pēc notikuma vai laika. Izdrukā tās vienādā vai apzināti dažādos izmēros, atstājot pietiekamu malu līmēšanai.",
          "Pirms līmēšanas izkārto fotogrāfijas pa albuma lapām. Atstāj vietu virsrakstiem un īsiem pierakstiem; nepārblīvē vienu lapu ar pārāk daudziem attēliem.",
          "Piestiprini fotogrāfijas ar foto stūrīšiem vai albumam paredzētu līmi, lai attēlus varētu saglabāt nebojātus. Pārbaudi, vai lapas aizveroties nekas neķeras.",
          "Pievieno parakstus, datumus un nelielus stāstus par attēlos redzamo notikumu. Izmanto uzlīmes un krāsainu papīru tikai kā akcentus.",
          "Pāršķir visu albumu, pārliecinies, ka rotājumi ir stingri piestiprināti, un uz pirmās lapas uzraksti personisku veltījumu."
    ],
    "description": "Foto albums apkopo kopīgas atmiņas vienā pārdomātā dāvanā. Izvēlies fotogrāfijas, kas stāsta nelielu stāstu, un pievieno datumus, vietas vai īsus parakstus, lai albums būtu personisks.",
    "images": [commonsImage("Junk Journal pages and cover.jpg")],
    "imageCredits": [{"author":"Artisannie","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Junk_Journal_pages_and_cover.jpg"}],
    "stepImages": []
  },
  {
    "id": 6,
    "title": "Auduma maisiņš ar apdruku",
    "category": "Šūšana",
    "cost": "3–8 €",
    "materials": "Auduma maisiņš, tekstila krāsas, trafarets",
    "steps": [
          "Izmazgā vai izgludini maisiņu, ja auduma kopšanas etiķete to atļauj. Ievieto iekšpusē kartonu, lai krāsa neizspiestos uz otru pusi.",
          "Izvēlies trafaretu vai uzzīmē vienkāršu motīvu uz papīra. Nostiprini trafaretu uz auduma ar līmlenti, lai tas darba laikā nekustētos.",
          "Ar sūkli vai otu uzklāj tekstila krāsu plānā kārtā, virzoties no trafareta malām uz centru. Nepiesūc audumu ar krāsu, lai tā neizplūstu zem trafareta.",
          "Uzmanīgi noņem trafaretu, kamēr krāsa vēl nav pilnībā sacietējusi, un ļauj apdrukai nožūt horizontāli. Ievēro uz iepakojuma norādīto žūšanas laiku.",
          "Nostiprini krāsu tieši tā, kā norādījis ražotājs — dažām krāsām vajadzīga gludināšana caur audumu. Pirms dāvināšanas pārbaudi kopšanas norādes."
    ],
    "description": "Atkārtoti lietojams auduma maisiņš ar paša veidotu apdruku ir praktiska dāvana ikdienai. Izmanto tekstilam paredzētu krāsu un pirms lietošanas nostiprini to atbilstoši ražotāja norādēm.",
    "images": [commonsImage("Hakka-style floral print fabric tote bag.jpg")],
    "imageCredits": [{"author":"Mk2010","license":"CC BY-SA 3.0","url":"https://commons.wikimedia.org/wiki/File:Hakka-style_floral_print_fabric_tote_bag.jpg"}],
    "stepImages": []
  },
  {
    "id": 7,
    "title": "Dzijas pušķu dekors",
    "category": "Dekori",
    "cost": "2–5 €",
    "materials": "Dzija, kartons, šķēres, aukla",
    "steps": [
          "Izgriez no kartona taisnstūri vajadzīgajā pušķa garumā. Jo platāks kartons, jo garāks būs pušķis.",
          "Aptin dziju ap kartonu 20–40 reizes atkarībā no vēlamā biezuma. Tin vienmērīgi, bet ne pārāk cieši, lai dziju būtu viegli noņemt.",
          "Izver atsevišķu diega gabalu zem aptītās dzijas augšmalas un sasien vairākos stingros mezglos. Šis diegs veidos pušķa pakarināšanas cilpu.",
          "Noņem dziju no kartona un pārgriez apakšējo locījumu. Aptin atsevišķu diegu ap pušķa kakliņu un sasien tā, lai izveidotos apaļa galviņa.",
          "Apgriez galus vienādā garumā un izķemmē dziju ar pirkstiem. Pievieno auklu vai gredzentiņu, ja pušķis paredzēts kā piekariņš."
    ],
    "description": "Mīksti dzijas pušķi piešķir krāsu atslēgām, somai vai telpas dekoram. Vari kombinēt vairākus toņus un izveidot vienāda izmēra pušķu virteni vai atsevišķu piekariņu.",
    "images": [commonsImage("Sparkly pom poms.jpg")],
    "imageCredits": [{"author":"Mvolz","license":"CC0 1.0","url":"https://commons.wikimedia.org/wiki/File:Sparkly_pom_poms.jpg"}],
    "stepImages": []
  },
  {
    "id": 8,
    "title": "Paštaisīta grāmatzīme",
    "category": "Kartītes",
    "cost": "0,50–2 €",
    "materials": "Kartons, lentīte, uzlīmes, laminēšanas plēve pēc izvēles",
    "steps": [
          "Izgriez no bieza kartona taisnstūri aptuveni 5 × 15 cm vai izvēlies sev ērtu izmēru. Noapaļo stūrus, lai tie neplēstu grāmatas lapas.",
          "Izvēlies krāsas un motīvu. Uz vienas puses uzzīmē vai pielīmē dekoru, bet otru pusi atstāj rakstīšanai vai pievieno īsu vēlējumu.",
          "Ja izmanto līmi vai krāsu, ļauj tai pilnībā nožūt un pārliecinies, ka virsma nav lipīga. Pēc izvēles pārklāj grāmatzīmi ar caurspīdīgu laminēšanas plēvi.",
          "Ar caurumotāju izveido nelielu caurumu augšējā malā, pietiekami tālu no malas, lai kartons neplīstu.",
          "Izver lentīti caur caurumu, sasien mezglu un apgriez galus. Pārbaudi, vai mezgls netraucē grāmatas aizvēršanai."
    ],
    "description": "Paštaisīta grāmatzīme ir neliela, bet noderīga dāvana lasītājam. Izvēlies izturīgu kartonu, pievieno personisku motīvu un lentīti, kas palīdzēs grāmatzīmi ērti atrast.",
    "images": [commonsImage("Hand made bookmark.jpg")],
    "imageCredits": [{"author":"Zipig","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Hand_made_bookmark.jpg"}],
    "stepImages": []
  },
  {
    "id": 9,
    "title": "Smaržīgs skapja maisiņš",
    "category": "Šūšana",
    "cost": "2–5 €",
    "materials": "Auduma gabals, lavanda, diegs, lente",
    "steps": [
          "Izgriez divus vienāda izmēra auduma gabalus, piemēram, 12 × 15 cm. Saliec tos ar labo pusi uz iekšu un saspraud malas.",
          "Sašuj abas sānu malas un apakšu, augšmalu atstājot vaļā. Ja šuj ar rokām, izmanto mazus, ciešus dūrienus.",
          "Apgriez maisiņu uz labo pusi un uzmanīgi izstum stūrus. Pārbaudi šuves, vai nav atvērumu, pa kuriem izbirtu lavanda.",
          "Piepildi maisiņu aptuveni līdz divām trešdaļām ar pilnīgi kaltētiem lavandas ziediem. Nepiebāz pārāk cieši, lai maisiņš saglabātu mīkstu formu.",
          "Aizšuj augšmalu vai savelc to ar aukliņu. Pievieno lentīti un nelielu etiķeti ar dāvanas saņēmēja vārdu."
    ],
    "description": "Lavandas maisiņš piešķir skapim maigu aromātu un ir viegli pagatavojams no auduma atlikumiem. Izmanto pilnīgi izžāvētu lavandu un elpojošu audumu, lai saturs saglabātos sauss.",
    "images": [commonsImage("Lavender Sachets.jpg")],
    "imageCredits": [{"author":"Le Petit Poulailler","license":"CC BY 2.0","url":"https://commons.wikimedia.org/wiki/File:Lavender_Sachets.jpg"}],
    "stepImages": []
  },
  {
    "id": 10,
    "title": "Dekoratīva sveces apliece",
    "category": "Dekori",
    "cost": "1–4 €",
    "materials": "Stikla svečturis, aukla, dekoratīvas detaļas",
    "steps": [
          "Izvēlies stabilu, karstumizturīgu stikla trauku un rūpīgi notīri tā ārpusi. Pilnībā nosusini virsmu.",
          "Izmēri auklu vai dekoratīvo lenti un izmēģini kompozīciju bez līmes. Atstāj trauka augšmalu un iekšpusi brīvu.",
          "Uzklāj līmi nelielos posmos un aptin auklu ap trauka ārpusi. Katru vijumu piekārto cieši pie iepriekšējā, lai neveidotos spraugas.",
          "Nostiprini auklas galu un pievieno dekoru tikai trauka ārpusē. Ļauj līmei pilnībā nožūt un pārbaudi, vai nekas neatdalās.",
          "Ievieto LED sveci un pārbaudi, vai trauks stāv stabili. Neizmanto īstu liesmu, ja dekorējumam izmantota aukla, audums, papīrs vai parasta amatniecības līme."
    ],
    "description": "Dekoratīvs svečturis no stikla trauka rada mājīgu noskaņu. Drošībai šo projektu paredzi LED svecei; dekoratīva aukla, papīrs un līme nedrīkst atrasties atklātas liesmas tuvumā.",
    "images": [commonsImage("CandleHolder.jpg")],
    "imageCredits": [{"author":"Shane Cyrus","license":"CC BY-SA 3.0","url":"https://commons.wikimedia.org/wiki/File:CandleHolder.jpg"}],
    "stepImages": []
  },
  {
    "id": 11,
    "title": "Auklā mezglots sienas dekors",
    "category": "Dekori",
    "cost": "4–12 €",
    "materials": "Kokvilnas aukla, koka nūjiņa, šķēres",
    "steps": [
          "Nogriez vienu pamatnes auklu un vairākas darba auklas. Piestiprini pamatnes auklu pie koka nūjiņas, pēc tam pievieno darba auklas ar cilpas mezglu.",
          "Sadalī auklas pa pāriem vai četriniekiem atbilstoši izvēlētajam rakstam. Pārbaudi, lai visas darba auklas sākumā būtu aptuveni vienādā garumā.",
          "Izveido pirmo kvadrātmezglu: kreiso auklu pārliec pāri vidējām, labo auklu pāri kreisās auklas galam un zem vidējām, tad izvelc caur kreiso cilpu. Atkārto spoguļattēlā.",
          "Atkārto mezglus rindās, saglabājot vienādu atstarpi un spriegojumu. Ik pa laikam atkāpies soli atpakaļ un pārbaudi, vai raksts ir simetrisks.",
          "Kad sasniegts vēlamais garums, nostiprini pēdējo rindu un apgriez auklu galus vienādā vai viegli diagonālā līnijā. Piestiprini pakarināšanas auklu."
    ],
    "description": "Auklā mezglots sienas dekors jeb makramē veido faktūru no vienkāršiem mezgliem. Sāc ar nelielu izmēģinājuma gabalu, lai iemācītos vienmērīgi savilkt auklas, un tikai tad veido pilno rakstu.",
    "images": [commonsImage("Macrame.jpg")],
    "imageCredits": [{"author":"Henna","license":"CC BY-SA 1.0","url":"https://commons.wikimedia.org/wiki/File:Macrame.jpg"}],
    "stepImages": [],
    "stepImages": [null, null, commonsImage("Macrame Basic Knots.jpg")],
    "stepImageCredits": [null, null, {"author":"Stilfehler","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Macrame_Basic_Knots.jpg"}]
  },
  {
    "id": 12,
    "title": "Roku darināta matu gumija",
    "category": "Šūšana",
    "cost": "1–3 €",
    "materials": "Auduma strēmele, gumija, diegs",
    "steps": [
          "Izgriez auduma strēmeli aptuveni 10 × 45 cm un nogriez gumiju apmēram 18–22 cm garumā, pielāgojot to vajadzīgajam stingrumam.",
          "Saloki audumu gareniski ar labo pusi uz iekšu. Sašuj garo malu, veidojot cauruli, un atstāj galus vaļā.",
          "Apgriez cauruli uz labo pusi, izmantojot drošības adatu vai caurvērēju. Izgludini šuvi, ja auduma kopšanas norādes to atļauj.",
          "Piestiprini drošības adatu pie gumijas un izver gumiju caur auduma tuneli. Stingri pieturi otru gumijas galu, lai tas neievilktos iekšā.",
          "Sasien gumijas galus ar stingru mezglu vai sašuj tos kopā. Ievieto vienu auduma galu otrā un aizšuj atvērumu ar slēpto dūrienu."
    ],
    "description": "Auduma matu gumija jeb scrunchie ir ātri pagatavojama dāvana, kurai vari pieskaņot audumu saņēmēja stilam. Izvēlies vieglu, bet pietiekami izturīgu audumu un kvalitatīvu gumiju.",
    "images": [commonsImage("Scrunchy1.jpg")],
    "imageCredits": [{"author":"Durova","license":"CC BY-SA 3.0","url":"https://commons.wikimedia.org/wiki/File:Scrunchy1.jpg"}],
    "stepImages": []
  },
  {
    "id": 13,
    "title": "Dekorēts foto rāmis",
    "category": "Foto dāvanas",
    "cost": "2–6 €",
    "materials": "Vienkāršs rāmis, krāsa, gliemežvāki vai pogas",
    "steps": [
          "Izņem stiklu un fotogrāfiju no rāmja. Notīri rāmi no putekļiem un pārliecinies, ka virsma ir sausa.",
          "Ja vēlies mainīt krāsu, uzklāj rāmim plānu krāsas kārtu, kas piemērota tā materiālam. Ļauj nožūt un vajadzības gadījumā uzklāj otru kārtu.",
          "Izkārto pogas, gliemežvākus vai citus vieglus dekorus gar rāmja malām. Atstāj brīvu vietu, lai dekori neaizsegtu fotogrāfijas laukumu.",
          "Pielīmē dekorus pa vienam ar materiālam piemērotu līmi. Neuzklāj pārāk daudz līmes un noslauki tās pārpalikumu uzreiz.",
          "Pēc pilnīgas nožūšanas ievieto fotogrāfiju un stiklu atpakaļ. Pārbaudi, vai aizmugures stiprinājumi aizveras un rāmis droši turas."
    ],
    "description": "Vienkāršu foto rāmi var pārvērst par personisku piemiņas dāvanu ar krāsu, pogām, gliemežvākiem vai citiem viegliem dekoriem. Pirms līmēšanas izkārto detaļas, lai rāmis saglabā līdzsvarotu izskatu.",
    "images": [commonsImage("Handmade Embroidery photo Frame 🪡.jpg")],
    "imageCredits": [{"author":"Nihali Barman","license":"CC BY 4.0","url":"https://commons.wikimedia.org/wiki/File:Handmade_Embroidery_photo_Frame_%F0%9F%AA%A1.jpg"}],
    "stepImages": []
  },
  {
    "id": 14,
    "title": "Akmens ar laba vēlējumu",
    "category": "Dekori",
    "cost": "0,50–2 €",
    "materials": "Gluds akmens, akrila krāsas, otiņas, laka",
    "steps": [
          "Izvēlies gludu akmeni bez plaisām. Nomazgā to ar ūdeni un ļauj pilnībā nožūt; uz mitras virsmas krāsa var klāties nevienmērīgi.",
          "Ar zīmuli viegli iezīmē vēlamo simbolu, rakstu vai īsu vārdu. Ja nepieciešams, izmēģini kompozīciju uz papīra.",
          "Uzklāj pamata krāsu plānā kārtā un ļauj tai nožūt. Pēc tam ar smalku otiņu pievieno burtus vai detaļas.",
          "Pagaidi, līdz krāsa ir pilnīgi sausa. Ja izmanto laku, izvēlies ar akrila krāsu saderīgu produktu un uzklāj to labi vēdināmā vietā atbilstoši norādēm.",
          "Ļauj lakai pilnībā sacietēt un tikai tad iesaiņo akmeni. Ja tas paredzēts ārā, izvēlies laikapstākļiem piemērotu krāsu un pārklājumu."
    ],
    "description": "Gluds akmens ar uzgleznotu vēlējumu ir neliela, sirsnīga dāvana vai galda dekors. Izvēlies tīru, sausu akmeni un krāsas, kas piemērotas akmens virsmai.",
    "images": [commonsImage("Love painted Rock.jpg")],
    "imageCredits": [{"author":"Hai1 Crafts","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Love_painted_Rock.jpg"}],
    "stepImages": []
  },
  {
    "id": 15,
    "title": "Papīra tauriņu virtene",
    "category": "Dekori",
    "cost": "1–3 €",
    "materials": "Krāsains papīrs, diegs, šķēres",
    "steps": [
          "Izveido tauriņa šablonu uz stingrāka papīra un izgriez to. Izmanto šablonu, lai atzīmētu vairākus vienādus tauriņus krāsainajā papīrā.",
          "Izgriez tauriņus ar asām šķērēm un viegli saloki katru pa ķermeņa viduslīniju, lai spārni nedaudz paceltos.",
          "Sagatavo diegu vai tievu auklu. Atzīmē vienādus attālumus starp tauriņiem, lai virtene būtu līdzsvarota.",
          "Piestiprini tauriņus pie diega ar nelielu līmlentes gabaliņu aizmugurē vai ar diega cilpiņu. Pārliecinies, ka tie karājas pareizajā virzienā.",
          "Pievieno virtenes galos cilpas pakarināšanai un pārbaudi, vai tauriņi ir vienmērīgi izvietoti. Pakarini prom no siltuma avotiem un atklātas liesmas."
    ],
    "description": "Papīra tauriņu virtene ir viegls telpas dekors svētkiem vai bērnistabai. Izvēlies saskaņotus papīra toņus un veido tauriņus vienādā izmērā, lai virtene izskatītos glīti.",
    "images": [commonsImage("Paper butterfly.jpg")],
    "imageCredits": [{"author":"Swethasakthivel","license":"CC0 1.0","url":"https://commons.wikimedia.org/wiki/File:Paper_butterfly.jpg"}],
    "stepImages": []
  },
  {
    "id": 16,
    "title": "Pašdarināta dāvanu kastīte",
    "category": "Iesaiņošana",
    "cost": "1–4 €",
    "materials": "Biezs kartons, lineāls, līme, lente",
    "steps": [
          "Izmēri dāvanu un uzzīmē kastītes šablonu ar pamatni un četrām malām. Pievieno līmēšanas atlokus un pārbaudi izmēru, salokot papīra izmēģinājumu.",
          "Pārnes šablonu uz bieza kartona un ar lineālu atzīmē visas locījuma līnijas. Ar neasu locīšanas rīku viegli ievelc līnijas, lai kartons locītos taisni.",
          "Izgriez ārējo kontūru un uzmanīgi saloki malas uz iekšpusi. Pārliecinies, ka stūri satiekas bez pārklāšanās.",
          "Uzklāj līmi uz atloku iekšpuses, salīmē kastītes stūrus un pieturi, līdz savienojums nostiprinās. Pirms turpināšanas ļauj līmei nožūt.",
          "Izgatavo vāku, ja tas paredzēts, un pievieno lenti vai birku. Ievieto dāvanu tikai tad, kad kastīte ir stingra un pilnībā sausa."
    ],
    "description": "Pašdarināta dāvanu kastīte ļauj pielāgot iesaiņojumu dāvanas izmēram un krāsām. Precīzi locījumi un stingrs kartons palīdz kastītei saglabāt formu.",
    "images": [commonsImage("Valentine's day gift box.jpg")],
    "imageCredits": [{"author":"Olugold","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Valentine%27s_day_gift_box.jpg"}],
    "stepImages": []
  },
  {
    "id": 17,
    "title": "Adīts krūzes paliktnis",
    "category": "Šūšana",
    "cost": "2–5 €",
    "materials": "Bieza dzija, adāmadatas vai tamboradata",
    "steps": [
          "Izvēlies kokvilnas dziju un adāmadatas vai tamboradatu, kas atbilst dzijas biezumam. Sagatavo nelielu paraudziņu, lai noteiktu vajadzīgo izmēru.",
          "Tamborē vai ada kvadrātu vai apli aptuveni 10–12 cm platumā. Centies saglabāt vienādu valdziņu spriegojumu, lai paliktnis neviļņotos.",
          "Pabeidz pēdējo rindu un nostiprini pavedienu. Ar adatu ievelc dzijas galu vairākos valdziņos, lai tas neatirtu.",
          "Ja paliktnis ir sarullējies, samitrini vai izgludini to tikai atbilstoši dzijas etiķetes kopšanas norādēm. Neizmanto pārāk augstu temperatūru.",
          "Pārbaudi, vai paliktnis guļ plakani un ir pietiekami plats krūzei. Pievieno nelielu kartīti ar kopšanas ieteikumu."
    ],
    "description": "Tamborēts vai adīts krūzes paliktnis pasargā galdu no mitruma un karstuma pēdām. Izvēlies kokvilnas dziju, kas labi uzsūc mitrumu un ir piemērota regulārai kopšanai.",
    "images": [commonsImage("Coasterbox.jpg")],
    "imageCredits": [{"author":"Durova","license":"CC BY-SA 3.0","url":"https://commons.wikimedia.org/wiki/File:Coasterbox.jpg"}],
    "stepImages": []
  },
  {
    "id": 18,
    "title": "Tamborēts atslēgu piekariņš",
    "category": "Rotas",
    "cost": "1–4 €",
    "materials": "Dzija, tamboradata, pildījums, metāla riņķis",
    "steps": [
          "Izvēlies vienkāršu formu un atbilstošu dziju. Sāc ar slīdošo mezglu un notamborē pamatni atbilstoši izvēlētajam rakstam.",
          "Veido nākamās kārtas, palielinot vai samazinot valdziņu skaitu, lai iegūtu vajadzīgo formu. Ik pa laikam pārbaudi izmēru pret atslēgu riņķi.",
          "Ja veido pildītu figūriņu, ievieto nelielu daudzumu pildījuma, pirms pilnībā aizver pēdējo atvērumu. Nepārpildi, lai šuves neizstieptos.",
          "Aizver atvērumu un nostiprini pavediena galu, ievelkot to vairākos valdziņos. Pārbaudi, vai nav vaļīgu cilpu.",
          "Ar izturīgu diegu vai metāla savienotāju piestiprini figūriņu pie atslēgu riņķa. Stingri pavelc, lai pārliecinātos, ka stiprinājums turas."
    ],
    "description": "Tamborēts atslēgu piekariņš ir neliela rota, ko var izveidot zieda, sirsniņas vai citas vienkāršas formas veidā. Izvēlies izturīgu dziju un stingri nostiprini metāla riņķi.",
    "images": [commonsImage("Rafflesia flower crochet.jpg")],
    "imageCredits": [{"author":"Enziee","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Rafflesia_flower_crochet.jpg"}],
    "stepImages": []
  },
  {
    "id": 19,
    "title": "Personalizēta krūze ar marķieri",
    "category": "Virtuve",
    "cost": "3–8 €",
    "materials": "Keramikas krūze, porcelāna marķieris",
    "steps": [
          "Izvēlies gludu, nebojātu keramikas krūzi. Nomazgā to un attauko ārējo virsmu, pēc tam pilnībā nosusini.",
          "Ar papīru izmēģini zīmējuma izmēru un novietojumu. Ja vajag, viegli atzīmē vadlīnijas ar zīmuli vietā, kuru vēlāk var notīrīt.",
          "Ar porcelāna marķieri lēnām uzzīmē motīvu. Atstāj brīvu krūzes malu un iekšpusi, kur pieskaras lūpas vai dzēriens.",
          "Ļauj krāsai nožūt tik ilgi, cik norādīts marķiera instrukcijā. Ja nepieciešama cepšana cepeškrāsnī, ievēro tieši ražotāja temperatūru un laiku.",
          "Pēc nostiprināšanas ļauj krūzei atdzist un ievēro kopšanas norādes. Ja marķieris nav paredzēts saskarei ar pārtiku, zīmē tikai uz ārējās virsmas un prom no dzeršanas malas."
    ],
    "description": "Personalizēta krūze ir ikdienā lietojama dāvana ar paša izvēlētu zīmējumu vai uzrakstu. Izmanto tikai porcelānam paredzētu marķieri un ievēro tā nostiprināšanas un mazgāšanas norādes.",
    "images": [commonsImage("A coffee cup hand painted.jpg")],
    "imageCredits": [{"author":"Pixloom","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:A_coffee_cup_hand_painted.jpg"}],
    "stepImages": []
  },
  {
    "id": 20,
    "title": "Dabīgu materiālu vainadziņš",
    "category": "Dekori",
    "cost": "3–8 €",
    "materials": "Zariņi, aukla, kaltēti augi, stieple",
    "steps": [
          "Sagatavo pamatni no lokaniem zariem vai izmanto gatavu vainaga pamatni. Izveido apli vajadzīgajā diametrā un nostiprini galus ar floristikas stiepli.",
          "Sagrupē kaltētos augus nelielos pušķīšos. Pirms piestiprināšanas izkārto tos uz pamatnes, lai izvēlētos virzienu un krāsu līdzsvaru.",
          "Piestiprini pirmo augu pušķīti ar stiepli vai auklu, tad nākamo liec pāri iepriekšējā kātiem, lai stiprinājumi paliktu paslēpti.",
          "Turpini apkārt vainagam vienā virzienā. Pārbaudi, vai dekors ir līdzsvarots un nekas nav pārāk smags vienā pusē.",
          "Izveido pakarināšanas cilpu no auklas vai lentes un stingri nostiprini to pie pamatnes. Vainagu glabā sausā vietā, prom no atklātas liesmas."
    ],
    "description": "Dabīgu materiālu vainadziņš piešķir mājoklim sezonālu noskaņu. Izmanto lokanus zarus, kaltētus augus un vieglu pamatni; savāc materiālus atbildīgi un neņem aizsargājamus augus.",
    "images": [commonsImage("Flower wreath, Brockhagen.jpg")],
    "imageCredits": [{"author":"Gerda Arendt","license":"CC0 1.0","url":"https://commons.wikimedia.org/wiki/File:Flower_wreath,_Brockhagen.jpg"}],
    "stepImages": []
  },
  {
    "id": 21,
    "title": "Kaltētu ziedu grāmatzīme",
    "category": "Kartītes",
    "cost": "1–4 €",
    "materials": "Kaltēti ziedi, kartons, caurspīdīga plēve",
    "steps": [
          "Izvēlies mazus, plakanus ziedus un lapas. Ievieto tos starp absorbējoša papīra loksnēm un noslogo ar smagu grāmatu, līdz tie pilnībā izžuvuši.",
          "Izgriez stingra kartona pamatni grāmatzīmes formā. Pirms līmēšanas izkārto kaltētos augus un izlem, kur paliks brīva vieta.",
          "Ar pinceti pārvieto ziedus uz kartona un nostiprini ar nelielu daudzumu caurspīdīgas līmes, kas pēc nožūšanas nekļūst dzeltena.",
          "Pārklāj grāmatzīmi ar caurspīdīgu laminēšanas plēvi vai ievieto laminēšanas kabatiņā. Ja izmanto laminatoru, pārliecinies, ka ziedi ir pilnīgi sausi.",
          "Apgriez malas, atstājot nelielu vienmērīgu apmali, un izveido caurumu lentītei. Pievieno lentīti un pārbaudi, vai malas nav asas."
    ],
    "description": "Kaltētu ziedu grāmatzīme saglabā nelielu dabas detaļu starp grāmatas lapām. Izvēlies pilnīgi sausus, plakanus ziedus un nostiprini tos tā, lai grāmatzīme būtu gluda un izturīga.",
    "images": [commonsImage("Pressed flower.jpg")],
    "imageCredits": [{"author":"Geo Lightspeed7","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Pressed_flower.jpg"}],
    "stepImages": [commonsImage("Pressed flower.jpg")],
    "stepImageCredits": [{"author":"Geo Lightspeed7","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Pressed_flower.jpg"}]
  },
  {
    "id": 22,
    "title": "Auklā ietīta vāze",
    "category": "Dekori",
    "cost": "2–6 €",
    "materials": "Stikla pudele, aukla, līme",
    "steps": [
          "Izvēlies stabilu stikla pudeli vai vāzi, noņem etiķeti, nomazgā un pilnībā nosusini. Pārliecinies, ka stiklam nav plaisu.",
          "Izvēlies auklas veidu un krāsu. Pieliec auklas galu pudeles apakšā un atzīmē vietu, kur sāksi tinumu.",
          "Uzklāj līmi nelielā posmā pie pamatnes un piespied auklas galu. Tin auklu cieši, katru nākamo vijumu novietojot blakus iepriekšējam.",
          "Turpini pa posmiem uz augšu, uzklājot līmi tikai tik daudz, cik vari apstrādāt pirms tās nožūšanas. Pārbaudi, lai vijumi būtu taisni.",
          "Nostiprini auklas galu pudeles augšdaļā un pievieno nelielu dekoru. Ļauj pilnībā nožūt un izmanto vāzi ar ūdeni tikai tad, ja dekorējums netraucē trauka iekšpusei un līme ir ūdensdroša."
    ],
    "description": "Auklā ietīta vāze piešķir stikla pudelei jaunu izskatu un izmanto mājās pieejamus materiālus. Tin auklu vienmērīgi, lai starp vijumiem nepaliktu spraugas.",
    "images": [commonsImage("Valentine's Day bottle craft.jpg")],
    "imageCredits": [{"author":"Olugold","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Valentine%27s_Day_bottle_craft.jpg"}],
    "stepImages": []
  },
  {
    "id": 23,
    "title": "Paštaisīts vannas sāls",
    "category": "Pašaprūpe",
    "cost": "2–5 €",
    "materials": "Epsoma vai vannas sāls, trauks, kaltēti augi",
    "steps": [
          "Nomazgā un pilnībā izžāvē trauku ar vāku. Sagatavo vannas vai Epsoma sāli, tīru karoti un nelielu daudzumu kaltētu augu.",
          "Ielej sāli bļodā un pārbaudi, vai tajā nav svešķermeņu vai mitruma. Ja izmanto dažādu graudu sāļus, samaisi tos vienmērīgi.",
          "Pievieno nelielu daudzumu kaltētu lavandas vai rožu ziedlapiņu un rūpīgi samaisi. Nelieto nepārbaudītas ēterisko eļļu devas; ja tās pievieno, ievēro drošas lietošanas norādes.",
          "Pārliec maisījumu sausajā traukā, neaizpildot to līdz pašai malai. Cieši aizskrūvē vāku, lai iekšā nenokļūtu mitrums.",
          "Pievieno etiķeti ar sastāvdaļām, pagatavošanas datumu un norādi, ka maisījums paredzēts tikai vannai, nevis lietošanai uzturā."
    ],
    "description": "Vannas sāls maisījums ir vienkārša pašaprūpes dāvana, ko var skaisti iesaiņot stikla traukā. Lieto tīrus, sausus materiālus, norādi visas sastāvdaļas un izvairies no smaržvielām, ja nezini saņēmēja jutīgumu vai alerģijas.",
    "images": [commonsImage("Bath salts in mason jar with pink flowers and blue cosmetic bag (26214964983).jpg")],
    "imageCredits": [{"author":"Personal Creations","license":"CC BY 2.0","url":"https://commons.wikimedia.org/wiki/File:Bath_salts_in_mason_jar_with_pink_flowers_and_blue_cosmetic_bag_(26214964983).jpg"}],
    "stepImages": []
  },
  {
    "id": 24,
    "title": "Dāvanu kuponu grāmatiņa",
    "category": "Papīra darbi",
    "cost": "0,50–2 €",
    "materials": "Papīrs, kartons, skavotājs, pildspalvas",
    "steps": [
          "Izdomā 5–10 kuponu idejas, piemēram, kopīgas brokastis, filmu vakaru vai palīdzību dārzā. Izvēlies tikai tādus solījumus, kurus tiešām vari izpildīt.",
          "Sagriez vienāda izmēra papīra lapas. Uz katras uzraksti vienu kupona piedāvājumu un, ja vajadzīgs, pievieno vietu datumam vai izmantošanas termiņam.",
          "Izveido vāku no biezāka kartona un uzraksti saņēmēja vārdu vai grāmatiņas nosaukumu. Izrotā vāku, bet atstāj tekstu salasāmu.",
          "Sakārto kuponus vienā secībā un izlīdzini malas. Sastiprini vienu malu ar skavotāju, lentīti vai diviem caurumiņiem un auklu.",
          "Pāršķir grāmatiņu, pārbaudi, vai visas lapas ir droši piestiprinātas, un pirmajā lapā ieraksti personisku novēlējumu."
    ],
    "description": "Dāvanu kuponu grāmatiņa piedāvā nevis priekšmetu, bet kopā pavadītu laiku vai palīdzību. Izdomā konkrētus, izpildāmus solījumus un noformē tos kā nelielu personalizētu kuponu komplektu.",
    "images": [commonsImage("Gutscheinkarten.jpg")],
    "imageCredits": [{"author":"joho345","license":"CC BY-SA 3.0","url":"https://commons.wikimedia.org/wiki/File:Gutscheinkarten.jpg"}],
    "stepImages": []
  },
  {
    "id": 25,
    "title": "Personalizēts atslēgu piekariņš no filca",
    "category": "Rotas",
    "cost": "1–4 €",
    "materials": "Filcs, diegs, adata, pildījums, riņķis",
    "steps": [
          "Uzzīmē vēlamo formu uz papīra un izgriez šablonu. Pārnes to uz filca divas reizes, lai iegūtu priekšpusi un aizmuguri.",
          "Uz priekšējās detaļas izšuj iniciāli vai nelielu motīvu. Izmanto kontrastējošu diegu un nostiprini diega galus filca aizmugurē.",
          "Saliec abas filca detaļas kopā un sašuj malas ar vienmērīgiem dūrieniem, atstājot nelielu atvērumu pildījumam.",
          "Ievieto nelielu daudzumu pildījuma, vienmērīgi sadalot to pa formu. Neaizpildi pārāk cieši, lai malas varētu glīti aizšūt.",
          "Aizšuj atvērumu un piestiprini metāla riņķi ar izturīgu diegu vai nelielu auduma cilpu. Pārbaudi stiprinājumu, pirms piekariņu lieto."
    ],
    "description": "Filca atslēgu piekariņš ir viegls un mīksts aksesuārs, ko var izveidot iniciāļa, sirsniņas vai cita simbola formā. Filcs neirst, tāpēc tas ir piemērots vienkāršai šūšanai ar rokām.",
    "images": [commonsImage("Key chain hand made.jpg")],
    "imageCredits": [{"author":"Priyamurugesan2306","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Key_chain_hand_made.jpg"}],
    "stepImages": []
  },
  {
    "id": 26,
    "title": "Mini sukulentu dāvana",
    "category": "Augi",
    "cost": "3–8 €",
    "materials": "Mazs pods, sukulents, augsne, dekoratīvi akmentiņi",
    "steps": [
          "Izvēlies podiņu ar drenāžas atveri un novieto zem tā paliktni. Pārbaudi, vai pods ir tīrs un nav saplaisājis.",
          "Ieber podā sukulentiem paredzētu substrātu. Izveido nelielu iedobi auga sakņu kamolam; parasts blīvs istabas augsnes maisījums var saglabāt pārāk daudz mitruma.",
          "Uzmanīgi izņem sukulentu no iepriekšējā poda, pieturot pie sakņu kamola, nevis raujot aiz lapām. Ievieto to sagatavotajā iedobē.",
          "Pieber substrātu ap saknēm un viegli nostiprini augu, neatstājot lapu pamatni ieraktu. Ja nepieciešams, pievieno plānu dekoratīvu akmentiņu kārtu, neaizsedzot drenāžu.",
          "Novieto podu gaišā vietā un nelaisti uzreiz, ja saknes ir bojātas vai substrāts jau mitrs. Pievieno kopšanas kartīti ar norādi laistīt tikai pēc augsnes izžūšanas."
    ],
    "description": "Mini sukulents dekoratīvā podiņā ir dzīva dāvana, kas neprasa sarežģītu kopšanu. Izvēlies podu ar drenāžas atveri un sukulentiem piemērotu substrātu, lai saknes neatrastos stāvošā ūdenī.",
    "images": [commonsImage("Cotyledon tomentosa (small) 01.jpg")],
    "imageCredits": [{"author":".Anja.","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Cotyledon_tomentosa_(small)_01.jpg"}],
    "stepImages": []
  },
  {
    "id": 27,
    "title": "Auduma maisiņš ar izšūtu iniciāli",
    "category": "Šūšana",
    "cost": "3–8 €",
    "materials": "Auduma maisiņš, izšūšanas diegs, adata",
    "steps": [
          "Izvēlies maisiņa vietu un burtu. Uzzīmē iniciāli uz ūdenī izzūdoša marķiera papīra vai viegli atzīmē to uz auduma.",
          "Ievieto audumu izšūšanas riņķī, lai tas būtu gluds, bet neizstiepts. Iever diegu adatā un nostiprini tā galu auduma aizmugurē.",
          "Izšuj burtu ar vienkāršu kātiņa dūrienu vai ķēdes dūrienu, veidojot vienāda garuma dūrienus pa iezīmēto līniju.",
          "Pabeidzot burtu, nostiprini diegu auduma aizmugurē ar dažiem maziem dūrieniem. Neatstāj garus, vaļīgus diega galus.",
          "Noņem marķiera pēdas atbilstoši tā instrukcijai un izgludini maisiņu no kreisās puses, ja auduma kopšanas norādes to atļauj."
    ],
    "description": "Auduma maisiņš ar izšūtu iniciāli ir personiska un praktiska dāvana. Vienkāršs burts kontrastējošā diegā izskatās eleganti un neprasa sarežģītu izšūšanas tehniku.",
    "images": [commonsImage("Embroidered Tote bag.jpg")],
    "imageCredits": [{"author":"Striving tranquil","license":"CC BY-SA 4.0","url":"https://commons.wikimedia.org/wiki/File:Embroidered_Tote_bag.jpg"}],
    "stepImages": []
  },
  {
    "id": 28,
    "title": "Papīra zvaigžņu dekors",
    "category": "Dekori",
    "cost": "1–3 €",
    "materials": "Papīrs, šķēres, līme, diegs",
    "steps": [
          "Izgriez no papīra vairākas vienāda izmēra zvaigznes. Izmanto šablonu, lai visas detaļas būtu vienādas un malas sakristu.",
          "Katru zvaigzni saloki pa viduslīniju, lai locījums būtu precīzs. Ja papīrs ir biezs, viegli iezīmē locījumu ar neasu rīku.",
          "Uzklāj plānu līmes kārtu vienas salocītās zvaigznes vienā pusē un pielīmē nākamo detaļu, saskaņojot malas un viduslīniju.",
          "Atkārto ar pārējām detaļām, līdz izveidojas telpiska zvaigzne. Pirms pēdējās malas aizlīmēšanas ievieto vidū diega cilpu pakarināšanai.",
          "Piespied savienojumus un ļauj līmei pilnībā nožūt. Atver zvaigznes spārnus un pārbaudi, vai tā karājas taisni."
    ],
    "description": "Papīra zvaigznes veido vieglu telpas dekoru svētkiem vai ikdienai. Salīmējot vairākas vienādas detaļas, zvaigzne iegūst telpisku formu un labi izskatās, karājoties pie loga.",
    "images": [commonsImage("PaperStar.jpg")],
    "imageCredits": [{"author":"Kate Ter Haar","license":"CC BY-SA 3.0","url":"https://commons.wikimedia.org/wiki/File:PaperStar.jpg"}],
    "stepImages": []
  },
  {
    "id": 29,
    "title": "Koka karotes dekorēšana",
    "category": "Virtuve",
    "cost": "2–5 €",
    "materials": "Koka karote, pārtikai droša apdare vai roktura krāsa",
    "steps": [
          "Izvēlies gludu, nebojātu koka karoti un noslauki to ar sausu drānu. Ja virsma ir raupja, viegli noslīpē tikai rokturi un notīri putekļus.",
          "Atzīmē dekorēšanas laukumu uz roktura, atstājot karotes bļodiņu un visas virsmas, kas saskaras ar ēdienu, bez amatniecības krāsas.",
          "Uzklāj rokturim piemērotu krāsu vai dekoratīvu rakstu plānās kārtās. Starp kārtām ļauj krāsai nožūt atbilstoši ražotāja norādēm.",
          "Ja karote paredzēta praktiskai lietošanai, pārklāj tikai ar pārtikai drošu, attiecīgajam pielietojumam paredzētu apdari. Parasta laka vai amatniecības krāsa nav pārtikai droša.",
          "Ļauj apdarei pilnībā sacietēt un pievieno birku ar kopšanas norādēm. Ja izmantotā krāsa nav sertificēta saskarei ar pārtiku, norādi, ka karote paredzēta tikai dekoram."
    ],
    "description": "Koka karotes rokturi var izrotāt ar vienkāršu rakstu, saglabājot karotes darba daļu tīru. Ja karote paredzēta ēdiena gatavošanai, izmanto tikai pārtikai drošu apdari un ievēro tās lietošanas ierobežojumus.",
    "images": [commonsImage("Yog'och qoshiq 7.png")],
    "imageCredits": [{"author":"AIDEPCUL","license":"CC BY 4.0","url":"https://commons.wikimedia.org/wiki/File:Yog%27och_qoshiq_7.png"}],
    "stepImages": []
  },
  {
    "id": 30,
    "title": "Draudzības aproce no diegiem",
    "category": "Rotas",
    "cost": "0,50–2 €",
    "materials": "Izšūšanas diegi, līmlente, šķēres",
    "steps": [
          "Izvēlies 3–6 izšūšanas diegu krāsas un nogriez katru aptuveni 70–90 cm garumā. Saliec diegus kopā, izlīdzini galus un sasien kopīgu mezglu, atstājot nelielu aukliņu sasiešanai.",
          "Nostiprini mezglu pie galda ar līmlenti vai piespraud pie stingra paliktņa. Izklāj diegus izvēlētajā krāsu secībā un turi tos atdalītus.",
          "Sāc ar kreiso ārējo diegu. Izveido divus mezglus ap nākamo diegu, katru reizi velkot darba diegu uz augšu, līdz mezgls pieguļ iepriekšējai rindai.",
          "Turpini ar to pašu darba diegu pāri nākamajiem diegiem, veidojot vienmērīgu diagonālu rindu. Nākamajā rindā izmanto jauno kreiso ārējo diegu un atkārto mezglu secību.",
          "Kad aproce sasniedz vajadzīgo garumu, sasien gala mezglu un sadali atlikušos diegus divās daļās, lai izveidotu pinumu vai aukliņas aizdarei. Apgriez galus un pielaiko aproci."
    ],
    "description": "Draudzības aproce no diegiem ir klasiska paša darināta dāvana, kuras rakstu vari pielāgot saņēmēja mīļākajām krāsām. Svarīgi nostiprināt diegus un mezglus vienādā spriegojumā, lai aproce veidotos taisna.",
    "images": [commonsImage("Beginning a friendship bracelet.jpg")],
    "imageCredits": [{"author":"Dicemanic","license":"CC BY 2.0","url":"https://commons.wikimedia.org/wiki/File:Beginning_a_friendship_bracelet.jpg"}],
    "stepImages": [],
    "stepImages": [null, null, null, commonsImage("Beginning a friendship bracelet.jpg")],
    "stepImageCredits": [null, null, null, {"author":"Dicemanic","license":"CC BY 2.0","url":"https://commons.wikimedia.org/wiki/File:Beginning_a_friendship_bracelet.jpg"}]
  }
]
const categories=["Visas idejas","Dekori","Kartītes","Rotas","Foto dāvanas","Šūšana","Iesaiņošana","Papīra darbi","Augi","Virtuve","Pašaprūpe"]

export default function Handmade(){
 const [query,setQuery]=useState('')
 const [category,setCategory]=useState('Visas idejas')
 const [communityIdeas,setCommunityIdeas]=useState([])
 const [currentUserId,setCurrentUserId]=useState('')
 const [isAdmin,setIsAdmin]=useState(false)
 const sharedId=new URLSearchParams(window.location.search).get('handmade')
 const [selected,setSelected]=useState(()=>crafts.find(x=>String(x.id)===String(sharedId))||null)
 const [showForm,setShowForm]=useState(false)
 const [sending,setSending]=useState(false)
 const [formError,setFormError]=useState('')
 const [formSuccess,setFormSuccess]=useState('')
 const [ideaImage,setIdeaImage]=useState(null)
 const [shareOpen,setShareOpen]=useState(false)
 const [shareNotice,setShareNotice]=useState('')
 const [ideaForm,setIdeaForm]=useState({title:'',description:'',category:'Dekori',cost:'',materials:'',steps:''})
 const allCrafts=[...crafts,...communityIdeas]
 useEffect(()=>{let alive=true;fetch('/api/community-handmade',{credentials:'same-origin'}).then(async response=>{const data=await response.json();if(!response.ok)throw new Error(data.error||'Neizdevās ielādēt kopienas idejas.');if(!alive)return;const mapped=(data.ideas||[]).map(x=>({...x,images:x.images||[x.image],image:x.image,cost:x.cost||'Nav norādītas',imageCredits:[]}));setCommunityIdeas(mapped);setCurrentUserId(data.currentUserId||'');setIsAdmin(!!data.isAdmin);if(sharedId){const found=[...crafts,...mapped].find(x=>String(x.id)===String(sharedId));if(found)setSelected(found)}}).catch(()=>{});return()=>{alive=false}},[])
 const visible=useMemo(()=>allCrafts.filter(x=>(category==='Visas idejas'||x.category===category)&&(x.title+' '+x.description+' '+x.category).toLocaleLowerCase('lv').includes(query.toLocaleLowerCase('lv'))),[query,category,communityIdeas])
 const open=x=>{setSelected(x);setShareOpen(false);setShareNotice('');window.scrollTo({top:0,behavior:'smooth'})}
 const updateIdeaField=(key,value)=>setIdeaForm(v=>({...v,[key]:value}))
 const reloadIdeas=async()=>{const response=await fetch('/api/community-handmade',{credentials:'same-origin'});const data=await response.json();if(!response.ok)throw new Error(data.error||'Neizdevās ielādēt idejas.');setCommunityIdeas((data.ideas||[]).map(x=>({...x,images:x.images||[x.image],image:x.image,cost:x.cost||'Nav norādītas',imageCredits:[]})));setCurrentUserId(data.currentUserId||'');setIsAdmin(!!data.isAdmin)}
 const submitIdea=async event=>{event.preventDefault();setFormError('');setFormSuccess('');if(!ideaImage){setFormError('Pievieno gatavās dāvanas fotoattēlu.');return}const steps=ideaForm.steps.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(!steps.length){setFormError('Apraksti vismaz vienu izgatavošanas soli.');return}const fd=new FormData();Object.entries(ideaForm).forEach(([key,value])=>fd.append(key,value));fd.set('steps',JSON.stringify(steps));fd.set('image',ideaImage);setSending(true);try{const response=await fetch('/api/community-handmade',{method:'POST',credentials:'same-origin',body:fd});const data=await response.json();if(!response.ok)throw new Error(data.error||'Neizdevās publicēt ideju.');setFormSuccess(data.message||'Tava ideja publicēta!');setIdeaForm({title:'',description:'',category:'Dekori',cost:'',materials:'',steps:''});setIdeaImage(null);await reloadIdeas();setShowForm(false)}catch(error){setFormError(error.message)}finally{setSending(false)}}
 const deleteIdea=async idea=>{if(!window.confirm('Vai tiešām dzēst savu ideju “'+idea.title+'”?'))return;try{const response=await fetch('/api/community-handmade?id='+encodeURIComponent(idea.id),{method:'DELETE',credentials:'same-origin'});const data=await response.json();if(!response.ok)throw new Error(data.error||'Neizdevās dzēst ideju.');setCommunityIdeas(items=>items.filter(item=>item.id!==idea.id));setSelected(null);setShareOpen(false)}catch(error){window.alert(error.message)}}
 const shareUrl=()=>{const destination=new URL('/', 'https://www.savējie.id.lv');destination.searchParams.set('section','handmade');destination.searchParams.set('handmade',String(selected.id));const share=new URL('/share',window.location.origin);share.searchParams.set('v','7');share.searchParams.set('refresh',Date.now().toString(36));share.searchParams.set('title',selected.title);share.searchParams.set('description',[selected.description,selected.cost&&('Izmaksas: '+selected.cost),selected.time&&('Izgatavošana: '+selected.time)].filter(Boolean).join(' · '));share.searchParams.set('image',selected.images?.[0]||selected.image||'');if(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||''))share.searchParams.set('mobile','1');share.searchParams.set('url',destination.toString());return {destination:destination.toString(),share:share.toString()}}
 const shareTo=async target=>{const links=shareUrl(),url=links.destination,shareUrlValue=links.share,caption='🎁 Apskati šo ideju Savējos: '+url;setShareOpen(false);if(target==='whatsapp'){window.open('https://wa.me/?text='+encodeURIComponent(caption+' '+shareUrlValue),'_blank','noopener,noreferrer');return}if(target==='facebook'){window.open('https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(shareUrlValue),'_blank','noopener,noreferrer');return}if(target==='messenger'){if(navigator.share){try{await navigator.share({title:selected.title,text:caption,url:shareUrlValue});return}catch(error){if(error?.name==='AbortError')return}}try{await navigator.clipboard.writeText(caption+' '+shareUrlValue)}catch{}window.open('https://www.messenger.com/','_blank','noopener,noreferrer');setShareNotice('Saite nokopēta. Ielīmē to Messenger sarunā — priekšskatījumā būs attēls un apraksts.');return}if(target==='copy'){try{await navigator.clipboard.writeText(shareUrlValue);setShareNotice('Idejas kopīgošanas saite nokopēta!')}catch{window.prompt('Nokopē ideju kopīgošanas saiti:',shareUrlValue)}return}const destinations={tiktok:'https://www.tiktok.com/',instagram:'https://www.instagram.com/'};try{await navigator.clipboard.writeText(caption+' '+shareUrlValue)}catch{}window.open(destinations[target]||'https://www.savējie.id.lv/','_blank','noopener,noreferrer');setShareNotice('Saite nokopēta. Pievieno to '+(target==='tiktok'?'TikTok':'Instagram')+' ierakstam vai ziņai.');}
 return <main className="sj-handmade">
 {selected?<div className="sj-handmade-detail">
  <div className="sj-handmade-detail-topbar"><button type="button" className="sj-handmade-back" onClick={()=>{setSelected(null);setShareOpen(false);if(new URLSearchParams(window.location.search).has('handmade')){const u=new URL(window.location.href);u.searchParams.delete('handmade');window.history.replaceState({},'',u.toString())}}}><ArrowLeft size={16}/> Atpakaļ pie idejām</button><div className="sj-handmade-share-wrap"><button type="button" className="sj-handmade-share-button" aria-label="Dalīties ar ideju" aria-expanded={shareOpen} onClick={()=>setShareOpen(v=>!v)}><MoreHorizontal size={20}/></button>{shareOpen&&<div className="sj-handmade-share-menu"><strong>Dalīties ar ideju</strong><button type="button" onClick={()=>shareTo('whatsapp')}>WhatsApp</button><button type="button" onClick={()=>shareTo('messenger')}>Messenger</button><button type="button" onClick={()=>shareTo('facebook')}>Facebook</button><button type="button" onClick={()=>shareTo('tiktok')}>TikTok</button><button type="button" onClick={()=>shareTo('instagram')}>Instagram</button><button type="button" onClick={()=>shareTo('copy')}><Copy size={14}/> Kopēt saiti</button>{selected.community&&(selected.user_id===currentUserId||isAdmin)&&<button type="button" className="danger" onClick={()=>deleteIdea(selected)}><Trash2 size={14}/> Dzēst savu ideju</button>}</div>}</div></div>{shareNotice&&<div className="sj-handmade-share-notice">{shareNotice}</div>}
  <section className="sj-handmade-detail-hero">
   {selected.images?.[0]?<><img src={selected.images[0]} alt={selected.title+' — gatavā darba fotogrāfija'}/>{selected.imageCredits?.[0]&&<a className="sj-handmade-photo-credit" href={selected.imageCredits[0].url} target="_blank" rel="noreferrer">Foto: {selected.imageCredits[0].author} · {selected.imageCredits[0].license}</a>}</>:<div className="sj-handmade-photo-pending"><Gift size={34}/><span>Gatavā darba fotogrāfija vēl jāpievieno</span></div>}
   <div className="sj-handmade-detail-shade"/>
   <div className="sj-handmade-detail-copy"><span>DĀVANAS PAŠU ROKĀM · {selected.category.toLocaleUpperCase('lv')}</span><h1>{selected.title}</h1><p>{selected.description}</p><div className="sj-handmade-meta"><span>Izmaksas: {selected.cost}</span></div></div>
  </section>
  <div className="sj-handmade-detail-grid">
   <section className="sj-handmade-panel"><span className="sj-handmade-kicker">SAGATAVO PIRMS SĀC</span><h2>Nepieciešamie materiāli</h2><ul className="sj-handmade-materials">{selected.materials.split(/\r?\n|,/).map((m,i)=><li key={i}><Check size={15}/>{m.trim()}</li>)}</ul><div className="sj-handmade-cost"><b>Aptuvenās izmaksas</b><strong>{selected.cost}</strong><small>Atkarīgas no izvēlētajiem materiāliem un tā, kas jau ir mājās.</small></div></section>
   <section className="sj-handmade-panel"><span className="sj-handmade-kicker">PILNA PAMĀCĪBA</span><h2>Pagatavošanas instrukcija</h2><ol>{selected.steps.map((s,i)=><li key={i}><span>{String(i+1).padStart(2,'0')}</span><p>{s}</p></li>)}</ol></section>
  </div>
  <section className="sj-handmade-extra-help"><div><span className="sj-handmade-kicker">VAJAG VĒL SKAIDROJUMU?</span><h2>Vēlies redzēt, kā to dara?</h2><p>Ja ar rakstisko instrukciju nepietiek, vari sameklēt papildu video pamācības šīs idejas izgatavošanai.</p></div><a href={"https://www.youtube.com/results?search_query="+encodeURIComponent(selected.title+" pamācība kā pagatavot")} target="_blank" rel="noreferrer">Meklēt video pamācību <ArrowRight size={16}/></a></section>
 </div>:<>
  <section className="sj-handmade-hero"><div className="sj-handmade-hero-copy"><span className="sj-handmade-kicker">RADOŠAS IDEJAS TAVIEM CILVĒKIEM</span><h1>Dāvanas <em>pašu rokām</em></h1><p>Atrodi iedvesmu, izveido ko īpašu un iepriecini savējos ar paša gatavotu dāvanu.</p><div className="sj-handmade-stats"><span><Gift size={15}/> {allCrafts.length} idejas</span><span><Sparkles size={15}/> Ar skaidrām instrukcijām</span><span><Heart size={15}/> No sirds</span></div></div><div className="sj-handmade-hero-photo">{crafts[0].images?.[0]?<img src={crafts[0].images[0]} alt="Papīra ziedu pušķis"/>:<div className="sj-handmade-photo-pending">Dāvanas pašu rokām</div>}</div></section>
  <div className="sj-handmade-toolbar"><label><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Meklē dāvanu ideju…"/></label><div className="sj-handmade-filters">{categories.map(c=><button type="button" key={c} className={category===c?'active':''} onClick={()=>setCategory(c)}>{c}</button>)}</div></div>
  <section className="sj-handmade-community-cta"><div><span className="sj-handmade-kicker">TAVA RADOŠĀ IDEJA VAR IEDVESMOT CITUS</span><h2>Padalies ar savu darinājumu</h2><p>Pievieno fotogrāfiju, materiālus un izgatavošanas soļus — iedvesmo arī citus Savējos.</p></div><button type="button" onClick={()=>{setShowForm(v=>!v);setFormError('');setFormSuccess('')}}><Plus size={18}/>{showForm?'Aizvērt formu':'Pievienot savu ideju'}</button></section>
  {formSuccess&&<div className="sj-handmade-form-success">{formSuccess}</div>}
  {showForm&&<form className="sj-handmade-form" onSubmit={submitIdea}>
   <div className="sj-handmade-form-heading"><div><span>DALIES AR SAVU ROKU DARBU</span><h2>Pievieno savu ideju</h2><p>Apraksti dāvanu un pievieno tās fotogrāfiju.</p></div><button type="button" onClick={()=>setShowForm(false)} aria-label="Aizvērt"><X/></button></div>
   <div className="sj-handmade-form-grid">
    <label>Idejas nosaukums<input required minLength="3" maxLength="90" value={ideaForm.title} onChange={e=>updateIdeaField('title',e.target.value)} placeholder="Piemēram, Pašdarināta foto rāmīša dāvana"/></label>
    <label>Kategorija<select value={ideaForm.category} onChange={e=>updateIdeaField('category',e.target.value)}>{categories.filter(x=>x!=='Visas idejas').map(x=><option key={x}>{x}</option>)}</select></label>
    <label className="wide">Apraksts<textarea required minLength="10" maxLength="500" rows="3" value={ideaForm.description} onChange={e=>updateIdeaField('description',e.target.value)} placeholder="Pastāsti, kā izskatās dāvana un kam tā varētu patikt."/></label>
    <label>Materiālu izmaksas (pēc izvēles)<input maxLength="60" value={ideaForm.cost} onChange={e=>updateIdeaField('cost',e.target.value)} placeholder="Piemēram, 3–5 €"/></label>
    <label className="wide">Nepieciešamie materiāli<textarea required minLength="3" maxLength="2000" rows="4" value={ideaForm.materials} onChange={e=>updateIdeaField('materials',e.target.value)} placeholder={'Papīrs\nŠķēres\nLīme\nDekoratīva lente'}/><small>Katru materiālu vari rakstīt atsevišķā rindā.</small></label>
    <label className="wide">Pagatavošanas instrukcija<textarea required rows="6" value={ideaForm.steps} onChange={e=>updateIdeaField('steps',e.target.value)} placeholder={'Sagatavo visus nepieciešamos materiālus.\nIzgriez un salīmē galvenās detaļas.\nPievieno dekorus un ļauj nožūt.'}/><small>Katru izgatavošanas soli raksti jaunā rindā.</small></label>
    <label className="wide sj-handmade-upload"><span><Gift size={17}/> Gatavās dāvanas fotogrāfija</span><input required type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setIdeaImage(e.target.files?.[0]||null)}/><small>{ideaImage?ideaImage.name:'Pievieno savu fotoattēlu (JPG, PNG vai WEBP, līdz 8 MB). Izmanto tikai savu vai publicēšanai atļautu fotogrāfiju.'}</small></label>
   </div>
   {formError&&<p className="sj-handmade-form-error">{formError}</p>}
   <p className="sj-handmade-form-note">Pievienošana ir bez maksas visiem lietotājiem. Tava ideja būs redzama 30 dienas un pēc tam automātiski tiks dzēsta.</p>
   <button className="sj-handmade-submit" type="submit" disabled={sending}>{sending?'Publicē...':'Publicēt ideju'}</button>
  </form>}
  <div className="sj-handmade-section-head"><div><span>IEDVESMOJIES UN RADI</span><h2>Dāvanu idejas</h2></div><small>{visible.length} no {allCrafts.length} idejām</small></div>
  <div className="sj-handmade-grid">{visible.map(x=><article className="sj-handmade-card" key={x.id}><button type="button" className="sj-handmade-card-image" onClick={()=>open(x)} aria-label={'Atvērt ideju '+x.title}>{x.images?.[0]?<><img src={x.images[0]} alt={x.title} loading="lazy"/>{x.imageCredits?.[0]&&<small className="sj-handmade-card-credit">Foto: {x.imageCredits[0].author}</small>}</>:<div className="sj-handmade-card-photo-pending"><Gift size={25}/><span>Fotogrāfija tiek sagatavota</span></div>}</button><button type="button" className="sj-handmade-card-copy" onClick={()=>open(x)}><span className="sj-handmade-card-tag">{x.category}</span><h3>{x.title}</h3><p>{x.description}</p><span className="sj-handmade-card-meta"><span><Gift size={14}/>{x.cost}</span></span></button><button type="button" className="sj-handmade-open-link" onClick={()=>open(x)}>Apskatīt ideju <span>→</span></button></article>)}</div>
  {visible.length===0&&<div className="sj-handmade-empty">Nevienu ideju neatradām. Pamēģini citu meklēšanas vārdu.</div>}
 </>}
 </main>
}