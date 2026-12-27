import { currentUser } from "./_auth.js";
import { getPlan } from "./_premium.js";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});

function makeBirthdayCardArt(start,end,icon,label,number){const safe=String(label).replace(/[&<>"]/g,"");const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1100" viewBox="0 0 900 1100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${start}"/><stop offset="1" stop-color="${end}"/></linearGradient><radialGradient id="glow"><stop stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="900" height="1100" rx="54" fill="url(#g)"/><rect x="34" y="34" width="832" height="1032" rx="38" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="3"/><circle cx="450" cy="410" r="290" fill="url(#glow)"/><path d="M110 175 Q450 65 790 175 M110 925 Q450 1035 790 925" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="3"/><text x="450" y="285" text-anchor="middle" font-family="Georgia,serif" font-size="54" letter-spacing="8" fill="#fff">SAVĒJIE</text><text x="450" y="525" text-anchor="middle" font-size="210">${icon}</text><text x="450" y="690" text-anchor="middle" font-family="Georgia,serif" font-size="68" font-weight="bold" fill="#fff">Daudz laimes</text><text x="450" y="775" text-anchor="middle" font-family="Georgia,serif" font-size="68" font-weight="bold" fill="#fff">dzimšanas dienā!</text><text x="450" y="890" text-anchor="middle" font-family="Arial,sans-serif" font-size="34" fill="#fff" opacity=".92">${safe}</text><text x="450" y="1005" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" letter-spacing="5" fill="#fff" opacity=".75">AR SILTIEM VĒLĒJUMIEM</text><circle cx="140" cy="330" r="12" fill="#fff" opacity=".8"/><circle cx="760" cy="350" r="9" fill="#fff" opacity=".7"/><circle cx="170" cy="820" r="8" fill="#fff" opacity=".65"/><circle cx="735" cy="820" r="13" fill="#fff" opacity=".7"/></svg>`;return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg)}

const GIFTS=[
{id:"rose",name:"Sarkana roze",price:250,art:"https://mint.gg/free-3d-models/png/red-rose-flower.png",category:"flowers"},
{id:"bouquet",name:"Rozā rožu pušķis",price:250,art:"https://mint.gg/free-3d-models/png/pink-rose-bouquet.png",category:"flowers"},
{id:"tulips",name:"Sarkano tulpju pušķis",price:250,art:"https://mint.gg/free-3d-models/png/red-tulip-bouquet.png",category:"flowers"},
{id:"teddy",name:"Plīša lācītis",price:250,art:"https://mint.gg/free-3d-models/png/brown-teddy-bear.png?v=2026-12-08",category:"toys"},
{id:"cake",name:"Dzimšanas dienas kūka",price:250,art:"https://mint.gg/free-3d-models/png/birthday-cake-with-candles.png",category:"sweets"},
{id:"balloon",name:"Zilais svētku balons",price:250,art:"https://mint.gg/free-3d-models/png/blue-party-balloon.png",category:"balloons"},
{id:"cupcake_birthday",name:"Svētku kēksiņš ar svecīti",price:250,art:"https://mint.gg/free-3d-models/png/birthday-cupcake-with-candle.png",category:"sweets"},
{id:"choc_cupcake",name:"Šokolādes kēksiņš",price:250,art:"https://mint.gg/free-3d-models/png/chocolate-cupcake.png",category:"sweets"},
{id:"choc_cake",name:"Šokolādes kūkas šķēle",price:250,art:"https://mint.gg/free-3d-models/png/chocolate-cake-slice.png",category:"sweets"},
{id:"cheesecake",name:"Siera kūkas šķēle",price:250,art:"https://mint.gg/free-3d-models/png/cheesecake-slice.png",category:"sweets"},
{id:"brownie",name:"Šokolādes braunijs",price:250,art:"https://mint.gg/free-3d-models/png/chocolate-brownie.png",category:"sweets"},
{id:"truffle",name:"Šokolādes trifeles konfekte",price:250,art:"https://mint.gg/free-3d-models/png/chocolate-truffle.png",category:"sweets"},
{id:"macarons",name:"Franču makarūnu tornītis",price:250,art:"https://mint.gg/free-3d-models/png/macaron-stack.png",category:"sweets"},
{id:"donut_pink",name:"Rozā glazūras virtulis",price:250,art:"https://mint.gg/free-3d-models/png/pink-glazed-donut.png",category:"sweets"},
{id:"donut_sprinkle",name:"Virtulis ar dekoratīvām skaidiņām",price:250,art:"https://mint.gg/free-3d-models/png/sprinkle-donut.png",category:"sweets"},
{id:"eclair",name:"Šokolādes eklērs",price:250,art:"https://mint.gg/free-3d-models/png/chocolate-eclair.png",category:"sweets"},
{id:"icecream",name:"Saldējuma deserts",price:250,art:"https://mint.gg/free-3d-models/png/ice-cream-sundae.png",category:"sweets"},
{id:"strawberry_ice",name:"Zemeņu saldējuma konuss",price:250,art:"https://mint.gg/free-3d-models/png/strawberry-ice-cream-cone.png",category:"sweets"},
{id:"cotton_candy",name:"Rozā cukurvate",price:250,art:"https://mint.gg/free-3d-models/png/cotton-candy.png",category:"sweets"},
{id:"fruit_tart",name:"Augļu tartalete",price:250,art:"https://mint.gg/free-3d-models/png/fruit-tart.png",category:"sweets"},
{id:"heart_cake",name:"Sirds formas kūka",price:250,art:"https://mint.gg/free-3d-models/png/heart-shaped-cake.png",category:"sweets"},
{id:"heart_cookie",name:"Sirds formas cepums",price:250,art:"https://mint.gg/free-3d-models/png/heart-shaped-cookie.png",category:"sweets"},
{id:"heart_lollipop",name:"Sirds formas ledene",price:250,art:"https://mint.gg/free-3d-models/png/heart-lollipop.png",category:"sweets"},
{id:"gummy_bear",name:"Krāsainais želejlācītis",price:250,art:"https://mint.gg/free-3d-models/png/gummy-bear.png",category:"sweets"},
{id:"orchid",name:"Orhidejas zieds",price:250,art:"https://mint.gg/free-3d-models/png/cattleya-orchid-flower.png",category:"flowers"},
{id:"dahlia",name:"Dālijas zieds",price:250,art:"https://mint.gg/free-3d-models/png/dahlia-flower.png",category:"flowers"},
{id:"peony",name:"Rozā peonija",price:250,art:"https://mint.gg/free-3d-models/png/pink-peony-flower.png",category:"flowers"},
{id:"hydrangea",name:"Zilā hortenzija",price:250,art:"https://mint.gg/free-3d-models/png/blue-hydrangea-flower.png",category:"flowers"},
{id:"white_rose",name:"Balta roze",price:250,art:"https://mint.gg/free-3d-models/png/white-rose-flower.png",category:"flowers"},
{id:"yellow_rose",name:"Dzeltena roze",price:250,art:"https://mint.gg/free-3d-models/png/yellow-rose-flower.png",category:"flowers"}

,{id:"white_hydrangea_bouquet",name:"Balto hortenziju pušķis",price:250,art:"https://mint.gg/free-3d-models/png/white-hydrangea-bouquet.png?v=2026-12-18",category:"flowers"}
,{id:"wildflower_bouquet",name:"Pļavas ziedu pušķis",price:250,art:"https://mint.gg/free-3d-models/png/wildflower-bouquet.png?v=2026-12-18",category:"flowers"}
,{id:"flower_vase",name:"Rožu pušķis zilā vāzē",price:250,art:"https://mint.gg/free-3d-models/png/flower-bouquet-in-vase.png?v=2026-12-08",category:"flowers"}

,{id:"plush_bunny",name:"Mīkstais zaķītis",price:250,art:"https://mint.gg/free-3d-models/png/plush-bunny-toy.png?v=2026-12-08",category:"toys"}
,{id:"plush_dino",name:"Plīša dinozauriņš",price:250,art:"https://mint.gg/free-3d-models/png/plush-dinosaur-toy.png?v=2026-12-18",category:"toys"}
,{id:"plush_elephant",name:"Plīša zilonītis",price:250,art:"https://mint.gg/free-3d-models/png/plush-elephant-toy.png?v=2026-12-08",category:"toys"}
,{id:"plush_giraffe",name:"Plīša žirafe",price:250,art:"https://mint.gg/free-3d-models/png/plush-giraffe-toy.png?v=2026-12-18",category:"toys"}
,{id:"plush_panda",name:"Plīša panda",price:250,art:"https://mint.gg/free-3d-models/png/plush-panda-toy.png?v=2026-12-18",category:"toys"}
,{id:"plush_puppy",name:"Plīša sunītis",price:250,art:"https://mint.gg/free-3d-models/png/plush-puppy-dog-toy.png?v=2026-12-18",category:"toys"}
,{id:"plush_unicorn",name:"Plīša vienradzis",price:250,art:"https://mint.gg/free-3d-models/png/plush-unicorn-toy.png?v=2026-12-18",category:"toys"}
,{id:"plush_white_bear",name:"Baltais plīša lācītis",price:250,art:"https://mint.gg/free-3d-models/png/plush-teddy-bear-white.png?v=2026-12-18",category:"toys"}
,{id:"rubber_duck",name:"Dzeltenā gumijas pīlīte",price:250,art:"https://mint.gg/free-3d-models/png/rubber-duck.png?v=2026-12-18",category:"toys"}
,{id:"plush_monkey",name:"Plīša mērkaķītis",price:250,art:"https://mint.gg/free-3d-models/png/plush-monkey-toy-clip-art.png?v=1",category:"toys"}
,{id:"valentine_teddy",name:"Rozā lācītis ar sirdi",price:250,art:"https://mint.gg/free-3d-models/png/valentine-teddy-bear.png?v=2026-12-09",category:"toys"}
,{id:"christmas_teddy",name:"Svētku lācītis ar sarkanu cepuri",price:250,art:"https://mint.gg/free-3d-models/png/christmas-teddy-bear.png?v=2026-12-08",category:"toys"}
,{id:"cartoon_teddy",name:"Jautrais multfilmu lācītis",price:250,art:"https://mint.gg/free-3d-models/png/cartoon-teddy-bear.png?v=2026-12-18",category:"toys"}
,{id:"lowpoly_teddy",name:"Mazais ģeometriskais lācītis",price:250,art:"https://mint.gg/free-3d-models/png/low-poly-teddy-bear.png?v=2026-12-18",category:"toys"}
,{id:"rag_doll",name:"Lupatu lellīte ar bizēm",price:250,art:"https://mint.gg/free-3d-models/png/cloth-rag-doll.png?v=2026-12-08",category:"toys"}
,{id:"dragon_puppet",name:"Zaļais pūķītis – rokas lelle",price:250,art:"https://mint.gg/free-3d-models/png/hand-puppet.png?v=2026-12-18",category:"toys"}
,{id:"baby_doll",name:"Lellīte rozā tērpā",price:250,art:"https://mint.gg/free-3d-models/png/plastic-baby-doll.png?v=2026-12-18",category:"toys"}
,{id:"plush_cat",name:"Plīša kaķēns",price:250,art:"https://mint.gg/free-3d-models/png/plush-cat-toy-clip-art.png?v=1",category:"toys"}
,{id:"plush_penguin",name:"Plīša pingvīnēns",price:250,art:"https://mint.gg/free-3d-models/png/plush-penguin-toy-clip-art.png?v=1",category:"toys"}
,{id:"plush_monkey_art",name:"Mīļais plīša mērkaķītis",price:250,art:"https://mint.gg/free-3d-models/png/plush-monkey-toy-clip-art.png?v=1",category:"toys"},

{id:"balloon_blue",name:"Zilais hēlija balons",price:250,art:"https://mint.gg/free-3d-models/png/blue-party-balloon.png?v=2026-12-18",artFilter:"none",category:"balloons"},
{id:"balloon_sky",name:"Debeszilais hēlija balons",price:250,art:"https://mint.gg/free-3d-models/png/blue-party-balloon.png?v=2026-12-18",artFilter:"hue-rotate(18deg) saturate(1.1)",category:"balloons"},
{id:"balloon_violet",name:"Violetais hēlija balons",price:250,art:"https://mint.gg/free-3d-models/png/blue-party-balloon.png?v=2026-12-18",artFilter:"hue-rotate(75deg) saturate(1.2)",category:"balloons"},
{id:"balloon_red",name:"Sarkanais svētku balons",price:250,art:"https://mint.gg/free-3d-models/png/red-party-balloon.png?v=2026-12-02",artFilter:"none",category:"balloons"},
{id:"balloon_pink",name:"Rozā svētku balons",price:250,art:"https://mint.gg/free-3d-models/png/red-party-balloon.png?v=2026-12-02",artFilter:"hue-rotate(325deg) saturate(1.05)",category:"balloons"},
{id:"balloon_gold",name:"Zeltainais svētku balons",price:250,art:"https://mint.gg/free-3d-models/png/red-party-balloon.png?v=2026-12-02",artFilter:"hue-rotate(28deg) saturate(1.45)",category:"balloons"},
{id:"balloon_heart",name:"Sirds formas balons",price:250,art:"https://mint.gg/free-3d-models/png/red-heart-balloon.png?v=2026-12-09",artFilter:"none",category:"balloons"},
{id:"balloon_heart_pink",name:"Rozā sirds balons",price:250,art:"https://mint.gg/free-3d-models/png/red-heart-balloon.png?v=2026-12-09",artFilter:"hue-rotate(325deg) saturate(1.1)",category:"balloons"},
{id:"balloon_heart_purple",name:"Violetā sirds balons",price:250,art:"https://mint.gg/free-3d-models/png/red-heart-balloon.png?v=2026-12-09",artFilter:"hue-rotate(75deg) saturate(1.15)",category:"balloons"},
{id:"balloon_star",name:"Zelta zvaigznes balons",price:250,art:"https://mint.gg/free-3d-models/png/gold-star-foil-balloon.png?v=2026-12-09",artFilter:"none",category:"balloons"},
{id:"balloon_star_silver",name:"Sudraba zvaigznes balons",price:250,art:"https://mint.gg/free-3d-models/png/gold-star-foil-balloon.png?v=2026-12-09",artFilter:"grayscale(1) brightness(1.25)",category:"balloons"},
{id:"balloon_star_pink",name:"Rozā zvaigznes balons",price:250,art:"https://mint.gg/free-3d-models/png/gold-star-foil-balloon.png?v=2026-12-09",artFilter:"hue-rotate(300deg) saturate(1.25)",category:"balloons"},
{id:"balloon_hearts",name:"Sirsniņu balonu pušķis",price:250,art:"https://mint.gg/free-3d-models/png/heart-balloon-bunch.png?v=2026-12-24",artFilter:"none",category:"balloons"},
{id:"balloon_hearts_purple",name:"Violetu sirsniņu pušķis",price:250,art:"https://mint.gg/free-3d-models/png/heart-balloon-bunch.png?v=2026-12-24",artFilter:"hue-rotate(65deg) saturate(1.2)",category:"balloons"},
{id:"balloon_party",name:"Krāsainu balonu pušķis",price:250,art:"https://mint.gg/free-3d-models/png/party-balloon-bunch.png?v=2026-12-09",artFilter:"none",category:"balloons"},
{id:"birthday_card_1",name:"Apsveikuma kartīte 1 — Baloni debesīs",price:250,art:makeBirthdayCardArt("#172b4d","#65a9df","🎈","Baloni debesīs",1),category:"cards"},
{id:"birthday_card_2",name:"Apsveikuma kartīte 2 — Ziedu sveiciens",price:250,art:makeBirthdayCardArt("#51284f","#ed9acb","🌸","Ziedu sveiciens",2),category:"cards"},
{id:"birthday_card_3",name:"Apsveikuma kartīte 3 — Saldais mirklis",price:250,art:makeBirthdayCardArt("#55351f","#e8b75b","🎂","Saldais mirklis",3),category:"cards"},
{id:"birthday_card_4",name:"Apsveikuma kartīte 4 — Zaļais prieks",price:250,art:makeBirthdayCardArt("#203b35","#9bc9a2","🌿","Zaļais prieks",4),category:"cards"},
{id:"birthday_card_5",name:"Apsveikuma kartīte 5 — Zvaigžņu vēlējums",price:250,art:makeBirthdayCardArt("#402c63","#c4a4f5","✨","Zvaigžņu vēlējums",5),category:"cards"},
{id:"birthday_card_6",name:"Apsveikuma kartīte 6 — Sirds siltums",price:250,art:makeBirthdayCardArt("#5b2639","#f29ab0","💗","Sirds siltums",6),category:"cards"},
{id:"birthday_card_7",name:"Apsveikuma kartīte 7 — Sveču gaisma",price:250,art:makeBirthdayCardArt("#253a65","#f4ce79","🕯️","Sveču gaisma",7),category:"cards"},
{id:"birthday_card_8",name:"Apsveikuma kartīte 8 — Mīļš apskāviens",price:250,art:makeBirthdayCardArt("#6a3a22","#e8b07c","🧸","Mīļš apskāviens",8),category:"cards"},
{id:"birthday_card_9",name:"Apsveikuma kartīte 9 — Viegls kā tauriņš",price:250,art:makeBirthdayCardArt("#1f5260","#9ee2e5","🦋","Viegls kā tauriņš",9),category:"cards"},
{id:"birthday_card_10",name:"Apsveikuma kartīte 10 — Saules sveiciens",price:250,art:makeBirthdayCardArt("#513c24","#f2d18a","🌻","Saules sveiciens",10),category:"cards"},
{id:"birthday_card_11",name:"Apsveikuma kartīte 11 — Lavandas sapnis",price:250,art:makeBirthdayCardArt("#4a2d68","#d6b4ff","🪻","Lavandas sapnis",11),category:"cards"},
{id:"birthday_card_12",name:"Apsveikuma kartīte 12 — Zemeņu prieks",price:250,art:makeBirthdayCardArt("#7b3440","#ffc5aa","🍓","Zemeņu prieks",12),category:"cards"},
{id:"birthday_card_13",name:"Apsveikuma kartīte 13 — Nakts debesis",price:250,art:makeBirthdayCardArt("#233b54","#b6d4ef","🌙","Nakts debesis",13),category:"cards"},
{id:"birthday_card_14",name:"Apsveikuma kartīte 14 — Pavasara ziedi",price:250,art:makeBirthdayCardArt("#62412d","#f0b5a2","🌷","Pavasara ziedi",14),category:"cards"},
{id:"birthday_card_15",name:"Apsveikuma kartīte 15 — Īpašs pārsteigums",price:250,art:makeBirthdayCardArt("#334a75","#e9d8a8","🎁","Īpašs pārsteigums",15),category:"cards"},
{id:"birthday_card_16",name:"Apsveikuma kartīte 16 — Maģiska diena",price:250,art:makeBirthdayCardArt("#613d67","#f2c2e8","🦄","Maģiska diena",16),category:"cards"},
{id:"birthday_card_17",name:"Apsveikuma kartīte 17 — Veiksmes vēlējums",price:250,art:makeBirthdayCardArt("#284b47","#c6d9a1","🍀","Veiksmes vēlējums",17),category:"cards"},
{id:"birthday_card_18",name:"Apsveikuma kartīte 18 — Salds prieks",price:250,art:makeBirthdayCardArt("#7a4b29","#f4c18b","🧁","Salds prieks",18),category:"cards"},
{id:"birthday_card_19",name:"Apsveikuma kartīte 19 — Svētku konfeti",price:250,art:makeBirthdayCardArt("#273d60","#f1a9a9","🎊","Svētku konfeti",19),category:"cards"},
{id:"birthday_card_20",name:"Apsveikuma kartīte 20 — Rožu sveiciens",price:250,art:makeBirthdayCardArt("#6b304d","#f5c2cf","🌹","Rožu sveiciens",20),category:"cards"},
{id:"birthday_card_21",name:"Apsveikuma kartīte 21 — Jautrs vilnis",price:250,art:makeBirthdayCardArt("#284c69","#b7e5ed","🐬","Jautrs vilnis",21),category:"cards"},
{id:"birthday_card_22",name:"Apsveikuma kartīte 22 — Mirdzoša diena",price:250,art:makeBirthdayCardArt("#634a26","#f1d27b","⭐","Mirdzoša diena",22),category:"cards"},
{id:"birthday_card_23",name:"Apsveikuma kartīte 23 — Mazā maģija",price:250,art:makeBirthdayCardArt("#3d315f","#d4b8f2","🪄","Mazā maģija",23),category:"cards"},
{id:"birthday_card_24",name:"Apsveikuma kartīte 24 — Kūkas gabaliņš",price:250,art:makeBirthdayCardArt("#6b3b32","#f2b18e","🍰","Kūkas gabaliņš",24),category:"cards"},
{id:"birthday_card_25",name:"Apsveikuma kartīte 25 — Miera vēlējums",price:250,art:makeBirthdayCardArt("#2f4b39","#b7d2a3","🕊️","Miera vēlējums",25),category:"cards"},
{id:"birthday_card_26",name:"Apsveikuma kartīte 26 — Ziedu pušķis",price:250,art:makeBirthdayCardArt("#51334e","#e8b6d6","💐","Ziedu pušķis",26),category:"cards"}

];
async function prepare(db){
 try{await db.prepare("ALTER TABLE users ADD COLUMN birthday TEXT").run()}catch(e){if(!/duplicate column|already exists/i.test(String(e)))throw e}
 await db.prepare(`CREATE TABLE IF NOT EXISTS birthday_gifts(id TEXT PRIMARY KEY,sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,gift_id TEXT NOT NULL,visibility TEXT NOT NULL DEFAULT 'public' CHECK(visibility IN ('public','private')),created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))`).run();
 await db.prepare("CREATE INDEX IF NOT EXISTS birthday_gifts_recipient_idx ON birthday_gifts(recipient_id,created_at DESC)").run();
}
export async function onRequest({request,env}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const me=await currentUser(request,env);if(!me)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 try{
  await prepare(env.DB);
  if(request.method==="GET"){
   const own=await env.DB.prepare("SELECT birthday FROM users WHERE id=?").bind(me.id).first();
   const friends=await env.DB.prepare(`SELECT u.id,u.username,u.display_name,u.avatar_url,u.birthday FROM friend_requests fr JOIN users u ON u.id=CASE WHEN fr.sender_id=? THEN fr.recipient_id ELSE fr.sender_id END WHERE fr.status='accepted' AND (fr.sender_id=? OR fr.recipient_id=?) ORDER BY u.display_name COLLATE NOCASE LIMIT 500`).bind(me.id,me.id,me.id).all();
   const gifts=await env.DB.prepare(`SELECT g.id,g.gift_id,g.visibility,g.created_at,g.sender_id,g.recipient_id,s.display_name AS sender_name,r.display_name AS recipient_name FROM birthday_gifts g JOIN users s ON s.id=g.sender_id JOIN users r ON r.id=g.recipient_id WHERE g.sender_id=? OR (g.recipient_id=? AND g.visibility='private') ORDER BY g.created_at DESC LIMIT 50`).bind(me.id,me.id).all();
   return json({birthday:own?.birthday||"",friends:friends.results||[],gifts:gifts.results||[],catalog:GIFTS,plan:await getPlan(me.id,env)});
  }
  if(request.method==="POST"){
   const body=await request.json().catch(()=>({}));
   if(body.action==="birthday"){
    const value=String(body.birthday||"").trim();
    if(value&&!/^\d{4}-\d{2}-\d{2}$/.test(value))return json({error:"Izvēlies derīgu dzimšanas datumu."},400);
    if(value&&new Date(value+"T00:00:00Z").toISOString().slice(0,10)!==value)return json({error:"Izvēlies derīgu dzimšanas datumu."},400);
    await env.DB.prepare("UPDATE users SET birthday=? WHERE id=?").bind(value||null,me.id).run();
    return json({ok:true,birthday:value});
   }
   if(body.action==="send"){
    const gift=GIFTS.find(g=>g.id===String(body.giftId||""));const recipientId=String(body.recipientId||"");const visibility=body.visibility==="private"?"private":"public";
    if(!gift)return json({error:"Šāda dāvana nav atrasta."},404);
    if(!recipientId||recipientId===me.id)return json({error:"Izvēlies draugu, kuram nosūtīt dāvanu."},400);
    const friend=await env.DB.prepare("SELECT 1 FROM friend_requests WHERE status='accepted' AND ((sender_id=? AND recipient_id=?) OR (sender_id=? AND recipient_id=?)) LIMIT 1").bind(me.id,recipientId,recipientId,me.id).first();
    if(!friend)return json({error:"Dāvanu var nosūtīt tikai apstiprinātam draugam."},403);
    const plan=await getPlan(me.id,env);
    const freeForPlan=plan==="premium_plus";
    if(!freeForPlan)return json({error:"Šai dāvanai nepieciešams maksājums. Maksājumu sistēma vēl nav pieslēgta, tāpēc nauda netiks iekasēta un dāvana netika nosūtīta."},402);
    const id=crypto.randomUUID();
    await env.DB.prepare("INSERT INTO birthday_gifts(id,sender_id,recipient_id,gift_id,visibility) VALUES(?,?,?,?,?)").bind(id,me.id,recipientId,gift.id,visibility).run();
    if(visibility==="public"){
     const sender=await env.DB.prepare("SELECT display_name FROM users WHERE id=?").bind(me.id).first();
     const recipient=await env.DB.prepare("SELECT display_name FROM users WHERE id=?").bind(recipientId).first();
     await env.DB.prepare("INSERT INTO posts(id,user_id,body) VALUES(?,?,?)").bind(crypto.randomUUID(),me.id,`🎁 ${sender?.display_name||"Draugs"} apsveica ${recipient?.display_name||"draugu"} un nosūtīja dāvanu: ${gift.name}.`).run();
    }
    await env.DB.prepare("INSERT INTO notifications(id,recipient_id,actor_id,type) VALUES(?,?,?,'birthday_gift')").bind(crypto.randomUUID(),recipientId,me.id).run().catch(()=>{});
    return json({ok:true,message:"Dāvana nosūtīta!"},201);
   }
  }
  return json({error:"Nepareiza pieprasījuma metode."},405);
 }catch(error){console.error("Savējie birthdays API:",error);return json({error:"Neizdevās ielādēt dzimšanas dienu sadaļu. Mēģini vēlreiz."},500)}
}