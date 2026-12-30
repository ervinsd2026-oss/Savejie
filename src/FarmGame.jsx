import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Sprout, Coins, Star, ShoppingBasket, Shovel, RefreshCw, Store, Warehouse, Tractor, Fence, Trees, Home, ZoomIn, ZoomOut } from 'lucide-react';
import './farm-game.css';

const CROPS = {
  wheat: { name: 'Kvieši', emoji: '🌾', growSeconds: 120, sell: 8, seed: 4 },
  carrot: { name: 'Burkāni', emoji: '🥕', growSeconds: 240, sell: 14, seed: 7 },
  corn: { name: 'Kukurūza', emoji: '🌽', growSeconds: 420, sell: 24, seed: 12 }
};
const SEED_KEYS = { wheat: 'wheat_seed', carrot: 'carrot_seed', corn: 'corn_seed' };
const ANIMALS = {
  chicken: { name: 'Vista', emoji: '🐔', price: 65, product: 'egg', productName: 'Olas', feed: 'wheat', growSeconds: 180, sell: 9 },
  cow: { name: 'Govs', emoji: '🐄', price: 220, product: 'milk', productName: 'Piens', feed: 'corn', growSeconds: 360, sell: 18 },
  sheep: { name: 'Aita', emoji: '🐑', price: 180, product: 'wool', productName: 'Vilna', feed: 'wheat', growSeconds: 540, sell: 16 }
};
const fmt = seconds => seconds <= 0 ? 'Gatavs!' : seconds >= 60 ? Math.ceil(seconds / 60) + ' min' : seconds + ' s';
const PLOT_POSITIONS = Array.from({length:49},(_,i)=>{const row=Math.floor(i/7),col=i%7;return [480+col*88-row*44,70+col*44+row*44];});

