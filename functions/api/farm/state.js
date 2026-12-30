import { currentUser } from "../_auth.js";
import { ensureFarm, maturePlots, json } from "./_farm.js";
export async function onRequestGet({ request, env }) {
  try {
    if (!env.DB) return json({ error: "Spēles datubāze nav pieejama." }, 503);
    const user = await currentUser(request, env);
    if (!user) return json({ error: "Lai spēlētu, pieslēdzies Savējo kontam." }, 401);
    const { state, version } = await ensureFarm(env.DB, user);
    return json({ farm: maturePlots(state), version, serverTime: new Date().toISOString() });
  } catch (error) {
    console.error("Farm state error:", error);
    return json({ error: "Neizdevās ielādēt fermu. Mēģini vēlreiz." }, 500);
  }
}
