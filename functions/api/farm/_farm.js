export const CROPS = {
  wheat: { name: "Kvieši", emoji: "🌾", seedName: "Kviešu sēklas", growSeconds: 120, sell: 8, xp: 4, color: "#d8b64e" },
  carrot: { name: "Burkāni", emoji: "🥕", seedName: "Burkānu sēklas", growSeconds: 240, sell: 14, xp: 7, color: "#e88b42" },
  corn: { name: "Kukurūza", emoji: "🌽", seedName: "Kukurūzas sēklas", growSeconds: 420, sell: 24, xp: 11, color: "#e8c84b" }
};
export function freshFarm(user) {
  return {
    ownerId: user.id, ownerName: user.display_name || user.username || "Spēlētājs",
    level: 1, xp: 0, coins: 220, gems: 0,
    inventory: { wheat_seed: 12, carrot_seed: 8, corn_seed: 4, wheat: 0, carrot: 0, corn: 0 },
    plots: Array.from({ length: 25 }, (_, i) => ({ id: i + 1, crop: null, plantedAt: null, wateredAt: null })),
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
  };
}
export async function ensureFarm(db, user) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS farm_players (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    state_json TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`).run();
  const existing = await db.prepare("SELECT state_json,version FROM farm_players WHERE user_id=?").bind(user.id).first();
  if (existing) {
    const state = JSON.parse(existing.state_json);
    if (!Array.isArray(state.plots)) state.plots = [];
    const previousPlotCount = state.plots.length;
    while (state.plots.length < 25) state.plots.push({ id: state.plots.length + 1, crop: null, plantedAt: null, wateredAt: null });
    state.inventory ||= {};
    for (const key of ["wheat_seed","carrot_seed","corn_seed","wheat","carrot","corn"]) state.inventory[key] ??= 0;
    delete state.animals;
    delete state.nextAnimalId;
    delete state.inventory.egg;
    delete state.inventory.milk;
    delete state.inventory.wool;
    if (state.plots.length !== previousPlotCount || existing.state_json.includes('"animals"') || existing.state_json.includes('"wool"')) {
      state.updatedAt = new Date().toISOString();
      await db.prepare("UPDATE farm_players SET state_json=?,version=version+1,updated_at=? WHERE user_id=? AND version=?")
        .bind(JSON.stringify(state), state.updatedAt, user.id, existing.version).run();
      return { state, version: existing.version + 1 };
    }
    return { state, version: existing.version };
  }
  const state = freshFarm(user);
  await db.prepare("INSERT OR IGNORE INTO farm_players (user_id,state_json,version) VALUES (?,?,1)").bind(user.id, JSON.stringify(state)).run();
  const created = await db.prepare("SELECT state_json,version FROM farm_players WHERE user_id=?").bind(user.id).first();
  return { state: JSON.parse(created.state_json), version: created.version };
}
export function maturePlots(state, now = Date.now()) {
  return { ...state, plots: state.plots.map(plot => {
    if (!plot.crop || !plot.plantedAt) return plot;
    const crop = CROPS[plot.crop];
    return { ...plot, ready: !!crop && now >= Date.parse(plot.plantedAt) + crop.growSeconds * 1000 };
  }) };
}
export function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
