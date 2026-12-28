import { ensureAds, ensureGuestAds, activatePaidAd, activatePaidGuestAd } from "../_ads.js";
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
async function ensureEvents(db){await db.prepare("CREATE TABLE IF NOT EXISTS stripe_webhook_events (event_id TEXT PRIMARY KEY,event_type TEXT NOT NULL,processed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run()}
async function activateAdFromSession(env,session){
 if(session.payment_status!=="paid")return;
 const orderId=String(session.metadata?.order_id||session.client_reference_id||"");
 const type=String(session.metadata?.order_type||"");
 if(!orderId||!["user_ad","guest_ad"].includes(type))return;
 const table=type==="guest_ad"?"guest_ads":"ads";
 const ad=await env.DB.prepare("SELECT id,price_cents,status,payment_status,checkout_session_id FROM "+table+" WHERE id=?").bind(orderId).first();
 if(!ad)throw new Error("PAID_AD_ORDER_NOT_FOUND");
 if(Number(session.amount_total)!==Number(ad.price_cents)||String(session.currency||"").toLowerCase()!=="eur")throw new Error("PAID_AD_AMOUNT_MISMATCH");
 if(ad.checkout_session_id&&ad.checkout_session_id!==session.id)throw new Error("CHECKOUT_SESSION_MISMATCH");
 const reference=String(session.payment_intent||session.id);
 if(type==="guest_ad")await activatePaidGuestAd(env,orderId,reference);else await activatePaidAd(env,orderId,reference);
 await env.DB.prepare("UPDATE "+table+" SET checkout_session_id=NULL,checkout_url=NULL WHERE id=?").bind(orderId).run();
}
async function activateSubscription(env,session){
 if(session.payment_status!=="paid"&&session.payment_status!=="no_payment_required")return;
 const userId=String(session.metadata?.user_id||session.client_reference_id||"");
 const plan=String(session.metadata?.plan||"");
 if(!userId||!["premium","premium_plus"].includes(plan)||!session.subscription||!session.customer)return;
 await env.DB.prepare("UPDATE users SET subscription_plan=?,subscription_status='active',subscription_ends_at=NULL,stripe_customer_id=?,stripe_subscription_id=? WHERE id=?").bind(plan,session.customer,session.subscription,userId).run();
}
async function updateSubscription(env,subscription,deleted=false){
 const row=await env.DB.prepare("SELECT id FROM users WHERE stripe_subscription_id=?").bind(subscription.id).first();
 if(!row)return;
 const active=!deleted&&["active","trialing"].includes(subscription.status);
 const item=subscription.items?.data?.[0];
 const amount=Number(item?.price?.unit_amount);
 const detectedPlan=amount===499?"premium_plus":amount===299?"premium":subscription.metadata?.plan==="premium_plus"?"premium_plus":"premium";
 const periodEnd=item?.current_period_end||subscription.current_period_end||null;
 await env.DB.prepare("UPDATE users SET subscription_plan=?,subscription_status=?,subscription_ends_at=? WHERE id=?").bind(active?detectedPlan:"free",active?"active":"inactive",active&&periodEnd?new Date(periodEnd*1000).toISOString():null,row.id).run();
}
async function deactivateSubscriptionForCharge(env,chargeOrDispute){
 // A customer-level refund is not enough to cancel a subscription:
 // only act when Stripe links this exact charge to a subscription invoice.
 let charge=chargeOrDispute;
 if(charge?.object==="dispute"||!charge?.invoice){
  const chargeId=String(charge?.charge||charge?.id||"");
  if(!chargeId)return;
  const response=await fetch("https://api.stripe.com/v1/charges/"+encodeURIComponent(chargeId),{headers:{authorization:"Bearer "+String(env.STRIPE_SECRET_KEY||"").trim()},signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw new Error("STRIPE_CHARGE_LOOKUP_FAILED");
  charge=await response.json();
 }
 const invoiceId=String(typeof charge?.invoice==="string"?charge.invoice:charge?.invoice?.id||"");
 if(!invoiceId)return;
 const response=await fetch("https://api.stripe.com/v1/invoices/"+encodeURIComponent(invoiceId),{headers:{authorization:"Bearer "+String(env.STRIPE_SECRET_KEY||"").trim()},signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw new Error("STRIPE_INVOICE_LOOKUP_FAILED");
 const invoice=await response.json();
 const subscriptionId=String(typeof invoice.subscription==="string"?invoice.subscription:invoice.subscription?.id||"");
 const customerId=String(charge.customer||invoice.customer||"");
 if(!subscriptionId||!customerId)return;
 // Match both subscription and customer so unrelated purchases cannot downgrade the account.
 await env.DB.prepare("UPDATE users SET subscription_plan='free',subscription_status='inactive',subscription_ends_at=NULL WHERE stripe_subscription_id=? AND stripe_customer_id=?").bind(subscriptionId,customerId).run();
}
async function fulfillBirthdayGift(env,session){
 if(session.payment_status!=="paid")return;
 const id=String(session.metadata?.order_id||session.client_reference_id||"");
 if(!id||session.metadata?.order_type!=="birthday_gift")return;
 const order=await env.DB.prepare("SELECT * FROM birthday_gift_orders WHERE id=?").bind(id).first();
 if(!order)throw new Error("BIRTHDAY_GIFT_ORDER_NOT_FOUND");
 if(Number(session.amount_total)!==Number(order.amount_cents)||String(session.currency||"").toLowerCase()!=="eur")throw new Error("BIRTHDAY_GIFT_AMOUNT_MISMATCH");
 if(order.checkout_session_id&&order.checkout_session_id!==session.id)throw new Error("BIRTHDAY_GIFT_SESSION_MISMATCH");
 if(order.status==="paid")return;
 const catalog={
 rose:["Sarkana roze","flowers","https://mint.gg/free-3d-models/png/red-rose-flower.png"],
 bouquet:["Rozā rožu pušķis","flowers","https://mint.gg/free-3d-models/png/pink-rose-bouquet.png"],
 tulips:["Sarkano tulpju pušķis","flowers","https://mint.gg/free-3d-models/png/red-tulip-bouquet.png"],
 teddy:["Plīša lācītis","toys","https://mint.gg/free-3d-models/png/brown-teddy-bear.png?v=2026-12-08"],
 cake:["Dzimšanas dienas kūka","sweets","https://mint.gg/free-3d-models/png/birthday-cake-with-candles.png"],
 cupcake_birthday:["Svētku kēksiņš ar svecīti","sweets","https://mint.gg/free-3d-models/png/birthday-cupcake-with-candle.png"],
 choc_cupcake:["Šokolādes kēksiņš","sweets","https://mint.gg/free-3d-models/png/chocolate-cupcake.png"],
 choc_cake:["Šokolādes kūkas šķēle","sweets","https://mint.gg/free-3d-models/png/chocolate-cake-slice.png"],
 cheesecake:["Siera kūkas šķēle","sweets","https://mint.gg/free-3d-models/png/cheesecake-slice.png"],
 brownie:["Šokolādes braunijs","sweets","https://mint.gg/free-3d-models/png/chocolate-brownie.png"],
 truffle:["Šokolādes trifeles konfekte","sweets","https://mint.gg/free-3d-models/png/chocolate-truffle.png"],
 macarons:["Franču makarūnu tornītis","sweets","https://mint.gg/free-3d-models/png/macaron-stack.png"],
 donut_pink:["Rozā glazūras virtulis","sweets","https://mint.gg/free-3d-models/png/pink-glazed-donut.png"],
 donut_sprinkle:["Virtulis ar dekoratīvām skaidiņām","sweets","https://mint.gg/free-3d-models/png/sprinkle-donut.png"],
 eclair:["Šokolādes eklērs","sweets","https://mint.gg/free-3d-models/png/chocolate-eclair.png"],
 icecream:["Saldējuma deserts","sweets","https://mint.gg/free-3d-models/png/ice-cream-sundae.png"],
 strawberry_ice:["Zemeņu saldējuma konuss","sweets","https://mint.gg/free-3d-models/png/strawberry-ice-cream-cone.png"],
 cotton_candy:["Rozā cukurvate","sweets","https://mint.gg/free-3d-models/png/cotton-candy.png"],
 fruit_tart:["Augļu tartalete","sweets","https://mint.gg/free-3d-models/png/fruit-tart.png"],
 heart_cake:["Sirds formas kūka","sweets","https://mint.gg/free-3d-models/png/heart-shaped-cake.png"],
 heart_cookie:["Sirds formas cepums","sweets","https://mint.gg/free-3d-models/png/heart-shaped-cookie.png"],
 heart_lollipop:["Sirds formas ledene","sweets","https://mint.gg/free-3d-models/png/heart-lollipop.png"],
 gummy_bear:["Krāsainais želejlācītis","sweets","https://mint.gg/free-3d-models/png/gummy-bear.png"],
 orchid:["Orhidejas zieds","flowers","https://mint.gg/free-3d-models/png/cattleya-orchid-flower.png"],
 dahlia:["Dālijas zieds","flowers","https://mint.gg/free-3d-models/png/dahlia-flower.png"],
 peony:["Rozā peonija","flowers","https://mint.gg/free-3d-models/png/pink-peony-flower.png"],
 hydrangea:["Zilā hortenzija","flowers","https://mint.gg/free-3d-models/png/blue-hydrangea-flower.png"],
 white_rose:["Balta roze","flowers","https://mint.gg/free-3d-models/png/white-rose-flower.png"],
 yellow_rose:["Dzeltena roze","flowers","https://mint.gg/free-3d-models/png/yellow-rose-flower.png"],
 white_hydrangea_bouquet:["Balto hortenziju pušķis","flowers","https://mint.gg/free-3d-models/png/white-hydrangea-bouquet.png?v=2026-12-18"],
 wildflower_bouquet:["Pļavas ziedu pušķis","flowers","https://mint.gg/free-3d-models/png/wildflower-bouquet.png?v=2026-12-18"],
 flower_vase:["Rožu pušķis zilā vāzē","flowers","https://mint.gg/free-3d-models/png/flower-bouquet-in-vase.png?v=2026-12-08"],
 plush_bunny:["Mīkstais zaķītis","toys","https://mint.gg/free-3d-models/png/plush-bunny-toy.png?v=2026-12-08"],
 plush_dino:["Plīša dinozauriņš","toys","https://mint.gg/free-3d-models/png/plush-dinosaur-toy.png?v=2026-12-18"],
 plush_elephant:["Plīša zilonītis","toys","https://mint.gg/free-3d-models/png/plush-elephant-toy.png?v=2026-12-08"],
 plush_giraffe:["Plīša žirafe","toys","https://mint.gg/free-3d-models/png/plush-giraffe-toy.png?v=2026-12-18"],
 plush_panda:["Plīša panda","toys","https://mint.gg/free-3d-models/png/plush-panda-toy.png?v=2026-12-18"],
 plush_puppy:["Plīša sunītis","toys","https://mint.gg/free-3d-models/png/plush-puppy-dog-toy.png?v=2026-12-18"],
 plush_unicorn:["Plīša vienradzis","toys","https://mint.gg/free-3d-models/png/plush-unicorn-toy.png?v=2026-12-18"],
 plush_white_bear:["Baltais plīša lācītis","toys","https://mint.gg/free-3d-models/png/plush-teddy-bear-white.png?v=2026-12-18"],
 rubber_duck:["Dzeltenā gumijas pīlīte","toys","https://mint.gg/free-3d-models/png/rubber-duck.png?v=2026-12-18"],
 plush_monkey:["Plīša mērkaķītis","toys","https://mint.gg/free-3d-models/png/plush-monkey-toy-clip-art.png?v=1"],
 valentine_teddy:["Rozā lācītis ar sirdi","toys","https://mint.gg/free-3d-models/png/valentine-teddy-bear.png?v=2026-12-09"],
 christmas_teddy:["Svētku lācītis ar sarkanu cepuri","toys","https://mint.gg/free-3d-models/png/christmas-teddy-bear.png?v=2026-12-08"],
 cartoon_teddy:["Jautrais multfilmu lācītis","toys","https://mint.gg/free-3d-models/png/cartoon-teddy-bear.png?v=2026-12-18"],
 lowpoly_teddy:["Mazais ģeometriskais lācītis","toys","https://mint.gg/free-3d-models/png/low-poly-teddy-bear.png?v=2026-12-18"],
 rag_doll:["Lupatu lellīte ar bizēm","toys","https://mint.gg/free-3d-models/png/cloth-rag-doll.png?v=2026-12-08"],
 dragon_puppet:["Zaļais pūķītis – rokas lelle","toys","https://mint.gg/free-3d-models/png/hand-puppet.png?v=2026-12-18"],
 baby_doll:["Lellīte rozā tērpā","toys","https://mint.gg/free-3d-models/png/plastic-baby-doll.png?v=2026-12-18"],
 plush_cat:["Plīša kaķēns","toys","https://mint.gg/free-3d-models/png/plush-cat-toy-clip-art.png?v=1"],
 plush_penguin:["Plīša pingvīnēns","toys","https://mint.gg/free-3d-models/png/plush-penguin-toy-clip-art.png?v=1"],
 plush_monkey_art:["Mīļais plīša mērkaķītis","toys","https://mint.gg/free-3d-models/png/plush-monkey-toy-clip-art.png?v=1"],
 birthday_card_1:["Hibisku ziedu sveiciens","cards","https://www.publicdomainpictures.net/pictures/490000/velka/birthday-greeting-card.jpg"],
 birthday_card_2:["Vintage ziedu kartīte","cards","https://www.publicdomainpictures.net/pictures/450000/nahled/vintage-blumen-geburtstag-karte.jpg"],
 birthday_card_3:["Rozes un zilie ziedi","cards","https://www.publicdomainpictures.net/pictures/590000/velka/happy-birthday-vintage-flowers.png"],
 birthday_card_4:["Krāšņs ziedu pušķis","cards","https://www.publicdomainpictures.net/pictures/710000/velka/best-wishes-flower-greeting.png"],
 birthday_card_5:["Krāsainie dārza ziedi","cards","https://www.publicdomainpictures.net/pictures/590000/velka/happy-birthday-colorful-flowers.jpg"],
 birthday_card_6:["Akvareļu sveiciens","cards","https://www.publicdomainpictures.net/pictures/680000/velka/happy-birthday-card-art-1743404414zKT.jpg"],
 birthday_card_7:["Pavasara ziedu vainags","cards","https://www.publicdomainpictures.net/pictures/710000/nahled/happy-birthday-greeting-1751796416ud4.png"],
 birthday_card_8:["Dārza ziedu vainags","cards","https://www.publicdomainpictures.net/pictures/710000/velka/happy-birthday-flowers-1753285610Gyc.png"],
 birthday_card_9:["Pavasara ziedu pušķis","cards","https://www.publicdomainpictures.net/pictures/680000/velka/happy-birthday-flowers-1742741314IPZ.png"],
 birthday_card_10:["Krāsainais ziedu sveiciens","cards","https://www.publicdomainpictures.net/pictures/610000/velka/happy-birthday-1714766419oMl.jpg"],
 birthday_card_11:["Pasteļbalonu svētku kartīte","cards","https://www.publicdomainpictures.net/pictures/660000/velka/happy-birthday-postcard-1735544427eBG.jpg"],
 birthday_card_12:["Teksturēts krāsu sveiciens","cards","https://www.publicdomainpictures.net/pictures/660000/velka/happy-birthday-postcard-1735545604ihq.jpg"],
 birthday_card_13:["Vintage ziedu un rožu kartīte","cards","https://www.publicdomainpictures.net/pictures/750000/velka/happy-birthday-geburtstagskarte-1767569909sFv.jpg"],
 birthday_card_14:["Vintage svētku kūka","cards","https://www.publicdomainpictures.net/pictures/690000/velka/image-1747208417csu.jpg"],
 birthday_card_15:["Anemonu ziedu apsveikums","cards","https://www.publicdomainpictures.net/pictures/420000/nahled/vintage-flower-birthday-card.jpg"],
 birthday_card_16:["Ziedu kartīte ar pasteļzilu fonu","cards","https://www.publicdomainpictures.net/pictures/770000/velka/floral-birthday-card-17739516339Tn.jpg"],
 birthday_card_17:["Tumši zaļš ziedu sveiciens","cards","https://www.publicdomainpictures.net/pictures/770000/velka/happy-birthday-geburtstag-grusse.jpg"]
 };
 const gift=catalog[order.gift_id];if(!gift)throw new Error("BIRTHDAY_GIFT_NOT_FOUND");
 const sender=await env.DB.prepare("SELECT display_name FROM users WHERE id=?").bind(order.sender_id).first();
 const recipient=await env.DB.prepare("SELECT display_name FROM users WHERE id=?").bind(order.recipient_id).first();
 if(!sender||!recipient)throw new Error("BIRTHDAY_GIFT_USER_NOT_FOUND");
 const now=new Date().toISOString(),postId=order.visibility==="public"?crypto.randomUUID():null;
 await env.DB.prepare("UPDATE birthday_gift_orders SET status='paid',payment_reference=?,paid_at=? WHERE id=? AND status='pending_payment'").bind(String(session.payment_intent||session.id),now,id).run();
 await env.DB.prepare("INSERT OR IGNORE INTO birthday_gifts(id,sender_id,recipient_id,gift_id,visibility,created_at,message) VALUES(?,?,?,?,?,?,?)").bind(id,order.sender_id,order.recipient_id,order.gift_id,order.visibility,now,order.message||"").run();
 if(postId){
  const body="🎉 "+sender.display_name+" apsveic "+recipient.display_name+". Nosūtīja "+(gift[1]==="cards"?"apsveikuma kartīti":"dāvanu")+": "+gift[0]+". ";
  const expiry=new Date(Date.now()+86400000).toISOString();
  await env.DB.prepare("INSERT INTO posts(id,user_id,body,gift_image_url,gift_name,gift_category,gift_recipient_name,gift_message,expires_at) VALUES(?,?,?,?,?,?,?,?,?)").bind(postId,order.sender_id,body,gift[2],gift[0],gift[1],recipient.display_name,order.message||"",expiry).run();
 }
 await env.DB.prepare("INSERT INTO notifications(id,recipient_id,actor_id,type,post_id) VALUES(?,?,?,'birthday_gift',?)").bind(crypto.randomUUID(),order.recipient_id,order.sender_id,postId).run().catch(()=>{});
}

async function fulfillCommunityRecipe(env,eventSession){
 if(eventSession.payment_status!=="paid")return;
 const secret=String(env.STRIPE_SECRET_KEY||"").trim();
 if(!/^sk_live_/.test(secret))throw new Error("COMMUNITY_RECIPE_LIVE_SECRET_MISSING");
 const response=await fetch("https://api.stripe.com/v1/checkout/sessions/"+encodeURIComponent(eventSession.id),{headers:{authorization:"Bearer "+secret},signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw new Error("COMMUNITY_RECIPE_SESSION_LOOKUP_FAILED");
 const session=await response.json();
 if(session.livemode!==true||session.mode!=="payment"||session.payment_status!=="paid")return;
 const orderId=String(session.metadata?.order_id||session.client_reference_id||"");
 if(!orderId||session.metadata?.order_type!=="community_recipe_visibility")return;
 await env.DB.prepare(`CREATE TABLE IF NOT EXISTS community_recipe_orders_live (
  id TEXT PRIMARY KEY, recipe_id TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  payload_json TEXT NOT NULL, image_key TEXT NOT NULL, image_type TEXT NOT NULL,
  visibility_days INTEGER NOT NULL, amount_cents INTEGER NOT NULL,
  checkout_session_id TEXT, checkout_url TEXT, status TEXT NOT NULL DEFAULT 'pending',
  payment_reference TEXT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), paid_at TEXT
 )`).run();
 const order=await env.DB.prepare("SELECT * FROM community_recipe_orders_live WHERE id=?").bind(orderId).first();
 if(!order)throw new Error("COMMUNITY_RECIPE_ORDER_NOT_FOUND");
 if(order.status==="paid")return;
 if(order.checkout_session_id&&order.checkout_session_id!==session.id)throw new Error("COMMUNITY_RECIPE_SESSION_MISMATCH");
 if(String(session.metadata?.recipe_id||"")!==order.recipe_id||String(session.metadata?.user_id||"")!==order.user_id||Number(session.metadata?.visibility_days)!==Number(order.visibility_days))throw new Error("COMMUNITY_RECIPE_METADATA_MISMATCH");
 if(Number(session.amount_total)!==Number(order.amount_cents)||String(session.currency||"").toLowerCase()!=="eur")throw new Error("COMMUNITY_RECIPE_AMOUNT_MISMATCH");
 const payload=JSON.parse(order.payload_json||"{}");
 if(!payload.title||!Array.isArray(payload.ingredients)||!Array.isArray(payload.steps))throw new Error("COMMUNITY_RECIPE_PAYLOAD_INVALID");
 const now=new Date(),expires=new Date(now.getTime()+Number(order.visibility_days)*86400000).toISOString(),created=now.toISOString();
 await env.DB.batch([
  env.DB.prepare("INSERT OR IGNORE INTO community_recipes (id,user_id,title,description,category,prep_minutes,servings,kcal,cost_cents,ingredients_json,steps_json,image_key,image_type,visibility_days,expires_at,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(order.recipe_id,order.user_id,payload.title,payload.description,payload.category,payload.prep_minutes,payload.servings,payload.kcal,payload.cost_cents,JSON.stringify(payload.ingredients),JSON.stringify(payload.steps),order.image_key,order.image_type,order.visibility_days,expires,created),
  env.DB.prepare("UPDATE community_recipe_orders_live SET status='paid',checkout_session_id=?,payment_reference=?,paid_at=? WHERE id=? AND status='pending'").bind(session.id,String(session.payment_intent||session.id),created,orderId)
 ]);
}
async function handleEvent(env,event){
 const object=event.data?.object||{};
 if(event.type==="checkout.session.completed"||event.type==="checkout.session.async_payment_succeeded"){
  if(object.mode==="payment"&&object.metadata?.order_type==="community_recipe_visibility")await fulfillCommunityRecipe(env,object);
  if(object.mode==="payment")await activateAdFromSession(env,object);
  if(object.mode==="payment"&&object.metadata?.order_type==="birthday_gift")await fulfillBirthdayGift(env,object);
  if(object.mode==="subscription")await activateSubscription(env,object);
 }
 if(event.type==="customer.subscription.updated")await updateSubscription(env,object,false);
 if(event.type==="customer.subscription.deleted")await updateSubscription(env,object,true);
 if(event.type==="invoice.paid"&&object.subscription){
  const subscriptionId=String(typeof object.subscription==="string"?object.subscription:object.subscription.id||"");
  if(subscriptionId){
   const response=await fetch("https://api.stripe.com/v1/subscriptions/"+encodeURIComponent(subscriptionId),{headers:{authorization:"Bearer "+String(env.STRIPE_SECRET_KEY||"").trim()},signal:AbortSignal.timeout(12000)});
   const subscription=response.ok?await response.json().catch(()=>null):null;
   if(subscription?.id)await updateSubscription(env,subscription,false);
  }
 }
 if(event.type==="invoice.payment_failed"&&object.subscription){
  const row=await env.DB.prepare("SELECT id FROM users WHERE stripe_subscription_id=?").bind(String(object.subscription)).first();
  if(row)await env.DB.prepare("UPDATE users SET subscription_status='inactive' WHERE id=?").bind(row.id).run();
 }
 if(event.type==="charge.refunded"||event.type==="charge.dispute.created"){
  const pi=String(object.payment_intent||"");
  if(pi){
   await env.DB.prepare("UPDATE ads SET status='expired',payment_status='refunded',checkout_session_id=NULL,checkout_url=NULL WHERE payment_reference=?").bind(pi).run();
   await env.DB.prepare("UPDATE guest_ads SET status='expired',payment_status='refunded',checkout_session_id=NULL,checkout_url=NULL WHERE payment_reference=?").bind(pi).run();
  }
  const isFullRefund=event.type==="charge.refunded"&&object.refunded===true;
  const isDispute=event.type==="charge.dispute.created";
  if(isFullRefund||isDispute)await deactivateSubscriptionForCharge(env,object);
 }
 if(event.type==="radar.early_fraud_warning.created"){
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS stripe_risk_events (event_id TEXT PRIMARY KEY,event_type TEXT NOT NULL,object_id TEXT,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run();
  await env.DB.prepare("INSERT OR IGNORE INTO stripe_risk_events(event_id,event_type,object_id) VALUES(?,?,?)").bind(event.id,event.type,String(object.charge||object.id||"")).run();
 }
}
export async function onRequest({request,env}){
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 if(!env.DB||!env.STRIPE_WEBHOOK_SECRET)return json({error:"Webhook is not configured"},503);
 const payload=await request.text(),signature=request.headers.get("Stripe-Signature")||"";
 if(!(await verify(payload,signature,env.STRIPE_WEBHOOK_SECRET)))return json({error:"Invalid signature"},400);
 let event;try{event=JSON.parse(payload)}catch{return json({error:"Invalid event"},400)}
  if(event.livemode!==true)return json({received:true,ignored:"test_mode"},200);
 if(!event.id||!event.type)return json({error:"Invalid event"},400);
 try{
  await ensureAds(env.DB);await ensureGuestAds(env.DB);await ensureEvents(env.DB);
  const inserted=await env.DB.prepare("INSERT OR IGNORE INTO stripe_webhook_events(event_id,event_type) VALUES(?,?)").bind(event.id,event.type).run();
  if(!inserted.meta?.changes)return json({received:true,duplicate:true});
  try{await handleEvent(env,event)}catch(error){
   await env.DB.prepare("DELETE FROM stripe_webhook_events WHERE event_id=?").bind(event.id).run();
   throw error;
  }
  return json({received:true});
 }catch(error){console.error("Savējie Stripe webhook processing error:",event.type,error.message);return json({error:"Webhook processing failed"},500)}
}
