import React, { useMemo, useState } from 'react';
import { Sparkles, Search, Moon, Sun, Star, BookOpen, Gem, Orbit, Compass, ChevronRight, RotateCcw, Info } from 'lucide-react';

const major = [
['Muļķis','0','🧳','Jauns sākums, brīvība, uzticēšanās dzīves ceļam.','Aicinājums izmēģināt ko jaunu, saglabājot veselīgu piesardzību.','Pārsteidzība, neapdomība vai bailes spert pirmo soli.'],
['Burvis','I','🪄','Griba, prasmes, radošums un spēja izmantot pieejamos resursus.','Tev ir vairāk iespēju, nekā sākumā šķiet.','Neizmantots potenciāls, manipulācija vai izklaidība.'],
['Augstā priesteriene','II','🌙','Intuīcija, klusums, noslēpumi un iekšējā gudrība.','Ieklausies sevī un nesteidzies ar secinājumiem.','Apspiesta intuīcija, neskaidrība vai slēpta informācija.'],
['Imperatore','III','🌿','Radošums, rūpes, auglība un pārpilnība.','Dod vietu idejām un rūpēm par sevi un citiem.','Pārmērīga kontrole, radošs sastingums vai sevis atstāšana novārtā.'],
['Imperators','IV','👑','Struktūra, atbildība, stabilitāte un robežas.','Sakārto plānu un uzņemies atbildību par savu izvēli.','Stingrība, autoritārisms vai kontroles zaudēšanas bailes.'],
['Hierofants','V','📜','Tradīcijas, mācīšanās, vērtības un kopiena.','Meklē zināšanas un izvērtē, kuras tradīcijas tev der.','Dogmatisms, ierobežojoši noteikumi vai savas balss apslāpēšana.'],
['Mīlētāji','VI','💞','Attiecības, saskaņa, izvēle un vērtību saderība.','Izvēlies saskaņā ar savām patiesajām vērtībām.','Pretrunas, neizlēmība vai nesaskaņa starp vēlmēm un rīcību.'],
['Rati','VII','🏇','Virzība, apņēmība, disciplīna un mērķtiecība.','Koncentrējies uz mērķi un virzi enerģiju vienā virzienā.','Steiga, kontroles trūkums vai pretēji spēki.'],
['Spēks','VIII','🦁','Drosme, pacietība, līdzjūtība un iekšējais spēks.','Maigums un pašsavaldība var būt iedarbīgāki par spiedienu.','Paššaubas, impulsivitāte vai izsīkums.'],
['Vientuļnieks','IX','🏮','Pašizziņa, pārdomas, gudrība un apzināta vientulība.','Atvēli laiku klusumam un savām atbildēm.','Noslēgšanās, vientulība vai izvairīšanās no palīdzības.'],
['Laimes rats','X','☸️','Cikli, pārmaiņas, iespējas un neparedzamība.','Apstākļi mainās; pielāgojies un pamani jaunas iespējas.','Pretestība pārmaiņām vai sajūta, ka viss atkārtojas.'],
['Taisnīgums','XI','⚖️','Godīgums, līdzsvars, sekas un atbildība.','Izvērtē faktus un rīkojies taisnīgi.','Neobjektivitāte, izvairīšanās no atbildības vai nelīdzsvarotība.'],
['Pakārtais','XII','🪢','Pauze, cita perspektīva, pieņemšana un atlaišana.','Pamēģini paskatīties uz situāciju no cita skatpunkta.','Iestrēgums, nevajadzīga upurēšanās vai vilcināšanās.'],
['Nāve','XIII','🦋','Noslēgums, pārvērtības un vieta jaunam sākumam.','Kāds posms var beigties, lai rastos vieta citam.','Pārmaiņu noliegšana vai turēšanās pie pagātnes.'],
['Mērenība','XIV','🏺','Līdzsvars, pacietība, saskaņošana un dziedinošs ritms.','Meklē vidusceļu un savieno atšķirīgo.','Pārmērības, nepacietība vai nesaskaņotas prioritātes.'],
['Velns','XV','⛓️','Pieķeršanās, kārdinājumi, ieradumi un ēnas puse.','Pamani, kas tevi ierobežo, un atgūsti izvēles brīvību.','Atkarību vai baiļu atpazīšana un iespēja pārraut vecu modeli.'],
['Tornis','XVI','⚡','Pēkšņa atklāsme, vecu konstrukciju sabrukums un patiesība.','Pārmaiņas var atklāt, kas vairs nav stabils.','Pārmaiņu atlikšana vai mēģinājums noturēt nepiemērotu kārtību.'],
['Zvaigzne','XVII','✨','Cerība, iedvesma, atjaunošanās un uzticēšanās.','Atjauno ticību sev un ļauj sev sapņot.','Vilšanās, nogurums vai grūtības saskatīt cerību.'],
['Mēness','XVIII','🌕','Sapņi, zemapziņa, emocijas un neskaidrība.','Ne viss ir redzams; pārbaudi faktus un ieklausies sajūtās.','Baiļu izgaismošana, neskaidrības mazināšanās vai ilūziju atmaskošana.'],
['Saule','XIX','☀️','Prieks, skaidrība, vitalitāte un panākumi.','Pamani labo un dalies savā enerģijā.','Pārmērīgs optimisms, nogurums vai prieka atlikšana.'],
['Tiesa','XX','📯','Atmoda, izvērtējums, aicinājums un piedošana.','Pārskati pagātni un izvēlies, ko ņemt līdzi nākotnē.','Paškritika, vilcināšanās vai nevēlēšanās sadzirdēt savu aicinājumu.'],
['Pasaule','XXI','🌍','Pabeigtība, sasniegums, integrācija un jauns cikls.','Novērtē paveikto un noslēdz iesākto.','Nepabeigts posms vai grūtības atzīt savu sasniegumu.']
];
const MAJOR_FILES = ["The Fool (Rider-Waite Smith tarot deck).png","The Magician (Rider-Waite Smith tarot deck).png","The High Priestess (Rider-Waite Smith tarot deck).png","The Empress (Rider-Waite Smith tarot deck).png","The Emperor (Rider-Waite Smith tarot deck).png","The Hierophant (Rider-Waite Smith tarot deck).png","The Lovers (Rider-Waite Smith tarot deck).png","The Chariot (Rider-Waite Smith tarot deck).png","Strength (Rider-Waite Smith tarot deck).png","The Hermit (Rider-Waite Smith tarot deck).png","Wheel of Fortune (Rider-Waite Smith tarot deck).png","Justice (Rider-Waite Smith tarot deck).png","The Hanged Man (Rider-Waite Smith tarot deck).png","Death (Rider-Waite Smith tarot deck).png","Temperance (Rider-Waite Smith tarot deck).png","The Devil (Rider-Waite Smith tarot deck).png","The Tower (Rider-Waite Smith tarot deck).png","The Star (Rider-Waite Smith tarot deck).png","The Moon (Rider-Waite Smith tarot deck).png","The Sun (Rider-Waite Smith tarot deck).png","Judgement (Rider-Waite Smith tarot deck).png","The World (Rider-Waite Smith tarot deck).png"];
const EN_RANKS = ['Ace','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Page','Knight','Queen','King'];
const EN_SUITS = { 'Zižļi':'Wands', 'Kausi':'Cups', 'Zobeni':'Swords', 'Pentakļi':'Pentacles' };
const commonsImage = filename => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(filename) + '?width=420';
const suits = [
{ name:'Zižļi', icon:'🔥', theme:'Radošums, darbība, iedvesma un uzņēmība', cards:[['Dūzis','Jauna dzirksts, ideja un entuziasms.'],['Divnieks','Plānošana, izvēles un plašāks redzējums.'],['Trijnieks','Izaugsme, pirmie rezultāti un apvāršņa paplašināšana.'],['Četrinieks','Svinības, mājas sajūta un stabils pamats.'],['Piecinieks','Sacensība, domstarpības un enerģijas sadursme.'],['Sešinieks','Atzinība, uzvara un sasnieguma novērtējums.'],['Septiņnieks','Savu pozīciju aizstāvēšana un neatlaidība.'],['Astoņnieks','Ātrums, ziņas un notikumu attīstība.'],['Deviņnieks','Izturība, piesardzība un pēdējais pārbaudījums.'],['Desmitnieks','Pārslodze un pārāk daudz pienākumu.'],['Pāžs','Ziņkāre, jauna interese un radošs sākums.'],['Bruņinieks','Drosmīga rīcība, piedzīvojums un steiga.'],['Karaliene','Pašpārliecība, siltums un neatkarīga radošā enerģija.'],['Karalis','Līderība, vīzija un iedvesmojoša vadība.']]},
{ name:'Kausi', icon:'💧', theme:'Emocijas, attiecības, intuīcija un līdzjūtība', cards:[['Dūzis','Jauna emocionāla iespēja, atvērtība un sirsnība.'],['Divnieks','Savstarpēja sapratne, partnerība un tuvība.'],['Trijnieks','Draudzība, kopā būšana un svinēšana.'],['Četrinieks','Pārdomas, garlaicība vai nepamanīta iespēja.'],['Piecinieks','Vilšanās, zaudējuma izjūta un sēras.'],['Sešinieks','Atmiņas, bērnības prieks un pagātnes saiknes.'],['Septiņnieks','Daudzas izvēles, fantāzijas un ilūzijas.'],['Astoņnieks','Aiziešana no tā, kas vairs nepiepilda.'],['Deviņnieks','Piepildījums, pateicība un vēlēšanās.'],['Desmitnieks','Ģimenes saskaņa, piederība un emocionāls piepildījums.'],['Pāžs','Jūtīgums, radoša ziņa un sirds atvērtība.'],['Bruņinieks','Romantika, piedāvājums un sekošana sirdij.'],['Karaliene','Empātija, intuīcija un emocionāla gudrība.'],['Karalis','Emocionāls briedums, līdzsvars un diplomātija.']]},
{ name:'Zobeni', icon:'🌬️', theme:'Domas, komunikācija, lēmumi un izaicinājumi', cards:[['Dūzis','Skaidrība, patiesība un jauna ideja.'],['Divnieks','Grūta izvēle un nepieciešamība ieraudzīt faktus.'],['Trijnieks','Sāpes, vilšanās un godīga emociju atzīšana.'],['Četrinieks','Atpūta, atjaunošanās un pauze domām.'],['Piecinieks','Konflikts, spriedze un jautājums par uzvaras cenu.'],['Sešinieks','Pāreja uz mierīgāku posmu un ceļš uz priekšu.'],['Septiņnieks','Stratēģija, piesardzība un godīguma pārbaude.'],['Astoņnieks','Ierobežojošas domas un sajūta, ka nav izejas.'],['Deviņnieks','Raizes, bezmiegs un pārdomu pārslodze.'],['Desmitnieks','Sāpīga noslēguma atzīšana un jauns sākums.'],['Pāžs','Ziņkāre, jautājumi un uzmanīga novērošana.'],['Bruņinieks','Tieša rīcība, ātri lēmumi un ass prāts.'],['Karaliene','Neatkarība, skaidras robežas un godīga valoda.'],['Karalis','Loģika, objektivitāte un pārdomāta autoritāte.']]},
{ name:'Pentakļi', icon:'🌱', theme:'Darbs, resursi, ķermenis un praktiskā dzīve', cards:[['Dūzis','Jauna praktiska iespēja un stabils sākums.'],['Divnieks','Prioritāšu līdzsvarošana un elastība.'],['Trijnieks','Sadarbība, prasmes un kvalitatīvs darbs.'],['Četrinieks','Drošība, uzkrājumi un pieķeršanās īpašumam.'],['Piecinieks','Trūkuma izjūta un atbalsta meklēšana.'],['Sešinieks','Dāsnums, palīdzība un līdzsvars došanā.'],['Septiņnieks','Pacietība, ieguldījuma izvērtēšana un gaidīšana.'],['Astoņnieks','Prakse, meistarība un rūpīgs darbs.'],['Deviņnieks','Patstāvība, komforts un nopelnīts baudījums.'],['Desmitnieks','Ilgtermiņa drošība, ģimene un mantojums.'],['Pāžs','Mācīšanās, jauns projekts un praktiska ziņa.'],['Bruņinieks','Uzticamība, disciplīna un konsekvence.'],['Karaliene','Rūpes par mājām, resursiem un labklājību.'],['Karalis','Praktiska gudrība, stabilitāte un atbildīga vadība.']]}
];
const SIGNS=[
['Auns','♈','21.03.–19.04.','Uguns','Marss','Drosme, iniciatīva un tiešums. Auns simbolizē sākuma enerģiju un vēlmi rīkoties.','Pacietība un ieklausīšanās citos palīdz līdzsvarot impulsivitāti.'],
['Vērsis','♉','20.04.–20.05.','Zeme','Venera','Stabilitāte, uzticamība un jutekliskums. Vērsis saistās ar komfortu un vērtībām.','Elastība palīdz pieņemt pārmaiņas un nepārvērst drošību spītībā.'],
['Dvīņi','♊','21.05.–20.06.','Gaiss','Merkurs','Ziņkāre, komunikācija un daudzpusība. Dvīņi simbolizē domu apmaiņu.','Koncentrēšanās un konsekvence palīdz nepazaudēt iesākto.'],
['Vēzis','♋','21.06.–22.07.','Ūdens','Mēness','Jūtīgums, rūpes un piederība. Vēzis saistās ar mājām un atmiņām.','Veselīgas robežas palīdz rūpēties arī par sevi.'],
['Lauva','♌','23.07.–22.08.','Uguns','Saule','Radošums, sirds siltums un pašizpausme. Lauva simbolizē drosmi būt redzamam.','Pazemība un citu novērtēšana stiprina līderību.'],
['Jaunava','♍','23.08.–22.09.','Zeme','Merkurs','Analītiskums, rūpība un vēlme palīdzēt. Jaunava saistās ar detaļām un kārtību.','Pieņemšana un atpūta palīdz mazināt perfekcionismu.'],
['Svari','♎','23.09.–22.10.','Gaiss','Venera','Sadarbība, diplomātija un harmonija. Svari simbolizē līdzsvara meklējumus.','Spēja pieņemt lēmumus palīdz nepazaudēt savas vajadzības.'],
['Skorpions','♏','23.10.–21.11.','Ūdens','Plutons / Marss','Dziļums, intensitāte un pārvērtības. Skorpions saistās ar noslēpumiem un uzticēšanos.','Atklātība un elastība palīdz nepārvērst piesardzību aizdomās.'],
['Strēlnieks','♐','22.11.–21.12.','Uguns','Jupiters','Brīvība, izpēte un plašs redzējums. Strēlnieks simbolizē zināšanu meklējumus.','Mērķtiecība un uzmanība detaļām palīdz īstenot idejas.'],
['Mežāzis','♑','22.12.–19.01.','Zeme','Saturns','Atbildība, pacietība un ambīcijas. Mežāzis saistās ar ilgtermiņa mērķiem.','Elastība un prieks par procesu palīdz izvairīties no pārmērīga stingruma.'],
['Ūdensvīrs','♒','20.01.–18.02.','Gaiss','Urāns / Saturns','Oriģinalitāte, neatkarība un kopienas idejas. Ūdensvīrs simbolizē jaunu skatījumu.','Emocionāla klātbūtne palīdz idejas savienot ar cilvēkiem.'],
['Zivis','♓','19.02.–20.03.','Ūdens','Neptūns / Jupiters','Iztēle, līdzjūtība un intuīcija. Zivis saistās ar simboliem un sapņu pasauli.','Robežas un praktiskums palīdz saglabāt līdzsvaru.']
];
const CRYSTALS=[
['Ametists','🟣','Violets kvarca paveids. Tradicionāli saistīts ar mieru, pārdomām un garīgumu.','Mohsa cietība 7; sargāt no ilgstošas tiešas saules, kas var izbalināt krāsu.'],
['Rozā kvarcs','🌸','Rozā kvarca paveids, ko simboliski saista ar maigumu, mīlestību un līdzjūtību.','Mohsa cietība 7; tīrīt ar maigu ūdeni un drānu.'],
['Kalnu kristāls','💎','Dzidrs kvarcs; daudzās tradīcijās simbolizē skaidrību un nodoma koncentrēšanu.','Mohsa cietība 7; izvairīties no triecieniem un straujām temperatūras maiņām.'],
['Citrīns','💛','Dzeltenīgs kvarcs, ko simboliski saista ar optimismu, radošumu un pārpilnību.','Daļa tirgū pieejamā citrīna ir termiski apstrādāts ametists.'],
['Labradorīts','🌌','Laukšpats ar krāsainu optisku mirdzumu; simboliski saistīts ar pārmaiņām un iztēli.','Mohsa cietība ap 6–6,5; sargāt no skrāpējumiem.'],
['Mēnessakmens','🌙','Laukšpats ar maigu gaismas efektu; saistīts ar mēness simboliku un cikliem.','Mohsa cietība ap 6–6,5; tīrīt saudzīgi.'],
['Karneols','🧡','Sarkanīgi oranžs halcedons; tradicionāli saistīts ar drosmi un radošu dzīvīgumu.','Mohsa cietība 6,5–7; sargāt no spēcīgiem triecieniem.'],
['Melnais turmalīns','🖤','Tumšs minerāls, ko mūsdienu kristālu praksēs simboliski saista ar aizsardzību un zemējumu.','Mohsa cietība 7–7,5; notīrīt ar mīkstu suku.'],
['Tīģeracs','🐯','Kvarca paveids ar zīdainu gaismas joslu; simbolizē drosmi un modrību.','Mohsa cietība ap 7; sargāt no spēcīgiem triecieniem.'],
['Lapis lazuli','🔵','Zils dekoratīvais iezis, vēsturiski vērtēts rotās un mākslā; saistīts ar gudrību.','Porains un jutīgs pret skābēm, ķīmiju un ilgstošu ūdeni.'],
['Akvamarīns','🩵','Bērilu grupas gaiši zils minerāls; simboliski saistīts ar mieru un skaidru saziņu.','Mohsa cietība 7,5–8; izvairīties no triecieniem.'],
['Granāts','❤️','Minerālu grupa ar dažādām krāsām; sarkanā šķirne bieži simbolizē enerģiju un apņēmību.','Cietība atkarīga no paveida; tīrīt saudzīgi.'],
['Fluorīts','🌈','Krāsains minerāls ar skaistiem kristāliem; simboliski saistīts ar koncentrēšanos.','Salīdzinoši mīksts, Mohsa cietība 4; sargāt no skrāpējumiem.'],
['Selenīts','🤍','Ģipša kristāliskā forma ar zīdainu spīdumu; simboliski saistīta ar mieru.','Ļoti mīksts un jutīgs pret ūdeni; netīrīt mērcējot.'],
['Obsidiāns','⚫','Dabīgs vulkāniskais stikls; daudzās tradīcijās simbolizē pašizziņu un aizsardzību.','Asas šķautnes var būt bīstamas; uzmanīgi apieties ar neapstrādātiem gabaliem.'],
['Jadeīts','💚','Vērtīgs nefrīta grupas minerāls, īpaši nozīmīgs Austrumāzijas mākslā un kultūrā.','Cietība un kopšana atkarīga no sastāva; izvairīties no ķīmijas.'],
['Rodonīts','🌺','Rozā minerāls ar tumšām dzīslām; simboliski saistīts ar piedošanu un līdzjūtību.','Mohsa cietība ap 5,5–6,5; sargāt no skrāpējumiem.'],
['Pirīts','✨','Metāliski zeltains sulfīda minerāls, ko mēdz saukt par muļķu zeltu.','Sargāt no mitruma; oksidēšanās var bojāt virsmu.'],
['Sodalīts','🔷','Zils minerāls ar baltām dzīslām; simboliski saistīts ar loģiku un komunikāciju.','Mohsa cietība ap 5,5–6; tīrīt saudzīgi.'],
['Malahīts','🟢','Zaļš vara karbonāta minerāls ar joslainiem rakstiem; vēsturiski izmantots rotās.','Neieelpot putekļus, neizmantot ūdeni eliksīriem un neapstrādāt mājas apstākļos.']
];
const CRYSTAL_FILES={
'Ametists':'Amethyst (GeoDIL number - 2522).jpg',
'Rozā kvarcs':'Quarz - Rosenquarz - Rohstein.jpg',
'Kalnu kristāls':'Rock Crystal (GeoDIL number - 2523).jpg',
'Citrīns':'Citrine bresil.jpg',
'Labradorīts':'Labradorite (GeoDIL number - 2380).jpg',
'Mēnessakmens':'Moonstone.JPG',
'Karneols':'Carnelian Agate, Oregon.jpg',
'Melnais turmalīns':'Schorl (GeoDIL number - 1848).jpg',
'Tīģeracs':"Tiger's eye quartz 10.jpg",
'Lapis lazuli':'Lapis-lazuli hg.jpg',
'Akvamarīns':'Aquamarine (GeoDIL number - 1864).jpg',
'Granāts':'Polished Garnet.jpg',
'Fluorīts':'Fluorite cubes with calcite (GeoDIL number - 1012).jpg',
'Selenīts':'Gypsum (selenite) (GeoDIL number - 620).jpg',
'Obsidiāns':'Obsidian (GeoDIL number - 413).jpg',
'Jadeīts':'Jadéite 280208 1.jpg',
'Rodonīts':'Raw Rhodonite.jpg',
'Pirīts':'Pyrite (GeoDIL number - 1040).jpg',
'Sodalīts':'Sodalite (GeoDIL number - 2371).jpg',
'Malahīts':'Malachite (GeoDIL number - 770).jpg'
};
const RUNES=[
['Fehu','ᚠ','Īpašums, resursi un kustība','Sākotnēji saistīta ar lopiem un pārticību; mūsdienu interpretācijās arī ar resursu apriti.'],
['Uruz','ᚢ','Spēks, veselība un pirmatnēja enerģija','Auropa un izturība; atgādina par spēku, kas jāvada apzināti.'],
['Thurisaz','ᚦ','Slieksnis, aizsardzība un izaicinājums','Saistīta ar ērkšķi vai milzi; simboliski aicina ievērot robežas.'],
['Ansuz','ᚨ','Vārds, iedvesma un zināšanas','Saistīta ar dievību un runas spēku; uzsver vēstījumu un mācīšanos.'],
['Raidho','ᚱ','Ceļš, kustība un ritms','Saistīta ar braucienu un sakārtotu kustību.'],
['Kenaz','ᚲ','Liesma, prasme un atklāsme','Saistīta ar lāpu; simbolizē gaismu, kas palīdz ieraudzīt.'],
['Gebo','ᚷ','Dāvana, apmaiņa un partnerība','Atgādina par līdzsvaru starp došanu un saņemšanu.'],
['Wunjo','ᚹ','Prieks, saskaņa un piederība','Saistīta ar labklājību un kopības sajūtu.'],
['Hagalaz','ᚺ','Pārmaiņas un dabas spēks','Krusa kā neparedzama dabas parādība; simbolizē traucējumus un pārbūvi.'],
['Nauthiz','ᚾ','Nepieciešamība, ierobežojums un pacietība','Aicina atšķirt būtisko no liekā un izturēt grūtības.'],
['Isa','ᛁ','Ledus, pauze un koncentrēšanās','Simbolizē sastingumu, skaidrību un laiku pārdomām.'],
['Jera','ᛃ','Raža, cikls un rezultāts','Saistīta ar gadu un ražas ciklu; atgādina, ka rezultāti prasa laiku.'],
['Eihwaz','ᛇ','Izturība un pāreja','Saistīta ar īvi; simboliski par noturību un pāreju starp posmiem.'],
['Perthro','ᛈ','Noslēpums, iespēja un nejaušība','Vēsturiskā nozīme nav pilnīgi skaidra; mūsdienās saista ar nezināmo.'],
['Algiz','ᛉ','Aizsardzība un modrība','Saistīta ar aizsargājošu žestu vai aļņa simboliku dažādās interpretācijās.'],
['Sowilo','ᛊ','Saule, skaidrība un uzvara','Saistīta ar saules gaismu un dzīvības spēku.'],
['Tiwaz','ᛏ','Taisnīgums, drosme un pienākums','Saistīta ar dievu Tīru; simbolizē godu un principialitāti.'],
['Berkano','ᛒ','Bērzs, izaugsme un sākums','Saistīta ar dzimšanu, atjaunošanos un rūpēm.'],
['Ehwaz','ᛖ','Partnerība, uzticēšanās un kustība','Saistīta ar zirgu; simbolizē sadarbību un savstarpēju paļāvību.'],
['Mannaz','ᛗ','Cilvēks, kopiena un pašizziņa','Atgādina par indivīda un sabiedrības savstarpējo saikni.'],
['Laguz','ᛚ','Ūdens, plūdums un intuīcija','Saistīta ar ūdeni un kustību; aicina pielāgoties.'],
['Ingwaz','ᛜ','Potenciāls, auglība un noslēgts cikls','Saistīta ar Ingvi; simbolizē nobriešanu un jauna posma sagatavošanu.'],
['Dagaz','ᛞ','Diena, atklāsme un pavērsiens','Saistīta ar dienas gaismu un pāreju uz skaidrību.'],
['Othala','ᛟ','Mantojums, mājas un piederība','Saistīta ar mantotu īpašumu un dzimtas saitēm.']
];
const CHAKRAS=[
['Muladhara','Saknes čakra','🔴','Sarkana','Stabilitāte, drošība un piederība','Tradīcijās saistīta ar zemi un pamata vajadzībām.'],
['Svadhisthana','Sakrālā čakra','🟠','Oranža','Radošums, jūtas un plūdums','Tradīcijās saistīta ar ūdeni un emocionālo kustību.'],
['Manipura','Saules pinuma čakra','🟡','Dzeltena','Griba, pašapziņa un rīcība','Tradīcijās saistīta ar uguni un personīgo spēku.'],
['Anahata','Sirds čakra','💚','Zaļa','Līdzjūtība, mīlestība un saikne','Tradīcijās saistīta ar gaisu un sirds atvērtību.'],
['Vishuddha','Kakla čakra','🔵','Gaiši zila','Pašizpausme un komunikācija','Tradīcijās saistīta ar skaņu un patiesu izteiksmi.'],
['Ajna','Trešās acs čakra','🟣','Indigo','Ieskats, iztēle un intuīcija','Tradīcijās saistīta ar uztveri un iekšējo redzējumu.'],
['Sahasrara','Vainaga čakra','⚪','Violeta / balta','Apziņa, jēga un garīgums','Tradīcijās saistīta ar plašāku apziņu un vienotību.']
];
const DREAMS=[
['Ūdens','Emocijas, pārmaiņas vai neapzinātais; nozīmi maina ūdens stāvoklis.'],['Lidošana','Brīvības izjūta, ambīcijas vai vēlme pacelties pāri grūtībām.'],['Krišana','Nedrošība, kontroles zuduma sajūta vai stress.'],['Zobi','Bažas par pārmaiņām, pašizpausmi vai ievainojamību.'],['Māja','Pašizjūta, atmiņas vai dažādas personības dzīves jomas.'],['Čūska','Pārmaiņas, bailes vai dzīvības spēks dažādās kultūrās.'],['Ceļš','Dzīves virziens, izvēle vai pārejas posms.'],['Mežs','Nezināmais, izpēte vai nepieciešamība apstāties un ieklausīties.'],['Lietus','Emociju izlāde, skumjas vai atjaunošanās.'],['Durvis','Iespēja, robeža vai jauns dzīves posms.'],['Kaķis','Neatkarība, intuīcija vai personiskas asociācijas.'],['Suns','Uzticēšanās, draudzība un drošības izjūta.'],['Bērns','Jauns sākums, ievainojamība vai radošs potenciāls.'],['Vilciens','Virzība, termiņi vai sajūta, ka notikumi rit pēc grafika.'],['Lidojošs putns','Brīvība, vēstījums vai plašāks skatījums.'],['Spogulis','Pašizziņa, identitāte vai vēlme ieraudzīt sevi citādi.'],['Kāpnes','Pakāpeniska izaugsme, mērķi vai pāreja starp posmiem.'],['Uguns','Enerģija, dusmas, radošums vai attīrīšanās simbolika.'],['Nāve','Bieži simbolizē noslēgumu vai pārmaiņas, nevis paredz reālu nāvi.'],['Pazaudēties','Neskaidrība, izvēļu pārbagātība vai virziena meklējumi.']
];
const numberMeanings=[['1','Sākums, iniciatīva un neatkarība.'],['2','Sadarbība, līdzsvars un attiecības.'],['3','Radošums, izpausme un komunikācija.'],['4','Struktūra, stabilitāte un pamati.'],['5','Pārmaiņas, brīvība un pielāgošanās.'],['6','Rūpes, atbildība un harmonija.'],['7','Pārdomas, izpēte un iekšējā gudrība.'],['8','Mērķi, organizētība un materiālā pasaule.'],['9','Noslēgums, līdzjūtība un pieredzes apkopošana.'],['11','Dažās sistēmās uzskatīts par meistarskaitli; intuīcija un iedvesma.'],['22','Meistarskaitlis, ko saista ar lielu ideju īstenošanu.'],['33','Meistarskaitlis, ko saista ar līdzjūtību un kalpošanu.']];
const EZ_SECTION_PHOTOS=[
'https://images.pexels.com/photos/8219802/pexels-photo-8219802.png?auto=compress&cs=tinysrgb&w=1200',
'https://images.unsplash.com/photo-1729335511904-9b8690184935?auto=format&fit=crop&w=1200&q=85',
commonsImage('Amethyst (GeoDIL number - 2522).jpg'),
'https://images.pexels.com/photos/7054419/pexels-photo-7054419.jpeg?auto=compress&cs=tinysrgb&w=1200',
'https://images.unsplash.com/photo-1548391350-968f58dedaed?auto=format&fit=crop&w=1200&q=85',
'https://images.pexels.com/photos/3822625/pexels-photo-3822625.jpeg?auto=compress&cs=tinysrgb&w=1200',
'https://images.pexels.com/photos/8263058/pexels-photo-8263058.jpeg?auto=compress&cs=tinysrgb&w=1200',
'https://images.pexels.com/photos/6739035/pexels-photo-6739035.jpeg?auto=compress&cs=tinysrgb&w=1200'
];


