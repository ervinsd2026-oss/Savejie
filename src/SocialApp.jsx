import React, { useEffect, useRef, useState } from 'react'
import { Home, UserRound, Users, MessageCircle, Bell, Search, Plus, Heart, Compass, MessageSquare, Send, Image, Settings, LogOut, X, Camera, Pencil, Menu, Video, ChevronLeft, ChevronRight, Share2, Clock, Smile, MoreHorizontal, Trash2, Sparkles } from 'lucide-react'
import './social.css'

async function api(url, options = {}) {
  const response = await fetch(url, { credentials: 'same-origin', ...options, headers: { accept: 'application/json', ...(options.body ? { 'content-type': 'application/json' } : {}), ...options.headers } })
  const raw = await response.text()
  let data
  try { data = raw ? JSON.parse(raw) : {} } catch { throw new Error('Serveris atgrieza nepareizu atbildi.') }
  if (!response.ok) throw new Error(data.error || 'Pieprasījums neizdevās.')
  return data
}

const SAVĒJIE_OWNER_ID = '712bb99b-2db5-4cf1-8a2b-cd2b4bbee12f';
const FLAG_CODES = "AC AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CP CR CU CV CW CX CY CZ DE DG DJ DK DM DO DZ EA EC EE EG EH ER ES ET EU FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU IC ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TA TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM UN US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW".split(" ");

const PREMIUM_3D_GROUPS = [
 {id:'premium_faces',label:'3D emocijas',icon:'😍',items:[
  ['grin','emoji-grinning','set212','0f0010093f'],['golden_laugh','emoji-tears-of-joy','set212','b8e1889eeb'],['love_eyes','emoji-heart-eyes','set212','726fab5e5b'],['silly','emoji-wink-tongue','set212','2890f2fd40'],['cool','emoji-cool','set212','350bf5dabb'],['thinking','emoji-thinking','set212','4bd47721d5'],['crying','emoji-crying','set212','8d48970691'],['angry','emoji-angry','set212','6d346ca763'],['surprised','emoji-surprised','set212','b264c662d6'],['kiss','emoji-kiss','set212','c810950747'],['sleepy','emoji-sleepy','set212','0b82f1c277'],['party_face','emoji-party','set212','80061e058d']
 ]},
 {id:'premium_expressions',label:'3D tēli',icon:'🤠',items:[
  ['plus_cowboy','emoji-cowboy','set327','7b2f5828b5'],['plus_dizzy','emoji-dizzy','set327','8ce1f13735'],['plus_mask','emoji-face-mask','set327','6273ac1b64'],['plus_hugging','emoji-hugging','set327','fc0346deb8'],['melting','emoji-melting','set327','2f4999ab5b'],['plus_nerd','emoji-nerd','set327','42bb280485'],['pleading','emoji-pleading','set327','5a262ab85a'],['plus_rolling_eyes','emoji-rolling-eyes','set327','4e7a8a2df2'],['plus_shushing','emoji-shushing','set327','a7c8d50bd8'],['plus_smiling_hearts','emoji-smiling-hearts','set327','d03b85c358'],['plus_smirk','emoji-smirk','set327','da035e03c5'],['star_eyes','emoji-star-struck','set327','4cbe92611f']
 ]},
 {id:'premium_hands',label:'Roku žesti',icon:'👍',items:[
  ['hand_finger_heart','hand-finger-heart','set326','62866bde7d'],['hand_index_up','hand-index-up','set326','6c53df71b7'],['hand_love_you','hand-love-you','set326','41fa1093fc'],['hand_ok','hand-ok','set326','51dd78904d'],['hand_raised_fist','hand-raised-fist','set326','8cc41bd09d'],['hand_thumbs_up','hand-thumbs-up','set326','13beb005aa'],['hand_victory','hand-victory','set326','682d29c801'],['hand_waving','hand-waving','set326','7c82d6155a'],['hands_clapping','hands-clapping','set326','83af6f062b'],['hands_folded','hands-folded','set326','0801dc0cf1']
 ]},
 {id:'premium_animals',label:'Mīlīgie dzīvnieki',icon:'🐼',items:[
  ['clay_cat','clay-cat','set343','fc00a588d7'],['clay_dinosaur','clay-dinosaur','set343','e630912007'],['clay_elephant','clay-elephant','set343','5c3c7b614c'],['clay_fox','clay-fox','set343','1772117af1'],['clay_frog','clay-frog','set343','07fbfac7d9'],['clay_koala','clay-koala','set343','42a0d2ef72'],['clay_lion','clay-lion','set343','f8d164b6ea'],['clay_panda','clay-panda','set343','bbca2fcb81'],['clay_penguin','clay-penguin','set343','bf209e9464'],['clay_whale','clay-whale','set343','0f462a1236']
 ]},
 {id:'premium_woodland',label:'Meža dzīvnieki',icon:'🦊',items:[
  ['wood_badger','3d-cartoon-badger','set836','96247d45bb'],['wood_bear','3d-cartoon-bear-cub','set836','5bca68a118'],['wood_beaver','3d-cartoon-beaver','set836','5948af9bfa'],['wood_bunny','3d-cartoon-bunny','set836','1044bd9531'],['wood_fox','3d-cartoon-fox-cub','set836','61d3782396'],['wood_hedgehog','3d-cartoon-hedgehog','set836','e54e8c2a21'],['wood_mole','3d-cartoon-mole','set836','600776e448'],['wood_owlet','3d-cartoon-owlet','set836','c9faec9ffb'],['wood_raccoon','3d-cartoon-raccoon','set836','d405d910b6'],['wood_squirrel','3d-cartoon-squirrel','set836','c7ab0aa7d6']
 ]},
 {id:'premium_food',label:'Stikla gardumi',icon:'🍓',items:[
  ['food_avocado','icon-avocado','set903','b2579b5cfd'],['food_bubble_tea','icon-bubble-tea','set903','8f7e50405d'],['food_burger','icon-burger','set903','a7362300ba'],['food_coffee','icon-coffee-cup','set903','172dba1928'],['food_donut','icon-donut','set903','ce45c16073'],['food_egg','icon-fried-egg','set903','eee75bb31e'],['food_icecream','icon-ice-cream-cone','set903','5806ee713c'],['food_pizza','icon-pizza-slice','set903','933e7c3661'],['food_ramen','icon-ramen','set903','4738a9c571'],['food_strawberry','icon-strawberry','set903','19e187dd53'],['food_sushi','icon-sushi','set903','30be4ad66b'],['food_watermelon','icon-watermelon','set903','55caac7c19']
 ]},
 {id:'premium_jelly',label:'Jelly 3D uzlīmes',icon:'🫧',items:[
  ['jelly_bolt','jelly-bolt-icon','set524','9a438c354d'],['jelly_bow','jelly-bow-icon','set524','f0f3feeaaa'],['jelly_butterfly','jelly-butterfly-icon','set524','4bc4359ba3'],['jelly_cherries','jelly-cherry-icon','set524','1972f4b33c'],['jelly_crown','jelly-crown-icon','set524','d35d6da5d1'],['jelly_flower','jelly-flower-icon','set524','cfd0d587a8'],['jelly_heart','jelly-heart-icon','set524','67df71968f'],['jelly_moon','jelly-moon-icon','set524','0af93bf4e9'],['jelly_rainbow','jelly-rainbow-icon','set524','5837fb280f'],['jelly_smiley','jelly-smiley-icon','set524','4f19b20da8'],['jelly_star','jelly-star-icon','set524','219d8c18c7'],['jelly_sun','jelly-sun-icon','set524','0b81cc2f42']
 ]},
 {id:'premium_jelly_more',label:'Jelly 3D gardumi',icon:'🍬',items:[
  ['jelly2_cloud','jelly-cloud','set941','de8ef12e92'],['jelly2_diamond','jelly-diamond','set941','b3a25c648f'],['jelly2_donut','jelly-donut','set941','be5e34e434'],['jelly2_fish','jelly-fish','set941','67cd9ae093'],['jelly2_clover','jelly-four-leaf-clover','set941','bbca37237c'],['jelly2_icecream','jelly-ice-cream','set941','6013d80ae3'],['jelly2_mushroom','jelly-mushroom','set941','2306d0a3d6'],['jelly2_planet','jelly-planet','set941','523b97b991'],['jelly2_raindrop','jelly-raindrop','set941','363511d8a3'],['jelly2_seashell','jelly-seashell','set941','aade84549a'],['jelly2_tulip','jelly-tulip','set941','75f1cb74fd'],['jelly2_candy','jelly-wrapped-candy','set941','51ea75e26d']
 ]},
 {id:'premium_nature',label:'Stikla daba',icon:'🌿',items:[
  ['nature_butterfly','icon-butterfly','set1009','1f50c0d312'],['nature_feather','icon-feather','set1009','69a91c8af1'],['nature_flower','icon-flower','set1009','1fd4073df7'],['nature_clover','icon-four-leaf-clover','set1009','8a5077e316'],['nature_leaf','icon-leaf','set1009','33a70924cb'],['nature_mountain','icon-mountain','set1009','3a0f1cecfb'],['nature_mushroom','icon-mushroom','set1009','5b6d274e04'],['nature_wave','icon-ocean-wave','set1009','d7d3faa8b5'],['nature_pinecone','icon-pine-cone','set1009','5905bfb0b4'],['nature_seashell','icon-seashell','set1009','1db81a3803'],['nature_sprout','icon-sprout','set1009','68c8f028ad'],['nature_tree','icon-tree','set1009','90daea556f']
 ]},
 {id:'premium_pets',label:'Stikla mājdzīvnieki',icon:'🐾',items:[
  ['pet_cat_glass','icon-cat-face','set939','a46b7aea64'],['pet_cat_teaser','icon-cat-teaser','set939','74e75c26b3'],['pet_dog_bone','icon-dog-bone','set939','ed2ba4f467'],['pet_dog_glass','icon-dog-face','set939','d29abd63e8'],['pet_dog_house','icon-dog-house','set939','ab928171bd'],['pet_fish_bone','icon-fish-skeleton','set939','dfd72b4d31'],['pet_paw','icon-paw-print','set939','8889c7a6ba'],['pet_bowl','icon-pet-bowl','set939','409d080f3d'],['pet_carrier','icon-pet-carrier','set939','67f54d6a73']
 ]},
 {id:'premium_plus',label:'PLUS ekskluzīvie',icon:'✦',items:[
  ['plus_angel','emoji3-angel-halo','set1344','a3dffcd9b8'],['plus_injured','emoji3-bandage','set1344','df511722fe'],['plus_cold','emoji3-cold-face','set1344','a904be84af'],['plus_drooling','emoji3-drooling','set1344','3f55b30b13'],['plus_grimacing','emoji3-grimace','set1344','176563129a'],['plus_hot','emoji3-hot-face','set1344','a3b40771c7'],['plus_mind_blown','emoji3-mind-blown','set1344','aceb3a13f3'],['plus_nervous','emoji3-nervous-sweat','set1344','dccca4d5d9'],['plus_devil','emoji3-purple-devil','set1344','93de5dfe7f'],['plus_saluting','emoji3-salute','set1344','2e5820c48e'],['plus_fever','emoji3-thermometer','set1344','4e94692f39'],['plus_zipper','emoji3-zipper-mouth','set1344','c38b345b4b']
 ]},
 {id:'plus_glass_wild',label:'Kristāla savvaļas dzīvnieki',icon:'🦁',items:[
  ['plus_glass_giraffe','glass-giraffe','set1049','f7034298d2'],['plus_glass_hippo','glass-hippo','set1049','58e6f15c01'],['plus_glass_kangaroo','glass-kangaroo','set1049','769e44a2cf'],['plus_glass_koala','glass-koala','set1049','87603d8cf1'],['plus_glass_lion','glass-lion','set1049','70625f243d'],['plus_glass_panda','glass-panda','set1049','c45951f0c5'],['plus_glass_polar_bear','glass-polar-bear','set1049','0e46e9e5a7']
 ]},
 {id:'plus_jelly_animals',label:'Jelly 3D dzīvnieki',icon:'🫧',items:[
  ['plus_jelly_bunny','jelly-bunny','set1059','e694dbc763'],['plus_jelly_duckling','jelly-duckling','set1059','07293bc899'],['plus_jelly_frog','jelly-frog','set1059','a7f0aeeebe'],['plus_jelly_jellyfish','jelly-jellyfish','set1059','f4831d168b'],['plus_jelly_kitten','jelly-kitten','set1059','dcb929dcb3'],['plus_jelly_lamb','jelly-lamb','set1059','27db3aae4b'],['plus_jelly_octopus','jelly-octopus','set1059','ff96931e2d'],['plus_jelly_penguin','jelly-penguin','set1059','f74734be0e'],['plus_jelly_piglet','jelly-piglet','set1059','2b5664e830'],['plus_jelly_puppy','jelly-puppy','set1059','29bee0617f'],['plus_jelly_snail','jelly-snail','set1059','557c5dc2fe'],['plus_jelly_whale','jelly-whale','set1059','fe784d7e25']
 ]},
 {id:'plus_inflatable',label:'Piepūšamie 3D',icon:'🎈',items:[
  ['plus_inflatable_chat','inflatable-chat-bubble','set422','a813cf18d3'],['plus_inflatable_cloud','inflatable-cloud','set422','26fee57e10'],['plus_inflatable_crown','inflatable-crown','set422','ac470c807a'],['plus_inflatable_flower','inflatable-flower','set422','e44dfd9913'],['plus_inflatable_heart','inflatable-heart','set422','4136d577dc'],['plus_inflatable_lightning','inflatable-lightning-bolt','set422','67bd262ec2'],['plus_inflatable_music','inflatable-music-note','set422','a17da97cc3'],['plus_inflatable_rainbow','inflatable-rainbow','set422','899cdb4623'],['plus_inflatable_rocket','inflatable-rocket','set422','729a9c39c3'],['plus_inflatable_star','inflatable-star','set422','130773fadc']
 ]},
 {id:'plus_mecha',label:'Robotiņi',icon:'🤖',items:[
  ['plus_mecha_bear','chibi-mecha-bear','set579','e1cc86b8b7'],['plus_mecha_bunny','chibi-mecha-bunny','set579','3dbdfd2cda'],['plus_mecha_duckling','chibi-mecha-duckling','set579','36c0585e10'],['plus_mecha_fox','chibi-mecha-fox','set579','9eee298aa3'],['plus_mecha_frog','chibi-mecha-frog','set579','3749a3c41e'],['plus_mecha_kitten','chibi-mecha-kitten','set579','99fbd4078e'],['plus_mecha_panda','chibi-mecha-panda','set579','fc25493cf3'],['plus_mecha_penguin','chibi-mecha-penguin','set579','d4a85a2955'],['plus_mecha_puppy','chibi-mecha-puppy','set579','e048067ec9'],['plus_mecha_whale','chibi-mecha-whale','set579','526bb42677']
 ]},
 {id:'plus_sports',label:'Sporta 3D',icon:'🏀',items:[
  ['plus_sport_basketball','icon-basketball','set904','60f4395857'],['plus_sport_bicycle','icon-bicycle','set904','82c9438a47'],['plus_sport_boxing','icon-boxing-glove','set904','c876db48dd'],['plus_sport_dumbbell','icon-dumbbell','set904','099f3bf938'],['plus_sport_medal','icon-medal','set904','099443564e'],['plus_sport_shoe','icon-running-shoe','set904','4c0752f0e4'],['plus_sport_shuttlecock','icon-shuttlecock','set904','b151f1232c'],['plus_sport_skateboard','icon-skateboard','set904','cd887a3ecc'],['plus_sport_soccer','icon-soccer-ball','set904','8a63166d60'],['plus_sport_stopwatch','icon-stopwatch','set904','6da1cd2c6f'],['plus_sport_table_tennis','icon-table-tennis','set904','b898c4c21b'],['plus_sport_tennis','icon-tennis','set904','1ae8c85082']
 ]},
 {id:'plus_love',label:'Mīlestības kristāli',icon:'💗',items:[
  ['plus_love_chocolate','icon-chocolate-box','set938','0cd856d3f6'],['plus_love_rings','icon-couple-rings','set938','ac002a5356'],['plus_love_double','icon-double-hearts','set938','bc1e2b4716'],['plus_love_arrow','icon-heart-arrow','set938','f2e32b9482'],['plus_love_balloon','icon-heart-balloon','set938','6727e87522'],['plus_love_chat','icon-heart-chat','set938','95f77a6f1c'],['plus_love_key','icon-heart-key','set938','1eb27f19dc'],['plus_love_lock','icon-heart-padlock','set938','0555093434'],['plus_love_letter','icon-love-letter','set938','7a367b176a'],['plus_love_potion','icon-love-potion','set938','fa94f20d66'],['plus_love_rose','icon-rose','set938','82440aba8e'],['plus_love_teddy','icon-teddy-with-heart','set938','b7a9d52370']
 ]},
 {id:'plus_space',label:'Kosmosa 3D',icon:'🚀',items:[
  ['plus_space_alien','icon-alien-head','set1084','b42f904b01'],['plus_space_asteroid','icon-asteroid','set1084','6a999cf0c3'],['plus_space_helmet','icon-astronaut-helmet','set1084','1c33948b6d'],['plus_space_comet','icon-comet','set1084','895db69cef'],['plus_space_constellation','icon-constellation','set1084','33efc072b1'],['plus_space_saucer','icon-flying-saucer','set1084','d2b93d508c'],['plus_space_lander','icon-lunar-lander','set1084','8d9ce8610d'],['plus_space_rover','icon-lunar-rover','set1084','39038f7e10'],['plus_space_satellite','icon-satellite','set1084','a37b3cae03'],['plus_space_capsule','icon-space-capsule','set1084','2ee072b685'],['plus_space_station','icon-space-station','set1084','2f255348c6'],['plus_space_galaxy','icon-spiral-galaxy','set1084','a0d7195ea8']
 ]},
 {id:'plus_communication',label:'Saziņas kristāli',icon:'💬',items:[
  ['plus_comm_card','icon-business-card','set1160','ad3ad7ac17'],['plus_comm_pigeon','icon-carrier-pigeon','set1160','a28f46e7e9'],['plus_comm_mailbox','icon-mailbox','set1160','4c9bc2f362'],['plus_comm_bottle','icon-message-in-bottle','set1160','a829120f31'],['plus_comm_plane','icon-paper-plane','set1160','eff880b8c1'],['plus_comm_tower','icon-radio-tower','set1160','70c4d88231'],['plus_comm_dish','icon-satellite-dish','set1160','14bf7dd584'],['plus_comm_phone','icon-smartphone','set1160','94c0d1345d'],['plus_comm_tincan','icon-tin-can-phone','set1160','678007039b'],['plus_comm_typing','icon-typing-bubble','set1160','5b9eb38aac'],['plus_comm_walkie','icon-walkie-talkie','set1160','09d35c5e33'],['plus_comm_webcam','icon-webcam','set1160','876bf24ae2']
 ]}
];
const PREMIUM_REACTION_MAP = Object.fromEntries(PREMIUM_3D_GROUPS.flatMap(g=>g.items.map(([key,slug,set,hash])=>[key,{src:'https://img.mistjar.com/a/'+set+'/'+slug+'-1024.webp?v='+hash,slug} ])));
const PLUS_ONLY_REACTIONS = new Set(PREMIUM_3D_GROUPS.filter(g=>g.id==='premium_plus'||g.id.startsWith('plus_')).flatMap(g=>g.items.map(([key])=>key)));
function ReactionArtwork({reactionKey,className=''}) {
 const art=PREMIUM_REACTION_MAP[reactionKey];
 return art?<img className={'sj-reaction-art '+className} src={art.src} alt={reactionKey.replaceAll('_',' ')} loading="lazy"/>:<span className={className}>{'✨'}</span>;
}
function PremiumReactionPicker({plan,onPick,onConfirm,multiSelect=false}) {
 const [category,setCategory]=useState('premium_faces');
 const [showFlags,setShowFlags]=useState(false);
 const [selected,setSelected]=useState([]);
 const choose=key=>{if(!multiSelect){onPick?.(key);return}if(typeof window!=='undefined'&&window.matchMedia('(min-width: 701px)').matches){onPick?.(key);return}setSelected(v=>v.includes(key)?v.filter(x=>x!==key):[...v,key])};
 const groups=PREMIUM_3D_GROUPS.filter(g=>!(g.id==='premium_plus'||g.id.startsWith('plus_'))||plan==='premium_plus');
 const current=groups.find(g=>g.id===category)||groups[0];
 return <div onPointerDownCapture={e=>{if(e.target.closest('button'))e.preventDefault()}} className={'sj-reaction-library '+(multiSelect?'sj-picker-multi':'')}><div className="sj-reaction-library-tabs">{groups.map(g=><button type="button" className={category===g.id&&!showFlags?'active':''} key={g.id} onClick={()=>{setCategory(g.id);setShowFlags(false)}} title={g.label}>{g.icon}</button>)}<button type="button" className={showFlags?'active':''} onClick={()=>setShowFlags(true)} title="Pasaules karogi">🌍</button></div><div className="sj-reaction-library-label">{showFlags?'PASAULES KAROGI':current.label.toUpperCase()+' · '+current.items.length+' UZLĪMES'}</div><div className="sj-reaction-library-grid">{showFlags?FLAG_CODES.map(code=><button type="button" key={code} title={code} aria-pressed={selected.includes('flag-'+code)} className={selected.includes('flag-'+code)?'selected':''} onClick={()=>choose('flag-'+code)}><img className="sj-3d-flag" src={'https://flagcdn.com/w80/'+code.toLowerCase()+'.png'} alt={code}/></button>):current.items.map(([key])=><button type="button" key={key} aria-pressed={selected.includes(key)} className={'sj-3d-reaction '+(PLUS_ONLY_REACTIONS.has(key)?'sj-plus-exclusive':'')+(current.label.toLowerCase().includes('kristāl')?' sj-crystal-sticker':'')+(selected.includes(key)?' selected':'')} onClick={()=>choose(key)} title={key.replaceAll('_',' ')}><ReactionArtwork reactionKey={key}/></button>)}</div>{multiSelect?<div className="sj-picker-confirm"><span>{selected.length} izvēlēti</span><button type="button" className="sj-picker-ok" disabled={!selected.length} onClick={()=>onConfirm?.(selected)}><span className="sj-picker-desktop-label">Apstiprināt</span><span className="sj-picker-mobile-label">OK</span></button></div>:<div className="sj-reaction-library-foot">Augstas izšķirtspējas 3D attēli ar caurspīdīgu fonu</div>}</div>
}

