import { currentUser } from './_auth.js';

const BANK = [
  ['lv','Kura ir Latvijas galvaspilsēta?',['Liepāja','Rīga','Jelgava','Valmiera'],1],
  ['lv','Kura ir Latvijas garākā upe?',['Gauja','Venta','Daugava','Lielupe'],2],
  ['lv','Kurā gadā Latvija atjaunoja neatkarību?',['1989','1990','1991','1992'],2],
  ['lv','Kā sauc Latvijas augstāko virsotni?',['Sirdskalns','Gaiziņkalns','Dēliņkalns','Zilaiskalns'],1],
  ['lv','Kura jūra apskalo Latvijas piekrasti?',['Melnā jūra','Baltijas jūra','Ziemeļjūra','Norvēģu jūra'],1],
  ['lv','Kurā Latvijas pilsētā atrodas Ventas rumba?',['Kuldīgā','Cēsīs','Talsos','Bauskā'],0],
  ['lv','Kā sauc Latvijas valsts himnu?',['Saule, Pērkons, Daugava','Pūt, vējiņi!','Dievs, svētī Latviju!','Gaismas pils'],2],
  ['lv','Kurā datumā Latvijā svin Lāčplēša dienu?',['11. novembrī','18. novembrī','4. maijā','23. jūnijā'],0],
  ['lv','Kura ir lielākā Latvijas sala?',['Ķīpsala','Roņu sala','Dole','Mērsrags'],1],
  ['lv','Kā sauc Latvijas nacionālo putnu?',['Stārķis','Baltā cielava','Dzērve','Lakstīgala'],1],

  ['lv','Kurā Latvijas novadā atrodas Turaidas pils?',['Vidzemē','Kurzemē','Latgalē','Zemgalē'],0],
  ['lv','Kā sauc Latvijas lielāko ezeru pēc platības?',['Rāznas ezers','Lubāns','Burtnieks','Engures ezers'],1],
  ['lv','Kurā pilsētā atrodas Latvijas Nacionālā opera?',['Liepājā','Rīgā','Cēsīs','Jelgavā'],1],
  ['lv','Kā sauc tradicionālo latviešu vasaras saulgriežu svētku vakaru?',['Mārtiņvakars','Lieldienu vakars','Jāņu vakars','Meteņu vakars'],2],
  ['lv','Kura Latvijas pilsēta ir pazīstama ar porcelāna un keramikas tradīcijām?',['Daugavpils','Līvāni','Valmiera','Tukums'],1],
  ['geo','Kura ir lielākā planēta Saules sistēmā?',['Zeme','Saturns','Jupiters','Neptūns'],2],
  ['geo','Kurš okeāns ir lielākais?',['Indijas','Atlantijas','Ziemeļu Ledus','Klusais'],3],
  ['geo','Kura valsts pēc platības ir lielākā pasaulē?',['Kanāda','Ķīna','Krievija','ASV'],2],
  ['geo','Kā sauc upi, kas tek cauri Parīzei?',['Tibrs','Sēna','Loira','Rona'],1],
  ['geo','Kur atrodas Sahāras tuksnesis?',['Āzijā','Āfrikā','Austrālijā','Dienvidamerikā'],1],
  ['geo','Kura ir Japānas galvaspilsēta?',['Kioto','Osaka','Tokija','Hirošima'],2],
  ['geo','Kurš kontinents ir vismazākais pēc platības?',['Eiropa','Antarktīda','Austrālija','Dienvidamerika'],2],
  ['geo','Kā sauc pasaulē augstāko kalnu?',['K2','Everests','Monblāns','Kilimandžāro'],1],
  ['hist','Kurā gadā sākās Pirmais pasaules karš?',['1912','1914','1916','1918'],1],
  ['hist','Kurā gadā beidzās Otrais pasaules karš Eiropā?',['1943','1944','1945','1946'],2],
  ['hist','Kura civilizācija uzcēla Gīzas piramīdas?',['Romieši','Senie ēģiptieši','Maiji','Persieši'],1],
  ['hist','Kurā valstī sākās renesanse?',['Francijā','Itālijā','Spānijā','Vācijā'],1],
  ['hist','Kurš bija pirmais cilvēks, kas spēra kāju uz Mēness?',['Jurijs Gagarins','Buzz Aldrin','Nīls Ārmstrongs','Maikls Kolinss'],2],
  ['hist','Kurā gadā tika dibināta Eiropas Savienība ar Māstrihtas līgumu?',['1989','1991','1993','1995'],2],
  ['hist','Kura impērija bija pazīstama ar galvaspilsētu Konstantinopoli?',['Bizantijas','Mongoļu','Osmaņu sākotnēji','Mingu'],0],
  ['hist','Kurš izgudrojums saistīts ar Johanu Gūtenbergu?',['Teleskops','Drukāšanas prese Eiropā','Tvaika dzinējs','Kompass'],1],
  ['science','Kādu gāzi augi uzņem fotosintēzes laikā?',['Skābekli','Slāpekli','Oglekļa dioksīdu','Ūdeņradi'],2],
  ['science','Cik kaulu parasti ir pieauguša cilvēka ķermenī?',['186','206','226','246'],1],
  ['science','Kura viela apzīmēta ar H₂O?',['Ūdeņradis','Ūdens','Ūdeņraža peroksīds','Skābeklis'],1],
  ['science','Kura planēta ir vistuvāk Saulei?',['Venēra','Marss','Merkurs','Zeme'],2],
  ['science','Kāds ir gaismas ātrums vakuumā aptuveni?',['30 000 km/s','150 000 km/s','300 000 km/s','3 000 000 km/s'],2],
  ['science','Kurš orgāns cilvēka ķermenī sūknē asinis?',['Plaušas','Aknas','Sirds','Nieres'],2],
  ['science','Kā sauc procesu, kurā šķidrums pārvēršas gāzē?',['Kondensācija','Iztvaikošana','Sasalšana','Kušana'],1],
  ['science','Kāds ir dimanta galvenais ķīmiskais elements?',['Silīcijs','Ogleklis','Dzelzs','Kalcijs'],1],
  ['culture','Kurš komponēja baletu “Gulbju ezers”?',['Volfgangs Amadejs Mocarts','Pēteris Čaikovskis','Ludvigs van Bēthovens','Frideriks Šopēns'],1],
  ['culture','Kurš sarakstīja romānu “Harijs Poters”?',['Dž. K. Roulinga','Dž. R. R. Tolkīns','Sūzena Kolinsa','Agata Kristi'],0],
  ['culture','Kurā mākslas muzejā atrodas Mona Liza?',['Prado','Luvrā','Uffizi galerijā','Britu muzejā'],1],
  ['culture','Kā sauc instrumentu ar melniem un baltiem taustiņiem?',['Vijole','Klavieres','Čells','Flauta'],1],
  ['culture','Kurš tēls ir Šerloka Holmsa draugs un palīgs?',['Kapteinis Hāstings','Doktors Vatsons','Inspektors Lestrāds','Moriartijs'],1],
  ['culture','Kura valoda ir oriģinālā “Don Kihota” valoda?',['Franču','Itāļu','Spāņu','Portugāļu'],2]

  ['geo','Kura ir pasaulē dziļākais ezers?',['Viktorijas ezers','Baikāls','Tanganjika','Superior'],1],
  ['geo','Kurā valstī atrodas Maču Pikču?',['Peru','Meksikā','Čīlē','Bolīvijā'],0],
  ['geo','Kura ir Eiropas garākā upe?',['Donava','Dņepra','Volga','Reina'],2],
  ['geo','Kura valsts atrodas gan Eiropā, gan Āzijā?',['Portugāle','Turcija','Norvēģija','Īrija'],1],
  ['geo','Kā sauc līniju, kas sadala Zemi ziemeļu un dienvidu puslodē?',['Ekvators','Griničas meridiāns','Ziemeļu polārais loks','Datuma maiņas līnija'],0],
  ['geo','Kurš ir pasaulē lielākais koraļļu rifs?',['Belizas rifs','Lielais Barjerrifs','Sarkanās jūras rifs','Ņūkalēdonijas rifs'],1],
  ['geo','Kura galvaspilsēta atrodas pie Težu upes?',['Madride','Lisabona','Roma','Atēnas'],1],
  ['hist','Kurā gadā tika parakstīta Latvijas neatkarības deklarācija?',['1988','1990','1991','1993'],1],
  ['hist','Kā sauca seno tirdzniecības ceļu starp Eiropu un Āziju?',['Dzintara ceļš','Zīda ceļš','Sāls ceļš','Karaliskā taka'],1],
  ['hist','Kurš bija pirmais Romas imperators?',['Jūlijs Cēzars','Augusts','Nerons','Trajāns'],1],
  ['hist','Kurā gadsimtā sākās industriālā revolūcija Lielbritānijā?',['16. gadsimtā','17. gadsimtā','18. gadsimtā','19. gadsimtā'],2],
  ['hist','Kura pilsēta bija Senās Romas impērijas centrs?',['Atēnas','Roma','Kartāga','Aleksandrija'],1],
  ['hist','Kurā gadā tika pieņemta Latvijas Satversme?',['1918','1920','1922','1934'],2],
  ['hist','Kā sauca vikingu kuģus?',['Karavelas','Drakari','Galeras','Frigates'],1],
  ['science','Kura planēta ir pazīstama ar izteiktiem gredzeniem?',['Marss','Venēra','Saturns','Merkurs'],2],
  ['science','Kāds ir cilvēka ķermeņa lielākais orgāns?',['Aknas','Āda','Plaušas','Sirds'],1],
  ['science','Kā sauc dzīvniekus, kuri aktīvi galvenokārt naktī?',['Diennakts dzīvnieki','Nakts dzīvnieki','Migranti','Plēsēji'],1],
  ['science','Kāds spēks notur planētas orbītā ap Sauli?',['Berze','Magnētisms','Gravitācija','Elektrība'],2],
  ['science','Kurā temperatūrā ūdens sasalst pēc Celsija skalas?',['0 °C','10 °C','-10 °C','100 °C'],0],
  ['science','Kura asins grupa tiek uzskatīta par universālo donoru eritrocītu pārliešanā?',['AB pozitīva','O negatīva','A pozitīva','B negatīva'],1],
  ['science','Kā sauc šūnas daļu, kurā glabājas lielākā daļa DNS?',['Kodols','Membrāna','Ribosoma','Citoplazma'],0],
  ['culture','Kurš latviešu dzejnieks sarakstīja poēmu “Daugava”?',['Rainis','Aspazija','Vilis Plūdons','Jānis Akuraters'],0],
  ['culture','Kurā Latvijas pilsētā notiek slavenais operas festivāls?',['Cēsīs','Siguldā','Daugavpilī','Liepājā'],1],
  ['culture','Kurš gleznotājs radījis darbu “Mākslinieka ģimene”?',['Vilhelms Purvītis','Jāzeps Grosvalds','Janis Rozentāls','Kārlis Padegs'],2],
  ['culture','Kā sauc latviešu tautas tradicionālo daudzbalsīgo dziedāšanu?',['Burdoņi','Dziesmu rota','Dainošana','Ganu dziesmas'],0],
  ['culture','Kurš komponists radīja operu “Traviata”?',['Džuzepe Verdi','Džakomo Pučīni','Rosīni','Vāgners'],0],
  ['culture','Kurā valstī radies tango?',['Spānijā','Argentīnā','Francijā','Brazīlijā'],1],
  ['culture','Kā sauc latviešu tautasdziesmu tradicionālo pantmēru?',['Haika','Daina','Sonets','Balāde'],1],
  ['culture','Kurš režisors uzņēma filmu “Limuzīns Jāņu nakts krāsā”?',['Jānis Streičs','Aivars Freimanis','Rolands Kalniņš','Varis Brasla'],0],
  ['culture','Kurā pilsētā atrodas slavenais operteātris La Scala?',['Parīzē','Milānā','Vīnē','Londonā'],1]

];