// Real photographic thumbnails for the individual entries inside each Ezoterika section.
const EZ_ENTRY_PHOTOS={
 astro:[
 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1464802686167-b939a6910659?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=700&q=85'
 ],
 numerologija:[
 'https://images.unsplash.com/photo-1517976487492-5750f3195933?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1506784983877-455cdea07b5b?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1490730141103-6cac27aaab94?auto=format&fit=crop&w=700&q=85'
 ],
 meness:[
 'https://images.unsplash.com/photo-1532693322450-2cb5c511067d?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=700&q=85'
 ],
 cakras:[
 'https://images.unsplash.com/photo-1545389336-cf090694435e?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1599447421416-3414500d18a5?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1575052814086-f385e2e2ad1b?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1593811167562-9cef47bfc4d7?auto=format&fit=crop&w=700&q=85'
 ],
 sapni:[
 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=700&q=85'
 ],
 runas:[
 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=700&q=85',
 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=700&q=85'
 ]
};
const EzEntryPhoto=({src,alt})=><div className="ez-entry-photo"><img src={src} alt={alt} loading="lazy"/></div>;

const sections=[['taro','Taro kārtis','🃏','78 kāršu simbolu un interpretāciju ceļvedis'],['astro','Astroloģija','♌','Zodiaka zīmes, elementi un planētas'],['kristali','Kristāli','💎','Minerāli, to īpašības un kopšana'],['numerologija','Numeroloģija','🔢','Skaitļu simbolika un aprēķini'],['meness','Mēness pasaule','🌙','Mēness fāzes un to tradīcijas'],['cakras','Čakras','🪷','Septiņi enerģijas centri austrumu tradīcijās'],['sapni','Sapņu vārdnīca','💭','Biežākie sapņu tēli un iespējamās nozīmes'],['runas','Rūnas','ᚠ','Vecākā Futhark 24 rūnu ceļvedis']];

