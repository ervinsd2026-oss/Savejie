import React,{useEffect,useState} from 'react';
import {Users,Copy,Play,LogOut} from 'lucide-react';

const SUITS=['♠','♥','♦','♣'];
function FaceCard({card,back=false,disabled=false,onClick}) {
 if(back)return <div className="sjcg-card back"><span>✦</span></div>;
 return <button type="button" className={'sjcg-card '+(['♥','♦'].includes(card.s)?'red':'')} disabled={disabled} onClick={onClick}><b>{card.r}</b><span>{card.s}</span><i>{card.s}</i></button>;
}
export default function CardGamesOnline({gameId}) {
 const [room,setRoom]=useState(null),[code,setCode]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[suit,setSuit]=useState('♠'),[copied,setCopied]=useState(false);
 const supported=['war','crazy-eights','savejie-challenge'].includes(gameId);
 const call=async(payload,method='POST')=>{
  const url='/api/card-games/rooms'+(method==='GET'&&payload?.code?'?code='+encodeURIComponent(payload.code):'');
  const response=await fetch(url,{method,credentials:'same-origin',headers:method==='POST'?{'content-type':'application/json'}:undefined,body:method==='POST'?JSON.stringify(payload):undefined,cache:'no-store'});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||'Neizdevās izpildīt pieprasījumu.');
  return data;
 };
 const refresh=async()=>{if(!room)return;try{const data=await call({code:room.code},'GET');setRoom(data.room);setError('');}catch(e){setError(e.message);}};
 useEffect(()=>{if(!room)return;const timer=window.setInterval(refresh,1600);return()=>window.clearInterval(timer);},[room?.id,room?.code]);
 const act=async(payload)=>{setBusy(true);setError('');try{const data=await call({...payload,roomId:room?.id});if(data.room)setRoom(data.room);else if(payload.action==='leave'||payload.action==='close')setRoom(null);}catch(e){setError(e.message);}finally{setBusy(false);}};
 const create=()=>act({action:'create',gameId,maxPlayers:gameId==='war'?2:4});
 const join=()=>act({action:'join',code});
 const myTurn=room?.game?.currentPlayerId===room?.viewerId;
 const isHost=room?.host_id===room?.viewerId;
 const copyCode=async()=>{try{await navigator.clipboard.writeText(room.code);setCopied(true);setTimeout(()=>setCopied(false),1500);}catch{setError('Neizdevās nokopēt kodu.');}};
 if(!supported)return <div className="sjcg-online"><div className="sjcg-online-head"><b><Users size={15}/> Spēlē ar draugiem</b></div><p className="sjcg-online-error">Šīs spēles tiešsaistes režīms vēl tiek izstrādāts. Pašlaik tiešsaistē darbojas Karš un Crazy Eights / Savējo izaicinājums.</p></div>;
 return <div className="sjcg-online">
  <div className="sjcg-online-head"><div><b><Users size={15}/> Spēlē ar draugiem</b><small>Izveido istabu vai pievienojies drauga istabai ar kodu.</small></div><span className="sjcg-live-dot">Tiešsaistē</span></div>
  {error&&<p className="sjcg-online-error" role="alert">{error}</p>}
  {!room?<div className="sjcg-room-actions"><button type="button" disabled={busy} onClick={create}>Izveidot istabu</button><div><input aria-label="Istabas kods" value={code} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g,'').slice(0,6))} placeholder="6 simbolu kods" maxLength={6}/><button type="button" disabled={busy||code.length!==6} onClick={join}>Pievienoties</button></div></div>:<div className="sjcg-room">
   <div className="sjcg-room-code"><small>ISTABAS KODS</small><strong>{room.code}</strong><button type="button" onClick={copyCode}><Copy size={14}/>{copied?'Nokopēts':'Kopēt kodu'}</button></div>
   <p>Dalībnieki: {room.players?.length||0}/{room.max_players}</p>
   <ul>{(room.players||[]).map(p=><li key={p.id}>{p.display_name||p.username}{p.id===room.host_id?' · Vadītājs':''}{room.game?.winnerId===p.id?' · Uzvarētājs':''}</li>)}</ul>
   {room.status==='waiting'&&<><small>{gameId==='war'?'Karam nepieciešami tieši 2 spēlētāji.':'Crazy Eights spēlē 2–4 spēlētāji.'} Kad draugs pievienojies, istabas vadītājs var sākt spēli.</small>{isHost&&<button type="button" disabled={busy||room.players.length<2||(gameId==='war'&&room.players.length!==2)} onClick={()=>act({action:'start'})}><Play size={15}/> Sākt spēli</button>}<button type="button" className="sjcg-room-leave" disabled={busy} onClick={()=>act({action:'leave'})}><LogOut size={14}/> Pamest istabu</button></>}
   {room.game?.type==='war'&&<div className="sjcg-online-board"><h4>Kara galds · {room.game.round}. raunds</h4><div className="sjcg-online-war">{room.game.players.map(p=><div key={p.id}><small>{room.players.find(x=>x.id===p.id)?.display_name||room.players.find(x=>x.id===p.id)?.username}</small><b>{p.cards} kārtis</b>{p.revealed?<FaceCard card={p.revealed}/>:<FaceCard back/>}</div>)}</div><p>{room.game.winnerId?'Spēle pabeigta!':room.game.hasRevealed?'Kārts atklāta — gaidi drauga gājienu.':'Atklāj savu kārti.'}</p>{!room.game.winnerId&&<button type="button" disabled={busy||room.game.hasRevealed} onClick={()=>act({action:'reveal'})}>Atklāt kārti</button>}</div>}
   {room.game?.type==='crazy-eights'&&<div className="sjcg-online-board"><h4>Crazy Eights / Savējo izaicinājums</h4><div className="sjcg-online-war"><div><small>IZMETAMĀ KĀRTS</small>{room.game.top&&<FaceCard card={room.game.top}/>}<b>Aktīvais masts: {room.game.activeSuit}</b><small>Kavā: {room.game.deckCount}</small></div>{room.game.players.map(p=><div key={p.id}><small>{room.players.find(x=>x.id===p.id)?.display_name||room.players.find(x=>x.id===p.id)?.username}</small><b>{p.cards} kārtis</b>{p.id===room.game.currentPlayerId&&<span className="sjcg-turn">Gājiens</span>}</div>)}</div>
    <p>{room.game.winnerId?'🏆 Uzvarētājs: '+(room.players.find(p=>p.id===room.game.winnerId)?.display_name||'spēlētājs'):myTurn?'Tava kārta.':'Gaidi savu kārtu.'}</p>
    <div className="sjcg-hand">{room.game.myHand.map(card=><FaceCard key={card.id} card={card} disabled={busy||!myTurn||!(card.s===room.game.activeSuit||card.r===room.game.top?.r||card.r==='8')||(room.game.drawnCardId&&card.id!==room.game.drawnCardId)} onClick={()=>act({action:'play',cardId:card.id,suit})}/>)}</div>
    {room.game.myHand.some(c=>c.r==='8')&&<label className="sjcg-suit-choice">Astotnieka masts <select value={suit} onChange={e=>setSuit(e.target.value)}>{SUITS.map(x=><option key={x} value={x}>{x}</option>)}</select></label>}
    <div className="sjcg-actions"><button type="button" disabled={busy||!myTurn||!!room.game.drawnCardId||!!room.game.winnerId} onClick={()=>act({action:'draw'})}>Paņemt kārti</button><button type="button" className="secondary" disabled={busy||!myTurn||!room.game.drawnCardId||!!room.game.winnerId} onClick={()=>act({action:'pass'})}>Pabeigt gājienu</button></div>
   </div>}
   {room.status==='finished'&&<button type="button" className="sjcg-room-leave" disabled={busy} onClick={()=>act({action:'leave'})}>Aizvērt istabu</button>}
  </div>}
 </div>;
}