const CATEGORIES = {
  lv: 'Latvija',
  geo: 'Ģeogrāfija',
  hist: 'Vēsture',
  science: 'Zinātne',
  culture: 'Kultūra'
};

function dayKey() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Riga', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return parts;
}
function dayNumber(key) {
  const [y,m,d] = key.split('-').map(Number);
  return Math.floor(Date.UTC(y,m-1,d) / 86400000);
}
function seededShuffle(items, seed) {
  const a = [...items];
  let x = seed >>> 0;
  for (let i=a.length-1;i>0;i--) {
    x = (Math.imul(x,1664525) + 1013904223) >>> 0;
    const j = x % (i+1);
    [a[i],a[j]] = [a[j],a[i]];
  }
  return a;
}
function dailySet(key, category) {
  const day = dayNumber(key);
  const pool = BANK.map((q,i)=>({id:'q'+(i+1),category:q[0],text:q[1],options:q[2],correct:q[3]})).filter(q=>q.category===category);
  return seededShuffle(pool, day + (Object.keys(CATEGORIES).indexOf(category)+1)*9137).slice(0,10);
}
function json(data,status=200) {
  return Response.json(data,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});
}
async function ensureSchema(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS quiz_attempts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    quiz_date TEXT NOT NULL,
    score INTEGER NOT NULL DEFAULT 0,
    correct_count INTEGER NOT NULL DEFAULT 0,
    total_questions INTEGER NOT NULL DEFAULT 10,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    UNIQUE(user_id,quiz_date)
  )`).run();
  await db.prepare('CREATE INDEX IF NOT EXISTS quiz_attempts_date_idx ON quiz_attempts(quiz_date,score DESC)').run();
  await db.prepare('CREATE INDEX IF NOT EXISTS quiz_attempts_user_idx ON quiz_attempts(user_id,created_at DESC)').run();
  await db.prepare(`CREATE TABLE IF NOT EXISTS quiz_category_attempts (id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,quiz_date TEXT NOT NULL,category TEXT NOT NULL,score INTEGER NOT NULL DEFAULT 0,correct_count INTEGER NOT NULL DEFAULT 0,total_questions INTEGER NOT NULL DEFAULT 10,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),UNIQUE(user_id,quiz_date,category))`).run();
  await db.prepare('CREATE INDEX IF NOT EXISTS quiz_category_attempts_rank_idx ON quiz_category_attempts(user_id,score DESC)').run();
}
async function leaderboard(db) {
  const result = await db.prepare(`SELECT u.id,u.username,u.display_name,u.avatar_url,SUM(a.score) AS points,SUM(a.correct_count) AS correct_answers,COUNT(*) AS rounds FROM (SELECT user_id,score,correct_count,created_at FROM quiz_attempts UNION ALL SELECT user_id,score,correct_count,created_at FROM quiz_category_attempts) a JOIN users u ON u.id=a.user_id WHERE datetime(a.created_at)>=datetime('now','-30 days') GROUP BY u.id,u.username,u.display_name,u.avatar_url ORDER BY points DESC,correct_answers DESC,rounds DESC,MIN(a.created_at) ASC LIMIT 20`).all();
  return result.results || [];
}
export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({error:'Datubāze nav pieejama.'},503);
  const user = await currentUser(request,env);
  if (!user) return json({error:'Lai piedalītos viktorīnā, pieslēdzies savam Savējie kontam.'},401);
  await ensureSchema(env.DB);
  const date = dayKey();
  const category = new URL(request.url).searchParams.get('category') || '';
  if (category && !CATEGORIES[category]) return json({error:'Šāda viktorīnas tēma nav atrasta.'},400);
  const questions = category ? dailySet(date,category).map(({id,category,text,options})=>({id,category:CATEGORIES[category],text,options})) : [];
  const attempt = category ? await env.DB.prepare('SELECT score,correct_count,total_questions,created_at FROM quiz_category_attempts WHERE user_id=? AND quiz_date=? AND category=?').bind(user.id,date,category).first() : null;
  const attempts = await env.DB.prepare('SELECT category FROM quiz_category_attempts WHERE user_id=? AND quiz_date=?').bind(user.id,date).all();
  return json({date,category,questions,attempt:attempt||null,completed:(attempts.results||[]).map(x=>x.category),leaderboard:await leaderboard(env.DB)});
}
export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({error:'Datubāze nav pieejama.'},503);
  const user = await currentUser(request,env);
  if (!user) return json({error:'Lai iesniegtu atbildes, pieslēdzies savam Savējie kontam.'},401);
  let body;
  try { body=await request.json(); } catch { return json({error:'Neizdevās nolasīt atbildes.'},400); }
  const category=body?.category;
  if (!CATEGORIES[category]) return json({error:'Izvēlies viktorīnas tēmu.'},400);
  await ensureSchema(env.DB);
  const date=dayKey(), questions=dailySet(date,category);
  const answers=body?.answers && typeof body.answers==='object' ? body.answers : {};
  if (questions.length!==10 || Object.keys(answers).length!==10 || questions.some(q=>!Number.isInteger(answers[q.id]) || answers[q.id]<0 || answers[q.id]>=q.options.length)) return json({error:'Atbildi uz visiem 10 jautājumiem, pirms iesniedz rezultātu.'},400);
  const existing=await env.DB.prepare('SELECT score,correct_count,total_questions,created_at FROM quiz_category_attempts WHERE user_id=? AND quiz_date=? AND category=?').bind(user.id,date,category).first();
  if(existing) return json({error:'Šodien šo viktorīnu jau esi izpildījis.',attempt:existing,leaderboard:await leaderboard(env.DB)},409);
  const correct=questions.filter(q=>answers[q.id]===q.correct).length, score=correct*100, id=crypto.randomUUID();
  try {
    await env.DB.prepare('INSERT INTO quiz_category_attempts (id,user_id,quiz_date,category,score,correct_count,total_questions) VALUES (?,?,?,?,?,?,?)').bind(id,user.id,date,category,score,correct,10).run();
  } catch(error) {
    const saved=await env.DB.prepare('SELECT score,correct_count,total_questions,created_at FROM quiz_category_attempts WHERE user_id=? AND quiz_date=? AND category=?').bind(user.id,date,category).first();
    if(saved) return json({error:'Šodien šo viktorīnu jau esi izpildījis.',attempt:saved,leaderboard:await leaderboard(env.DB)},409);
    throw error;
  }
  return json({attempt:{score,correct_count:correct,total_questions:10},leaderboard:await leaderboard(env.DB)});
}
