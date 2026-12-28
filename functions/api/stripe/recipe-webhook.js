function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
function hex(bytes){return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,"0")).join("")}
function constantTimeEqual(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0}
async function verify(payload,signature,secret){
 const entries=String(signature||"").split(",").map(x=>{const i=x.indexOf("=");return [x.slice(0,i),x.slice(i+1)]});
 const timestamp=entries.find(x=>x[0]==="t")?.[1],signatures=entries.filter(x=>x[0]==="v1").map(x=>x[1]);
 if(!timestamp||!signatures.length||!/^\d+$/.test(timestamp)||Math.abs(Date.now()/1000-Number(timestamp))>300)return false;
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const digest=hex(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(timestamp+"."+payload)));
 return signatures.some(candidate=>constantTimeEqual(candidate,digest));
}
async function ensureSchema(db){
 await db.prepare(`CREATE TABLE IF NOT EXISTS community_recipes (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT NOT NULL, category TEXT NOT NULL,
  prep_minutes INTEGER NOT NULL, servings INTEGER NOT NULL, kcal INTEGER NOT NULL,
  cost_cents INTEGER NOT NULL, ingredients_json TEXT NOT NULL, steps_json TEXT NOT NULL,
  image_key TEXT NOT NULL, image_type TEXT NOT NULL, visibility_days INTEGER NOT NULL DEFAULT 7,
  expires_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
 )`).run();
 const cols=await db.prepare("PRAGMA table_info(community_recipes)").all();
 if(!(cols.results||[]).some(c=>c.name==="visibility_days"))await db.prepare("ALTER TABLE community_recipes ADD COLUMN visibility_days INTEGER NOT NULL DEFAULT 7").run();
 await db.prepare(`CREATE TABLE IF NOT EXISTS community_recipe_orders (
  id TEXT PRIMARY KEY, recipe_id TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  payload_json TEXT NOT NULL, image_key TEXT NOT NULL, image_type TEXT NOT NULL,
  visibility_days INTEGER NOT NULL CHECK(visibility_days IN (30,60,180)), amount_cents INTEGER NOT NULL,
  checkout_session_id TEXT, checkout_url TEXT, status TEXT NOT NULL DEFAULT 'pending',
  payment_reference TEXT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), paid_at TEXT
 )`).run();
 await db.prepare("CREATE TABLE IF NOT EXISTS community_recipe_stripe_events (event_id TEXT PRIMARY KEY,event_type TEXT NOT NULL,processed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run();
}
function expiryFor(days){
 const d=new Date();
 if(days===7)d.setDate(d.getDate()+7);
 else d.setMonth(d.getMonth()+days/30);
 return d.toISOString();
}
async function stripeGetSession(id,secret){
 const response=await fetch("https://api.stripe.com/v1/checkout/sessions/"+encodeURIComponent(id),{headers:{authorization:"Bearer "+secret},signal:AbortSignal.timeout(15000)});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error?.message||"Stripe sesijas pārbaude neizdevās.");
 return data;
}
export async function onRequest({request,env}){
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 const secret=String(env.STRIPE_TEST_SECRET_KEY||"").trim(),webhookSecret=String(env.STRIPE_TEST_WEBHOOK_SECRET||"").trim();
 if(!env.DB||!/^sk_test_/.test(secret)||!webhookSecret)return json({error:"Test webhook is not configured"},503);
 const payload=await request.text();
 if(!await verify(payload,request.headers.get("stripe-signature"),webhookSecret))return json({error:"Invalid signature"},400);
 let event;try{event=JSON.parse(payload)}catch{return json({error:"Invalid event"},400)}
 if(event.livemode!==false)return json({error:"Live events are not accepted here"},400);
 if(!event.id||!event.type)return json({error:"Invalid event"},400);
 await ensureSchema(env.DB);
 const inserted=await env.DB.prepare("INSERT OR IGNORE INTO community_recipe_stripe_events(event_id,event_type) VALUES(?,?)").bind(event.id,event.type).run();
 if(!(inserted.meta?.changes>0))return json({received:true,duplicate:true});
 try{
  if(event.type==="checkout.session.completed"||event.type==="checkout.session.async_payment_succeeded"){
   const eventSession=event.data?.object;
   if(eventSession?.mode==="payment"&&eventSession?.metadata?.order_type==="community_recipe_visibility"){
    const session=await stripeGetSession(eventSession.id,secret);
    if(session.payment_status==="paid"){
     const orderId=String(session.metadata?.order_id||session.client_reference_id||"");
     const order=await env.DB.prepare("SELECT * FROM community_recipe_orders WHERE id=?").bind(orderId).first();
     if(!order||order.status==="failed")throw new Error("Recipe payment order not found");
     const days=Number(order.visibility_days),amount=Number(order.amount_cents);
     if(session.mode!=="payment"||session.metadata?.user_id!==order.user_id||Number(session.metadata?.visibility_days)!==days||!([30,60,180].includes(days))||Number(session.amount_total)!==amount||String(session.currency||"").toLowerCase()!=="eur"||(order.checkout_session_id&&order.checkout_session_id!==session.id))throw new Error("Recipe payment amount or order mismatch");
     const data=JSON.parse(order.payload_json||"{}"),expires=expiryFor(days);
     await env.DB.prepare("INSERT OR IGNORE INTO community_recipes (id,user_id,title,description,category,prep_minutes,servings,kcal,cost_cents,ingredients_json,steps_json,image_key,image_type,visibility_days,expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
      .bind(order.recipe_id,order.user_id,data.title,data.description,data.category,data.prep_minutes,data.servings,data.kcal,data.cost_cents,JSON.stringify(data.ingredients||[]),JSON.stringify(data.steps||[]),order.image_key,order.image_type,days,expires).run();
     await env.DB.prepare("UPDATE community_recipe_orders SET status='paid',payment_reference=?,paid_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND status='pending'").bind(String(session.payment_intent||session.id),orderId).run();
    }
   }
  }
  return json({received:true});
 }catch(error){
  await env.DB.prepare("DELETE FROM community_recipe_stripe_events WHERE event_id=?").bind(event.id).run().catch(()=>{});
  console.error("Community recipe Stripe webhook failed:",event.type,error.message);
  return json({error:"Webhook processing failed"},500);
 }
}
