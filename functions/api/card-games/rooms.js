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