const flagEmoji = code => String.fromCodePoint(...[...code].map(ch=>127397+ch.charCodeAt(0)));
function AccountEmojiPicker({plan,onPick,onConfirm,multiSelect=false}) {
 return plan==='premium'||plan==='premium_plus'
  ? <PremiumReactionPicker plan={plan} onPick={onPick} onConfirm={onConfirm} multiSelect={multiSelect}/>
  : <EmojiPicker onPick={onPick} onConfirm={onConfirm} multiSelect={multiSelect}/>;
}
function appendPickedReaction(current,key) {
 return current+(current&&!/\s$/.test(current)?' ':'')+(PREMIUM_REACTION_MAP[key]||/^flag-[A-Z]{2}$/.test(key)?'[[sj:'+key+']]':key);
}
function stickerTokens(value) { return (String(value||'').match(/\[\[sj:[a-z0-9_-]+\]\]/gi)||[]).join(' '); }
function visibleDraft(value) { return String(value||'').replace(/\[\[sj:[a-z0-9_-]+\]\]/gi,''); }
function updateDraftText(next,current) {
 const tokens=stickerTokens(current);
 const text=String(next??'');
 return text+(tokens?(text&&!/\s$/.test(text)?' ':'')+tokens:'');
}
function EmojiPicker({onPick,onConfirm,multiSelect=false}) {
 const [category,setCategory]=useState('faces');
 const [selected,setSelected]=useState([]);
 const choose=key=>{if(!multiSelect){onPick?.(key);return}if(typeof window!=='undefined'&&window.matchMedia('(min-width: 701px)').matches){onPick?.(key);return}setSelected(v=>v.includes(key)?v.filter(x=>x!==key):[...v,key])};
 const groups={
  faces:"😀 😃 😄 😁 😆 😅 😂 🙂 🙃 🫠 😉 😊 😇 🥰 😍 🤩 😘 😗 ☺️ 😚 😙 🥲 😋 😛 😜 🤪 😝 🤑 🤗 🤭 🫢 🫣 🤫 🤔 🫡 🤐 🤨 😐 😑 😶 🫥 😶‍🌫️ 😏 😒 🙄 😬 😮‍💨 🤥 😌 😔 😪 🤤 😴 🥱 😷 🤒 🤕 🤢 🤮 🤧 🥵 🥶 🥴 😵 😵‍💫 🤯 🤠 🥳 🥸 😎 🤓 🧐 😕 🫤 😟 🙁 ☹️ 😮 😯 😲 😳 🥺 🥹 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👿 💀 ☠️ 💩 🤡 👹 👺 👻 👽 👾 🤖".split(' '),
  hands:"👋 🤚 🖐️ ✋ 🖖 🫱 🫲 🫳 🫴 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 🖕 👇 ☝️ 🫵 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 🫶 👐 🤲 🙏 ✍️ 💅 🤳 💪 🦾".split(' '),
  flags:FLAG_CODES,
  hearts:"❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 🩷 🩵 🩶 💔 ❤️‍🔥 ❤️‍🩹 💕 💞 💓 💗 💖 💘 💝 💟".split(' '),
  nature:"🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐔 🐧 🐦 🦆 🦅 🦉 🐺 🐴 🦄 🐝 🦋 🐌 🐞 🐢 🐍 🦖 🐙 🦀 🐬 🐳 🐟 🌸 🌹 🌻 🌞 🌈 ⭐ 🔥 ❄️".split(' '),
  food:"🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍒 🍑 🥭 🍍 🥝 🍅 🥑 🍆 🥦 🥕 🌽 🌶️ 🥐 🍞 🧀 🍕 🍔 🍟 🌭 🍿 🥚 🍳 🥞 🧇 🥓 🍗 🍖 🌮 🌯 🥗 🍝 🍜 🍣 🍱 🍦 🍩 🍪 🎂 🍰 🍫 🍬 ☕ 🧋 🥤".split(' '),
  objects:"⚽ 🏀 🏈 ⚾ 🎾 🏐 🎱 🏓 🏸 🥊 🎮 🎧 🎤 🎸 🎹 🎬 📷 💻 📱 ⌚ 💡 📚 ✏️ 🖊️ 🔑 🔒 💎 🎁 🎈 🎉 🎊 🏆 🥇 🚗 ✈️ 🚀 🚲 🏠 🏡".split(' ')
 };
 const labels=[['faces','🙂'],['hands','👋'],['flags','🏳️'],['hearts','❤️'],['nature','🐻'],['food','🍕'],['objects','⚽']];
 return <div onPointerDownCapture={e=>{if(e.target.closest('button'))e.preventDefault()}} className={'sj-emoji-picker '+(multiSelect?'sj-picker-multi':'')}><div className="sj-emoji-tabs">{labels.map(([id,icon])=><button type="button" className={category===id?'active':''} key={id} onClick={()=>setCategory(id)}>{icon}</button>)}</div><div className="sj-emoji-grid">{groups[category].map((emoji,i)=><button type="button" key={category+i} title={emoji} aria-pressed={selected.includes(category==='flags'?flagEmoji(emoji):emoji)} className={selected.includes(category==='flags'?flagEmoji(emoji):emoji)?'selected':''} onClick={()=>choose(category==='flags'?flagEmoji(emoji):emoji)}>{category==='flags'?<img className="sj-flag-image" src={'https://flagcdn.com/w40/'+emoji.toLowerCase()+'.png'} alt={emoji+' karogs'} loading="lazy"/>:emoji}</button>)}</div>{multiSelect&&<div className="sj-picker-confirm"><span>{selected.length} izvēlēti</span><button type="button" className="sj-picker-ok" disabled={!selected.length} onClick={()=>onConfirm?.(selected)}><span className="sj-picker-desktop-label">Apstiprināt</span><span className="sj-picker-mobile-label">OK</span></button></div>}</div>
}