function TarotCard({card,onClick,selected}) { return <button type="button" className={'ez-tarot-card '+(selected?'selected':'')} onClick={onClick}><span className="ez-tarot-number">{card.num}</span><span className="ez-tarot-art"><img src={card.image} alt={card.name} loading="lazy" onError={e=>{e.currentTarget.style.display="none"}}/><i>{card.symbol}</i></span><b>{card.name}</b><small>{card.short}</small></button> }

export default function Ezoterika(){
 const [section,setSection]=useState('home'); const [query,setQuery]=useState(''); const [chosen,setChosen]=useState(null); const [birth,setBirth]=useState(''); const [moonDate,setMoonDate]=useState(new Date().toISOString().slice(0,10));
 const allCards=useMemo(()=>[...major.map((x,index)=>({name:x[0],num:x[1],symbol:x[2],image:commonsImage(MAJOR_FILES[index]),short:x[3],up:x[3],down:x[5],detail:x[4],group:'Lielie Arkāni'})),...suits.flatMap(s=>s.cards.map((x,i)=>({name:s.name+' · '+x[0],num:String(i+1),symbol:s.icon,image:commonsImage(EN_RANKS[i]+' of '+EN_SUITS[s.name]+' (Rider-Waite Smith tarot deck).png'),short:x[1],up:x[1],down:'Pārdomā, vai šīs tēmas izpausme nav kļuvusi pārmērīga, bloķēta vai nepamanīta.',detail:x[1]+' '+s.theme.toLocaleLowerCase('lv-LV')+'. Šīs kārts interpretācija ir atkarīga no jautājuma un apkārtējām kārtīm.',group:'Mazie Arkāni · '+s.name})))],[ ]);
 const filteredCards=allCards.filter(c=>(c.name+' '+c.short+' '+c.group).toLocaleLowerCase('lv-LV').includes(query.toLocaleLowerCase('lv-LV')));
 const openSection=id=>{setSection(id);setQuery('');setChosen(null)};
 const pageTitle=sections.find(x=>x[0]===section)?.[1]||'Ezotērikas pasaule';
 const phase=(()=>{const d=new Date(moonDate+'T12:00:00Z');const syn=29.530588853;const known=Date.UTC(2000,0,6,18,14);const age=((d.getTime()-known)/86400000%syn+syn)%syn;return age<1.85?'Jauns mēness':age<7.38?'Augošs mēness':age<9.22?'Pirmais ceturksnis':age<14.77?'Augošs mēness līdz pilnmēnesim':age<16.61?'Pilnmēness':age<22.15?'Dilstošs mēness':age<24?'Pēdējais ceturksnis':'Dilstošs mēness';})();
 const reduceNumber=value=>{let n=String(value).replace(/\D/g,'').split('').reduce((a,b)=>a+Number(b),0);while(n>9&&![11,22,33].includes(n))n=String(n).split('').reduce((a,b)=>a+Number(b),0);return n};
 return <section className="ez-page">
  <header className="ez-hero"><div className="ez-hero-copy"><span className="ez-eyebrow">SAVĒJIE · ZINĀŠANAS UN SIMBOLI</span><h1>Ezotērikas pasaule</h1><p>Izpēti simbolus, senās tradīcijas un dažādus pasaules skaidrojumus. Lasi, mācies un atrodi tēmas, kas tevi uzrunā.</p><div className="ez-hero-note"><Sparkles size={15}/> Zinātkārei, pašizziņai un iedvesmai</div></div></header>
  {section==='home'?<><div className="ez-intro"><div><span className="ez-eyebrow">ATKLĀJ SAVU NĀKAMO TĒMU</span><h2>Viena pasaule. Daudz noslēpumu.</h2><p>Izvēlies nodaļu un iepazīsti tās vēsturi, simbolus, tradīcijas un interpretācijas.</p></div><div className="ez-count"><b>8</b><span>tematiskas nodaļas</span></div></div><div className="ez-recipes-layout">
   <div className="ez-recipes-hero">
    <div className="ez-recipes-hero-copy"><span className="ez-eyebrow">ATKLĀJ SAVU NĀKAMO TĒMU</span><h2>Viena pasaule. <em>Daudz noslēpumu.</em></h2><p>Izvēlies sev interesējošo nodaļu un iepazīsti simbolus, senās tradīcijas, dabas ritmus un dažādus pasaules skaidrojumus.</p><div className="ez-recipes-hero-stats"><span><Sparkles size={15}/> 8 tematiskas nodaļas</span><span><BookOpen size={15}/> Zināšanām un pašizziņai</span></div></div>
    <div className="ez-recipes-hero-photo"><img src="https://images.pexels.com/photos/6014324/pexels-photo-6014324.jpeg?auto=compress&cs=tinysrgb&w=1400" alt="Mistiska dabas ainava ar akmeņiem un miglu" loading="eager"/></div>
   </div>
   <div className="ez-recipes-section-head"><div><span className="ez-eyebrow">IZVĒLIES NODAĻU</span><h2>Ezotērikas sadaļas</h2></div><small>8 tematiskas kolekcijas</small></div>
   <div className="ez-recipes-grid">{sections.map(([id,name,icon,desc],i)=><button type="button" key={id} className="ez-recipes-card" onClick={()=>openSection(id)}><span className="ez-recipes-card-photo"><img src={EZ_SECTION_PHOTOS[i]} alt={name} loading="lazy"/><i>{icon}</i></span><span className="ez-recipes-card-copy"><small>EZOTĒRIKAS CEĻVEDIS · {String(i+1).padStart(2,'0')}</small><b>{name}</b><span>{desc}</span><em>Atvērt sadaļu <ChevronRight size={15}/></em></span></button>)}</div></div><aside className="ez-disclaimer"><Info size={17}/><p>Šis ir izglītojošs un kultūrvēsturisks saturs. Ezotēriskās interpretācijas ir tradīciju un ticējumu daļa, nevis zinātniski pierādītas prognozes vai medicīniski, finanšu vai citi profesionāli padomi.</p></aside></>:<><div className="ez-subnav"><button type="button" onClick={()=>openSection('home')}>‹ Visas nodaļas</button><span>/</span><b>{pageTitle}</b></div>
  {section==='taro'&&<><div className="ez-section-heading"><div><span className="ez-eyebrow">TARO CEĻVEDIS</span><h2>Visas 78 Taro kārtis</h2><p>Izvēlies kārti, lai izlasītu tās simbolisko nozīmi, tradicionālo interpretāciju un apgriezto vēstījumu.</p></div><span className="ez-heading-symbol">🃏</span></div><div className="ez-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Meklēt kārti, piemēram, Saule…"/></div>{chosen?<div className="ez-detail-panel"><button type="button" className="ez-back" onClick={()=>setChosen(null)}>← Atpakaļ pie visām kārtīm</button><div className="ez-detail-card"><span className="ez-detail-card-image"><img src={chosen.image} alt={chosen.name}/><i>{chosen.symbol}</i></span><small>{chosen.group} · {chosen.num}</small><h3>{chosen.name}</h3><p>{chosen.detail}</p><div className="ez-meaning"><b>Stāvot taisni</b><p>{chosen.up}</p></div><div className="ez-meaning reversed"><b>Apgriezta kārts</b><p>{chosen.down}</p></div></div></div>:<><div className="ez-card-group"><h3>Lielie Arkāni <small>22 kārtis</small></h3><div className="ez-tarot-grid">{filteredCards.filter(c=>c.group==='Lielie Arkāni').map(c=><TarotCard key={c.name} card={c} onClick={()=>setChosen(c)}/>)}</div></div>{suits.map(s=><div className="ez-card-group" key={s.name}><h3>{s.icon} {s.name} <small>14 kārtis · {s.theme}</small></h3><div className="ez-tarot-grid">{filteredCards.filter(c=>c.group==='Mazie Arkāni · '+s.name).map(c=><TarotCard key={c.name} card={c} onClick={()=>setChosen(c)}/>)}</div></div>)}</>}</>}
  {section==='astro'&&<><div className="ez-section-heading"><div><span className="ez-eyebrow">ZODIAKA CEĻVEDIS</span><h2>12 zodiaka zīmes</h2><p>Elementi, tradicionālie valdnieki, rakstura arhetipi un pašizziņas jautājumi.</p></div><span className="ez-heading-symbol">♌</span></div><div className="ez-zodiac-grid">{SIGNS.map(s=><article className="ez-info-card ez-photo-entry" key={s[0]}><EzEntryPhoto src={EZ_ENTRY_PHOTOS.astro[SIGNS.indexOf(s)]} alt={s[0]+ " zodiaka tēma"}/><span className="ez-info-symbol">{s[1]}</span><h3>{s[0]}</h3><small>{s[2]} · {s[3]} · {s[4]}</small><p>{s[5]}</p><p className="ez-tip"><b>Līdzsvaram:</b> {s[6]}</p></article>)}</div><p className="ez-note">Astroloģija ir sena simboliska sistēma un kultūras tradīcija; tās apgalvojumi par personību un nākotni nav zinātniski apstiprināti.</p></>}
  {section==='kristali'&&<><div className="ez-section-heading"><div><span className="ez-eyebrow">MINERĀLU KATALOGS</span><h2>Kristāli un akmeņi</h2><p>Nosaukumi, minerālu raksturojums, tradicionālā simbolika un praktiska kopšana.</p></div><span className="ez-heading-symbol">💎</span></div><div className="ez-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Meklēt kristālu…"/></div><div className="ez-zodiac-grid">{CRYSTALS.filter(c=>(c[0]+' '+c[2]).toLocaleLowerCase('lv-LV').includes(query.toLocaleLowerCase('lv-LV'))).map(c=><article className="ez-info-card ez-crystal-card" key={c[0]}><div className="ez-crystal-photo"><img src={commonsImage(CRYSTAL_FILES[c[0]])} alt={c[0]} loading="lazy" onError={e=>{e.currentTarget.style.display='none'}}/></div><div className="ez-crystal-label"><small>MINERĀLU KOLEKCIJA</small><h3>{c[0]}</h3></div><p>{c[2]}</p><p className="ez-tip"><b>Kopšana un fakti:</b> {c[3]}</p></article>)}</div><p className="ez-note">Kristālu enerģētiskās īpašības ir ticējumi, nevis pierādīta ārstniecība. Minerālus nedrīkst lietot uzturā vai ūdens pagatavošanai, ja to drošība nav zināma.</p></>}
  {section==='numerologija'&&<><div className="ez-section-heading"><div><span className="ez-eyebrow">SKAITĻU SIMBOLIKA</span><h2>Numeroloģija</h2><p>Dažādu numeroloģijas skolu skaitļu simboliskās nozīmes un vienkāršs dzīves ceļa skaitļa aprēķins.</p></div><span className="ez-heading-symbol">🔢</span></div><div className="ez-calculator"><label>Dzimšanas datums<input type="date" value={birth} onChange={e=>setBirth(e.target.value)}/></label>{birth&&<div className="ez-result"><span>Tavs aprēķinātais dzīves ceļa skaitlis</span><b>{reduceNumber(birth.replaceAll('-',''))}</b><p>{numberMeanings.find(n=>Number(n[0])===reduceNumber(birth.replaceAll('-','')))?.[1]||'Šo skaitli dažās skolās uzskata par īpašu meistarskaitli.'}</p></div>}<small>Aprēķins izmanto dzimšanas datuma ciparu summu un saglabā 11, 22 un 33 kā meistarskaitļus. Dažādās skolās metodes atšķiras.</small></div><div className="ez-number-grid">{numberMeanings.map((n,i)=><article className="ez-number-card ez-photo-entry" key={n[0]}><EzEntryPhoto src={EZ_ENTRY_PHOTOS.numerologija[i%EZ_ENTRY_PHOTOS.numerologija.length]} alt={"Skaitļa "+n[0]+" simbolika"}/><span className="ez-number-ornament">{["✧","☯","✴","⌂","↗","♡","☾","∞","◉","✦","◇","❋"][i]}</span><b>{n[0]}</b><small>{i<9?"PAMATSKAITLIS":"MEISTARSKAITLIS"}</small><p>{n[1]}</p></article>)}</div><p className="ez-note">Numeroloģija ir simboliska un izklaidējoša prakse, nevis zinātnisks personības vai nākotnes noteikšanas paņēmiens.</p></>}
  {section==='meness'&&<><div className="ez-section-heading"><div><span className="ez-eyebrow">MĒNESS CIKLS</span><h2>Mēness pasaule</h2><p>Iepazīsti Mēness fāzes, to astronomisko pamatu un vietu dažādu kultūru tradīcijās.</p></div><span className="ez-heading-symbol">🌙</span></div><div className="ez-moon-orbit"><div className="ez-moon-orbit-line"></div>{[["🌑","Jauns"],["🌒","Sirpis"],["🌓","Ceturksnis"],["🌔","Augošs"],["🌕","Pilns"],["🌖","Dilstošs"],["🌗","Ceturksnis"],["🌘","Sirpis"]].map((m,i)=><div className="ez-moon-phase" key={i}><span>{m[0]}</span><small>{m[1]}</small><i>{String(i+1).padStart(2,"0")}</i></div>)}</div><div className="ez-moon-tool"><label>Izvēlies datumu<input type="date" value={moonDate} onChange={e=>setMoonDate(e.target.value)}/></label><div className="ez-moon-display"><span>☾</span><div><small>APTUVENA MĒNESS FĀZE</small><b>{phase}</b><p>Fāze aprēķināta aptuveni pēc sinodiskā mēneša cikla.</p></div></div></div><div className="ez-zodiac-grid">{[['🌑','Jauns mēness','Mēness atrodas aptuveni starp Zemi un Sauli; apgaismotā puse lielākoties nav vērsta pret Zemi.'],['🌒','Augošs sirpis','Pēc jaunmēness redzamā apgaismotā daļa pakāpeniski palielinās.'],['🌓','Pirmais ceturksnis','No Zemes redzama aptuveni puse Mēness diska.'],['🌔','Augošs Mēness','Apgaismotā daļa turpina palielināties līdz pilnmēnesim.'],['🌕','Pilnmēness','Mēness redzamā puse ir pilnībā izgaismota.'],['🌖','Dilstošs Mēness','Pēc pilnmēness redzamā apgaismotā daļa samazinās.'],['🌗','Pēdējais ceturksnis','Atkal redzama aptuveni puse no Mēness diska.'],['🌘','Dilstošs sirpis','Mēness tuvojas nākamajam jaunmēnesim.']].map(x=><article className="ez-info-card ez-moon-phase-card ez-photo-entry" key={x[1]}><EzEntryPhoto src={EZ_ENTRY_PHOTOS.meness[["Jauns mēness","Augošs sirpis","Pirmais ceturksnis","Augošs Mēness","Pilnmēness","Dilstošs Mēness","Pēdējais ceturksnis","Dilstošs sirpis"].indexOf(x[1])]} alt={x[1]+" Mēness fāze"}/><span className="ez-info-symbol">{x[0]}</span><small>FAZE {String(["Jauns mēness","Augošs sirpis","Pirmais ceturksnis","Augošs Mēness","Pilnmēness","Dilstošs Mēness","Pēdējais ceturksnis","Dilstošs sirpis"].indexOf(x[1])+1).padStart(2,"0")}/08</small><h3>{x[1]}</h3><p>{x[2]}</p></article>)}</div><p className="ez-note">Mēness fāzes ir astronomiska parādība. Ar tām saistītās rituālu un noskaņojuma nozīmes ir kultūras tradīcijas un ticējumi.</p></>}
  {section==='cakras'&&<><div className="ez-section-heading"><div><span className="ez-eyebrow">INDIJAS TRADĪCIJU SIMBOLIKA</span><h2>Septiņas čakras</h2><p>Čakru sistēmas izcelsme, nosaukumi, krāsu simbolika un tradicionālās asociācijas.</p></div><span className="ez-heading-symbol">🪷</span></div><div className="ez-chakra-list">{CHAKRAS.map((c,i)=><article className="ez-chakra-card ez-photo-entry" key={c[0]}><EzEntryPhoto src={EZ_ENTRY_PHOTOS.cakras[i]} alt={c[1]+" meditācijas tēma"}/><span className="ez-chakra-emblem">{c[2]}<i>✧</i></span><div><small>{i+1}. CENTRS · {c[3]}</small><h3>{c[1]} <em>{c[0]}</em></h3><b>{c[4]}</b><p>{c[5]}</p></div></article>)}</div><p className="ez-note">Čakras ir daļa no dažādām Indijas reliģiskajām un garīgajām tradīcijām. Tās nav anatomiski orgāni vai medicīniski diagnosticējamas struktūras.</p></>}
  {section==='sapni'&&<><div className="ez-section-heading"><div><span className="ez-eyebrow">SIMBOLU VĀRDNĪCA</span><h2>Sapņu pasaule</h2><p>Meklē sapņu tēlus un iepazīsti dažādas simboliskas interpretācijas. Vienam simbolam katram cilvēkam var būt cita nozīme.</p></div><span className="ez-heading-symbol">💭</span></div><div className="ez-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Meklēt sapņa simbolu…"/></div><div className="ez-dream-list">{DREAMS.filter(x=>(x[0]+' '+x[1]).toLocaleLowerCase('lv-LV').includes(query.toLocaleLowerCase('lv-LV'))).map(x=><article className="ez-photo-entry" key={x[0]}><EzEntryPhoto src={EZ_ENTRY_PHOTOS.sapni[DREAMS.indexOf(x)%EZ_ENTRY_PHOTOS.sapni.length]} alt={x[0]+" sapņa tēma"}/><span>✧</span><div><h3>{x[0]}</h3><p>{x[1]}</p></div></article>)}</div><p className="ez-note">Sapņu simbolu skaidrojumi nav universālas patiesības un nevar paredzēt nākotni. Sapņus var ietekmēt atmiņas, emocijas un ikdienas pieredze.</p></>}
  {section==='runas'&&<><div className="ez-section-heading"><div><span className="ez-eyebrow">VECĀKAIS FUTHARK</span><h2>24 rūnu ceļvedis</h2><p>Vēsturiskais konteksts un mūsdienu simboliskās interpretācijas. Dažu rūnu senākā nozīme nav pilnībā skaidra.</p></div><span className="ez-heading-symbol">ᚠ</span></div><div className="ez-rune-grid">{RUNES.map((r,i)=><article className="ez-rune-card ez-photo-entry" key={r[0]}><EzEntryPhoto src={EZ_ENTRY_PHOTOS.runas[i%EZ_ENTRY_PHOTOS.runas.length]} alt={r[0]+" rūnas tēma"}/><span className="ez-rune-emblem">{r[1]}<i>✧</i></span><div><small>RŪNA {i+1}/24</small><h3>{r[0]}</h3><b>{r[2]}</b><p>{r[3]}</p></div></article>)}</div><p className="ez-note">Rūnas bija ģermāņu rakstības zīmes. To vēsturiskā lietošana jānošķir no mūsdienu zīlēšanas un ezotēriskajām interpretācijām.</p></>}
  <aside className="ez-disclaimer"><Info size={17}/><p>Šīs nodaļas saturs paredzēts lasīšanai, kultūrvēsturiskai interesei un izklaidei. Tas neaizstāj ārsta, psihologa, jurista vai finanšu speciālista padomu.</p></aside></>}
 </section>;
}
