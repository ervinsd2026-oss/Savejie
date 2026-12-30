import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bot, CircleHelp, RefreshCw, ShieldCheck, Smartphone, Users } from 'lucide-react';
import './card-games.css';
import CardGameSolo from './CardGameSolo.jsx';
import CardGamesOnline from './CardGamesOnline.jsx';

const GAMES = [
  { id:'duraks', name:'Duraks', icon:'🂡', type:'Klasiskā', players:'2–4 spēlētāji', desc:'Atvaira pretinieka kārtis un centies pirmais atbrīvoties no savām.' },
  { id:'zole', name:'Zole', icon:'♠️', type:'Latviešu klasika', players:'3 spēlētāji', desc:'Latvijā iecienītā trumpju un stiķu kāršu spēle.' },
  { id:'solitaire', name:'Solitaire', icon:'🃏', type:'Vienam spēlētājam', players:'1 spēlētājs', desc:'Kārto kārtis secībā un atbrīvo galdu.' },
  { id:'hearts', name:'Hearts', icon:'♥️', type:'Klasiskā', players:'4 spēlētāji', desc:'Izvairies no soda punktiem un plāno katru stiķi.' },
  { id:'gin-rummy', name:'Gin Rummy', icon:'♦️', type:'Kombinācijas', players:'2 spēlētāji', desc:'Veido kāršu komplektus un secīgas kombinācijas.' },
  { id:'spades', name:'Spades', icon:'♠️', type:'Komandu spēle', players:'4 spēlētāji', desc:'Paredzi stiķus un sadarbojies ar partneri.' },
  { id:'poker', name:'Poker', icon:'♣️', type:'Kombinācijas', players:'2–6 spēlētāji', desc:'Pokera kombinācijas tikai izklaidei — bez naudas likmēm.' },
  { id:'war', name:'Karš', icon:'⚔️', type:'Ātrā spēle', players:'2 spēlētāji', desc:'Atklāj kārtis un uzvari ar augstāku vērtību.' },
  { id:'crazy-eights', name:'Crazy Eights', icon:'8️⃣', type:'Klasiskā', players:'2–4 spēlētāji', desc:'Sakrīti pēc masta vai vērtības un izmanto astotniekus.' },
  { id:'savejie-challenge', name:'Savējie kāršu izaicinājums', icon:'✨', type:'Savējie oriģināls', players:'2–4 spēlētāji', desc:'Krāsains, ātrs kāršu izaicinājums ar īpašiem gājieniem.' }
];
const SUITS=['♠','♥','♦','♣'];
const COLORS={ '♠':'black','♣':'black','♥':'red','♦':'red' };
const RANKS=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const makeDeck=()=>SUITS.flatMap(s=>RANKS.map((r)=>({s,r,id:r+s}))).sort(()=>Math.random()-.5);
const points=c=>RANKS.indexOf(c.r)+1;
function Card({card,back=false,onClick,disabled=false}) {
  if(back)return <div className="sjcg-card back"><span>✦</span></div>;
  return <button type="button" disabled={disabled} onClick={onClick} className={'sjcg-card '+(COLORS[card.s]==='red'?'red':'')}><b>{card.r}</b><span>{card.s}</span><i>{card.s}</i></button>;
}
function ChallengeGame(){
 const [state,setState]=useState(null),[notice,setNotice]=useState('Sāc jaunu spēli!'),[busy,setBusy]=useState(false);
 const start=()=>{const deck=makeDeck();const you=deck.splice(0,7),bot=deck.splice(0,7);const first=deck.pop();setState({you,bot,deck,discard:[first],turn:'you',active: first.s,finished:false,score:0});setNotice('Tavs gājiens — izvēlies kārti ar atbilstošu mastu vai vērtību.');};
 const top=state?.discard.at(-1);
 const canPlay=c=>!!state&&(c.s===state.active||c.r===top?.r||c.r==='8');
 const draw=()=>{if(!state||state.turn!=='you'||!state.deck.length)return;setState(s=>({...s,you:[...s.you,s.deck[0]],deck:s.deck.slice(1)}));setNotice('Paņēmi kārti. Ja nav derīga gājiena, spied “Pabeigt gājienu”.');};
 const finish=()=>{if(!state)return;setState(s=>({...s,turn:'bot'}));setBusy(true);setTimeout(()=>{setState(s=>{if(!s||s.finished)return s;let hand=[...s.bot],deck=[...s.deck],discard=[...s.discard],active=s.active;let idx=hand.findIndex(c=>c.s===active||c.r===discard.at(-1).r||c.r==='8');if(idx<0&&deck.length){hand.push(deck.shift());idx=hand.findIndex(c=>c.s===active||c.r===discard.at(-1).r||c.r==='8');}if(idx>=0){const c=hand.splice(idx,1)[0];discard.push(c);active=c.r==='8'?SUITS[Math.floor(Math.random()*4)]:c.s;}const won=hand.length===0;return {...s,bot:hand,deck,discard,active,turn:'you',finished:won};});setNotice('Datora gājiens pabeigts. Tagad tava kārta.');setBusy(false);},650);};
 const play=card=>{if(!state||state.turn!=='you'||!canPlay(card))return;const you=state.you.filter(c=>c.id!==card.id),discard=[...state.discard,card],active=card.r==='8'?SUITS[Math.floor(Math.random()*4)]:card.s;const won=you.length===0;setState({...state,you,discard,active,finished:won});if(won)setNotice('Apsveicam! Tu uzvarēji!');else {setNotice('Kārts izspēlēta. Pabeidz gājienu, lai spēlē dators.');} };
 return <div className="sjcg-table">
  <div className="sjcg-table-head"><span><Bot size={15}/> Dators <b>{state?.bot.length??7} kārtis</b></span><span className="sjcg-turn">{state?.turn==='bot'?'Datora gājiens': 'Tavs gājiens'}</span></div>
  <div className="sjcg-opponent">{Array.from({length:Math.min(state?.bot.length??7,7)}).map((_,i)=><Card key={i} back/>)}</div>
  <div className="sjcg-middle"><div className="sjcg-pile"><small>IZMETAMĀS KĀRTIS</small>{top?<Card card={top}/>:<span>—</span>}</div><div className="sjcg-pile"><small>ATLIKUŠĀS</small><button className="sjcg-deck" onClick={draw} disabled={!state||state.turn!=='you'||!state.deck.length}>✦<small>{state?.deck.length??52}</small></button></div><div className="sjcg-active">Aktīvais masts <b>{state?.active||'—'}</b></div></div>
  <p className="sjcg-notice" aria-live="polite">{state?.finished?'🏆 '+notice:notice}</p>
  <div className="sjcg-player-label"><b>Tavas kārtis</b><span>{state?.you.length??7} kārtis</span></div>
  <div className="sjcg-hand">{(state?.you||[]).map(c=><Card key={c.id} card={c} disabled={!canPlay(c)||state?.turn!=='you'||state?.finished} onClick={()=>play(c)}/>)}</div>
  <div className="sjcg-actions"><button onClick={start}><RefreshCw size={15}/> {state?'Jauna spēle':'Sākt spēli'}</button><button className="secondary" disabled={!state||state.turn!=='you'||state.finished||busy} onClick={finish}>Pabeigt gājienu</button></div>
  <small className="sjcg-rules">Noteikumi: liec kārti ar tādu pašu mastu vai vērtību. Astotnieks maina aktīvo mastu. Uzvar tas, kurš pirmais izspēlē visas kārtis. Šī ir Savējie oriģinālā izaicinājuma vienkāršā lokālā versija.</small>
 </div>;
}
function OnlineRooms({gameId}) {
 const [room,setRoom]=useState(null),[code,setCode]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const call=async(payload,method='POST')=>{const response=await fetch('/api/card-games/rooms'+(method==='GET'&&payload?.code?'?code='+encodeURIComponent(payload.code):''),{method,credentials:'same-origin',headers:method==='POST'?{'content-type':'application/json'}:undefined,body:method==='POST'?JSON.stringify(payload):undefined,cache:'no-store'});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Neizdevās izpildīt pieprasījumu.');return data;};
 const refresh=async()=>{if(!room)return;try{const data=await call({code:room.code},'GET');setRoom(data.room);setError('');}catch(e){setRoom(null);setError(e.message);}};
 useEffect(()=>{const timer=window.setInterval(refresh,3500);return()=>window.clearInterval(timer);},[room?.id,room?.code]);
 const act=async(payload)=>{setBusy(true);setError('');try{const data=await call(payload);if(data.room)setRoom(data.room);else if(payload.action==='leave'||payload.action==='close')setRoom(null);}catch(e){setError(e.message);}finally{setBusy(false);}};
 return <div className='sjcg-online'><div className='sjcg-online-head'><div><b><Users size={15}/> Spēlē ar citiem Savējie</b><small>Izveido istabu vai pievienojies drauga istabai ar kodu.</small></div><span className='sjcg-live-dot'>Tiešsaistes istabas</span></div>{error&&<p className='sjcg-online-error' role='alert'>{error}</p>}{room?<div className='sjcg-room'><div><small>ISTABAS KODS</small><strong>{room.code}</strong><button type='button' onClick={()=>navigator.clipboard?.writeText(room.code)}>Kopēt kodu</button></div><p>Dalībnieki: {room.players?.length||0}/{room.max_players}</p><ul>{(room.players||[]).map(p=><li key={p.id}>{p.display_name||p.username}{p.id===room.host_id?' · Istabas vadītājs':''}</li>)}</ul><small>Istaba darbojas, bet šīs spēles tiešsaistes gājienu mehānika vēl nav pabeigta.</small><button type='button' className='sjcg-room-leave' disabled={busy} onClick={()=>act({action:'leave',roomId:room.id})}>Pamest istabu</button></div>:<div className='sjcg-room-actions'><button type='button' disabled={busy} onClick={()=>act({action:'create',gameId,maxPlayers:4})}>Izveidot istabu</button><div><input aria-label='Istabas kods' value={code} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g,'').slice(0,6))} placeholder='6 simbolu kods' maxLength={6}/><button type='button' disabled={busy||code.length!==6} onClick={()=>act({action:'join',code})}>Pievienoties</button></div></div>}</div>;
}
export default function CardGames(){
 const [selected,setSelected]=useState(null);
 return <section className="sjcg-section">
  <div className="sjcg-intro"><div><span className="sjcg-eyebrow">SAVĒJIE SPĒĻU KLUBS</span><h2>Kāršu <em>spēles</em></h2><p>Atpūties, izaicini sevi un pavadi laiku ar citiem Savējie kopienas dalībniekiem.</p></div><div className="sjcg-compat"><span><Smartphone size={15}/> Telefons</span><span>·</span><span>▣ Dators</span></div></div>
  {!selected?<><div className="sjcg-age"><ShieldCheck size={17}/><span><b>15+</b> Kāršu spēļu sadaļa paredzēta lietotājiem no 15 gadu vecuma. Spēles notiek bez reālas naudas likmēm.</span></div><div className="sjcg-grid">{GAMES.map(g=><article className="sjcg-game" key={g.id}><div className={"sjcg-game-art "+g.id}><div className="sjcg-art-cards" aria-hidden="true"><span className="sjcg-art-card left">Q<span>♥</span></span><span className="sjcg-art-card center">A<span>♠</span></span><span className="sjcg-art-card right">K<span>♦</span></span></div><small>{g.type}</small></div><div className="sjcg-game-copy"><h3>{g.name}</h3><p>{g.desc}</p><div className="sjcg-meta"><Users size={13}/>{g.players}</div><button onClick={()=>setSelected(g.id)}>{['savejie-challenge','crazy-eights','war','solitaire','gin-rummy','poker','duraks','hearts','spades','zole'].includes(g.id)?'Spēlēt tagad':'Izstrādē'} <span>→</span></button></div></article>)}</div></>:<div className="sjcg-play"><button className="sjcg-back" onClick={()=>setSelected(null)}><ArrowLeft size={15}/> Atpakaļ pie spēlēm</button><div className="sjcg-play-title"><span>{GAMES.find(g=>g.id===selected)?.icon}</span><div><h3>{GAMES.find(g=>g.id===selected)?.name}</h3><p>{GAMES.find(g=>g.id===selected)?.desc}</p></div></div>{selected==='savejie-challenge'||selected==='crazy-eights'?<ChallengeGame/>:selected==='war'||selected==='solitaire'||selected==='gin-rummy'||selected==='poker'||selected==='duraks'||selected==='hearts'||selected==='spades'||selected==='zole'?<CardGameSolo gameId={selected}/>:<div className="sjcg-coming"><CircleHelp size={28}/><b>Šīs spēles viena spēlētāja režīms vēl tiek izstrādāts.</b><p>Šeit vēl nav aktivizēta pilna spēles mehānika.</p></div>}<CardGamesOnline gameId={selected}/></div>}
 </section>;
}