const INTEREST_OPTIONS = ["Videospēles","Galda spēles","E-sports","Tehnoloģijas","Datori un datortehnika","Programmēšana","Mākslīgais intelekts","Mobilās lietotnes","Fotogrāfija","Video filmēšana","Video montāža","Straumēšana","Sociālie tīkli","Kiberdrošība","Zinātne","Astronomija","Robotika","Elektronika","Mūzika","Rokmūzika","Popmūzika","Reps un hip-hop","Elektroniskā mūzika","Džeza mūzika","Klasiskā mūzika","Dziedāšana","Mūzikas instrumenti","Koncerti un festivāli","Filmas","Seriāli","Anime","Dokumentālās filmas","Kino","Grāmatas","Fantāzija un fantastika","Komiksi un manga","Rakstīšana","Valodas","Vēsture","Māksla","Zīmēšana","Gleznošana","Dizains","Rokdarbi","Mode","Skaistumkopšana","Sports","Futbols","Basketbols","Hokejs","Volejbols","Teniss","Cīņas sports","Autosports","Riteņbraukšana","Skriešana","Fitness","Svarcelšana","Joga","Pārgājieni","Makšķerēšana","Medības","Medības un daba","Ceļošana","Piedzīvojumi","Kempings","Kalni","Jūra un pludmale","Daba","Dārzkopība","Dzīvnieki","Suņi","Kaķi","Zirgi","Ēdiena gatavošana","Cepšana","Kafija","Restorāni","Veselīgs dzīvesveids","Uzturs","Auto","Motocikli","Tūnings","Mototehnika","Ģimene","Bērni un audzināšana","Draudzība","Brīvprātīgais darbs","Labdarība","Uzņēmējdarbība","Bizness un finanses","Investēšana","Karjera","Izglītība","Pašizaugsme","Psiholoģija","Garīgā veselība","Meditācija","Mājdzīvnieki","Mājas interjers","Remonts un DIY","Ilgtspēja","Ekoloģija","Politika un sabiedrība","Kultūra","Reliģija un filozofija","Dejas","Teātris","Komēdija","Galda lomu spēles","Kolekcionēšana","Modeļu veidošana"]
const initials = name => (name || '?').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()
function PlanBadge({user,compact=false}) { const plan=user?.subscription_status==='active'?user?.subscription_plan:'free'; if(plan==='free')return null; return <span className={'sj-plan-badge '+(plan==='premium_plus'?'plus':'premium')}>{plan==='premium_plus'?'✦ PLUS':'✧ PREMIUM'}</span> }
function Avatar({user,size=44}) { const plan=user?.subscription_status==='active'?user?.subscription_plan:'free'; return <span className={'sj-avatar '+(plan==='premium_plus'?'sj-avatar-plus':plan==='premium'?'sj-avatar-premium':'')} style={{width:size,height:size}}>{user?.avatar_url ? <img src={user.avatar_url} alt="" /> : initials(user?.display_name || user?.username)}</span> }
function dateLabel(value) { const d = new Date(value); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('lv-LV',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}) }
function RichText({text=''}) {
 const raw=String(text);
 const tokens=raw.split(/(\[\[sj:[a-z0-9_-]+\]\])/gi);
 return <bdi dir="ltr" className="sj-rich-text-ltr">{tokens.map((token,index)=>{
  const match=token.match(/^\[\[sj:([a-z0-9_-]+)\]\]$/i);
  if(match){
   const key=match[1];
   if(key.startsWith('flag-')){
    const code=key.slice(5).toUpperCase();
    return FLAG_CODES.includes(code)?<img key={index} className="sj-inline-flag" src={'https://flagcdn.com/w80/'+code.toLowerCase()+'.png'} alt={code+' karogs'} title={code}/>:null;
   }
   return PREMIUM_REACTION_MAP[key]?<ReactionArtwork key={index} reactionKey={key} className="sj-inline-sticker"/>:null;
  }
  const chars=Array.from(token),parts=[];
  for(let i=0;i<chars.length;i++){
   const cp=chars[i].codePointAt(0),next=chars[i+1]?.codePointAt(0);
   if(cp>=0x1F1E6&&cp<=0x1F1FF&&next>=0x1F1E6&&next<=0x1F1FF){
    const code=String.fromCharCode(cp-0x1F1E6+65)+String.fromCharCode(next-0x1F1E6+65);
    if(FLAG_CODES.includes(code)){parts.push(<img key={i} className="sj-inline-flag" src={'https://flagcdn.com/w40/'+code.toLowerCase()+'.png'} alt={code+' karogs'} title={code}/>);i++;continue;}
   }
   parts.push(<span key={i}>{chars[i]}</span>);
  }
  return <React.Fragment key={index}>{parts}</React.Fragment>;
 })}</bdi>;
}


