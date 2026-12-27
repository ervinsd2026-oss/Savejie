import React from 'react'
import { ArrowLeft, BookOpen, LifeBuoy, Code2, Info, ShieldCheck, Clock3, Users, LockKeyhole, ExternalLink } from 'lucide-react'
import './info.css'

const pages={
noteikumi:{eyebrow:'SAVĒJIE · NOTEIKUMI',title:'Lietošanas noteikumi',intro:'Šie noteikumi palīdz uzturēt Savējos drošu, cieņpilnu un patīkamu vietu. Izmantojot platformu, tu piekrīti ievērot šeit aprakstītos principus.',sections:[
['1. Konts un reģistrācija','Reģistrējoties sniedz patiesu un aktuālu informāciju, izmanto sev piederošu e-pasta adresi un sargā savu paroli. Tu atbildi par darbībām, kas veiktas tavā kontā. Neveido kontus citu personu vārdā un neuzdodieties par citu cilvēku.'],
['2. Cieņpilna saziņa','Izturies pret citiem lietotājiem ar cieņu. Aizliegta vajāšana, draudi, iebiedēšana, naida runa, diskriminācija, apzināta pazemošana, surogātpasts un atkārtota nevēlama saziņa.'],
['3. Aizliegts saturs','Nedrīkst publicēt nelikumīgu, krāpniecisku, maldinošu vai citu personu drošību apdraudošu saturu; privātus datus bez atļaujas; vardarbību vai seksuālu izmantošanu veicinošu saturu; kaitīgu programmatūru; kā arī saturu, kas pārkāpj autortiesības vai citas tiesības.'],
['4. Saturs un auditorija','Pirms publicēšanas pārbaudi, kam ieraksts būs redzams. Publicē tikai tādus fotoattēlus, video, tekstus un citus materiālus, kurus tev ir tiesības izmantot. Tu saglabā tiesības uz savu saturu, bet piešķir Savējiem tehnisku atļauju to glabāt un attēlot, lai nodrošinātu platformas funkcijas.'],
['5. Ieraksti, komentāri un mirkļi','Parastie plūsmas ieraksti paliek pieejami, līdz autors tos izdzēš vai tie tiek noņemti saskaņā ar noteikumiem. Komentāri un atbildes ir piesaistīti attiecīgajam ierakstam. Mirkļi tiek rādīti 24 stundas, pēc tam tiem jābeidz būt pieejamiem.'],
['6. Privātās ziņas','Privātās sarunas un tām pievienotie fotoattēli, video un audio faili ir pieejami 24 stundas. Pēc termiņa beigām tie vairs nav pieejami sarunas dalībniekiem un tiek dzēsti automatizētā tīrīšanas procesā.'],
['7. Savējo tirgus','Sludinājuma redzamības termiņš ir atkarīgs no aktīvā plāna: Free — 24 stundas, Premium — 7 dienas, Premium Plus — 30 dienas. Termiņam beidzoties, sludinājums tiek noņemts. Sludinājuma autoram jānodrošina, ka norādītā informācija, cena un piedāvājums ir patiesi.'],
['8. Reklāmas','Apmaksāto reklāmu kampaņu ilgums ir atkarīgs no izvēlētā plāna: 7, 15 vai 30 dienas. Kampaņas periods sākas tikai pēc maksājuma apstiprināšanas. Reklāma nedrīkst būt maldinoša, nelikumīga vai pārkāpt citu personu tiesības.'],
['9. Virtuālās dāvanas un abonementi','Virtuālo dāvanu cenas un pieejamība ir norādīta dāvanu sadaļā. Maksājumu funkcijas vēl tiek sagatavotas; kamēr tās nav aktivizētas, pasūtījums netiek apmaksāts un dāvana netiek nosūtīta. Abonementu iegāde un maksājumu pārvaldība tiks aktivizēta pēc maksājumu sistēmas pieslēgšanas.'],
['10. Moderēšana un konta ierobežošana','Savējie var pārbaudīt lietotāju saturu, tostarp izmantojot automatizētus rīkus un administratora pārskatīšanu. Saturs, kas pārkāpj noteikumus, var tikt ierobežots vai dzēsts. Smagu vai atkārtotu pārkāpumu gadījumā konta piekļuve var tikt ierobežota vai pārtraukta.'],
['11. Platformas pieejamība un izmaiņas','Platforma tiek pilnveidota, tāpēc atsevišķas funkcijas var tikt mainītas, īslaicīgi apturētas vai izslēgtas. Būtiskas noteikumu izmaiņas tiks atspoguļotas šajā lapā.'],
['12. Atbildīga lietošana','Neizmanto Savējos, lai pārkāptu likumu, apietu drošības pasākumus, traucētu platformas darbību vai iegūtu citu lietotāju kontu piekļuves datus.']
],note:'Šis ir platformas noteikumu darba teksts. Pirms publiskas komerciālas palaišanas tas jāpārbauda kopā ar platformas juridiskā pārvaldītāja rekvizītiem un piemērojamajām Latvijas un ES prasībām.'},
palidziba:{eyebrow:'SAVĒJIE · PALĪDZĪBA',title:'Kā varam palīdzēt?',intro:'Īsas atbildes par galvenajām Savējo iespējām un to lietošanu.',sections:[
['Kā izveidot kontu?','Reģistrācijas formā norādi vārdu, uzvārdu, lietotājvārdu, e-pastu, tālruņa numuru, dzimumu un dzimšanas datumu. Izvēlies drošu paroli un apstiprini, ka piekrīti lietošanas noteikumiem un privātuma politikai.'],
['Esmu aizmirsis paroli. Ko darīt?','Pieslēgšanās logā izvēlies “Aizmirsu paroli?”, ievadi reģistrēto e-pasta adresi un seko paroles atjaunošanas saitei. Ja vēstule nav pienākusi, pārbaudi mēstuļu mapi.'],
['Kā pievienot draugus?','Atver sadaļu “Draugi” vai izmanto meklēšanu augšējā joslā. Atrodi cilvēku pēc vārda vai lietotājvārda un nosūti draudzības pieprasījumu. Draudzība tiek izveidota pēc pieprasījuma apstiprināšanas.'],
['Cik ilgi ir redzami mirkļi?','Mirkļi ir paredzēti īslaicīgai kopīgošanai un ir pieejami 24 stundas. Pēc tam tiem jābeidz būt redzamiem.'],
['Vai parastie ieraksti pazūd pēc 24 stundām?','Nē. Parastie sākuma plūsmas ieraksti un tiem pievienotie video neizzūd pēc 24 stundām. Tie paliek, līdz autors tos izdzēš vai tie tiek noņemti saskaņā ar noteikumiem. Komentāri un atbildes paliek kopā ar ierakstu.'],
['Cik ilgi glabājas privātās ziņas?','Privātās ziņas un to pielikumi — fotoattēli, video un audio — ir pieejami 24 stundas. Pēc termiņa beigām tie vairs nav atverami.'],
['Cik ilgi ir redzami Tirgus sludinājumi?','Free plānā — 24 stundas, Premium — 7 dienas, Premium Plus — 30 dienas. Termiņš tiek noteikts pēc lietotāja plāna sludinājuma publicēšanas brīdī.'],
['Cik ilgi darbojas apmaksātās reklāmas?','Reklāmas kampaņas ir paredzētas 7, 15 vai 30 dienām atkarībā no izvēlētā kampaņas plāna. Laika skaitīšana sākas pēc maksājuma apstiprināšanas.'],
['Kāpēc nevaru nopirkt abonementu vai dāvanu?','Maksājumu sistēma vēl nav pieslēgta. Kamēr tā nav aktivizēta, nauda netiek iekasēta un apmaksājamie pasūtījumi netiek izpildīti.'],
['Kur ziņot par problēmu?','Raksti uz savejie.id@gmail.com. Neievieto paroles, maksājumu datus vai citus sensitīvus datus publiskos komentāros.'],['Vai reklāmu var pievienot bez konta?','Jā. Atver sadaļu Reklāma, izvēlies kampaņas ilgumu un aizpildi pieteikumu. Savējie konts nav nepieciešams; vajadzīga e-pasta adrese pasūtījuma informācijai.']
],note:'Ja kāda funkcija tavā kontā vēl nav pieejama, tā var būt izstrādē vai gaidīt maksājumu un e-pasta pakalpojumu pieslēgšanu.'},
izstradatajiem:{eyebrow:'SAVĒJIE · IZSTRĀDĀTĀJIEM',title:'Veidosim savienojumus.',intro:'Savējie ir platforma, kuru paredzēts pakāpeniski paplašināt ar drošām integrācijām un sadarbības iespējām.',sections:[
['Publiskais API','Publiska API dokumentācija pašlaik nav izlaista. Nav pieejamas publiskas API atslēgas, OAuth lietotņu reģistrācija vai webhook abonēšana.'],
['Integrāciju drošība','Nekopīgo lietotāju paroles, sesiju sīkdatnes vai privātos piekļuves tokenus. Neveic automatizētus pieprasījumus pret platformas iekšējiem API bez rakstiskas atļaujas.'],
['Ko plānojam dokumentēt?','Kad izstrādātāju piekļuve tiks atvērta, šeit publicēsim autentifikācijas kārtību, pieejamos galapunktus, datu struktūras, pieprasījumu ierobežojumus, kļūdu kodus, webhook notikumus un piemērus.'],
['Sadarbība','Ja vēlies piedāvāt integrāciju vai tehnisku sadarbību, seko šīs lapas atjauninājumiem. Oficiālais izstrādātāju saziņas kanāls tiks publicēts, kad tas būs izveidots.']
],note:'Lūdzu, neizmanto neoficiālus piekļuves paņēmienus un neveic drošības testus bez iepriekšējas atļaujas.'},
par:{eyebrow:'SAVĒJIE · PAR MUMS',title:'Svarīgākais ir būt kopā.',intro:'Savējie ir sociāla platforma cilvēkiem, kuri vēlas uzturēt saikni, dalīties ikdienas mirkļos un veidot savu kopienu vienuviet.',sections:[
['Mūsu iecere','Radīt saprotamu un mājīgu digitālu vietu, kur cilvēki var sazināties ar draugiem, publicēt ierakstus, dalīties īslaicīgos mirkļos, veidot grupas un atklāt jaunus cilvēkus.'],
['Kas pieejams platformā?','Savējos tiek veidota draugu sistēma, sākuma plūsma, komentāri un reakcijas, privātās sarunas, mirkļi, grupas, dzimšanas dienas un virtuālās dāvanas, Tirgus sludinājumi un abonementu iespējas. Atsevišķas funkcijas vēl tiek pilnveidotas.'],
['Drošība un cieņa','Mēs vēlamies, lai kopiena būtu cieņpilna un droša. Tāpēc platformā tiek veidoti satura pārbaudes un administrēšanas mehānismi, kā arī skaidri satura glabāšanas termiņi.'],
['Pārredzamība','Mēs centīsimies skaidri norādīt, kuras iespējas jau darbojas un kuras vēl tiek gatavotas. Maksājumi un publiska izstrādātāju piekļuve tiks aktivizēti tikai pēc atsevišķas sagatavošanas.'],['Saziņa','Jautājumiem un sadarbības piedāvājumiem: savejie.id@gmail.com. Reklāmu var pieteikt arī bez Savējie konta reklāmas sadaļā.']
],note:'Savējie — tavi cilvēki, tavi mirkļi, tava kopiena.'}}
const links=[['noteikumi','Noteikumi',BookOpen],['palidziba','Palīdzība',LifeBuoy],['izstradatajiem','Izstrādātājiem',Code2],['par','Par mums',Info]]
export default function InfoPage({page='noteikumi'}){
 const data=pages[page]||pages.noteikumi
 return <main className="sj-info-page">
  <header className="sj-info-top"><a className="sj-info-brand" href="/"><span className="sj-info-mark">S</span><span>Savējie</span></a><a className="sj-info-back" href="/"><ArrowLeft size={16}/> Atpakaļ uz Savējiem</a></header>
  <div className="sj-info-layout"><aside className="sj-info-nav"><span>INFORMĀCIJA</span>{links.map(([id,label,Icon])=><a key={id} href={'/'+(id==='par'?'par-mums':id)} className={page===id?'active':''}><Icon size={17}/>{label}</a>)}</aside>
   <article className="sj-info-content"><div className="sj-info-hero"><span>{data.eyebrow}</span><h1>{data.title}</h1><p>{data.intro}</p></div>
    <section className="sj-info-callout">{page==='noteikumi'?<ShieldCheck size={19}/>:page==='palidziba'?<LifeBuoy size={19}/>:page==='izstradatajiem'?<Code2 size={19}/>:<Users size={19}/>}<span>{page==='noteikumi'?'Droša kopiena sākas ar cieņu, atbildību un privātuma ievērošanu.':page==='palidziba'?'Atbildes par kontu, saturu, ziņām un platformas iespējām.':page==='izstradatajiem'?'Publiskais API vēl nav pieejams. Dokumentāciju publicēsim, kad piekļuve būs gatava.':'Īsti cilvēki. Īsti mirkļi. Vieta savējiem.'}</span></section>
    <div className="sj-info-sections">{data.sections.map(([h,p])=><section key={h}><h2>{h}</h2><p>{p}</p></section>)}</div>
    {page==='noteikumi'&&<section id="privatums" className="sj-info-privacy"><div className="sj-info-privacy-title"><LockKeyhole size={19}/><h2>Privātuma politika un dati</h2></div>
     <p><b>Kādus datus apstrādājam.</b> Reģistrācijas laikā tiek prasīts vārds, uzvārds, lietotājvārds, e-pasts, tālruņa numurs, dzimums un dzimšanas datums. Lietojot platformu, var tikt apstrādāts arī profila attēls, baneris, apraksts, intereses, ieraksti, komentāri, reakcijas, ziņas, grupu darbības, sludinājumi, dāvanu informācija un abonementa statuss. Ja piesaki reklāmu bez konta, tiek apstrādāta arī tava norādītā e-pasta adrese un reklāmas pieteikuma informācija.</p>
     <p><b>Kāpēc dati vajadzīgi.</b> Lai izveidotu un uzturētu kontu, nodrošinātu saziņu un publicēšanu, attēlotu saturu izvēlētajai auditorijai, aizsargātu platformu, pārvaldītu sludinājumus un nodrošinātu lietotāja izvēlētās funkcijas.</p>
     <p><b>Kas var redzēt datus.</b> Citi lietotāji redz profila un publicēto saturu atbilstoši attiecīgās funkcijas redzamības iestatījumiem. Privātās sarunas paredzētas to dalībniekiem. Platformas infrastruktūras nodrošināšanai tiek izmantoti Cloudflare pakalpojumi.</p>
     <p><b>Glabāšanas termiņi.</b> Privātās ziņas un to pielikumi ir pieejami 24 stundas. Mirkļi ir pieejami 24 stundas. Parastie ieraksti paliek līdz dzēšanai; komentāri un atbildes paliek kopā ar ierakstu. Tirgus sludinājumiem un reklāmām piemēro attiecīgajā sadaļā norādītos termiņus.</p>
     <p><b>Tavas izvēles un tiesības.</b> Pārbaudi publicēšanas auditoriju, atjauno profila informāciju un dzēs savus ierakstus, ja attiecīgā funkcija to ļauj. Pieprasījumu par piekļuvi datiem, labošanu vai dzēšanu iesniegšanas kontaktinformācija tiks publicēta pirms publiskās palaišanas.</p>
     <p><b>Sīkdatnes un tehniskie dati.</b> Platforma izmanto tehniskos datus, kas nepieciešami konta sesijai, drošībai un pakalpojuma darbībai. Precīzs sīkdatņu un tehnisko žurnālu saraksts tiks papildināts pirms publiskās palaišanas.</p>
    </section>}
    {data.note&&<p className="sj-info-note"><Clock3 size={16}/>{data.note}</p>}
    <div className="sj-info-bottom-nav"><a href="/reklama">Reklāma <ExternalLink size={13}/></a>{links.filter(([id])=>id!==page).map(([id,label])=><a key={id} href={'/'+(id==='par'?'par-mums':id)}>{label} <ExternalLink size={13}/></a>)}</div>
   </article>
  </div><footer className="sj-info-footer"><span>© {new Date().getFullYear()} Savējie</span><span>Vieta savējiem.</span></footer>
 </main>
}