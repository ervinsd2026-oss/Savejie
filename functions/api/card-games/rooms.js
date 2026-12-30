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
      max_players INTEGER NOT NULL DEFAULT 4, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    )`).run();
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
async function roomView(db, room) {
  const result=await db.prepare(`SELECT p.user_id AS id,p.seat,u.username,u.display_name,u.avatar_url
    FROM card_game_room_players p JOIN users u ON u.id=p.user_id
    WHERE p.room_id=? ORDER BY p.seat`).bind(room.id).all();
  return {...room,players:result.results||[]};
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
      const room=await env.DB.prepare("SELECT * FROM card_game_rooms WHERE code=? AND status IN ('waiting','playing')").bind(roomCode).first();
      if (!room) return json({error:"Spēļu istaba nav atrasta vai tā ir slēgta."},404);
      const member=await env.DB.prepare("SELECT 1 FROM card_game_room_players WHERE room_id=? AND user_id=?").bind(room.id,me.id).first();
      if (!member) return json({error:"Šī istaba nav pieejama tev. Pievienojies ar istabas kodu."},403);
      return json({room:await roomView(env.DB,room)});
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
      return json({room:await roomView(env.DB,room)},201);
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
      return json({room:await roomView(env.DB,room)});
    }
    const roomId=String(body.roomId||"");
    const room=await env.DB.prepare("SELECT * FROM card_game_rooms WHERE id=?").bind(roomId).first();
    if (!room) return json({error:"Istaba nav atrasta."},404);
    const member=await env.DB.prepare("SELECT 1 FROM card_game_room_players WHERE room_id=? AND user_id=?").bind(room.id,me.id).first();
    if (!member) return json({error:"Tu neesi šīs istabas dalībnieks."},403);
    if (action==="leave") {
      await env.DB.prepare("DELETE FROM card_game_room_players WHERE room_id=? AND user_id=?").bind(room.id,me.id).run();
      const left=await env.DB.prepare("SELECT COUNT(*) AS n FROM card_game_room_players WHERE room_id=?").bind(room.id).first();
      if (!left.n) await env.DB.prepare("UPDATE card_game_rooms SET status='closed',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(room.id).run();
      else if(room.host_id===me.id) {
        const next=await env.DB.prepare("SELECT user_id FROM card_game_room_players WHERE room_id=? ORDER BY seat LIMIT 1").bind(room.id).first();
        await env.DB.prepare("UPDATE card_game_rooms SET host_id=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(next.user_id,room.id).run();
      }
      return json({ok:true});
    }
    if (action==="close") {
      if(room.host_id!==me.id) return json({error:"Istabu var slēgt tikai tās izveidotājs."},403);
      await env.DB.prepare("UPDATE card_game_rooms SET status='closed',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(room.id).run();
      return json({ok:true});
    }
    return json({error:"Nezināma darbība."},400);
  } catch(error) {
    console.error("Card games room API error:",error);
    return json({error:"Neizdevās apstrādāt spēļu istabas pieprasījumu."},500);
  }
}