function escapeDraftHtml(value){return String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function draftToEditorHtml(value){
 return String(value||'').split(/(\\[\\[sj:[a-z0-9_-]+\\]\\])/gi).map(part=>{
  const match=part.match(/^\\[\\[sj:([a-z0-9_-]+)\\]\\]$/i);
  if(!match)return escapeDraftHtml(part).replace(/\\n/g,'<br>');
  const key=match[1];
  if(key.startsWith('flag-')){
   const code=key.slice(5).toUpperCase();
   return FLAG_CODES.includes(code)?'<img contenteditable="false" data-sj-token="'+key+'" class="sj-inline-flag" src="https://flagcdn.com/w80/'+code.toLowerCase()+'.png" alt="'+code+'">':'';
  }
  const art=PREMIUM_REACTION_MAP[key];
  return art?'<img contenteditable="false" data-sj-token="'+key+'" class="sj-inline-sticker" src="'+art.src+'" alt="">':'';
 }).join('');
}
function editorToDraft(root){
 const walk=node=>{
  if(node.nodeType===3)return node.nodeValue||'';
  if(node.nodeType!==1)return '';
  if(node.dataset&&node.dataset.sjToken)return '[[sj:'+node.dataset.sjToken+']]';
  if(node.tagName==='BR')return '\\n';
  let result=Array.from(node.childNodes).map(walk).join('');
  if((node.tagName==='DIV'||node.tagName==='P')&&node.parentNode!==root)result+='\\n';
  return result;
 };
 return Array.from(root.childNodes).map(walk).join('').replace(/\\n$/,'');
}
function RichDraftEditor({value,onChange,editorRef,placeholder,maxLength=500,className='',onFocus}){
 const local=useRef(null);
 const setRef=el=>{local.current=el;if(typeof editorRef==='function')editorRef(el);else if(editorRef)editorRef.current=el};
 useEffect(()=>{const el=local.current;if(el&&editorToDraft(el)!==String(value||''))el.innerHTML=draftToEditorHtml(value)},[value]);
 return <div ref={setRef} className={'sj-rich-draft '+className} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" data-placeholder={placeholder} dir="ltr" onFocus={onFocus} onInput={e=>{const next=editorToDraft(e.currentTarget);if(next.length<=maxLength)onChange?.(next)}} onPaste={e=>{e.preventDefault();const text=(e.clipboardData||window.clipboardData).getData('text/plain');document.execCommand('insertText',false,text)}} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();e.currentTarget.closest('form')?.requestSubmit()}}}/>;
}
function insertReactionIntoEditor(field,key){
 if(!field||!field.isContentEditable)return false;
 field.focus();
 const selection=window.getSelection();
 let range=selection&&selection.rangeCount?selection.getRangeAt(0):null;
 if(!range||!field.contains(range.commonAncestorContainer)){range=document.createRange();range.selectNodeContents(field);range.collapse(false)}
 range.deleteContents();
 let node;
 if(PREMIUM_REACTION_MAP[key]||/^flag-[A-Z]{2}$/i.test(key)){
  node=document.createElement('img');node.contentEditable='false';node.dataset.sjToken=key;node.className=key.startsWith('flag-')?'sj-inline-flag':'sj-inline-sticker';
  node.src=key.startsWith('flag-')?'https://flagcdn.com/w80/'+key.slice(5).toLowerCase()+'.png':PREMIUM_REACTION_MAP[key].src;
  node.alt=key.startsWith('flag-')?key.slice(5):'';
 }else node=document.createTextNode(key);
 range.insertNode(node);
 const spacer=document.createTextNode(' ');
 node.parentNode.insertBefore(spacer,node.nextSibling);
 range.setStartAfter(spacer);range.collapse(true);
 selection?.removeAllRanges();selection?.addRange(range);
 field.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'}));
 return true;
}

export default function SocialApp({ user: initialUser }) {
 const [user,setUser]=useState(initialUser)
 const [posts,setPosts]=useState([])
 const [stats,setStats]=useState({posts:0,friends:0,groups:0})
 const [draft,setDraft]=useState('')
 const [loading,setLoading]=useState(true)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [editing,setEditing]=useState(false)
 const [profile,setProfile]=useState({displayName:initialUser?.display_name||'',bio:initialUser?.bio||'',avatarUrl:initialUser?.avatar_url||'',interests:[]})
 const [avatarBusy,setAvatarBusy]=useState(false)
 const avatarInput=useRef(null)
 const [active,setActive]=useState('home')
 const [mobileMenu,setMobileMenu]=useState(false)
 const [liked,setLiked]=useState([])
 const [postComments,setPostComments]=useState({})
 const [postCommentDrafts,setPostCommentDrafts]=useState({})
 const [postCommentBusy,setPostCommentBusy]=useState({})
 const [openPostComments,setOpenPostComments]=useState({})
 const [replyTarget,setReplyTarget]=useState({})
 const [replyDrafts,setReplyDrafts]=useState({})
 const [replyBusy,setReplyBusy]=useState({})
 const [emojiPicker,setEmojiPicker]=useState('')
 const [postMenu,setPostMenu]=useState('')
 const [reactionMenu,setReactionMenu]=useState('')
 const [subscription,setSubscription]=useState(null)
 const [testPlanBusy,setTestPlanBusy]=useState(false)
 const [notifications,setNotifications]=useState([])
 const [unreadNotifications,setUnreadNotifications]=useState(0)
 const [search,setSearch]=useState('')
 const [conversations,setConversations]=useState([])
 const [selectedConversation,setSelectedConversation]=useState(null)
 const [conversationDetail,setConversationDetail]=useState(null)
 const [messages,setMessages]=useState([])
 const [messageDraft,setMessageDraft]=useState('')
 const [messageSearch,setMessageSearch]=useState('')
 const [messagePeople,setMessagePeople]=useState([])
 const [messageBusy,setMessageBusy]=useState(false)
 const [messageFile,setMessageFile]=useState(null)
 const [messageTyping,setMessageTyping]=useState([])
 const [messageBlocked,setMessageBlocked]=useState(false)
 const messageFileInput=useRef(null)
 const messageInputRef=useRef(null)
 const messageCaretRef=useRef({start:0,end:0})
 const composerInputRefs=useRef({})
 const composerCaretRefs=useRef({})
 const emojiInsertRefocus=useRef(false)
 const messageSnapshotRef=useRef(null)
 const [messageToasts,setMessageToasts]=useState([])
 const [discoverPeople,setDiscoverPeople]=useState([])
 const [discoverLoading,setDiscoverLoading]=useState(false)
 const [stories,setStories]=useState([])
 const [storyFile,setStoryFile]=useState(null)
 const [storyPreview,setStoryPreview]=useState('')
 const [storyTitle,setStoryTitle]=useState('')
 const [storyDescription,setStoryDescription]=useState('')
 const [showStoryComposer,setShowStoryComposer]=useState(false)
 const [storyViewer,setStoryViewer]=useState(null)
 const [storyIndex,setStoryIndex]=useState(0)
 const [storyComments,setStoryComments]=useState([])
 const [storyCommentDraft,setStoryCommentDraft]=useState('')
 const [showStoryComments,setShowStoryComments]=useState(false)
 const [storyInteraction,setStoryInteraction]=useState({likes:0,liked:false})
 const [storyCommentBusy,setStoryCommentBusy]=useState(false)
 const [postFile,setPostFile]=useState(null)
 const [postPreview,setPostPreview]=useState('')
 const postInput=useRef(null)
 const storyInput=useRef(null)
 useEffect(()=>{ Promise.all([api('/api/profile'),api('/api/posts')]).then(([p,f])=>{setUser(p.user);setProfile({displayName:p.user.display_name||'',bio:p.user.bio||'',avatarUrl:p.user.avatar_url||'',interests:p.user.interests||[],profileTheme:p.user.profile_theme||'default'});setPosts(f.posts||[]);setStats(f.stats||{posts:0,friends:0,groups:0}) }).catch(e=>setError(e.message)).finally(()=>setLoading(false)) },[])
 useEffect(()=>{api('/api/stories').then(d=>setStories(d.stories||[])).catch(e=>setError(e.message))},[])
 const storyGroups=Object.values(stories.reduce((groups,story)=>{const key=story.user_id;if(!groups[key])groups[key]={user_id:key,display_name:story.display_name,username:story.username,avatar_url:story.avatar_url,stories:[]};groups[key].stories.push(story);return groups},{})).map(group=>({...group,stories:group.stories.sort((a,b)=>new Date(a.created_at)-new Date(b.created_at))}))
 const currentStory=storyViewer?.stories?.[storyIndex]||null
 const openStoryGroup=group=>{setStoryViewer(group);setStoryIndex(0);setShowStoryComments(false);setStoryComments([]);setStoryInteraction({likes:group.stories[0].likes||0,liked:!!group.stories[0].liked});setStoryCommentDraft('')}
 const closeStoryViewer=()=>{setStoryViewer(null);setShowStoryComments(false);setStoryComments([])}
 const moveStory=direction=>{if(!storyViewer)return;const next=storyIndex+direction;if(next<0||next>=storyViewer.stories.length)return;setStoryIndex(next);const item=storyViewer.stories[next];setStoryInteraction({likes:item.likes||0,liked:!!item.liked});setShowStoryComments(false);setStoryComments([])}
 const loadStoryComments=async()=>{if(!currentStory)return;try{const data=await api('/api/stories/'+currentStory.id+'/interactions');setStoryComments(data.comments||[]);setStoryInteraction({likes:data.likes||0,liked:!!data.liked});setShowStoryComments(true)}catch(e){setError(e.message)}}
 const sharePost=async post=>{const url=location.origin+'/?post='+encodeURIComponent(post.id);const text=(post.body||'Apskati šo ierakstu Savējos').trim();try{if(navigator.share){await navigator.share({title:'Savējie',text,url})}else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text+'\n'+url);setNotice('Ieraksta saite nokopēta!')}else{setNotice(url)}}catch(e){if(e.name!=='AbortError')setError('Neizdevās kopīgot šo ierakstu.')}}
 const deletePost=async post=>{if(!window.confirm('Vai tiešām vēlies neatgriezeniski izdzēst šo ierakstu?'))return;try{await api('/api/posts/'+post.id,{method:'DELETE'});setPosts(v=>v.filter(x=>x.id!==post.id));setStats(v=>({...v,posts:Math.max(0,v.posts-1)}));setPostMenu('');setNotice('Ieraksts izdzēsts.')}catch(e){setError(e.message)}}
 const startCheckout=async plan=>{try{const data=await api('/api/subscription/checkout',{method:'POST',body:JSON.stringify({plan})});if(data.url)location.href=data.url}catch(e){setNotice(e.message)}}
 const manageSubscription=async()=>{try{const data=await api('/api/subscription/portal',{method:'POST',body:JSON.stringify({})});if(data.url)location.href=data.url}catch(e){setNotice(e.message)}}
 const switchTestPlan=async plan=>{if(testPlanBusy)return;setTestPlanBusy(true);setError('');try{const data=await api('/api/subscription/test-plan',{method:'POST',body:JSON.stringify({plan})});setUser(v=>({...v,subscription_plan:data.plan,subscription_status:data.status,subscription_ends_at:null}));const updated=await api('/api/subscription');setSubscription(updated);setNotice('Testa režīms: plāns nomainīts uz '+(plan==='premium_plus'?'Premium Plus':plan==='premium'?'Premium':'Free')+'. Maksājums nav veikts.');setReactionMenu('')}catch(e){setError(e.message)}finally{setTestPlanBusy(false)}}
 const choosePostReaction=async(post,key)=>{const plan=user?.subscription_status==='active'?user?.subscription_plan:'free';if(plan==='free'){setReactionMenu('');setNotice('3D reakciju kolekcija pieejama Premium abonementā. Apskati abonementus!');setActive('premium');return}try{const data=await api('/api/posts/'+post.id+'/interactions',{method:'POST',body:JSON.stringify({action:'reaction',reaction:key})});setPosts(v=>v.map(x=>x.id===post.id?{...x,reactions:data.reactions}:x));setReactionMenu('')}catch(e){setError(e.message)}}
 const togglePostLike=async post=>{try{const data=await api('/api/posts/'+post.id+'/interactions',{method:'POST',body:JSON.stringify({action:'like'})});setPosts(v=>v.map(x=>x.id===post.id?{...x,likes:data.likes,liked:data.liked}:x))}catch(e){setError(e.message)}}
 const loadPostComments=async post=>{try{const data=await api('/api/posts/'+post.id+'/interactions');setPostComments(v=>({...v,[post.id]:data.comments||[]}));setPosts(v=>v.map(x=>x.id===post.id?{...x,likes:data.likes,liked:data.liked,comments:(data.comments||[]).length}:x));setOpenPostComments(v=>({...v,[post.id]:!v[post.id]}))}catch(e){setError(e.message)}}
 const sendPostComment=async(post,e)=>{e.preventDefault();setEmojiPicker('');const body=(postCommentDrafts[post.id]||'').trim();if(!body||postCommentBusy[post.id])return;setPostCommentBusy(v=>({...v,[post.id]:true}));try{const data=await api('/api/posts/'+post.id+'/interactions',{method:'POST',body:JSON.stringify({action:'comment',body})});setPostComments(v=>({...v,[post.id]:[...(v[post.id]||[]),data.comment]}));setPostCommentDrafts(v=>({...v,[post.id]:''}));setPosts(v=>v.map(x=>x.id===post.id?{...x,comments:(x.comments||0)+1}:x));setOpenPostComments(v=>({...v,[post.id]:true}))}catch(e){setError(e.message)}finally{setPostCommentBusy(v=>({...v,[post.id]:false}))}}
 const sendCommentReply=async(post,comment,e)=>{e.preventDefault();setEmojiPicker('');const key=comment.id,body=(replyDrafts[key]||'').trim();if(!body||replyBusy[key])return;setReplyBusy(v=>({...v,[key]:true}));try{const data=await api('/api/posts/'+post.id+'/interactions',{method:'POST',body:JSON.stringify({action:'reply',commentId:key,body})});setPostComments(v=>({...v,[post.id]:(v[post.id]||[]).map(c=>c.id===key?{...c,replies:[...(c.replies||[]),data.reply]}:c)}));setReplyDrafts(v=>({...v,[key]:''}));setReplyTarget(v=>({...v,[post.id]:null}));setNotice('Atbilde nosūtīta komentāra autoram.')}catch(e){setError(e.message)}finally{setReplyBusy(v=>({...v,[key]:false}))}}
 const loadNotifications=async(markRead=false)=>{try{const data=await api('/api/notifications');setNotifications(data.notifications||[]);setUnreadNotifications(data.unread||0);if(markRead&&data.unread){await api('/api/notifications',{method:'POST',body:JSON.stringify({action:'read'})});setUnreadNotifications(0)}}catch(e){setError(e.message)}}
 useEffect(()=>{loadNotifications()},[])
 useEffect(()=>{api('/api/subscription').then(setSubscription).catch(()=>{})},[active==='premium'])
 const toggleStoryLike=async()=>{if(!currentStory)return;try{const data=await api('/api/stories/'+currentStory.id+'/interactions',{method:'POST',body:JSON.stringify({action:'like'})});setStoryInteraction({likes:data.likes,liked:data.liked});setStories(v=>v.map(x=>x.id===currentStory.id?{...x,likes:data.likes,liked:data.liked}:x))}catch(e){setError(e.message)}}
 const sendStoryComment=async e=>{e.preventDefault();if(!currentStory||!storyCommentDraft.trim()||storyCommentBusy)return;setStoryCommentBusy(true);try{const data=await api('/api/stories/'+currentStory.id+'/interactions',{method:'POST',body:JSON.stringify({action:'comment',body:storyCommentDraft.trim()})});setStoryComments(v=>[...v,data.comment]);setStoryCommentDraft('');setStories(v=>v.map(x=>x.id===currentStory.id?{...x,comments:(x.comments||0)+1}:x));setStoryViewer(v=>v?({...v,stories:v.stories.map(x=>x.id===currentStory.id?{...x,comments:(x.comments||0)+1}:x)}):v);setShowStoryComments(false)}catch(e){setError(e.message)}finally{setStoryCommentBusy(false)}}
 const shareStory=async()=>{if(!currentStory)return;const url=location.origin+currentStory.media_url;try{if(navigator.share)await navigator.share({title:currentStory.title||'Savējie mirklis',text:currentStory.description||'Apskati šo mirkli Savējos',url});else{await navigator.clipboard.writeText(url);setNotice('Mirkļa saite nokopēta!')}}catch(e){if(e.name!=='AbortError')setError('Neizdevās kopīgot šo mirkli.')}}
 const validateMedia=async file=>{if(!file)return false;const allowed=['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'];if(!allowed.includes(file.type)){setError('Izvēlies derīgu foto vai video failu.');return false}const video=file.type.startsWith('video/');if(file.size>(video?50:12)*1024*1024){setError('Izvēlētais fails ir pārāk liels.');return false}if(video){const url=URL.createObjectURL(file);const valid=await new Promise(resolve=>{const el=document.createElement('video');el.preload='metadata';el.onloadedmetadata=()=>{URL.revokeObjectURL(url);resolve(el.duration<=60)};el.onerror=()=>{URL.revokeObjectURL(url);resolve(false)};el.src=url});if(!valid){setError('Video nedrīkst būt garāks par 60 sekundēm.');return false}}setError('');return true}
 const chooseStoryFile=async file=>{if(!await validateMedia(file))return;if(storyPreview)URL.revokeObjectURL(storyPreview);setStoryFile(file);setStoryPreview(URL.createObjectURL(file))}
 const choosePostFile=async file=>{if(!await validateMedia(file))return;if(postPreview)URL.revokeObjectURL(postPreview);setPostFile(file);setPostPreview(URL.createObjectURL(file))}
 const clearStoryFile=()=>{if(storyPreview)URL.revokeObjectURL(storyPreview);setStoryFile(null);setStoryPreview('');if(storyInput.current)storyInput.current.value=''}
 const clearPostFile=()=>{if(postPreview)URL.revokeObjectURL(postPreview);setPostFile(null);setPostPreview('');if(postInput.current)postInput.current.value=''}
 const publishPost=async e=>{e.preventDefault();if((!draft.trim()&&!postFile)||busy)return;setBusy(true);setError('');try{let data;if(postFile){const form=new FormData();form.append('media',postFile);form.append('body',draft.trim());const response=await fetch('/api/posts',{method:'POST',credentials:'same-origin',body:form});const raw=await response.text();try{data=raw?JSON.parse(raw):{}}catch{throw new Error('Serveris atgrieza nepareizu atbildi.')}if(!response.ok)throw new Error(data.error||'Ierakstu neizdevās publicēt.')}else data=await api('/api/posts',{method:'POST',body:JSON.stringify({body:draft})});setPosts(v=>[{...data.post,likes:0,liked:false,comments:0},...v]);setStats(v=>({...v,posts:v.posts+1}));setDraft('');clearPostFile();setNotice('Ieraksts publicēts!')}catch(e){setError(e.message)}finally{setBusy(false)}}
 const publishStory=async e=>{e.preventDefault();if(!storyFile||busy)return;setBusy(true);setError('');try{const form=new FormData();form.append('media',storyFile);form.append('title',storyTitle.trim());form.append('description',storyDescription.trim());const response=await fetch('/api/stories',{method:'POST',credentials:'same-origin',body:form});const raw=await response.text();let data={};try{data=raw?JSON.parse(raw):{}}catch{}if(!response.ok)throw new Error(data.error||'Mirkli neizdevās publicēt.');setStories(v=>[data.story,...v]);clearStoryFile();setStoryTitle('');setStoryDescription('');setShowStoryComposer(false);setNotice('Mirkli publicēts! Tas būs redzams 24 stundas.')}catch(e){setError(e.message)}finally{setBusy(false)}}
 const saveProfile=async e=>{e.preventDefault();setBusy(true);setError('');try{const data=await api('/api/profile',{method:'PUT',body:JSON.stringify(profile)});setUser(data.user);setProfile({displayName:data.user.display_name,bio:data.user.bio||'',avatarUrl:data.user.avatar_url||'',interests:data.user.interests||[],profileTheme:data.user.profile_theme||'default'});setEditing(false);setNotice('Profils saglabāts!')}catch(e){setError(e.message)}finally{setBusy(false)}}
 const uploadAvatar=async file=>{if(!file)return;setAvatarBusy(true);setError('');try{const form=new FormData();form.append('avatar',file);const response=await fetch('/api/profile/avatar',{method:'POST',credentials:'same-origin',body:form});const data=await response.json();if(!response.ok)throw new Error(data.error||'Attēlu neizdevās augšupielādēt.');setProfile(v=>({...v,avatarUrl:data.avatarUrl}));setUser(v=>({...v,avatar_url:data.avatarUrl}));setNotice('Profila attēls augšupielādēts!')}catch(e){setError(e.message)}finally{setAvatarBusy(false);if(avatarInput.current)avatarInput.current.value=''}}
 const toggleInterest=value=>setProfile(v=>{if(v.interests.includes(value))return {...v,interests:v.interests.filter(x=>x!==value)};if(v.interests.length>=60){setNotice('Vari izvēlēties ne vairāk kā 60 intereses.');return v}return {...v,interests:[...v.interests,value]}})

 const loadMessagePeople=async value=>{setMessageSearch(value);if(!value.trim()){setMessagePeople([]);return}try{const d=await api('/api/messages?q='+encodeURIComponent(value.trim()));setMessagePeople(d.people||[])}catch(e){setError(e.message)}}
 const openDirectMessage=async person=>{setError('');setMessagePeople([]);setMessageSearch('');try{const d=await api('/api/messages',{method:'POST',body:JSON.stringify({recipientId:person.id})});setSelectedConversation(d.conversationId);setActive('messages');setConversationDetail({other:person,blocked:false});setMessageBlocked(false)}catch(e){setError(e.message)}}
 const sendDirectMessage=async e=>{e.preventDefault();setEmojiPicker('');if(!selectedConversation||messageBusy||(!messageDraft.trim()&&!messageFile)||messageBlocked)return;setMessageBusy(true);setError('');try{let data;if(messageFile){const form=new FormData();form.append('action','send');form.append('body',messageDraft);form.append('media',messageFile);const response=await fetch('/api/messages/'+selectedConversation,{method:'POST',credentials:'same-origin',body:form});const raw=await response.text();data=raw?JSON.parse(raw):{};if(!response.ok)throw new Error(data.error||'Ziņu neizdevās nosūtīt.')}else data=await api('/api/messages/'+selectedConversation,{method:'POST',body:JSON.stringify({action:'send',body:messageDraft})});if(data.message)setMessages(v=>[...v,data.message]);setMessageDraft('');setMessageFile(null);if(messageFileInput.current)messageFileInput.current.value='';api('/api/messages').then(d=>setConversations(d.conversations||[])).catch(()=>{})}catch(e){setError(e.message)}finally{setMessageBusy(false)}}
 const saveComposerCaret=(name,field)=>{if(field)composerCaretRefs.current[name]={start:field.selectionStart??0,end:field.selectionEnd??field.selectionStart??0}}
 const insertComposerReaction=(name,key,draft,commit)=>{
  const current=visibleDraft(draft),field=composerInputRefs.current[name];
  const live=field&&typeof document!=='undefined'&&document.activeElement===field?{start:field.selectionStart??0,end:field.selectionEnd??field.selectionStart??0}:null;
  const saved=live||composerCaretRefs.current[name]||{start:current.length,end:current.length};
  const start=Math.max(0,Math.min(current.length,saved.start)),end=Math.max(start,Math.min(current.length,saved.end));
  const rawOffset=offset=>{let raw=0,visible=0;const pattern=/\[\[sj:[a-z0-9_-]+\]\]/gi;while(raw<draft.length){pattern.lastIndex=raw;const match=pattern.exec(draft),stop=match?match.index:draft.length,step=Math.min(stop-raw,Math.max(0,offset-visible));raw+=step;visible+=step;if(visible>=offset)return raw;if(!match)break;raw=pattern.lastIndex}return draft.length};
  const rawStart=rawOffset(start),rawEnd=rawOffset(end),isSticker=!!PREMIUM_REACTION_MAP[key];
  let next,caret=start;
  if(isSticker){const token='[[sj:'+key+']]';next=draft+(draft&&!/\s$/.test(draft)?' ':'')+token;caret=current.length;}
  else{const after=current.slice(end),value=/^flag-([A-Z]{2})$/.test(key)?flagEmoji(key.slice(5)):key,inserted=value+(/^\s/.test(after)?'':' ');next=draft.slice(0,rawStart)+inserted+draft.slice(rawEnd);caret=start+inserted.length}
  composerCaretRefs.current[name]={start:caret,end:caret};commit(next);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{const field=composerInputRefs.current[name];if(field){emojiInsertRefocus.current=true;field.focus();field.setSelectionRange(caret,caret);saveComposerCaret(name,field);emojiInsertRefocus.current=false}}));
 }
 const insertMessageReaction=key=>{
  const current=visibleDraft(messageDraft),field=messageInputRef.current;
  const live=field&&typeof document!=='undefined'&&document.activeElement===field?{start:field.selectionStart??0,end:field.selectionEnd??field.selectionStart??0}:null;
  const saved=live||messageCaretRef.current||{start:current.length,end:current.length};
  const safeStart=Math.max(0,Math.min(current.length,saved.start));
  const safeEnd=Math.max(safeStart,Math.min(current.length,saved.end));
  const rawIndexForVisibleOffset=(raw,offset)=>{
   let visible=0,index=0;
   const pattern=/\[\[sj:[a-z0-9_-]+\]\]/gi;
   while(index<raw.length){
    pattern.lastIndex=index;
    const match=pattern.exec(raw);
    const stop=match?match.index:raw.length;
    const count=Math.min(stop-index,Math.max(0,offset-visible));
    visible+=count;index+=count;
    if(visible>=offset)return index;
    if(!match){break}
    index=pattern.lastIndex;
   }
   return raw.length;
  };
  const rawStart=rawIndexForVisibleOffset(messageDraft,safeStart);
  const rawEnd=rawIndexForVisibleOffset(messageDraft,safeEnd);
  const token=!!PREMIUM_REACTION_MAP[key];
  let next,caret=safeStart;
  if(token){
   const sticker='[[sj:'+key+']]';
   next=messageDraft+(messageDraft&&!/\s$/.test(messageDraft)?' ':'')+sticker;
   caret=current.length;
  }else{
   const after=current.slice(safeEnd);
   const inserted=key+(/^\s/.test(after)?'':' ');
   const rawInserted=messageDraft.slice(0,rawStart)+inserted+messageDraft.slice(rawEnd);
   next=rawInserted;
   caret=safeStart+inserted.length;
  }
  messageCaretRef.current={start:caret,end:caret};
  setMessageDraft(next);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{const field=messageInputRef.current;if(field){emojiInsertRefocus.current=true;field.focus();field.setSelectionRange(caret,caret);messageCaretRef.current={start:caret,end:caret};emojiInsertRefocus.current=false}}));
 }
 const insertMessageReactions=keys=>{
  let draft=messageDraft;
  let caret=messageCaretRef.current?.start??visibleDraft(draft).length;
  for(const key of keys){
   const visible=visibleDraft(draft);
   const pos=Math.max(0,Math.min(visible.length,caret));
   let rawIndex=0,seen=0;
   const pattern=/\[\[sj:[a-z0-9_-]+\]\]/gi;
   while(rawIndex<draft.length&&seen<pos){
    pattern.lastIndex=rawIndex;
    const match=pattern.exec(draft);
    const stop=match?match.index:draft.length;
    const step=Math.min(stop-rawIndex,pos-seen);
    rawIndex+=step;seen+=step;
    if(seen>=pos)break;
    if(!match)break;
    rawIndex=pattern.lastIndex;
   }
   if(PREMIUM_REACTION_MAP[key]||/^flag-[A-Z]{2}$/.test(key)){
    draft=draft+(draft&&!/\s$/.test(draft)?' ':'')+'[[sj:'+key+']]';
    caret=visible.length;
   }else{
    const after=visible.slice(pos);
    const inserted=key+(/^\s/.test(after)?'':' ');
    draft=draft.slice(0,rawIndex)+inserted+draft.slice(rawIndex);
    caret=pos+inserted.length;
   }
  }
  messageCaretRef.current={start:caret,end:caret};
  setMessageDraft(draft);
  setEmojiPicker("");
  requestAnimationFrame(()=>requestAnimationFrame(()=>{const field=messageInputRef.current;if(field){field.focus();field.setSelectionRange(caret,caret)}}));
 }
 const dismissMessageToast=id=>setMessageToasts(v=>v.filter(x=>x.id!==id))
 const sendTypingSignal=()=>{if(selectedConversation)fetch('/api/messages/'+selectedConversation,{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({action:'typing'})}).catch(()=>{})}
 const toggleMessageBlock=async()=>{if(!selectedConversation)return;const action=messageBlocked?'unblock':'block';try{await api('/api/messages/'+selectedConversation,{method:'POST',body:JSON.stringify({action})});setMessageBlocked(action==='block');setNotice(action==='block'?'Lietotājs bloķēts.':'Lietotājs atbloķēts.')}catch(e){setError(e.message)}}
 const deleteDirectMessage=async messageId=>{if(!window.confirm('Vai dzēst šo ziņu?'))return;try{await api('/api/messages/'+selectedConversation,{method:'POST',body:JSON.stringify({action:'delete',messageId})});setMessages(v=>v.filter(m=>m.id!==messageId))}catch(e){setError(e.message)}}
 const logout=async()=>{try{await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin'});location.reload()}catch(e){setError('Neizdevās iziet no konta. Mēģini vēlreiz.')}}
 const nav=[['home','Sākums',Home],['profile','Mans profils',UserRound],['friends','Draugi',Users],['messages','Ziņas',MessageCircle],['notifications','Paziņojumi',Bell],['discover','Atklāt',Compass],['premium','Premium',Sparkles]]
 const filtered=posts.filter(p=>(p.body+' '+p.display_name+' '+p.username).toLowerCase().includes(search.toLowerCase()))
 useEffect(()=>{if(active==='discover'){setDiscoverLoading(true);api('/api/discover').then(d=>setDiscoverPeople(d.people||[])).catch(e=>setError(e.message)).finally(()=>setDiscoverLoading(false))}},[active])
 useEffect(()=>{let alive=true;const load=()=>api('/api/messages').then(d=>{if(!alive)return;const next=d.conversations||[];const previous=messageSnapshotRef.current;if(previous){const oldById=new Map(previous.map(c=>[c.conversation_id,c]));const incoming=next.filter(c=>{const old=oldById.get(c.conversation_id);return c.last_at&&c.last_sender_id&&c.last_sender_id!==user.id&&Number(c.unread)>0&&(!old||old.last_at!==c.last_at)&&!(active==='messages'&&selectedConversation===c.conversation_id)}).slice(0,3).map(c=>({id:c.conversation_id+':'+c.last_at,conversationId:c.conversation_id,name:c.display_name,body:(Number(c.unread)>1?Number(c.unread)+' jaunas ziņas · ':'')+(c.last_message||(c.last_media?'📷 Attēls':'Tev ir jauna ziņa'))}));if(incoming.length)setMessageToasts(v=>[...incoming,...v].slice(0,3))}messageSnapshotRef.current=next;setConversations(next)}).catch(e=>{if(alive)setError(e.message)});load();const t=setInterval(load,7000);return()=>{alive=false;clearInterval(t)}},[user.id,active,selectedConversation])
 useEffect(()=>{if(active!=='messages'||!selectedConversation)return;let alive=true;const load=()=>api('/api/messages/'+selectedConversation).then(d=>{if(!alive)return;setConversationDetail(d.conversation);setMessages(d.messages||[]);setMessageTyping(d.typing||[]);setMessageBlocked(!!d.conversation?.blocked)}).catch(e=>{if(alive)setError(e.message)});load();const t=setInterval(load,3500);return()=>{alive=false;clearInterval(t)}},[active,selectedConversation])
 if(loading)return <div className="sj-loading">Savējie ielādējas…</div>
 return <div className="sj-app">
  <header className="sj-top"><button className="sj-menu" onClick={()=>setMobileMenu(!mobileMenu)}><Menu/></button><button className="sj-brand" onClick={()=>setActive('home')} aria-label="Savējie sākumlapa"><svg className="sj-brand-symbol" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="savGoldSocial" x1="8" y1="8" x2="56" y2="58" gradientUnits="userSpaceOnUse"><stop stopColor="#FFE6A0"/><stop offset=".48" stopColor="#F6B94F"/><stop offset="1" stopColor="#C87925"/></linearGradient></defs><g fill="url(#savGoldSocial)"><circle cx="32" cy="16.5" r="7.2"/><circle cx="13.8" cy="24" r="5.6"/><circle cx="50.2" cy="24" r="5.6"/></g><path d="M17.8 49.5c.7-10.1 5.8-16 14.2-16s13.5 5.9 14.2 16c.1 1.8-1.3 3.2-3.1 3.2H20.9c-1.8 0-3.2-1.4-3.1-3.2Z" fill="url(#savGoldSocial)"/><path d="M5.2 47.7c.5-7.3 4-11.2 9.2-11.2 2.6 0 4.8 1.1 6.4 3.1M58.8 47.7c-.5-7.3-4-11.2-9.2-11.2-2.6 0-4.8 1.1-6.4 3.1" fill="none" stroke="url(#savGoldSocial)" strokeWidth="4.4" strokeLinecap="round"/><path d="M7.5 54.5c.1-2.2.3-4.2.7-5.9M56.5 54.5c-.1-2.2-.3-4.2-.7-5.9" fill="none" stroke="#E8A842" strokeWidth="2.4" strokeLinecap="round" opacity=".8"/></svg><span>Savējie</span></button><label className="sj-search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Meklēt Savējos un ierakstus…"/></label><button className="sj-user" onClick={()=>setActive('profile')}><Avatar user={user} size={34}/><span>{user.display_name}</span></button></header>
  {messageToasts.length>0&&<div className="sj-message-toasts" aria-live="polite">{messageToasts.map(t=><div className="sj-message-toast" key={t.id}><button type="button" className="sj-message-toast-open" onClick={()=>{setActive('messages');setSelectedConversation(t.conversationId);dismissMessageToast(t.id)}}><span className="sj-message-toast-dot"/><span><b>{t.name}</b><small>{t.body}</small></span></button><button type="button" className="sj-message-toast-close" onClick={()=>dismissMessageToast(t.id)} aria-label="Aizvērt">×</button></div>)}</div>}
  <div className="sj-layout">
   <aside className={'sj-sidebar '+(mobileMenu?'open':'')}><div className="sj-mini-profile"><Avatar user={user} size={66}/><b>{user.display_name}</b><span>@{user.username}</span><small>{user.bio||'Tava kopiena sākas šeit.'}</small><div className="sj-sidebar-stats"><div><b>{stats.friends}</b><span>Draugi</span></div><div><b>{stats.posts}</b><span>Ieraksti</span></div><div><b>{stats.groups}</b><span>Grupas</span></div></div></div><nav>{nav.map(([id,label,Icon])=><button key={id} className={active===id?'active':''} onClick={()=>{setActive(id);setMobileMenu(false);if(id==='notifications')loadNotifications(true)}}><Icon size={19}/>{label}{id==='notifications'&&unreadNotifications>0&&<i className="sj-notification-count">{unreadNotifications}</i>}{id==='messages'&&conversations.reduce((sum,c)=>sum+Number(c.unread||0),0)>0&&<i className="sj-notification-count">{conversations.reduce((sum,c)=>sum+Number(c.unread||0),0)}</i>}</button>)}</nav><div className="sj-side-bottom"><span>Privāta vieta taviem cilvēkiem.</span><button onClick={logout}><LogOut size={17}/> Iziet no konta</button></div></aside>
   <main className="sj-main">
    {active==='home'&&<><section className="sj-welcome"><span>LAIPNI LŪDZAM, {user.display_name.toLocaleUpperCase('lv-LV')}</span><h1>Tavi cilvēki.<br/><em>Tavi mirkļi.</em></h1><p>Vieta, kur būt kopā ar tiem, kas ir svarīgi.</p></section>
     <section className="sj-stories"><div className="sj-stories-heading"><div><b>Mirkļi</b><small>Dalies ar īpašu mirkli</small></div><button type="button" className="sj-add-story" onClick={()=>setShowStoryComposer(true)}><Plus size={16}/> Pievienot mirkli</button></div><div className="sj-stories-row">{storyGroups.length===0?<span className="sj-stories-empty">Pagaidām nav jaunu mirkļu. Pievieno pirmo!</span>:storyGroups.map(group=><button type="button" className="sj-story-card" key={group.user_id} onClick={()=>openStoryGroup(group)}><span className="sj-story-count">{group.stories.length}</span>{group.stories[0].media_type==='video'?<video src={group.stories[0].media_url} muted playsInline preload="metadata"/>:<img src={group.stories[0].media_url} alt="Mirkļa foto"/>}<span>{group.display_name}</span></button>)}</div></section>
     <form className="sj-composer" onSubmit={publishPost}><div className="sj-compose-top"><Avatar user={user}/><div className="sj-compose-field"><textarea dir="ltr" ref={el=>composerInputRefs.current['post']=el} value={visibleDraft(draft)} onSelect={e=>saveComposerCaret('post',e.currentTarget)} onClick={e=>saveComposerCaret('post',e.currentTarget)} onPointerUp={e=>saveComposerCaret('post',e.currentTarget)} onMouseUp={e=>saveComposerCaret('post',e.currentTarget)} onFocus={e=>saveComposerCaret('post',e.currentTarget)} onKeyUp={e=>saveComposerCaret('post',e.currentTarget)} onBlur={e=>saveComposerCaret('post',e.currentTarget)} onChange={e=>{saveComposerCaret('post',e.currentTarget);setDraft(v=>updateDraftText(e.target.value,v))}} maxLength={2000} placeholder="Kas jauns tavā dzīvē? Dalies ar savējiem…"/><div className="sj-post-compose-tools"><button type="button" className="sj-emoji-toggle" aria-label="Pievienot emocijzīmi" onMouseDown={e=>{saveComposerCaret('post',composerInputRefs.current['post']);e.preventDefault()}} onClick={()=>setEmojiPicker(v=>v==="post-composer"?"":"post-composer")}><Smile size={18}/> Emoji</button>{emojiPicker==="post-composer"&&<AccountEmojiPicker plan={user?.subscription_status==='active'?user.subscription_plan:'free'} onPick={key=>insertComposerReaction('post',key,draft,setDraft)}/>}</div>{stickerTokens(draft)&&<div className="sj-inline-draft-flag-preview"><RichText text={stickerTokens(draft)}/></div>}{/[\u{1F1E6}-\u{1F1FF}]{2}/u.test(draft)&&<div className="sj-compose-flag-preview"><RichText text={draft}/></div>}<input ref={postInput} className="sj-file-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" onChange={e=>choosePostFile(e.target.files?.[0])}/><button type="button" className="sj-attach-button" onClick={()=>postInput.current?.click()}><Image size={16}/> Pievienot foto vai video</button></div></div>      {postFile&&<div className="sj-story-upload-preview">{postFile.type.startsWith("video/")?<video src={postPreview} controls playsInline/>:<img src={postPreview} alt="Izvēlētais foto"/>}<div><b>{postFile.name}</b></div><button type="button" onClick={clearPostFile}><X size={17}/></button></div>}      <div className="sj-compose-bottom"><span></span><button disabled={(!draft.trim()&&!postFile)||busy}><Send size={17}/>{busy?"Publicē…":"Publicēt ierakstu"}</button></div></form>
     <div className="sj-feed-title"><div><span>TAVA KOPIENA</span><h2>Jaunākie ieraksti</h2></div><small>{posts.length} ieraksti</small></div>
     {error&&<div className="sj-error">{error}</div>}
     {filtered.length===0?<div className="sj-empty"><div>✦</div><h3>Šeit sāksies jūsu stāsti.</h3><p>Publicē pirmo ierakstu — tavi cilvēki to redzēs šajā plūsmā.</p></div>:filtered.map(post=><article className="sj-post" key={post.id}><div className="sj-post-head"><Avatar user={{display_name:post.display_name,username:post.username,avatar_url:post.avatar_url}}/><div><b>{post.display_name} <PlanBadge user={{subscription_plan:post.subscription_plan,subscription_status:post.subscription_status}}/></b><small>@{post.username} · {dateLabel(post.created_at)}</small></div><span className="sj-private">Savējie</span></div><p><RichText text={post.body}/></p>{post.media_url&&<div className="sj-post-media">{post.media_type==="video"?<video src={post.media_url} controls playsInline preload="metadata"/>:<img src={post.media_url} alt="Ieraksta foto"/>}</div>}<div className="sj-post-actions"><button className={post.liked?'liked':''} onClick={()=>togglePostLike(post)}><Heart size={18} fill={post.liked?'currentColor':'none'}/> Patīk <span>{post.likes||0}</span></button><button onClick={()=>openPostComments[post.id]?setOpenPostComments(v=>({...v,[post.id]:false})):loadPostComments(post)}><MessageSquare size={18}/> Komentēt <span>{post.comments||0}</span></button><button onClick={()=>sharePost(post)}><Share2 size={17}/> Dalīties</button>{post.user_id===user.id&&<div className="sj-post-more"><button type="button" aria-label="Vairāk ieraksta darbību" onClick={()=>setPostMenu(v=>v===post.id?"":post.id)}><MoreHorizontal size={19}/></button>{postMenu===post.id&&<div className="sj-post-menu"><button type="button" onClick={()=>deletePost(post)}><Trash2 size={15}/> Dzēst ierakstu</button></div>}</div>}</div><div className="sj-post-reactions"><div className="sj-reaction-list">{(post.reactions||[]).map(r=><span key={r.key} className={'sj-reaction-chip '+(r.mine?'mine':'')+' '+(['sparkle','crown'].includes(r.key)?'animated':'')} title={r.key}>{r.key.startsWith('flag-')?<img className="sj-reaction-flag" src={'https://flagcdn.com/w40/'+r.key.slice(5).toLowerCase()+'.png'} alt={r.key.slice(5)}/>: (PREMIUM_REACTION_MAP[r.key]?<ReactionArtwork reactionKey={r.key}/>: '✨')} <b>{r.count}</b></span>)}</div></div>{openPostComments[post.id]&&<section className="sj-post-comments"><div className="sj-post-comment-list">{(postComments[post.id]||[]).length===0?<small>Vēl nav komentāru. Esi pirmais!</small>:(postComments[post.id]||[]).map(comment=><div className="sj-comment-thread" key={comment.id}><div className="sj-story-comment"><Avatar user={comment} size={30}/><div className="sj-comment-content"><b>{comment.display_name}</b><p><RichText text={comment.body}/></p><small>{dateLabel(comment.created_at)}</small><button type="button" className="sj-reply-button" onClick={()=>setReplyTarget(v=>({...v,[post.id]:v[post.id]===comment.id?null:comment.id}))}>Atbildēt</button></div></div>{(comment.replies||[]).map(reply=><div className="sj-comment-reply" key={reply.id}><Avatar user={reply} size={25}/><div><b>{reply.display_name}</b><p><RichText text={reply.body}/></p><small>{dateLabel(reply.created_at)}</small></div></div>)}{replyTarget[post.id]===comment.id&&<form className="sj-reply-form" onSubmit={e=>sendCommentReply(post,comment,e)}><div className="sj-composer-wrap"><RichDraftEditor className="sj-reply-editor" editorRef={el=>composerInputRefs.current['reply:'+comment.id]=el} value={replyDrafts[comment.id]||''} onChange={next=>setReplyDrafts(v=>({...v,[comment.id]:next}))} maxLength={500} placeholder={'Atbildēt '+comment.display_name+'…'} onFocus={()=>{if(!emojiInsertRefocus.current)setEmojiPicker('')}}/><button type="button" className="sj-emoji-toggle" aria-label="Pievienot emocijzīmi" onMouseDown={e=>{saveComposerCaret('reply:'+comment.id,composerInputRefs.current['reply:'+comment.id]);e.preventDefault()}} onClick={()=>setEmojiPicker(v=>v==='reply:'+comment.id?'':'reply:'+comment.id)}><Smile size={17}/></button><button type="submit" disabled={!(replyDrafts[comment.id]||'').trim()||replyBusy[comment.id]}><Send size={15}/></button>{emojiPicker==='reply:'+comment.id&&<AccountEmojiPicker plan={user?.subscription_status==='active'?user.subscription_plan:'free'} onPick={key=>insertComposerReaction('reply:'+comment.id,key,replyDrafts[comment.id]||'',next=>setReplyDrafts(v=>({...v,[comment.id]:next})))}/>}</div></form>}</div>)}</div><form className="sj-post-comment-form" onSubmit={e=>sendPostComment(post,e)}><div className="sj-composer-wrap"><RichDraftEditor className="sj-comment-editor" editorRef={el=>composerInputRefs.current['post:'+post.id]=el} value={postCommentDrafts[post.id]||''} onChange={next=>setPostCommentDrafts(v=>({...v,[post.id]:next}))} maxLength={500} placeholder="Raksti komentāru…" onFocus={()=>{if(!emojiInsertRefocus.current)setEmojiPicker('')}}/><button type="button" className="sj-emoji-toggle" aria-label="Pievienot emocijzīmi" onMouseDown={e=>{saveComposerCaret('post:'+post.id,composerInputRefs.current['post:'+post.id]);e.preventDefault()}} onClick={()=>setEmojiPicker(v=>v==='post:'+post.id?'':'post:'+post.id)}><Smile size={19}/></button><button type="submit" disabled={!(postCommentDrafts[post.id]||'').trim()||postCommentBusy[post.id]}><Send size={17}/></button>{emojiPicker==='post:'+post.id&&<AccountEmojiPicker plan={user?.subscription_status==='active'?user.subscription_plan:'free'} onPick={key=>insertComposerReaction('post:'+post.id,key,postCommentDrafts[post.id]||'',next=>setPostCommentDrafts(v=>({...v,[post.id]:next})))}/>}</div></form></section>}</article>)}
    </>}
    {active==='discover'&&<section className="sj-discover"><div className="sj-feed-title"><div><span>ATRODI SAVĒJOS</span><h2>Cilvēki ar līdzīgām interesēm</h2></div></div><p className="sj-discover-intro">Atklāt automātiski izmanto tavas profilā saglabātās intereses un parāda cilvēkus, ar kuriem tev ir kopīgas tēmas.</p>{discoverLoading?<div className="sj-empty">Meklējam cilvēkus ar līdzīgām interesēm…</div>:discoverPeople.length===0?<div className="sj-empty"><div>✦</div><h3>Vēl nav atrasti līdzīgi cilvēki.</h3><p>Pašlaik nav atrasts neviens cilvēks ar tavām profilā saglabātajām interesēm. Kad citi lietotāji būs norādījuši tādas pašas intereses, viņi parādīsies šeit.</p></div>:<div className="sj-people-grid">{discoverPeople.map(person=><article className="sj-person-card" key={person.id}><Avatar user={person} size={62}/><b>{person.display_name}</b><small>@{person.username}</small><span className="sj-match-count">{person.matchCount} kopīgas intereses</span><div>{person.sharedInterests.map(x=><i key={x}>{x}</i>)}</div><button type="button" className="sj-person-message" onClick={()=>openDirectMessage(person)}><MessageCircle size={15}/> Nosūtīt ziņu</button></article>)}</div>}</section>}
    {active==='messages'&&<section className="sj-messages-page">
     <div className="sj-feed-title"><div><span>SARAKSTE</span><h2>Privātās ziņas</h2></div></div>{error&&<div className="sj-error">{error}</div>}
     <div className="sj-messages-layout">
      <aside className="sj-message-inbox">
       <div className="sj-message-search"><Search size={16}/><input value={messageSearch} onChange={e=>loadMessagePeople(e.target.value)} placeholder="Meklēt cilvēkus…"/></div>
       {messagePeople.length>0&&<div className="sj-message-search-results">{messagePeople.map(person=><button type="button" key={person.id} onClick={()=>openDirectMessage(person)}><Avatar user={person} size={36}/><span><b>{person.display_name}</b><small>@{person.username}</small></span><MessageCircle size={16}/></button>)}</div>}
       <div className="sj-message-inbox-title">SARUNAS <span>{conversations.length}</span></div>
       <div className="sj-conversation-list">{conversations.length===0?<div className="sj-message-empty">Te vēl nav sarunu.<br/>Meklē cilvēku augstāk, lai sāktu saraksti.</div>:conversations.map(c=><button type="button" key={c.conversation_id} className={'sj-conversation-item '+(selectedConversation===c.conversation_id?'active':'')} onClick={()=>{setSelectedConversation(c.conversation_id);setConversationDetail({other:{id:c.user_id,username:c.username,display_name:c.display_name,avatar_url:c.avatar_url},blocked:!!c.blocked});setMessageBlocked(!!c.blocked)}}><Avatar user={{display_name:c.display_name,avatar_url:c.avatar_url}} size={43}/><span className="sj-conversation-copy"><b>{c.display_name}</b><small>{c.last_sender_name?c.last_sender_name+': ':''}{c.last_message||(c.last_media?'📷 Attēls':'Sāciet sarunu')}</small></span><span className="sj-conversation-meta">{c.last_at&&<small>{dateLabel(c.last_at)}</small>}{c.last_sender_id&&c.last_sender_id!==user.id&&<i className={'sj-message-status-dot '+(Number(c.unread)>0?'unread':'received')} title={Number(c.unread)>0?'Jauna ziņa':'Saņemta ziņa'}/>}{Number(c.unread)>0&&<i>{c.unread}</i>}</span></button>)}</div>
      </aside>
      <div className="sj-message-thread">
       {!selectedConversation?<div className="sj-message-welcome"><div><MessageCircle size={30}/></div><h3>Tavas privātās sarunas</h3><p>Izvēlies sarunu vai meklē cilvēku, lai nosūtītu pirmo ziņu.</p></div>:<>
        <header className="sj-thread-head"><Avatar user={conversationDetail?.other||{display_name:'Lietotājs'}} size={42}/><div><b>{conversationDetail?.other?.display_name||'Saruna'}</b><small>@{conversationDetail?.other?.username||''}</small></div><button type="button" className={messageBlocked?'blocked':''} onClick={toggleMessageBlock}>{messageBlocked?'Atbloķēt':'Bloķēt'}</button></header>
        <div className="sj-message-history">{messages.length===0?<div className="sj-message-empty-thread">Šī ir jūsu sarunas sākums. Pasaki sveiki! 👋</div>:messages.map(m=><article key={m.id} className={'sj-chat-message '+(m.sender_id===user.id?'mine':'theirs')}><div className="sj-chat-bubble">{m.body&&<p><RichText text={m.body}/></p>}{m.media_url&&<img className="sj-chat-image" src={m.media_url} alt="Pievienotais attēls"/>}<small>{dateLabel(m.created_at)}{m.sender_id===user.id&&<span>{m.is_read?' · Izlasīts':' · Nosūtīts'}</span>}</small></div>{m.sender_id===user.id&&<button type="button" className="sj-message-delete" onClick={()=>deleteDirectMessage(m.id)} title="Dzēst ziņu"><Trash2 size={13}/></button>}</article>)}</div>
        {messageTyping.length>0&&<div className="sj-typing-indicator">{messageTyping[0].display_name} raksta <span>•••</span></div>}
        {messageBlocked?<div className="sj-message-blocked">Šī sarakste ir bloķēta. Atbloķē lietotāju, lai turpinātu.</div>:<form className="sj-message-composer" onSubmit={sendDirectMessage}><input ref={messageFileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sj-file-input" onChange={e=>setMessageFile(e.target.files?.[0]||null)}/><button type="button" className="sj-message-attach" onClick={()=>messageFileInput.current?.click()} title="Pievienot attēlu"><Image size={18}/></button><span className="sj-message-emoji"><button type="button" className="sj-message-attach" onMouseDown={e=>{const field=messageInputRef.current;if(field){messageCaretRef.current={start:field.selectionStart??0,end:field.selectionEnd??field.selectionStart??0};e.preventDefault()}}} onClick={()=>setEmojiPicker(v=>v==="message-composer"?"":"message-composer")} title="Pievienot emocijzīmi"><Smile size={18}/></button>{emojiPicker==="message-composer"&&<AccountEmojiPicker plan={user?.subscription_status==="active"?user.subscription_plan:"free"} onPick={insertMessageReaction}/>}</span><RichDraftEditor className="sj-message-editor" editorRef={messageInputRef} value={messageDraft} onChange={next=>{setMessageDraft(next);sendTypingSignal()}} maxLength={2000} placeholder="Raksti privātu ziņu…" onFocus={()=>{if(!emojiInsertRefocus.current)setEmojiPicker('')}}/><button type="submit" disabled={messageBusy||(!messageDraft.trim()&&!messageFile)}><Send size={17}/></button></form>}
        {messageFile&&<div className="sj-message-file-label">📎 {messageFile.name}<button type="button" onClick={()=>{setMessageFile(null);if(messageFileInput.current)messageFileInput.current.value=''}}>Noņemt</button></div>}
       </>}
      </div>
     </div>
    </section>}
    {active==='profile'&&<section className={"sj-profile-page sj-profile-theme-"+(user.profile_theme||"default")}><div className="sj-cover"/><div className="sj-profile-body"><Avatar user={user} size={92}/><div className="sj-profile-title"><div><span>MANS PROFILS</span><h1>{user.display_name} <PlanBadge user={user}/></h1><small>@{user.username}</small></div><div className="sj-profile-actions"><button className="sj-mobile-logout" type="button" onClick={logout}><LogOut size={16}/> Iziet no konta</button><button type="button" onClick={()=>setEditing(true)}><Pencil size={16}/> Rediģēt profilu</button></div></div><p>{user.bio||'Pievieno īsu aprakstu par sevi.'}</p>{(user.interests||[]).length>0&&<div className="sj-profile-interests"><b>Manas intereses</b><div>{user.interests.map(x=><span key={x}>{x}</span>)}</div></div>}<div className="sj-profile-stats"><span><b>{stats.posts}</b> Ieraksti</span><span><b>{stats.friends}</b> Draugi</span><span><b>{stats.groups}</b> Grupas</span></div></div></section>}
    {active==='notifications'&&<section className="sj-notifications"><div className="sj-feed-title"><div><span>AKTIVITĀTE</span><h2>Paziņojumi</h2></div></div>{notifications.length===0?<div className="sj-empty"><h3>Te pagaidām ir kluss.</h3><p>Ja kāds atbildēs uz tavu komentāru, paziņojums parādīsies šeit.</p></div>:notifications.map(n=><article className={'sj-notification '+(!n.read_at?'unread':'')} key={n.id}><Avatar user={n} size={38}/><div><b>{n.actor_name}</b><p>atbildēja uz tavu komentāru: “{n.reply_body}”</p><small>{dateLabel(n.created_at)}</small></div></article>)}</section>}{active==='premium'&&<section className="sj-premium-page">
      <div className="sj-premium-hero"><div className="sj-premium-orbit sj-premium-orbit-one"/><div className="sj-premium-orbit sj-premium-orbit-two"/><div className="sj-premium-hero-content"><span className="sj-premium-kicker"><Sparkles size={14}/> SAVĒJIE ABONEMENTI</span><h1>Vairāk iespēju.<br/><em>Vairāk kopā būšanas.</em></h1><p>Izvēlies savu veidu, kā baudīt Savējos — ar papildu iespējām un īpašiem mirkļiem.</p><div className="sj-premium-trust"><span>✦ Skaidras cenas bez slēptiem solījumiem</span><span>✦ Abonementa pārvaldība būs pieejama pēc maksājumu palaišanas</span></div></div><div className="sj-premium-hero-art"><div className="sj-premium-glow"/><div className="sj-premium-emblem"><Sparkles size={42}/><span>SAVĒJIE</span><small>ĪPAŠI KOPĀ</small></div><span className="sj-premium-float sj-float-a">✦</span><span className="sj-premium-float sj-float-b">✧</span><span className="sj-premium-float sj-float-c">✦</span></div></div>
      {user?.id===SAVĒJIE_OWNER_ID&&<div className="sj-owner-test-panel"><div><span>PRIVĀTA IZSTRĀDES FUNKCIJA</span><b>Abonementu testēšana</b><small>Vari pārslēgt savu kontu starp visiem plāniem. Maksājums netiek veikts.</small></div><div className="sj-owner-test-buttons"><button type="button" disabled={testPlanBusy} className={user.subscription_status==='active'&&user.subscription_plan==='free'?'selected':''} onClick={()=>switchTestPlan('free')}>Free</button><button type="button" disabled={testPlanBusy} className={user.subscription_status==='active'&&user.subscription_plan==='premium'?'selected':''} onClick={()=>switchTestPlan('premium')}>Premium</button><button type="button" disabled={testPlanBusy} className={user.subscription_status==='active'&&user.subscription_plan==='premium_plus'?'selected':''} onClick={()=>switchTestPlan('premium_plus')}>Premium Plus</button></div><small className="sj-owner-test-current">Pašlaik: {subscription?.plan==='premium_plus'?'Premium Plus':subscription?.plan==='premium'?'Premium':'Free'}{testPlanBusy?' · Mainu plānu…':''}</small></div>}<div className="sj-premium-current"><div><span>PAŠREIZĒJAIS PLĀNS</span><b>{subscription?.plan==='premium_plus'?'Premium Plus':subscription?.plan==='premium'?'Premium':'Free'}</b><small>{subscription?.paymentReady?'Abonements aktīvs':'Maksājumu pieslēgšana vēl tiek sagatavota'}</small></div><div className="sj-storage-meter"><div className="sj-storage-meter-head"><b>Krātuves izmantojums</b><span>{subscription?.usedLabel||'…'} / {subscription?.limitLabel||'…'}</span></div><div className="sj-storage-track"><i style={{width:(subscription?.usagePercent||0)+'%'}}/></div><small>Pieejami vēl {subscription?.availableLabel||'…'}</small></div>{subscription?.canManage&&<button type="button" className="sj-manage-subscription" onClick={manageSubscription}>Pārvaldīt abonementu</button>}</div><div className="sj-premium-section-heading"><span>IZVĒLIES SAVU LĪMENI</span><h2>Katram savs <em>savējo loks.</em></h2><p>Sāc bez maksas un izvēlies vairāk, kad tas tev ir vajadzīgs.</p></div>
      <div className="sj-premium-plans">
       <article className="sj-plan-card sj-plan-free"><div className="sj-plan-top"><span className="sj-plan-icon">♡</span><span className="sj-plan-label">SĀKUMAM</span></div><h3>Free</h3><p className="sj-plan-desc">Viss nepieciešamais, lai būtu kopā ar savējiem.</p><div className="sj-plan-price"><strong>0 €</strong><span>/ vienmēr</span></div><div className="sj-plan-divider"/><ul><li><i>✓</i> Personīgais profils</li><li><i>✓</i> Ieraksti, komentāri un reakcijas</li><li><i>✓</i> Mirkļi līdz 24 stundām</li><li><i>✓</i> 512 MB foto un video krātuve</li><li><i>✓</i> Pamata funkcijas visiem lietotājiem</li></ul><div className="sj-plan-current">Tavs pamata plāns</div></article>
       <article className="sj-plan-card sj-plan-premium"><div className="sj-plan-ribbon">POPULĀRĀKĀ IZVĒLE</div><div className="sj-plan-top"><span className="sj-plan-icon"><Sparkles size={20}/></span><span className="sj-plan-label">VAIRĀK IESPĒJU</span></div><h3>Premium</h3><p className="sj-plan-desc">Vairāk vietas tavām atmiņām un savs īpašais stils.</p><div className="sj-plan-price"><strong>2,99 €</strong><span>/ mēnesī</span></div><div className="sj-plan-divider"/><ul><li><i>✓</i> Viss, kas iekļauts Free</li><li><i>✓</i> Līdz 2 GB personīgajai foto un video krātuvei</li><li><i>✓</i> Liela 111 īstu 3D reakciju uzlīmju kolekcija vairākās kategorijās</li><li><i>✓</i> Pasaules valstu karogi ar 3D efektu</li><li><i>✓</i> Papildu profila noformējuma iespējas</li><li><i>✓</i> Premium abonementa atpazīšanas zīme</li></ul><button className="sj-plan-button sj-plan-button-gold" onClick={()=>startCheckout('premium')}>Izvēlēties Premium <span>→</span></button></article>
       <article className="sj-plan-card sj-plan-plus"><div className="sj-plan-top"><span className="sj-plan-icon">✧</span><span className="sj-plan-label">PILNĀKAI PIEREDZEI</span></div><h3>Premium Plus</h3><p className="sj-plan-desc">Mūsu īpašākā pieredze tiem, kuri vēlas vēl vairāk.</p><div className="sj-plan-price"><strong>4,99 €</strong><span>/ mēnesī</span></div><div className="sj-plan-divider"/><ul><li><i>✓</i> Viss, kas iekļauts Premium</li><li><i>✓</i> Līdz 5 GB personīgajai foto un video krātuvei</li><li><i>✓</i> Viss Premium 3D reakciju klāsts</li><li><i>✓</i> 99 ekskluzīvas Premium Plus 3D uzlīmes</li><li><i>✓</i> Īpašas 3D emocijas ar izteiktām sejas detaļām</li><li><i>✓</i> Papildu personalizācijas iespējas</li><li><i>✓</i> Ekskluzīva Premium Plus atpazīšanas zīme</li></ul><button className="sj-plan-button sj-plan-button-violet" onClick={()=>startCheckout('premium_plus')}>Izvēlēties Premium Plus <span>→</span></button></article>
      </div>
      <div className="sj-premium-demo"><div className="sj-premium-section-heading"><span>REDZI, KĀ TAS IZSKATĀS</span><h2>Īpašās <em>reakcijas.</em></h2><p>Premium reakcijas un Plus animācijas — neliels ieskats funkcijās.</p></div><div className="sj-premium-demo-cards"><div className="sj-premium-demo-card"><span className="sj-demo-label">PREMIUM</span><div className="sj-demo-reactions sj-demo-reactions-expanded"><ReactionArtwork reactionKey="grin"/><ReactionArtwork reactionKey="love_eyes"/><ReactionArtwork reactionKey="golden_laugh"/><ReactionArtwork reactionKey="cool"/><ReactionArtwork reactionKey="party_face"/><ReactionArtwork reactionKey="kiss"/></div><b>Izcel savas emocijas</b><small>Īpašas reakcijas ierakstiem.</small></div><div className="sj-premium-demo-card plus"><span className="sj-demo-label">PREMIUM PLUS</span><div className="sj-demo-reactions"><ReactionArtwork reactionKey="plus_angel"/><ReactionArtwork reactionKey="plus_devil"/><ReactionArtwork reactionKey="plus_mind_blown"/></div><b>Animētas Plus reakcijas</b><small>Ekskluzīvi kustīgi efekti.</small></div><div className="sj-premium-demo-card"><span className="sj-demo-label">PROFILA NOFORMĒJUMS</span><div className="sj-demo-profile"><Avatar user={{display_name:user.display_name,username:user.username,subscription_plan:'premium',subscription_status:'active'}} size={58}/><div><b>{user.display_name}</b><PlanBadge user={{subscription_plan:'premium',subscription_status:'active'}}/><small>@{user.username}</small></div></div><small>Premium zīme un īpašs profila akcents.</small></div></div></div><div className="sj-premium-compare"><div className="sj-premium-section-heading"><span>VIENKĀRŠI UN PĀRREDZAMI</span><h2>Salīdzini <em>iespējas.</em></h2><p>Abonementu līmeņu atšķirības vienuviet.</p></div><div className="sj-compare-table"><div className="sj-compare-row sj-compare-head"><b>Iespējas</b><b>Free</b><b>Premium</b><b>Premium Plus</b></div><div className="sj-compare-row"><span>Profils un ieraksti</span><b>✓</b><b>✓</b><b>✓</b></div><div className="sj-compare-row"><span>Personīgā krātuve</span><b>512 MB</b><b>2 GB</b><b>5 GB</b></div><div className="sj-compare-row"><span>Īpašas reakcijas</span><b>Standarta</b><b>Premium</b><b>Ekskluzīvas 3D</b></div><div className="sj-compare-row"><span>Profila noformējums</span><b>Standarta</b><b>Papildu</b><b>Paplašināts</b></div><div className="sj-compare-row"><span>Abonementa zīme</span><b>—</b><b>Premium</b><b>Premium Plus</b></div></div><p className="sj-premium-note">Personīgie limiti: Free 512 MB, Premium 2 GB, Premium Plus 5 GB. Kopējā platformas krātuve joprojām ir atkarīga no Cloudflare konta limita. Video ilgums visiem plāniem paliek līdz 60 sekundēm.</p></div>
      <div className="sj-premium-faq"><div><span>JĀZINA PIRMS IZVĒLES</span><h2>Godīgi un <em>bez pārsteigumiem.</em></h2></div><details><summary>Vai abonements jau ir pieejams?</summary><p>Šobrīd šī ir abonementu sadaļa un cenu prezentācija. Maksājumu apstrāde vēl nav pieslēgta, tāpēc abonementu iegāde vēl nav aktivizēta.</p></details><details><summary>Vai video būs garāki Premium lietotājiem?</summary><p>Nē. Visiem lietotājiem video maksimālais ilgums būs līdz 60 sekundēm neatkarīgi no abonementa līmeņa.</p></details><details><summary>Vai varēšu mainīt vai atcelt abonementu?</summary><p>Šīs iespējas būs pieejamas, kad pieslēgsim maksājumu sistēmu un izveidosim abonementu pārvaldību.</p></details></div>
      <div className="sj-premium-bottom"><span>✦</span><b>Savējie — jo svarīgākais ir būt kopā.</b><small>Izvēlies tikai tās iespējas, kas tev patiešām vajadzīgas.</small></div>
     </section>}{active!=='home'&&active!=='profile'&&active!=='discover'&&active!=='notifications'&&active!=='premium'&&<section className="sj-placeholder"><span>SAVĒJIE</span><h1>{nav.find(n=>n[0]===active)?.[1]||'Sākums'}</h1><p>Šo sadaļu pieslēgsim nākamajā izstrādes posmā. Tavs konts un profils jau darbojas.</p></section>}
   </main>
   <aside className="sj-right"><div className="sj-right-card"><span>SAVĒJIE</span><h3>Šī ir tava vieta.</h3><p>Uzaicini draugus un ģimeni, lai veidotu savu privāto kopienu.</p></div><div className="sj-right-card"><span>PRIVĀTUMS</span><h3>Tikai tavs loks.</h3><p>Šobrīd redzami visi publicētie ieraksti. Draugu lokam paredzēto redzamību pievienosim, kad būs draugu sistēma.</p></div></aside>
  </div>
  {currentStory&&<div className="sj-story-viewer" onClick={closeStoryViewer}><div className="sj-story-stage" onClick={e=>e.stopPropagation()}><div className="sj-story-progress">{storyViewer.stories.map((item,i)=><span key={item.id} className={i<storyIndex?'done':i===storyIndex?'current':''}><i/></span>)}</div><header className="sj-story-viewer-head"><Avatar user={storyViewer} size={38}/><div><b>{storyViewer.display_name}</b><small><Clock size={12}/> {dateLabel(currentStory.created_at)} · {storyIndex+1}/{storyViewer.stories.length}</small></div><button type="button" onClick={closeStoryViewer} aria-label="Aizvērt"><X/></button></header><div className="sj-story-media">{currentStory.media_type==='video'?<video key={currentStory.id} src={currentStory.media_url} controls autoPlay playsInline/>:<img key={currentStory.id} src={currentStory.media_url} alt={currentStory.title||'Mirkļa foto'}/>}</div>{currentStory.title&&<h2 className="sj-story-title">{currentStory.title}</h2>}{currentStory.description&&<p className="sj-story-description">{currentStory.description}</p>}<button type="button" className="sj-story-arrow left" onClick={()=>moveStory(-1)} disabled={storyIndex===0}><ChevronLeft/></button><button type="button" className="sj-story-arrow right" onClick={()=>moveStory(1)} disabled={storyIndex===storyViewer.stories.length-1}><ChevronRight/></button><div className="sj-story-controls"><button type="button" className={storyInteraction.liked?'liked':''} onClick={toggleStoryLike}><Heart size={21} fill={storyInteraction.liked?'currentColor':'none'}/><span>{storyInteraction.likes}</span></button><button type="button" onClick={loadStoryComments}><MessageSquare size={20}/><span>{currentStory.comments||0}</span></button><button type="button" onClick={shareStory}><Share2 size={20}/><span>Dalīties</span></button></div>{showStoryComments&&<div className="sj-story-comments" onClick={e=>e.stopPropagation()}><div className="sj-story-comments-head"><b>Komentāri</b><button type="button" onClick={()=>setShowStoryComments(false)}><X size={17}/></button></div><div className="sj-story-comment-list">{storyComments.length===0?<small>Vēl nav komentāru. Esi pirmais!</small>:storyComments.map(comment=><div className="sj-story-comment" key={comment.id}><Avatar user={comment} size={30}/><div><b>{comment.display_name}</b><p>{comment.body}</p></div></div>)}</div><form onSubmit={sendStoryComment}><input value={storyCommentDraft} onChange={e=>setStoryCommentDraft(e.target.value)} maxLength={500} placeholder="Raksti komentāru…"/><button disabled={!storyCommentDraft.trim()||storyCommentBusy}><Send size={17}/></button></form></div>}</div></div>}
  {showStoryComposer&&<div className="sj-overlay" onClick={()=>setShowStoryComposer(false)}><form className="sj-edit sj-story-editor" onClick={e=>e.stopPropagation()} onSubmit={publishStory}><div className="sj-edit-head"><div><span>DALIES AR SAVĒJIEM</span><h2>Pievienot mirkli</h2></div><button type="button" onClick={()=>setShowStoryComposer(false)}><X/></button></div><input ref={storyInput} className="sj-file-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" onChange={e=>chooseStoryFile(e.target.files?.[0])}/><button type="button" className="sj-attach-button" onClick={()=>storyInput.current?.click()}><Image size={16}/> Izvēlēties foto vai video</button>{storyFile&&<div className="sj-story-upload-preview">{storyFile.type.startsWith("video/")?<video src={storyPreview} controls playsInline/>:<img src={storyPreview} alt="Mirkļa foto"/>}<div><b>{storyFile.name}</b></div><button type="button" onClick={clearStoryFile}><X size={17}/></button></div>}<label>Virsraksts<input value={storyTitle} onChange={e=>setStoryTitle(e.target.value)} maxLength={60} placeholder="Mirkļa virsraksts…"/></label><label>Neliels apraksts<textarea value={storyDescription} onChange={e=>setStoryDescription(e.target.value)} maxLength={180} placeholder="Pastāsti nedaudz vairāk…"/></label>{error&&<div className="sj-error">{error}</div>}<div className="sj-edit-actions"><button type="button" className="sj-cancel" onClick={()=>{setShowStoryComposer(false);clearStoryFile()}}>Atcelt</button><button className="sj-save" disabled={!storyFile||busy}>{busy?"Publicē…":"Publicēt mirkli"}</button></div></form></div>}
  {editing&&<div className="sj-overlay" onClick={()=>setEditing(false)}><form className="sj-edit" onClick={e=>e.stopPropagation()} onSubmit={saveProfile}><div className="sj-edit-head"><div><span>PERSONĪGĀ INFORMĀCIJA</span><h2>Rediģēt profilu</h2></div><button type="button" onClick={()=>setEditing(false)}><X/></button></div><label>Vārds un uzvārds<input value={profile.displayName} onChange={e=>setProfile(v=>({...v,displayName:e.target.value}))} minLength={2} maxLength={48} required/></label><div className="sj-avatar-editor"><div className="sj-avatar-preview"><Avatar user={{display_name:profile.displayName,username:user.username,avatar_url:profile.avatarUrl}} size={76}/><div><b>Profila attēls</b><small>Izvēlies attēlu no datora vai telefona (JPG, PNG, WEBP vai GIF, līdz 5 MB).</small></div></div><input ref={avatarInput} className="sj-file-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e=>uploadAvatar(e.target.files?.[0])}/><div className="sj-avatar-buttons"><button type="button" className="sj-cancel" onClick={()=>avatarInput.current?.click()} disabled={avatarBusy}><Camera size={15}/>{avatarBusy?'Augšupielādē…':'Pievienot attēlu'}</button>{profile.avatarUrl&&<button type="button" className="sj-cancel" onClick={()=>setProfile(v=>({...v,avatarUrl:''}))}>Noņemt attēlu</button>}</div></div><div className="sj-interest-editor"><div><b>Manas intereses</b><small>Izvēlies līdz 60 tēmām, kas tevi interesē. Šīs izvēles palīdzēs sadaļā “Atklāt” atrast cilvēkus ar līdzīgām interesēm.</small></div><div className="sj-interest-options">{INTEREST_OPTIONS.map(item=><button type="button" key={item} className={profile.interests.includes(item)?'selected':''} onClick={()=>toggleInterest(item)}>{item}</button>)}</div></div><label className="sj-theme-select-label">Profila noformējums<select value={profile.profileTheme||'default'} onChange={e=>setProfile(v=>({...v,profileTheme:e.target.value}))}><option value="default">Klasiskais</option><option value="gold" disabled={user.subscription_status!=='active'}>Zelta akcents · Premium</option><option value="midnight" disabled={user.subscription_status!=='active'}>Midnight · Premium</option><option value="aurora" disabled={user.subscription_plan!=='premium_plus'||user.subscription_status!=='active'}>Aurora · Premium Plus</option></select>{user.subscription_status!=='active'&&<small>Premium atbloķē papildu profila tēmas.</small>}</label><label>Par mani<textarea value={profile.bio} onChange={e=>setProfile(v=>({...v,bio:e.target.value}))} maxLength={500} placeholder="Pastāsti nedaudz par sevi… (līdz 500 rakstzīmēm)"/></label>{error&&<div className="sj-error">{error}</div>}<div className="sj-edit-actions"><button type="button" className="sj-cancel" onClick={()=>setEditing(false)}>Atcelt</button><button className="sj-save" disabled={busy}>{busy?'Saglabā…':'Saglabāt izmaiņas'}</button></div></form></div>}
  {notice&&<div className="sj-toast">{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
  <nav className="sj-mobile-nav">{nav.map(([id,label,Icon])=><button key={id} className={active===id?'active':''} onClick={()=>{setActive(id);if(id==='notifications')loadNotifications(true)}}><Icon size={19}/><small>{label}</small>{id==='messages'&&conversations.reduce((sum,c)=>sum+Number(c.unread||0),0)>0&&<i className="sj-notification-count">{conversations.reduce((sum,c)=>sum+Number(c.unread||0),0)}</i>}</button>)}</nav>
 </div>
}
