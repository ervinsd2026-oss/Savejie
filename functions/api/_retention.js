export async function ensureMessageExpiry(db) {
  const columns = await db.prepare("PRAGMA table_info(messages)").all();
  const names = new Set((columns.results || []).map(column => column.name));
  if (!names.has("expires_at")) {
    await db.prepare("ALTER TABLE messages ADD COLUMN expires_at TEXT").run();
  }
  await db.prepare("UPDATE messages SET expires_at=strftime('%Y-%m-%dT%H:%M:%fZ',created_at,'+24 hours') WHERE expires_at IS NULL").run();
  await db.prepare("CREATE INDEX IF NOT EXISTS messages_expiry_idx ON messages(expires_at)").run();
}

export async function purgeExpiredMessages(env, limit = 500) {
  if (!env.DB) return 0;
  await ensureMessageExpiry(env.DB);
  const now = new Date().toISOString();
  const rows = await env.DB.prepare("SELECT id,media_key FROM messages WHERE expires_at<=? ORDER BY expires_at LIMIT ?").bind(now, limit).all();
  const expired = rows.results || [];
  if (env.MEDIA) {
    for (const row of expired) {
      if (row.media_key) await env.MEDIA.delete(row.media_key).catch(error => console.error("Expired message media cleanup failed", row.id, error));
    }
  }
  if (expired.length) {
    await env.DB.batch(expired.map(row => env.DB.prepare("DELETE FROM messages WHERE id=? AND expires_at<=?").bind(row.id,now)));
  }
  return expired.length;
}

export async function removeExpiredMessage(env, messageId) {
  if (!env.DB) return false;
  await ensureMessageExpiry(env.DB);
  const row = await env.DB.prepare("SELECT media_key,expires_at FROM messages WHERE id=?").bind(messageId).first();
  if (!row) return false;
  if (!row.expires_at || new Date(row.expires_at).getTime() > Date.now()) return false;
  if (env.MEDIA && row.media_key) await env.MEDIA.delete(row.media_key).catch(error => console.error("Expired message media cleanup failed", messageId, error));
  await env.DB.prepare("DELETE FROM messages WHERE id=? AND expires_at<=?").bind(messageId,new Date().toISOString()).run();
  return true;
}
