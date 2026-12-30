import { currentUser } from "../_auth.js";
import { CROPS, ANIMALS, ensureFarm, maturePlots, json } from "./_farm.js";

const SEEDS = { wheat: { key: "wheat_seed", price: 4 }, carrot: { key: "carrot_seed", price: 7 }, corn: { key: "corn_seed", price: 12 } };
const LEVEL_XP = [0, 40, 100, 190, 310, 470, 680, 940, 1260, 1650];
function awardXp(state, amount) {
  state.xp += amount;
  while (state.level < 10 && state.xp >= (LEVEL_XP[state.level] ?? Infinity)) state.level += 1;
}
function applyAction(state, body) {
  const action = String(body.action || "");
  if (action === "plant") {
    const plot = state.plots.find(item => item.id === Number(body.plotId));
    const crop = CROPS[body.crop], seed = SEEDS[body.crop];
    if (!plot) throw new Error("Šis lauciņš nav atrasts.");
    if (plot.crop) throw new Error("Šis lauciņš jau ir apsēts.");
    if (!crop || !seed) throw new Error("Izvēlētā sēkla nav pieejama.");
    if ((state.inventory[seed.key] || 0) < 1) throw new Error("Tev nav šo sēklu. Iegādājies tās veikalā.");
    state.inventory[seed.key] -= 1; plot.crop = body.crop; plot.plantedAt = new Date().toISOString(); plot.wateredAt = null;
    awardXp(state, 1); return "Iesēji " + crop.name.toLowerCase() + "!";
  }
  if (action === "harvest") {
    const plot = state.plots.find(item => item.id === Number(body.plotId));
    if (!plot || !plot.crop || !plot.plantedAt) throw new Error("Šajā lauciņā nav ko novākt.");
    const crop = CROPS[plot.crop];
    if (!crop || Date.now() < Date.parse(plot.plantedAt) + crop.growSeconds * 1000) throw new Error("Raža vēl nav nogatavojusies.");
    state.inventory[plot.crop] = (state.inventory[plot.crop] || 0) + 3; state.coins += 2;
    awardXp(state, crop.xp); plot.crop = null; plot.plantedAt = null; plot.wateredAt = null;
    return "Novāci 3 " + crop.name.toLowerCase() + "!";
  }
  if (action === "buy-seeds") {
    const seed = SEEDS[body.crop]; if (!seed) throw new Error("Šādas sēklas nav pieejamas.");
    const amount = Math.max(1, Math.min(20, Math.floor(Number(body.amount) || 1))), cost = seed.price * amount;
    if (state.coins < cost) throw new Error("Nepietiek monētu.");
    state.coins -= cost; state.inventory[seed.key] = (state.inventory[seed.key] || 0) + amount;
    return "Iegādājies " + amount + " sēklu paciņas.";
  }
  if (action === "sell") {
    const crop = CROPS[body.crop]; if (!crop) throw new Error("Šo preci nevar pārdot.");
    const amount = Math.max(1, Math.min(99, Math.floor(Number(body.amount) || 1)));
    if ((state.inventory[body.crop] || 0) < amount) throw new Error("Noliktavā nav tik daudz ražas.");
    state.inventory[body.crop] -= amount; state.coins += crop.sell * amount; awardXp(state, Math.ceil(amount / 2));
    return "Pārdevi " + amount + " vienības par " + (crop.sell * amount) + " monētām.";
  }
  if (action === "buy-animal") {
    const animal = ANIMALS[body.animal];
    if (!animal) throw new Error("Šis dzīvnieks nav pieejams.");
    if (state.animals.length >= 20) throw new Error("Saimniecībā var turēt ne vairāk kā 20 dzīvniekus.");
    if (state.coins < animal.price) throw new Error("Nepietiek monētu dzīvnieka iegādei.");
    state.coins -= animal.price;
    const id = Number(state.nextAnimalId) || Math.max(0, ...state.animals.map(a => a.id)) + 1;
    state.animals.push({ id, type: body.animal, fedAt: null, readyAt: null }); state.nextAnimalId = id + 1;
    return "Saimniecībā ieradās: " + animal.name + "!";
  }
  if (action === "feed-animal") {
    const animal = state.animals.find(a => a.id === Number(body.animalId));
    if (!animal) throw new Error("Dzīvnieks nav atrasts.");
    if (animal.readyAt && Date.now() < Date.parse(animal.readyAt)) throw new Error("Dzīvnieks jau tiek aprūpēts. Produkts vēl top.");
    const config = ANIMALS[animal.type];
    if (!config) throw new Error("Dzīvnieka dati nav pieejami.");
    if ((state.inventory[config.feed] || 0) < 1) throw new Error("Nav barības. Vispirms izaudzē un novāc " + (config.feed === "wheat" ? "kviešus." : "kukurūzu."));
    state.inventory[config.feed] -= 1; animal.fedAt = new Date().toISOString();
    animal.readyAt = new Date(Date.now() + config.growSeconds * 1000).toISOString();
    return "Pabaroji " + config.name.toLowerCase() + ". " + config.productName + " būs gatavs pēc brīža.";
  }
  if (action === "collect-animal") {
    const animal = state.animals.find(a => a.id === Number(body.animalId));
    if (!animal || !animal.readyAt) throw new Error("Dzīvnieks vēl nav pabarots.");
    if (Date.now() < Date.parse(animal.readyAt)) throw new Error("Produkts vēl nav gatavs.");
    const config = ANIMALS[animal.type];
    state.inventory[config.product] = (state.inventory[config.product] || 0) + 1;
    animal.fedAt = null; animal.readyAt = null; awardXp(state, config.xp);
    return "Iegūts produkts: " + config.productName + "!";
  }
  if (action === "sell-product") {
    const config = ANIMALS[body.animal];
    if (!config) throw new Error("Šo produktu nevar pārdot.");
    const amount = Math.max(1, Math.min(99, Math.floor(Number(body.amount) || 1)));
    if ((state.inventory[config.product] || 0) < amount) throw new Error("Noliktavā nav tik daudz produktu.");
    state.inventory[config.product] -= amount; state.coins += config.sell * amount; awardXp(state, amount * 2);
    return "Pārdevi " + amount + " " + config.productName.toLowerCase() + " par " + config.sell * amount + " monētām.";
  }
  if (action === "expand") {
    if (state.plots.length >= 49) throw new Error("Fermā jau ir maksimālais dobes skaits.");
    const nextCost = 80 + Math.max(0, state.plots.length - 25) * 35;
    if (state.level < Math.max(1, Math.ceil((state.plots.length - 20) / 5))) throw new Error("Lai paplašinātu fermu, sasniedz augstāku līmeni.");
    if (state.coins < nextCost) throw new Error("Nepietiek monētu teritorijas paplašināšanai.");
    state.coins -= nextCost; const nextId = state.plots.length + 1;
    state.plots.push({ id: nextId, crop: null, plantedAt: null, wateredAt: null });
    return "Fermā atvērts jauns lauciņš!";
  }
  throw new Error("Nezināma spēles darbība.");
}
export async function onRequestPost({ request, env }) {
  try {
    if (!env.DB) return json({ error: "Spēles datubāze nav pieejama." }, 503);
    const user = await currentUser(request, env);
    if (!user) return json({ error: "Lai spēlētu, pieslēdzies Savējo kontam." }, 401);
    let body;
    try { body = await request.json(); } catch { return json({ error: "Nepareizi spēles dati." }, 400); }
    for (let attempt = 0; attempt < 4; attempt++) {
      const current = await ensureFarm(env.DB, user), state = structuredClone(current.state);
      let message;
      try { message = applyAction(state, body); } catch (error) { return json({ error: error.message }, 400); }
      state.updatedAt = new Date().toISOString();
      const saved = await env.DB.prepare("UPDATE farm_players SET state_json=?,version=version+1,updated_at=? WHERE user_id=? AND version=?")
        .bind(JSON.stringify(state), state.updatedAt, user.id, current.version).run();
      if (saved.meta?.changes === 1) return json({ ok: true, message, farm: maturePlots(state), version: current.version + 1, serverTime: new Date().toISOString() });
    }
    return json({ error: "Fermas dati vienlaikus mainījās. Lūdzu, mēģini vēlreiz." }, 409);
  } catch (error) {
    console.error("Farm action error:", error);
    return json({ error: "Neizdevās saglabāt darbību. Mēģini vēlreiz." }, 500);
  }
}
