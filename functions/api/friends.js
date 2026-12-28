import { currentUser } from "./_auth.js";
import { sendPushToUser } from "./_push.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

async function isBlocked(db, a, b) {
  return !!(await db.prepare(
    "SELECT 1 FROM message_blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?) LIMIT 1"
  ).bind(a, b, b, a).first());
}

async function loadLists(db, userId) {
  const [friends, incoming, outgoing] = await Promise.all([
    db.prepare(`SELECT u.id,u.username,u.display_name,u.avatar_url,u.subscription_plan,u.subscription_status,u.subscription_ends_at,fr.created_at AS friends_since
      FROM friend_requests fr
      JOIN users u ON u.id=CASE WHEN fr.sender_id=? THEN fr.recipient_id ELSE fr.sender_id END
      WHERE fr.status='accepted' AND (fr.sender_id=? OR fr.recipient_id=?)
      ORDER BY u.display_name COLLATE NOCASE LIMIT 500`).bind(userId,userId,userId).all(),
    db.prepare(`SELECT fr.id AS request_id,fr.created_at,u.id,u.username,u.display_name,u.avatar_url,u.subscription_plan,u.subscription_status,u.subscription_ends_at
      FROM friend_requests fr JOIN users u ON u.id=fr.sender_id
      WHERE fr.recipient_id=? AND fr.status='pending'
      ORDER BY fr.created_at DESC LIMIT 200`).bind(userId).all(),
    db.prepare(`SELECT fr.id AS request_id,fr.created_at,u.id,u.username,u.display_name,u.avatar_url,u.subscription_plan,u.subscription_status,u.subscription_ends_at
      FROM friend_requests fr JOIN users u ON u.id=fr.recipient_id
      WHERE fr.sender_id=? AND fr.status='pending'
      ORDER BY fr.created_at DESC LIMIT 200`).bind(userId).all()
  ]);
  return {
    friends: friends.results || [],
    incoming: incoming.results || [],
    outgoing: outgoing.results || []
  };
}

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: "Datubāze nav pieslēgta." }, 503);
  const me = await currentUser(request, env);
  if (!me) return json({ error: "Lai turpinātu, pieslēdzies savam kontam." }, 401);

  try {
    if (request.method === "GET") {
      const url = new URL(request.url);
      const q = (url.searchParams.get("q") || "").trim().replace(/\s+/g, " ").slice(0, 60);
      if (q.length >= 2) {
        const pattern = "%" + q + "%";
        const result = await env.DB.prepare(`SELECT u.id,u.username,u.display_name,u.avatar_url,u.subscription_plan,u.subscription_status,u.subscription_ends_at,
          CASE
            WHEN EXISTS(SELECT 1 FROM friend_requests f WHERE f.status='accepted' AND ((f.sender_id=? AND f.recipient_id=u.id) OR (f.sender_id=u.id AND f.recipient_id=?))) THEN 'friends'
            WHEN EXISTS(SELECT 1 FROM friend_requests f WHERE f.status='pending' AND f.sender_id=? AND f.recipient_id=u.id) THEN 'sent'
            WHEN EXISTS(SELECT 1 FROM friend_requests f WHERE f.status='pending' AND f.sender_id=u.id AND f.recipient_id=?) THEN 'received'
            ELSE 'none'
          END AS relationship_status,
          (SELECT f.id FROM friend_requests f WHERE f.status='pending' AND f.sender_id=? AND f.recipient_id=u.id LIMIT 1) AS outgoing_request_id,
          (SELECT f.id FROM friend_requests f WHERE f.status='pending' AND f.sender_id=u.id AND f.recipient_id=? LIMIT 1) AS incoming_request_id
          FROM users u
          WHERE u.id<>? AND (u.username LIKE ? OR u.display_name LIKE ?)
            AND NOT EXISTS(SELECT 1 FROM message_blocks b WHERE (b.blocker_id=u.id AND b.blocked_id=?) OR (b.blocker_id=? AND b.blocked_id=u.id))
          ORDER BY CASE WHEN u.username=? THEN 0 ELSE 1 END,u.display_name COLLATE NOCASE
          LIMIT 24`).bind(me.id,me.id,me.id,me.id,me.id,me.id,me.id,pattern,pattern,me.id,me.id,q.toLowerCase()).all();
        return json({ people: result.results || [] });
      }
      return json(await loadLists(env.DB, me.id));
    }

    if (request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const action = String(body.action || "");
      const requestId = String(body.requestId || "");
      const recipientId = String(body.recipientId || "");

      if (action === "send") {
        if (!recipientId || recipientId === me.id) return json({ error: "Izvēlies citu Savējie lietotāju." }, 400);
        const recipient = await env.DB.prepare("SELECT id FROM users WHERE id=?").bind(recipientId).first();
        if (!recipient) return json({ error: "Šāds lietotājs nav atrasts." }, 404);
        if (await isBlocked(env.DB, me.id, recipientId)) return json({ error: "Šim lietotājam drauga pieprasījumu nosūtīt nevar." }, 403);

        const reverse = await env.DB.prepare("SELECT id FROM friend_requests WHERE sender_id=? AND recipient_id=? AND status='pending'").bind(recipientId,me.id).first();
        if (reverse) {
          await env.DB.prepare("UPDATE friend_requests SET status='accepted' WHERE id=? AND status='pending'").bind(reverse.id).run();
          await env.DB.prepare("INSERT INTO notifications (id,recipient_id,actor_id,type) VALUES (?,?,?,?)").bind(crypto.randomUUID(),recipientId,me.id,"friend_accepted").run();
          await sendPushToUser(env,recipientId,{title:"Draudzība apstiprināta",body:(me.display_name||"Lietotājs")+" pieņēma tavu drauga uzaicinājumu.",url:"/?push=friends",tag:"savejie-friend-accepted"});
          return json({ ok: true, status: "accepted", message: "Jūs tagad esat draugi!" });
        }

        const existing = await env.DB.prepare("SELECT id,status FROM friend_requests WHERE sender_id=? AND recipient_id=?").bind(me.id,recipientId).first();
        if (existing?.status === "accepted") return json({ error: "Jūs jau esat draugi." }, 409);
        if (existing?.status === "pending") return json({ error: "Drauga pieprasījums jau ir nosūtīts." }, 409);
        if (existing) {
          await env.DB.prepare("UPDATE friend_requests SET status='pending',created_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(existing.id).run();
        } else {
          await env.DB.prepare("INSERT INTO friend_requests (id,sender_id,recipient_id,status) VALUES (?,?,?,'pending')").bind(crypto.randomUUID(),me.id,recipientId).run();
        }
        await env.DB.prepare("INSERT INTO notifications (id,recipient_id,actor_id,type) VALUES (?,?,?,?)").bind(crypto.randomUUID(),recipientId,me.id,"friend_request").run();
        await sendPushToUser(env,recipientId,{title:"Jauns drauga uzaicinājums",body:(me.display_name||"Lietotājs")+" vēlas pievienoties tavam draugu lokam.",url:"/?push=friends",tag:"savejie-friend-request"});
        return json({ ok: true, status: "sent", message: "Drauga pieprasījums nosūtīts!" }, 201);
      }

      if (action === "accept" || action === "decline" || action === "cancel") {
        if (!requestId) return json({ error: "Nav norādīts drauga pieprasījums." }, 400);
        const ownerColumn = action === "cancel" ? "sender_id" : "recipient_id";
        const nextStatus = action === "accept" ? "accepted" : action === "decline" ? "declined" : "cancelled";
        const result = await env.DB.prepare(`UPDATE friend_requests SET status=? WHERE id=? AND ${ownerColumn}=? AND status='pending'`).bind(nextStatus,requestId,me.id).run();
        if (!result.meta?.changes) return json({ error: "Pieprasījums vairs nav aktīvs vai tev nav tiesību to mainīt." }, 409);
        if(action==="accept"){const sender=await env.DB.prepare("SELECT sender_id FROM friend_requests WHERE id=?").bind(requestId).first();if(sender?.sender_id){await env.DB.prepare("INSERT INTO notifications (id,recipient_id,actor_id,type) VALUES (?,?,?,?)").bind(crypto.randomUUID(),sender.sender_id,me.id,"friend_accepted").run();await sendPushToUser(env,sender.sender_id,{title:"Draudzība apstiprināta",body:(me.display_name||"Lietotājs")+" pieņēma tavu drauga uzaicinājumu.",url:"/?push=friends",tag:"savejie-friend-accepted"});}}
        return json({ ok: true, status: nextStatus, message: action === "accept" ? "Draugs pievienots!" : action === "decline" ? "Pieprasījums noraidīts." : "Pieprasījums atcelts." });
      }

      if (action === "remove") {
        if (!recipientId || recipientId === me.id) return json({ error: "Nav norādīts derīgs draugs." }, 400);
        const result = await env.DB.prepare("DELETE FROM friend_requests WHERE status='accepted' AND ((sender_id=? AND recipient_id=?) OR (sender_id=? AND recipient_id=?))").bind(me.id,recipientId,recipientId,me.id).run();
        if (!result.meta?.changes) return json({ error: "Šis lietotājs vairs nav tavā draugu sarakstā." }, 404);
        return json({ ok: true, message: "Lietotājs noņemts no draugiem." });
      }

      return json({ error: "Nezināma draugu darbība." }, 400);
    }

    return json({ error: "Nepareiza pieprasījuma metode." }, 405);
  } catch (error) {
    console.error("Savējie friends API error:", error);
    return json({ error: "Neizdevās apstrādāt draugu pieprasījumu. Mēģini vēlreiz." }, 500);
  }
}
