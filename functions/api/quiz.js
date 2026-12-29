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
function dailySet(key) {
  const day = dayNumber(key);
  const cycle = Math.floor(day / 4);
  const slot = day % 4;
  const shuffled = seededShuffle(BANK.map((q,i)=>({...{id:'q'+(i+1),category:q[0],text:q[1],options:q[2],correct:q[3]}})), cycle + 9137);
  return shuffled.slice(slot*10, slot*10+10);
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
}
async function leaderboard(db) {
  const result = await db.prepare(`SELECT u.id,u.username,u.display_name,u.avatar_url,
    SUM(a.score) AS points, SUM(a.correct_count) AS correct_answers,
    COUNT(a.id) AS rounds
    FROM quiz_attempts a JOIN users u ON u.id=a.user_id
    GROUP BY u.id,u.username,u.display_name,u.avatar_url
    ORDER BY points DESC, correct_answers DESC, rounds DESC, MIN(a.created_at) ASC
    LIMIT 3`).all();
  return result.results || [];
}
export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({error:'Datubāze nav pieejama.'},503);
  const user = await currentUser(request,env);
  if (!user) return json({error:'Lai piedalītos viktorīnā, pieslēdzies savam Savējie kontam.'},401);
  await ensureSchema(env.DB);
  const date = dayKey();
  const questions = dailySet(date).map(({id,category,text,options})=>({id,category:CATEGORIES[category],text,options}));
  const attempt = await env.DB.prepare('SELECT score,correct_count,total_questions,created_at FROM quiz_attempts WHERE user_id=? AND quiz_date=?').bind(user.id,date).first();
  return json({date,questions,attempt:attempt||null,leaderboard:await leaderboard(env.DB)});
}
export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({error:'Datubāze nav pieejama.'},503);
  const user = await currentUser(request,env);
  if (!user) return json({error:'Lai iesniegtu atbildes, pieslēdzies savam Savējie kontam.'},401);
  let body;
  try { body=await request.json(); } catch { return json({error:'Neizdevās nolasīt atbildes.'},400); }
  await ensureSchema(env.DB);
  const date=dayKey();
  const questions=dailySet(date);
  const answers=body?.answers && typeof body.answers==='object' ? body.answers : {};
  if (Object.keys(answers).length!==questions.length || questions.some(q=>!Number.isInteger(answers[q.id]) || answers[q.id]<0 || answers[q.id]>=q.options.length)) {
    return json({error:'Atbildi uz visiem 10 jautājumiem, pirms iesniedz rezultātu.'},400);
  }
  const existing=await env.DB.prepare('SELECT score,correct_count,total_questions,created_at FROM quiz_attempts WHERE user_id=? AND quiz_date=?').bind(user.id,date).first();
  if(existing) return json({error:'Šodienas viktorīna jau ir izpildīta.',attempt:existing,leaderboard:await leaderboard(env.DB)},409);
  const correct=questions.filter(q=>answers[q.id]===q.correct).length;
  const score=correct*100;
  const id=crypto.randomUUID();
  try {
    await env.DB.prepare('INSERT INTO quiz_attempts (id,user_id,quiz_date,score,correct_count,total_questions) VALUES (?,?,?,?,?,?)').bind(id,user.id,date,score,correct,questions.length).run();
  } catch (error) {
    const saved=await env.DB.prepare('SELECT score,correct_count,total_questions,created_at FROM quiz_attempts WHERE user_id=? AND quiz_date=?').bind(user.id,date).first();
    if(saved) return json({error:'Šodienas viktorīna jau ir izpildīta.',attempt:saved,leaderboard:await leaderboard(env.DB)},409);
    throw error;
  }
  return json({attempt:{score,correct_count:correct,total_questions:questions.length},leaderboard:await leaderboard(env.DB)});
}