function Tree({x,y,scale=1}) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`} filter="url(#shadow)">
    <ellipse cx="0" cy="27" rx="31" ry="10" fill="#31552d" opacity=".35"/>
    <path d="M-5 25 L-2 -10 L7 -10 L10 25Z" fill="#76502e"/>
    <circle cx="-10" cy="-22" r="22" fill="#2f773d"/><circle cx="12" cy="-28" r="25" fill="#438d45"/><circle cx="1" cy="-47" r="21" fill="#5da64c"/>
    <circle cx="-13" cy="-32" r="5" fill="#82bd5c" opacity=".7"/><circle cx="13" cy="-48" r="5" fill="#9acb66" opacity=".65"/>
  </g>;
}
function Building({x,y,type='house',label}) {
  const barn=type==='barn';
  return <g transform={`translate(${x} ${y})`} filter="url(#shadow)">
    <ellipse cx="0" cy="38" rx="92" ry="19" fill="#294a2b" opacity=".32"/>
    <path d="M-76 -7 L0 -54 L76 -7 L76 35 L-76 35Z" fill={barn?'#b74b36':'#d7b47a'} stroke="#74462d" strokeWidth="4"/>
    <path d="M-86 -8 L0 -67 L86 -8 L74 0 L0 -51 L-74 0Z" fill={barn?'#713a30':'#75432d'} stroke="#573522" strokeWidth="3"/>
    <path d="M-34 4 L0 -18 L34 4 L34 35 L-34 35Z" fill={barn?'#73372d':'#765033'} stroke="#513522" strokeWidth="3"/>
    {barn?<><path d="M-27 8 L0 -10 L27 8 L27 35 L-27 35Z" fill="#a9543b"/><path d="M0 -9 V35" stroke="#e1b06b" strokeWidth="3"/><circle cx="0" cy="13" r="3" fill="#eacb8b"/></>:<><rect x="-62" y="0" width="22" height="19" rx="2" fill="#a8d7dc" stroke="#70482d" strokeWidth="3"/><path d="M-51 0 V19 M-62 9 H-40" stroke="#fff1c8" strokeWidth="2"/><rect x="42" y="0" width="22" height="19" rx="2" fill="#a8d7dc" stroke="#70482d" strokeWidth="3"/></>}
    <path d="M-76 35 H76" stroke="#f0d7a4" strokeWidth="4"/>
    <text x="0" y="57" textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff5d8">{label|| (barn?'KŪTS':'MĀJA')}</text>
  </g>;
}
function Field({plot,onClick,disabled,now}) {
  const crop=plot.crop?CROPS[plot.crop]:null;
  const remaining=crop&&plot.plantedAt?Math.max(0,Math.ceil((Date.parse(plot.plantedAt)+crop.growSeconds*1000-now)/1000)):0;
  const ready=!!crop&&remaining===0;
  return <g transform={`translate(${plot.x} ${plot.y})`} onClick={()=>!disabled&&onClick(plot,ready,remaining)} role="button" tabIndex="0" aria-label={`Lauka dobe ${plot.id}`} style={{cursor:disabled?'default':'pointer'}}>
    <path d="M0 -35 L67 0 L0 35 L-67 0Z" fill="#3c5b2e" opacity=".32" transform="translate(0 8)"/>
    <path d="M0 -37 L68 0 L0 37 L-68 0Z" fill={ready?'#a87835':crop?'#79502f':'#a7a06a'} stroke={ready?'#ffe28a':'#e0c58b'} strokeWidth="3"/>
    <path d="M0 -29 L56 0 L0 29 L-56 0Z" fill={crop?'#80532e':'#8c8151'} stroke="#654326" strokeWidth="2"/>
    {[ -17,-7,3,13 ].map(n=><path key={n} d={`M${n} -22 L${n+40} 0 L${n} 22`} fill="none" stroke="#b17a43" strokeWidth="2" opacity=".65"/> )}
    {crop&&<g>
      {[[-18,-5],[0,-12],[18,-4],[-8,10],[13,11]].map(([x,y],i)=><g key={i} transform={`translate(${x} ${y})`}>
        <path d="M0 10 Q-2 -2 0 -12" stroke="#3b7a32" strokeWidth="3" fill="none"/>
        <ellipse cx="-5" cy="-5" rx="6" ry="3" transform="rotate(25 -5 -5)" fill={ready?'#e4b943':'#65a64c'}/>
        <ellipse cx="6" cy="-9" rx="6" ry="3" transform="rotate(-25 6 -9)" fill={ready?'#f0ce58':'#78b955'}/>
        {ready&&<circle cx="0" cy="-15" r="5" fill={plot.crop==='carrot'?'#ed8736':plot.crop==='corn'?'#e9c94e':'#e5bf45'}/>}
      </g>)}
    </g>}
    <path d="M0 -37 L68 0 L0 37 L-68 0Z" fill="none" stroke={ready?'#ffe58d':'#d9b477'} strokeWidth="2.5"/>
    <text x="0" y="4" textAnchor="middle" fontSize="13" fontWeight="900" fill="#fff8d9" stroke="#55381f" strokeWidth="2.5" paintOrder="stroke">{crop?(ready?crop.emoji:'🌱'):'+'}</text>
    <text x="0" y="54" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff8d9" stroke="#3f542d" strokeWidth="3" paintOrder="stroke">{crop?(ready?'GATAVS':fmt(remaining)):'DOBE '+plot.id}</text>
  </g>;
}
function FarmMap({farm,plotInfo,onPlot,busy,zoom,setZoom}) {
  const placed=plotInfo.map((p,i)=>({...p,x:PLOT_POSITIONS[i]?.[0]||370,y:PLOT_POSITIONS[i]?.[1]||230}));
  return <div className="sj-farm-map-shell">
    <div className="sj-farm-map-tools"><span><Trees size={15}/> TAVA SAIMNIECĪBA · 1. LOKĀCIJA</span><div><button type="button" onClick={()=>setZoom(v=>Math.max(.8,v-.1))} aria-label="Tālināt"><ZoomOut size={15}/></button><button type="button" onClick={()=>setZoom(v=>Math.min(1.3,v+.1))} aria-label="Tuvināt"><ZoomIn size={15}/></button></div></div>
    <div className="sj-farm-map-viewport">
      <svg className="sj-farm-map" viewBox="0 0 1040 700" role="img" aria-label="Krāsaina izometriska lauku saimniecība ar māju, kūti, kokiem, ceļu un laukiem" style={{width:(100*zoom)+'%',minWidth:(760*zoom)+'px'}}>
        <defs>
          <linearGradient id="farmGrass" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#b5d77b"/><stop offset=".52" stopColor="#7eaf55"/><stop offset="1" stopColor="#5c9147"/></linearGradient>
          <linearGradient id="farmWater" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#85d1dc"/><stop offset="1" stopColor="#3c9eae"/></linearGradient>
          <filter id="shadow" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="6" stdDeviation="4" floodColor="#294528" floodOpacity=".35"/></filter>
          <pattern id="farmGrassDots" width="34" height="30" patternUnits="userSpaceOnUse"><circle cx="7" cy="8" r="1.5" fill="#e3eaa0" opacity=".45"/><path d="M20 24l3 -5 2 5" stroke="#e3eaa0" strokeWidth="1.2" fill="none" opacity=".35"/></pattern>
        </defs>
        <path d="M0 0H1040V590H0Z" fill="#8fc56a"/>
        <path d="M0 0H1040V590H0Z" fill="url(#farmGrassDots)"/>
        <path d="M0 510 Q170 450 310 520 T620 520 T1040 480 V590 H0Z" fill="#75a953"/>
        <path d="M0 420 Q160 360 270 430 T520 420 T800 440 T1040 390" fill="none" stroke="#d7bd83" strokeWidth="48" strokeLinecap="round"/>
        <path d="M0 420 Q160 360 270 430 T520 420 T800 440 T1040 390" fill="none" stroke="#f2dfb2" strokeWidth="3" strokeDasharray="12 15"/>
        <path d="M0 90 Q80 70 135 100 Q190 130 170 175 Q150 220 70 214 Q15 208 0 180Z" fill="url(#farmWater)" stroke="#d7f0dc" strokeWidth="5"/>
        <path d="M10 147 Q70 123 143 148" fill="none" stroke="#d8f4e8" strokeWidth="4" opacity=".7"/>
        <g opacity=".95"><path d="M110 174 L188 174" stroke="#875b34" strokeWidth="12"/><path d="M120 164V184 M140 164V184 M160 164V184 M180 164V184" stroke="#e2c18a" strokeWidth="4"/></g>
        <Building x={245} y={220} label="SAIMNIEKA MĀJA"/>
        <Building x={790} y={390} type="barn" label="LIELĀ KŪTS"/>
        <g transform="translate(870 120)" filter="url(#shadow)"><ellipse cy="28" rx="46" ry="12" fill="#34572e" opacity=".3"/><path d="M-30 20V-30H30V20Z" fill="#e9d4a0" stroke="#8a613a" strokeWidth="4"/><path d="M-40 -30L0 -60L40 -30Z" fill="#8d4b34" stroke="#633b2c" strokeWidth="4"/><path d="M0 -60V-105 M-43 -60L43 -60 M-31 -91L31 -29 M31 -91L-31 -29" stroke="#f4e5bd" strokeWidth="6" strokeLinecap="round"/><circle cy="-60" r="7" fill="#79502e"/><text y="42" textAnchor="middle" fontSize="11" fontWeight="900" fill="#fff5d9">VĒJADZIRNAVAS</text></g>
        <g transform="translate(530 470)" filter="url(#shadow)"><ellipse cy="12" rx="54" ry="13" fill="#33532d" opacity=".3"/><path d="M-43 0L0 -25L43 0L0 25Z" fill="#c6a16a" stroke="#7d5837" strokeWidth="3"/><path d="M-28 -2L0 -17L28 -2" stroke="#f4e1b7" strokeWidth="4" fill="none"/><text y="43" textAnchor="middle" fontSize="11" fontWeight="900" fill="#fff5d9">AKU</text></g>
        <g transform="translate(400 430)" filter="url(#shadow)"><ellipse cy="12" rx="35" ry="9" fill="#35552c" opacity=".3"/><path d="M-28 -5Q-35 -34 0 -38Q35 -34 28 -5Z" fill="#e0c38a" stroke="#87633c" strokeWidth="3"/><path d="M-25 -5H25" stroke="#795333" strokeWidth="5"/><path d="M-12 -7V13 M12 -7V13" stroke="#765332" strokeWidth="4"/><text y="34" textAnchor="middle" fontSize="10" fill="#fff6d8" fontWeight="800">SIENA</text></g>
        <g transform="translate(620 475)" filter="url(#shadow)"><ellipse cy="18" rx="44" ry="10" fill="#35552c" opacity=".3"/><path d="M-36 8L-26 -24H26L36 8Z" fill="#c6a46a" stroke="#765331" strokeWidth="3"/><path d="M-22 -24L-16 -42H16L22 -24" fill="#eee0bd" stroke="#765331" strokeWidth="3"/><text y="31" textAnchor="middle" fontSize="10" fill="#fff6d8" fontWeight="800">NOLIKTAVA</text></g>
        <g transform="translate(160 350)" filter="url(#shadow)"><ellipse cy="12" rx="42" ry="10" fill="#34552d" opacity=".3"/><path d="M-28 3V-17H28V3Z" fill="#b9d1c2" stroke="#735236" strokeWidth="3"/><path d="M-34 -17L0 -39L34 -17Z" fill="#a64d36" stroke="#70432f" strokeWidth="3"/><rect x="-8" y="-10" width="16" height="13" fill="#765033"/></g>
        <Tree x={95} y={300} scale={1.25}/><Tree x={145} y={250}/><Tree x={340} y={110} scale={1.15}/><Tree x={440} y={90}/><Tree x={940} y={280} scale={1.2}/><Tree x={950} y={460}/><Tree x={690} y={90}/><Tree x={315} y={500}/>
        <g transform="translate(700 490)" filter="url(#shadow)"><ellipse cy="12" rx="40" ry="9" fill="#34552d" opacity=".3"/><path d="M-28 -5Q-40 -34 -8 -34Q10 -47 26 -20Q40 0 17 7Z" fill="#f3eee0" stroke="#9c8a6c" strokeWidth="3"/><circle cx="17" cy="-23" r="10" fill="#f3eee0" stroke="#9c8a6c" strokeWidth="2"/><path d="M22 -31L31 -42L31 -27" fill="#f3eee0" stroke="#9c8a6c" strokeWidth="2"/><circle cx="20" cy="-25" r="2" fill="#333"/><text y="29" textAnchor="middle" fontSize="10" fill="#fff" fontWeight="800">AITA</text></g>
        <g transform="translate(925 520)" filter="url(#shadow)"><ellipse cy="10" rx="33" ry="8" fill="#34552d" opacity=".3"/><path d="M-22 -4Q-31 -25 -7 -28Q14 -36 25 -15Q32 5 7 8Z" fill="#d8a1a1" stroke="#85545a" strokeWidth="3"/><circle cx="17" cy="-21" r="8" fill="#d8a1a1" stroke="#85545a" strokeWidth="2"/><ellipse cx="24" cy="-20" rx="5" ry="4" fill="#e8b3b0"/><text y="25" textAnchor="middle" fontSize="10" fill="#fff" fontWeight="800">CŪKA</text></g>
        <g transform="translate(320 355)" filter="url(#shadow)"><ellipse cy="8" rx="30" ry="7" fill="#34552d" opacity=".3"/><path d="M-20 0Q-25 -19 -7 -21Q10 -28 22 -8Q27 8 4 9Z" fill="#fff2cf" stroke="#9e845c" strokeWidth="2"/><circle cx="15" cy="-15" r="7" fill="#fff2cf" stroke="#9e845c" strokeWidth="2"/><path d="M17 -22L20 -31L24 -21" fill="#fff2cf" stroke="#9e845c" strokeWidth="2"/><text y="25" textAnchor="middle" fontSize="10" fill="#fff" fontWeight="800">VISTA</text></g>
        <g transform="translate(560 520)"><path d="M-40 0L40 0M-34 -8L-34 8M-10 -8L-10 8M14 -8L14 8M38 -8L38 8" stroke="#f0d9a8" strokeWidth="5" strokeLinecap="round"/><path d="M-40 -5H40" stroke="#8a633e" strokeWidth="3"/></g>
        <g transform="translate(100 480)" filter="url(#shadow)"><path d="M-25 0Q-30 -20 -10 -23Q8 -30 24 -10Q30 8 4 9Z" fill="#f5f0e2" stroke="#82765f" strokeWidth="2"/><circle cx="16" cy="-17" r="7" fill="#f5f0e2" stroke="#82765f" strokeWidth="2"/><path d="M18 -23L23 -32L27 -22" fill="#f5f0e2" stroke="#82765f" strokeWidth="2"/><text y="25" textAnchor="middle" fontSize="10" fill="#fff" fontWeight="800">GOVS</text></g>
        {placed.map(plot=><Field key={plot.id} plot={plot} onClick={onPlot} disabled={busy} now={Date.now()}/>)}
        <g transform="translate(480 540)" filter="url(#shadow)"><rect x="-34" y="-18" width="68" height="28" rx="6" fill="#477a42" stroke="#244d2e" strokeWidth="3"/><rect x="-15" y="-37" width="31" height="24" rx="4" fill="#83b9c9" stroke="#315b3b" strokeWidth="3"/><path d="M-10 -37L-4 -49H15L20 -37" fill="#477a42" stroke="#315b3b" strokeWidth="3"/><circle cx="-21" cy="13" r="13" fill="#30382b" stroke="#e1d5a5" strokeWidth="4"/><circle cx="23" cy="13" r="13" fill="#30382b" stroke="#e1d5a5" strokeWidth="4"/><text y="42" textAnchor="middle" fontSize="10" fontWeight="900" fill="#fff5d9">TRAKTORS</text></g>
      </svg>
    </div>
    <div className="sj-farm-map-legend"><span>🏡 Saimnieka māja</span><span>🐄 Dzīvnieku kūts</span><span>🌱 Apstrādājamās dobes</span><span>🚜 Saimniecības tehnika</span></div>
  </div>;
}

export default function FarmGame() {
  const [farm,setFarm]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const [tool,setTool]=useState('plant'),[crop,setCrop]=useState('wheat'),[now,setNow]=useState(Date.now()),[zoom,setZoom]=useState(1);
  const load=useCallback(async()=>{setError('');try{const r=await fetch('/api/farm/state',{credentials:'same-origin',cache:'no-store',headers:{accept:'application/json'}});const d=await r.json();if(!r.ok)throw new Error(d.error||'Neizdevās ielādēt fermu.');setFarm(d.farm);}catch(e){setError(e.message||'Neizdevās ielādēt fermu.');}},[]);
  useEffect(()=>{load();},[load]);
  useEffect(()=>{const t=window.setInterval(()=>setNow(Date.now()),1000);return()=>window.clearInterval(t);},[]);
  const run=useCallback(async(action,extra={})=>{if(busy)return;setBusy(true);setError('');setNotice('');try{const r=await fetch('/api/farm/action',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json',accept:'application/json'},body:JSON.stringify({action,...extra})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Darbību neizdevās izpildīt.');setFarm(d.farm);setNotice(d.message||'Darbība izpildīta!');}catch(e){setError(e.message||'Darbību neizdevās izpildīt.');}finally{setBusy(false);}},[busy]);
  const inventory=farm?.inventory||{},levelNeed=[0,40,100,190,310,470,680,940,1260,1650][farm?.level||1]||1650;
  const progress=farm?Math.min(100,(farm.xp/levelNeed)*100):0;
  const plotInfo=useMemo(()=>(farm?.plots||[]).map(plot=>{const info=plot.crop?CROPS[plot.crop]:null;const remaining=info&&plot.plantedAt?Math.max(0,Math.ceil((Date.parse(plot.plantedAt)+info.growSeconds*1000-now)/1000)):0;return {...plot,cropInfo:info,remaining,ready:!!info&&remaining===0};}),[farm,now]);
  const onPlot=(plot,ready,remaining)=>{if(busy)return;if(tool==='harvest'){if(!plot.crop){setNotice('Šī dobe vēl nav apsēta.');return;}if(!ready){setNotice('Raža vēl aug — '+fmt(remaining)+'.');return;}run('harvest',{plotId:plot.id});}else{if(plot.crop){setNotice(ready?'Raža ir gatava! Izvēlies novākšanas rīku.':'Šajā dobē vēl aug raža.');return;}run('plant',{plotId:plot.id,crop});}};
  if(!farm&&!error)return <div className="sj-farm-message"><RefreshCw size={15} className="spinning"/> Ielādē tavu saimniecību…</div>;
  if(!farm)return <div className="sj-farm-message error">{error} <button type="button" onClick={load}>Mēģināt vēlreiz</button></div>;
  return <section className="sj-farm-game">
    <header className="sj-farm-head"><div className="sj-farm-title"><span className="sj-farm-mark">🌻</span><div><h1>Lauku dzīve</h1><p>Tava saimniecība · veido savu lauku sētu</p></div></div><div className="sj-farm-stats"><span className="sj-farm-stat"><Coins size={15}/> {farm.coins} monētas</span><span className="sj-farm-stat"><Star size={15}/> {farm.level}. līmenis · {farm.xp} XP</span></div></header>
    <div className="sj-farm-level"><div className="sj-farm-progress"><span style={{width:progress+'%'}}/></div><small>Līdz nākamajam līmenim: {Math.max(0,levelNeed-farm.xp)} XP</small></div>
    <div className="sj-farm-toolbar"><button type="button" className={tool==='plant'?'active':''} onClick={()=>setTool('plant')}><Sprout size={15}/> Sēt</button><button type="button" className={tool==='harvest'?'active':''} onClick={()=>setTool('harvest')}><Shovel size={15}/> Novākt</button><button type="button" onClick={load} disabled={busy}><RefreshCw size={15}/> Saglabāt / atjaunot</button></div>
    {tool==='plant'&&<div className="sj-farm-crop-picker" aria-label="Izvēlies sēklas">{Object.entries(CROPS).map(([id,item])=><button key={id} type="button" className={crop===id?'active':''} onClick={()=>setCrop(id)}>{item.emoji} {item.name} <small>{inventory[SEED_KEYS[id]]||0} sēklas</small></button>)}</div>}
    <FarmMap farm={farm} plotInfo={plotInfo} onPlot={onPlot} busy={busy} zoom={zoom} setZoom={setZoom}/>
    <section className="sj-farm-livestock">
      <div className="sj-farm-livestock-head"><div><h2>Dzīvnieku sēta</h2><p>Baro dzīvniekus, sagaidi produktus un nogādā tos tirgū.</p></div><span>{(farm.animals||[]).length}/20 dzīvnieki</span></div>
      <div className="sj-farm-animal-grid">
        {Object.entries(ANIMALS).map(([type,a])=><article className="sj-farm-animal-card" key={type}>
          <div className="sj-farm-animal-icon">{a.emoji}</div><div className="sj-farm-animal-info"><strong>{a.name}</strong><small>{a.productName} · {Math.ceil(a.growSeconds/60)} min pēc barošanas</small></div>
          <button type="button" disabled={busy||(farm.animals||[]).length>=20||farm.coins<a.price} onClick={()=>run('buy-animal',{animal:type})}>Pirkt · {a.price} 🪙</button>
        </article>)}
      </div>
      <div className="sj-farm-owned-animals">
        {(farm.animals||[]).map(animal=>{const a=ANIMALS[animal.type];const remaining=animal.readyAt?Math.max(0,Math.ceil((Date.parse(animal.readyAt)-now)/1000)):0;const ready=!!animal.readyAt&&remaining===0;return <article className="sj-farm-owned-animal" key={animal.id}>
          <span className="sj-farm-owned-icon">{a?.emoji||'🐾'}</span><div className="sj-farm-owned-info"><strong>{a?.name||'Dzīvnieks'} #{animal.id}</strong><small>{ready?'Produkts gatavs!':animal.readyAt?'Ražo produktu · '+fmt(remaining):'Gaida barību'}</small></div>
          {ready?<button type="button" disabled={busy} onClick={()=>run('collect-animal',{animalId:animal.id})}>Savākt {a.productName}</button>:<button type="button" disabled={busy||!!animal.readyAt||!(inventory[a?.feed] > 0)} onClick={()=>run('feed-animal',{animalId:animal.id})}>Barot · {a?.feed==='wheat'?'kvieši':'kukurūza'}</button>}
        </article>})}
      </div>
      <div className="sj-farm-product-stock"><strong>Dzīvnieku produkti:</strong> {ANIMALS.chicken.emoji} Olas: {inventory.egg||0} · {ANIMALS.cow.emoji} Piens: {inventory.milk||0} · {ANIMALS.sheep.emoji} Vilna: {inventory.wool||0}
        {Object.entries(ANIMALS).map(([type,a])=><button key={type} type="button" disabled={busy||!(inventory[a.product]>0)} onClick={()=>run('sell-product',{animal:type,amount:Math.min(10,inventory[a.product]||0)})}>Pārdot {a.productName}</button>)}
      </div>
    </section>
    <div className="sj-farm-panels">
      <section className="sj-farm-panel"><h2><Warehouse size={17}/> Noliktava</h2><div className="sj-farm-inventory">{Object.entries(CROPS).map(([id,item])=><span className="sj-farm-item" key={id}>{item.emoji} {item.name}: {inventory[id]||0}</span>)}{Object.entries(CROPS).map(([id,item])=><span className="sj-farm-item" key={id+'-seed'}>🌱 {item.name} sēklas: {inventory[SEED_KEYS[id]]||0}</span>)}</div></section>
      <section className="sj-farm-panel"><h2><Store size={17}/> Bodīte · sēklas</h2><div className="sj-farm-shop">{Object.entries(CROPS).map(([id,item])=><div className="sj-farm-shop-row" key={id}><span>{item.emoji} {item.name} sēklas · {item.seed} 🪙</span><button type="button" disabled={busy||farm.coins<item.seed*5} onClick={()=>run('buy-seeds',{crop:id,amount:5})}>Pirkt 5</button></div>)}</div></section>
      <section className="sj-farm-panel"><h2><ShoppingBasket size={17}/> Ražas tirgus</h2><div className="sj-farm-shop">{Object.entries(CROPS).map(([id,item])=><div className="sj-farm-shop-row" key={id}><span>{item.emoji} {item.name}: {inventory[id]||0} · {item.sell} 🪙/gab.</span><button type="button" disabled={busy||!(inventory[id]>0)} onClick={()=>run('sell',{crop:id,amount:Math.min(10,inventory[id]||0)})}>Pārdot līdz 10</button></div>)}</div></section>
      <section className="sj-farm-panel"><h2><Fence size={17}/> Saimniecības attīstība</h2><p className="sj-farm-hint">Pašlaik saimniecībā ir {farm.plots.length} apstrādājamas dobes. Jaunas teritorijas vari atvērt, uzkrājot monētas un pieredzi.</p><button className="sj-farm-action" type="button" disabled={busy||farm.plots.length>=49} onClick={()=>run('expand')}>Atvērt jaunu dobi · {80+Math.max(0,farm.plots.length-25)*35} 🪙</button></section>
    </div>
    {(notice||error)&&<p className={'sj-farm-message'+(error?' error':'')} role="status">{error||notice}</p>}
    <p className="sj-farm-hint">Saimniecības darbības, raža, monētas un pieredze tiek saglabātas tavā Savējo kontā. Raža turpina augt arī tad, kad neesi spēlē.</p>
  </section>;
}
