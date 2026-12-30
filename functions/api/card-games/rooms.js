import { currentUser } from "../_auth.js";

const ALLOWED_GAMES = new Set(["duraks","zole","solitaire","hearts","gin-rummy","spades","poker","war","crazy-eights","savejie-challenge"]);
const json = (data, status=200) => new Response(JSON.stringify(data), {status, headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
let schemaReady;
async function ensureSchema(db) {
  if (!schemaReady) schemaReady = (async () => {
    await db.prepare(`CREATE TABLE IF NOT EXISTS card_game_rooms (
      id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, game_id TEXT NOT NULL,
      host_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'waiting' CHECK(status IN ('waiting','playing','finished','closed')),
      max_players INTEGER NOT NULL DEFAULT 4, game_state TEXT,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    )`).run();
    const columns = await db.prepare("PRAGMA table_info(card_game_rooms)").all();
    if (!(columns.results || []).some(column => column.name === "game_state")) {
      await db.prepare("ALTER TABLE card_game_rooms ADD COLUMN game_state TEXT").run();
    }
    await db.prepare(`CREATE TABLE IF NOT EXISTS card_game_room_players (
      room_id TEXT NOT NULL REFERENCES card_game_rooms(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      seat INTEGER NOT NULL, joined_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      PRIMARY KEY(room_id,user_id), UNIQUE(room_id,seat)
    )`).run();
    await db.prepare("CREATE INDEX IF NOT EXISTS card_game_rooms_waiting_idx ON card_game_rooms(status,created_at)").run();
  })();
  try { await schemaReady; } catch (e) { schemaReady=null; throw e; }
}
const code = () => {
  const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes=crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes,b=>alphabet[b%alphabet.length]).join("");
};
const SUITS=["♠","♥","♦","♣"], RANKS=["2","3","4","5","6","7","8","9","10","J","Q","K","A"];
const shuffledDeck=()=>SUITS.flatMap(s=>RANKS.map(r=>({id:r+s,r,s}))).sort(()=>Math.random()-.5);
const rank=c=>RANKS.indexOf(c.r);
const cardPoints=c=>c.r==='A'?1:['J','Q','K'].includes(c.r)?10:Number(c.r);
function ginDeadwood(hand){
  const used=new Set(),groups={};
  hand.forEach(c=>(groups[c.r]??=[]).push(c));
  Object.values(groups).filter(g=>g.length>=3).forEach(g=>g.forEach(c=>used.add(c.id)));
  for(const suit of SUITS){
    const run=hand.filter(c=>c.s===suit&&!used.has(c.id)).sort((a,b)=>rank(a)-rank(b));
    let seq=[];
    for(const card of run){
      if(!seq.length||rank(card)===rank(seq[seq.length-1])+1)seq.push(card);
      else{if(seq.length>=3)seq.forEach(c=>used.add(c.id));seq=[card];}
    }
    if(seq.length>=3)seq.forEach(c=>used.add(c.id));
  }
  return hand.filter(c=>!used.has(c.id)).reduce((n,c)=>n+cardPoints(c),0);
}
function pokerValue(c){return c.r==='A'?14:c.r==='K'?13:c.r==='Q'?12:c.r==='J'?11:Number(c.r);}
function pokerHand(hand){
  const vals=hand.map(pokerValue).sort((a,b)=>b-a),counts={};hand.forEach(c=>counts[c.r]=(counts[c.r]||0)+1);
  const groups=Object.entries(counts).map(([r,n])=>({n,v:pokerValue({r})})).sort((a,b)=>b.n-a.n||b.v-a.v);
  const flush=hand.every(c=>c.s===hand[0].s),unique=[...new Set(vals)].sort((a,b)=>b-a);
  let straight=unique.length===5&&unique[0]-unique[4]===4?unique[0]:0;if(unique.join(',')==='14,5,4,3,2')straight=5;
  if(straight&&flush)return {rank:8,tie:[straight],label:'Straight flush'};
  if(groups[0].n===4)return {rank:7,tie:[groups[0].v,groups[1].v],label:'Četras vienādas'};
  if(groups[0].n===3&&groups[1].n===2)return {rank:6,tie:[groups[0].v,groups[1].v],label:'Full house'};
  if(flush)return {rank:5,tie:vals,label:'Flush'};
  if(straight)return {rank:4,tie:[straight],label:'Straight'};
  if(groups[0].n===3)return {rank:3,tie:[groups[0].v,...groups.slice(1).map(x=>x.v)],label:'Trīs vienādas'};
  if(groups[0].n===2&&groups[1].n===2)return {rank:2,tie:[Math.max(groups[0].v,groups[1].v),Math.min(groups[0].v,groups[1].v),groups[2].v],label:'Divi pāri'};
  if(groups[0].n===2)return {rank:1,tie:[groups[0].v,...groups.slice(1).map(x=>x.v)],label:'Pāris'};
  return {rank:0,tie:vals,label:'Augstā kārts'};
}
function comparePoker(a,b){if(a.rank!==b.rank)return a.rank>b.rank?1:-1;for(let i=0;i<Math.max(a.tie.length,b.tie.length);i++){const x=a.tie[i]||0,y=b.tie[i]||0;if(x!==y)return x>y?1:-1;}return 0;}

async function roomView(db, room, viewerId) {
  const result=await db.prepare(`SELECT p.user_id AS id,p.seat,u.username,u.display_name,u.avatar_url
    FROM card_game_room_players p JOIN users u ON u.id=p.user_id
    WHERE p.room_id=? ORDER BY p.seat`).bind(room.id).all();
  const players=result.results||[];
  let game=null;
  if (room.game_state) {
    const state=JSON.parse(room.game_state);
    if (room.game_id==="war") {
      game={type:"war",round:state.round,pot:state.pot.length,players:players.map(p=>({id:p.id,seat:p.seat,cards:state.hands[p.id]?.length||0,revealed:state.revealed[p.id]||state.lastBattle?.[p.id]||null})),myCards:state.hands[viewerId]?.length||0,hasRevealed:!!state.revealed[viewerId],winnerId:state.winnerId||null};
    } else if (["crazy-eights","savejie-challenge"].includes(room.game_id)) {
      game={type:"crazy-eights",top:state.discard.at(-1),activeSuit:state.activeSuit,deckCount:state.deck.length,currentPlayerId:state.order[state.turn],winnerId:state.winnerId||null,hasDrawn:!!state.drawnCardId,drawnCardId:state.drawnCardId||null,players:players.map(p=>({id:p.id,seat:p.seat,cards:state.hands[p.id]?.length||0})),myHand:state.hands[viewerId]||[],canPlay:(state.hands[viewerId]||[]).some(c=>c.s===state.activeSuit||c.r===state.discard.at(-1)?.r||c.r==="8"),canPass:!!state.drawnCardId||(!state.deck.length&&!(state.hands[viewerId]||[]).some(c=>c.s===state.activeSuit||c.r===state.discard.at(-1)?.r||c.r==="8"))};
    } else if (room.game_id==="gin-rummy") {
      game={type:"gin-rummy",top:state.discard.at(-1),deckCount:state.stock.length,currentPlayerId:state.order[state.turn],phase:state.phase,winnerId:state.winnerId||null,drawnCardId:state.drawnCardId||null,drawnFromDiscard:!!state.drawnFromDiscard,players:players.map(p=>({id:p.id,seat:p.seat,cards:state.hands[p.id]?.length||0,deadwood:ginDeadwood(state.hands[p.id]||[])})),myHand:state.hands[viewerId]||[],myDeadwood:ginDeadwood(state.hands[viewerId]||[])};
    } else if (room.game_id==="poker") {
      game={type:"poker",players:players.map(p=>({id:p.id,seat:p.seat,cards:state.hands[p.id]?.length||0,exchanged:!!state.exchanged[p.id],handLabel:state.results?.[p.id]?.label||null})),myHand:state.hands[viewerId]||[],myExchanged:!!state.exchanged[viewerId],allExchanged:players.every(p=>state.exchanged[p.id]),winnerId:state.winnerId||null,deckCount:state.stock.length};
    }
  }
  return {...room,game_state:undefined,viewerId,players,game};
}
function startGame(gameId, players) {
  const deck=shuffledDeck(), order=players.map(p=>p.id);
  if (gameId==="war") {
    if (players.length!==2) throw new Error("Karam nepieciešami tieši 2 spēlētāji.");
    return {hands:{[order[0]]:deck.slice(0,26),[order[1]]:deck.slice(26)},revealed:{},pot:[],round:1,winnerId:null};
  }
  if (["crazy-eights","savejie-challenge"].includes(gameId)) {
    if (players.length<2||players.length>4) throw new Error("Šai spēlei nepieciešami 2–4 spēlētāji.");
    const handSize=players.length===2?7:5, hands={};
    for (const id of order) hands[id]=deck.splice(0,handSize);
    const first=deck.shift();
    return {hands,deck,discard:[first],activeSuit:first.s,order,turn:0,drawnCardId:null,winnerId:null};
  }
  if (gameId==="gin-rummy") {
    if(players.length!==2)throw new Error("Gin Rummy tiešsaistē spēlē divi dalībnieki.");
    const hands={};for(const id of order)hands[id]=deck.splice(0,10);
    return {hands,stock:deck.slice(0,-1),discard:[deck.at(-1)],order,turn:0,phase:"draw",drawnCardId:null,drawnFromDiscard:false,winnerId:null};
  }
  if (gameId==="poker") {
    if(players.length!==2)throw new Error("Pokeru tiešsaistē spēlē divi dalībnieki.");
    const hands={};for(const id of order)hands[id]=deck.splice(0,5);
    return {hands,stock:deck,order,exchanged:{},winnerId:null,results:null};
  }
  throw new Error("Tiešsaistes režīms šai spēlei vēl nav pieejams. Pašlaik tiešsaistē var spēlēt Karu un Crazy Eights.");
}
async function applyMove(db, room, me, body, players) {
  if (room.status!=="playing"||!room.game_state) throw new Error("Spēle vēl nav sākusies.");
  const state=JSON.parse(room.game_state);
  if (room.game_id==="war") {
    if (players.length!==2) throw new Error("Karam nepieciešami divi spēlētāji.");
    if (state.winnerId) throw new Error("Spēle jau ir beigusies.");
    if (state.revealed[me.id]) throw new Error("Tu jau atklāji savu kārti. Gaidi drauga gājienu.");
    const own=state.hands[me.id]||[];
    if (!own.length) throw new Error("Tev vairs nav kāršu.");
    state.revealed[me.id]=own.shift();
    const allRevealed=players.every(p=>state.revealed[p.id]);
    if (allRevealed) {
      const shown=players.map(p=>state.revealed[p.id]);
      state.lastBattle={...state.revealed};
      state.pot.push(...shown);
      const a=rank(shown[0]),b=rank(shown[1]);
      if (a!==b) {
        const winner=players[a>b?0:1].id;
        state.hands[winner].push(...state.pot);
        state.pot=[];
      }
      state.revealed={};
      state.round++;
      const empty=players.filter(p=>state.hands[p.id].length===0);
      if (empty.length) {
        const winner=players.reduce((best,p)=>state.hands[p.id].length>state.hands[best.id].length?p:best,players[0]);
        state.winnerId=winner.id;
      }
    }
  } else if (["crazy-eights","savejie-challenge"].includes(room.game_id)) {
    if (state.winnerId) throw new Error("Spēle jau ir beigusies.");
    const currentId=state.order[state.turn];
    if (currentId!==me.id) throw new Error("Pagaidi savu kārtu.");
    const hand=state.hands[me.id], top=state.discard.at(-1);
    const action=String(body.action||"");
    if (action==="play") {
      const card=hand.find(c=>c.id===String(body.cardId||""));
      if (!card) throw new Error("Šī kārts vairs nav tavā rokā.");
      if (state.drawnCardId && card.id!==state.drawnCardId) throw new Error("Pēc kārts paņemšanas vari izspēlēt tikai tikko paņemto kārti.");
      if (!(card.s===state.activeSuit||card.r===top.r||card.r==="8")) throw new Error("Izvēlies kārti ar atbilstošu mastu vai vērtību.");
      if (card.r==="8"&&!SUITS.includes(body.suit)) throw new Error("Izvēlies, kuru mastu turpināt.");
      hand.splice(hand.findIndex(c=>c.id===card.id),1);
      state.discard.push(card);
      state.activeSuit=card.r==="8"?body.suit:card.s;
      state.drawnCardId=null;
      if (!hand.length) state.winnerId=me.id;
      else state.turn=(state.turn+1)%state.order.length;
    } else if (action==="draw") {
      if (state.drawnCardId) throw new Error("Tu jau paņēmi kārti šajā gājienā.");
      if (!state.deck.length) {
        if (state.discard.length<=1) throw new Error("Kāršu kava ir beigusies. Pabeidz gājienu.");
        const topCard=state.discard.pop();
        state.deck=state.discard.splice(0).sort(()=>Math.random()-.5);
        state.discard=[topCard];
      }
      if (!state.deck.length) throw new Error("Vairs nav kāršu, ko paņemt.");
      const card=state.deck.shift(); hand.push(card); state.drawnCardId=card.id;
      if (!(card.s===state.activeSuit||card.r===top.r||card.r==="8")) {
        state.drawnCardId=null;
        state.turn=(state.turn+1)%state.order.length;
      }
    } else if (action==="pass") {
      if (!state.drawnCardId) throw new Error("Vispirms paņem kārti, ja tev nav derīga gājiena.");
      const drawn=hand.find(c=>c.id===state.drawnCardId);
      if (drawn&&(drawn.s===state.activeSuit||drawn.r===top.r||drawn.r==="8")) throw new Error("Paņemto kārti vari izspēlēt.");
      state.drawnCardId=null; state.turn=(state.turn+1)%state.order.length;
    } else throw new Error("Nezināma spēles darbība.");
  } else if (room.game_id==="gin-rummy") {
    if(state.winnerId)throw new Error("Spēle jau ir beigusies.");
    if(state.order[state.turn]!==me.id)throw new Error("Pagaidi savu kārtu.");
    if(body.action==="draw"){
      if(state.phase!=="draw")throw new Error("Vispirms izmet kārti.");
      if(body.source==="discard"){
        if(!state.discard.length)throw new Error("Nav kāršu izmestajā kaudzē.");
        const card=state.discard.pop();state.hands[me.id].push(card);state.drawnCardId=card.id;state.drawnFromDiscard=true;
      }else{
        if(!state.stock.length){const winner=state.order.reduce((best,id)=>ginDeadwood(state.hands[id])<ginDeadwood(state.hands[best])?id:best,state.order[0]);state.winnerId=winner;}
        else{const card=state.stock.shift();state.hands[me.id].push(card);state.drawnCardId=card.id;state.drawnFromDiscard=false;}
      }
      state.phase="discard";
    }else if(body.action==="discard"){
      if(state.phase!=="discard")throw new Error("Vispirms paņem kārti.");
      const hand=state.hands[me.id],card=hand.find(c=>c.id===String(body.cardId||""));
      if(!card)throw new Error("Izvēlētā kārts nav tavā rokā.");
      if(state.drawnFromDiscard&&card.id===state.drawnCardId)throw new Error("Kārti, ko paņēmi no izmestās kaudzes, šajā gājienā izmest nedrīkst.");
      hand.splice(hand.findIndex(c=>c.id===card.id),1);state.discard.push(card);
      const dead=ginDeadwood(hand),opponent=state.order.find(id=>id!==me.id),other=ginDeadwood(state.hands[opponent]);
      if(dead===0||dead<=10){state.winnerId=dead<=other?me.id:opponent;}
      else if(state.stock.length<=2){state.winnerId=dead<=other?me.id:opponent;}
      else{state.turn=(state.turn+1)%state.order.length;state.phase="draw";state.drawnCardId=null;state.drawnFromDiscard=false;}
    }else throw new Error("Nezināma Gin Rummy darbība.");
  } else if (room.game_id==="poker") {
    if(state.winnerId)throw new Error("Spēle jau ir beigusies.");
    if(body.action!=="exchange")throw new Error("Nezināma pokera darbība.");
    if(state.exchanged[me.id])throw new Error("Tu jau esi nomainījis kārtis.");
    const hand=state.hands[me.id],keep=Array.isArray(body.keepIds)?body.keepIds.map(String):[];
    if(keep.length>5||keep.some(id=>!hand.some(c=>c.id===id)))throw new Error("Izvēlēto kāršu saraksts nav derīgs.");
    const kept=hand.filter(c=>keep.includes(c.id)),newCards=hand.filter(c=>!keep.includes(c.id));
    state.stock=state.stock.filter(c=>!newCards.some(x=>x.id===c.id));
    state.hands[me.id]=[...kept,...state.stock.splice(0,5-kept.length)];
    state.exchanged[me.id]=true;
    if(state.order.every(id=>state.exchanged[id])){
      state.results={};for(const id of state.order)state.results[id]=pokerHand(state.hands[id]);
      const cmp=comparePoker(state.results[state.order[0]],state.results[state.order[1]]);
      state.winnerId=cmp===0?"tie":state.order[cmp>0?0:1];
    }
  } else throw new Error("Šīs spēles tiešsaistes režīms vēl nav pieejams.");
  await db.prepare("UPDATE card_game_rooms SET game_state=?,status=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?")
    .bind(JSON.stringify(state),state.winnerId?"finished":"playing",room.id).run();
}
export async function onRequest({request,env}) {
  if (!env.DB) return json({error:"Datubāze nav pieslēgta."},503);
  const me=await currentUser(request,env);
  if (!me) return json({error:"Lai spēlētu tiešsaistē, pieslēdzies savam Savējie kontam."},401);
  try {
    await ensureSchema(env.DB);
    if (request.method==="GET") {
      const url=new URL(request.url), roomCode=String(url.searchParams.get("code")||"").toUpperCase().trim();
      if (!roomCode) {
        const rows=await env.DB.prepare(`SELECT r.id,r.code,r.game_id,r.status,r.max_players,r.created_at,
          (SELECT COUNT(*) FROM card_game_room_players p WHERE p.room_id=r.id) AS player_count
          FROM card_game_rooms r WHERE r.status='waiting' AND r.created_at>datetime('now','-2 hours')
          AND EXISTS(SELECT 1 FROM card_game_room_players p WHERE p.room_id=r.id AND p.user_id=?)
          ORDER BY r.updated_at DESC LIMIT 20`).bind(me.id).all();
        return json({rooms:rows.results||[]});
      }
      const room=await env.DB.prepare("SELECT * FROM card_game_rooms WHERE code=? AND status IN ('waiting','playing','finished')").bind(roomCode).first();
      if (!room) return json({error:"Spēļu istaba nav atrasta vai tā ir slēgta."},404);
      const member=await env.DB.prepare("SELECT 1 FROM card_game_room_players WHERE room_id=? AND user_id=?").bind(room.id,me.id).first();
      if (!member) return json({error:"Šī istaba nav pieejama tev. Pievienojies ar istabas kodu."},403);
      const players=await env.DB.prepare(`SELECT p.user_id AS id,p.seat,u.username,u.display_name,u.avatar_url FROM card_game_room_players p JOIN users u ON u.id=p.user_id WHERE p.room_id=? ORDER BY p.seat`).bind(room.id).all();
      return json({room:await roomView(env.DB,room,me.id)});
    }
    if (request.method!=="POST") return json({error:"Nepareiza pieprasījuma metode."},405);
    const body=await request.json().catch(()=>({})), action=String(body.action||"");
    if (action==="create") {
      const gameId=String(body.gameId||"");
      if (!ALLOWED_GAMES.has(gameId)) return json({error:"Izvēlētā spēle nav pieejama."},400);
      const maxPlayers=Math.max(2,Math.min(6,Number(body.maxPlayers)||4));
      let roomCode,exists;
      do {roomCode=code();exists=await env.DB.prepare("SELECT 1 FROM card_game_rooms WHERE code=?").bind(roomCode).first();} while(exists);
      const id=crypto.randomUUID();
      await env.DB.batch([
        env.DB.prepare("INSERT INTO card_game_rooms(id,code,game_id,host_id,max_players) VALUES(?,?,?,?,?)").bind(id,roomCode,gameId,me.id,maxPlayers),
        env.DB.prepare("INSERT INTO card_game_room_players(room_id,user_id,seat) VALUES(?,?,0)").bind(id,me.id)
      ]);
      const room=await env.DB.prepare("SELECT * FROM card_game_rooms WHERE id=?").bind(id).first();
      return json({room:await roomView(env.DB,room,me.id)},201);
    }
    if (action==="join") {
      const roomCode=String(body.code||"").toUpperCase().trim();
      if (!/^[A-HJ-NP-Z2-9]{6}$/.test(roomCode)) return json({error:"Ievadi derīgu 6 simbolu istabas kodu."},400);
      const room=await env.DB.prepare("SELECT * FROM card_game_rooms WHERE code=? AND status='waiting'").bind(roomCode).first();
      if (!room) return json({error:"Istaba nav atrasta vai spēle jau sākusies."},404);
      const existing=await env.DB.prepare("SELECT 1 FROM card_game_room_players WHERE room_id=? AND user_id=?").bind(room.id,me.id).first();
      if (!existing) {
        const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM card_game_room_players WHERE room_id=?").bind(room.id).first();
        if (count.n>=room.max_players) return json({error:"Šajā istabā vairs nav brīvu vietu."},409);
        const seat=await env.DB.prepare("SELECT COALESCE(MAX(seat),-1)+1 AS n FROM card_game_room_players WHERE room_id=?").bind(room.id).first();
        await env.DB.prepare("INSERT INTO card_game_room_players(room_id,user_id,seat) VALUES(?,?,?)").bind(room.id,me.id,seat.n).run();
        await env.DB.prepare("UPDATE card_game_rooms SET updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(room.id).run();
      }
      const fresh=await env.DB.prepare("SELECT * FROM card_game_rooms WHERE id=?").bind(room.id).first();
      return json({room:await roomView(env.DB,fresh,me.id)});
    }
    const roomId=String(body.roomId||"");
    const room=await env.DB.prepare("SELECT * FROM card_game_rooms WHERE id=?").bind(roomId).first();
    if (!room) return json({error:"Istaba nav atrasta."},404);
    const playersResult=await env.DB.prepare(`SELECT p.user_id AS id,p.seat,u.username,u.display_name,u.avatar_url FROM card_game_room_players p JOIN users u ON u.id=p.user_id WHERE p.room_id=? ORDER BY p.seat`).bind(room.id).all();
    const players=playersResult.results||[];
    const member=players.find(p=>p.id===me.id);
    if (!member) return json({error:"Tu neesi šīs istabas dalībnieks."},403);
    if (action==="start") {
      if (room.host_id!==me.id) return json({error:"Spēli var sākt tikai istabas vadītājs."},403);
      if (room.status!=="waiting") return json({error:"Šī istaba jau ir sākta."},409);
      const state=startGame(room.game_id,players);
      await env.DB.prepare("UPDATE card_game_rooms SET game_state=?,status='playing',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(JSON.stringify(state),room.id).run();
    } else if (["play","draw","pass","reveal"].includes(action)) {
      await applyMove(env.DB,room,me,body,players);
    } else if (action==="leave") {
      if (room.status==="playing") return json({error:"Spēles laikā istabu pamest nevar. Pabeidz spēli vai gaidi tās noslēgumu."},409);
      await env.DB.prepare("DELETE FROM card_game_room_players WHERE room_id=? AND user_id=?").bind(room.id,me.id).run();
      const left=await env.DB.prepare("SELECT COUNT(*) AS n FROM card_game_room_players WHERE room_id=?").bind(room.id).first();
      if (!left.n) await env.DB.prepare("UPDATE card_game_rooms SET status='closed',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(room.id).run();
      else if(room.host_id===me.id) {
        const next=await env.DB.prepare("SELECT user_id FROM card_game_room_players WHERE room_id=? ORDER BY seat LIMIT 1").bind(room.id).first();
        await env.DB.prepare("UPDATE card_game_rooms SET host_id=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(next.user_id,room.id).run();
      }
    } else if (action==="close") {
      if(room.host_id!==me.id) return json({error:"Istabu var slēgt tikai tās izveidotājs."},403);
      await env.DB.prepare("UPDATE card_game_rooms SET status='closed',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(room.id).run();
    } else return json({error:"Nezināma darbība."},400);
    const fresh=await env.DB.prepare("SELECT * FROM card_game_rooms WHERE id=?").bind(room.id).first();
    return json({ok:true,room:await roomView(env.DB,fresh,me.id)});
  } catch(error) {
    console.error("Card games room API error:",error);
    return json({error:error.message||"Neizdevās apstrādāt spēļu istabas pieprasījumu."},500);
  }
}
