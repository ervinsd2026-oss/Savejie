import React, { useState } from 'react';
import { RefreshCw, Bot } from 'lucide-react';

const SUITS=['♠','♥','♦','♣'];
const RANKS=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const red=s=>s==='♥'||s==='♦';
const value=c=>RANKS.indexOf(c.r);
const solRank=c=>c.r==='A'?1:c.r==='K'?13:c.r==='Q'?12:c.r==='J'?11:Number(c.r);
const deck=()=>SUITS.flatMap(s=>RANKS.map(r=>({id:r+s,r,s}))).sort(()=>Math.random()-.5);
function PlayingCard({card,back=false,onClick,selected=false}) {
 return <button type="button" className={'sjcg-card '+(back?'back':red(card?.s)?'red':'')+(selected?' selected':'')} onClick={onClick} disabled={!onClick}>
  {back?<span>✦</span>:<><b>{card.r}</b><span>{card.s}</span><i>{card.s}</i></>}
 </button>;
}
function War(){
 const [game,setGame]=useState(null),[notice,setNotice]=useState('Sāc spēli un atklāj kārtis!');
 const start=()=>{const d=deck();setGame({you:d.slice(0,26),bot:d.slice(26),pot:[],round:1,shown:null,over:false,winner:null});setNotice('Atklāj kārtis — augstākā vērtība paņem abas.');};
 const reveal=()=>setGame(g=>{if(!g||g.over)return g;const you=[...g.you],bot=[...g.bot],pot=[...g.pot];if(!you.length||!bot.length){const winner=you.length?'you':'bot';setNotice(winner==='you'?'Tu uzvarēji!':'Dators uzvarēja.');return {...g,over:true,winner};}const a=you.shift(),b=bot.shift();pot.push(a,b);let winner=null;if(value(a)>value(b))winner='you';if(value(b)>value(a))winner='bot';if(winner){(winner==='you'?you:bot).push(...pot);pot.length=0;}const over=!you.length||!bot.length;const finalWinner=over?(you.length>bot.length?'you':'bot'):null;setNotice(over?(finalWinner==='you'?'🏆 Tu uzvarēji!':'Dators uzvarēja.'):(winner==='you'?'Tu paņēmi kauju!':winner==='bot'?'Dators paņēma kauju.':'Neizšķirts — kauja turpinās.'));return {...g,you,bot,pot,round:g.round+1,shown:[a,b],over,winner:finalWinner};});
 return <div className="sjcg-table"><div className="sjcg-war-score"><span><Bot size={15}/> Dators <b>{game?.bot.length??26}</b></span><span>Raunds {game?.round??0}</span><span>Tu <b>{game?.you.length??26}</b></span></div><div className="sjcg-war-cards"><div><small>DATORA KĀRTS</small>{game?.shown?.[1]?<PlayingCard card={game.shown[1]}/>:<PlayingCard back/>}</div><b>VS</b><div><small>TAVA KĀRTS</small>{game?.shown?.[0]?<PlayingCard card={game.shown[0]}/>:<PlayingCard back/>}</div></div><p className="sjcg-notice">{notice}</p><div className="sjcg-actions"><button onClick={start}><RefreshCw size={15}/> {game?'Jauna spēle':'Sākt spēli'}</button><button className="secondary" disabled={!game||game.over} onClick={reveal}>Atklāt kārtis</button></div><small className="sjcg-rules">Augstākā kārts paņem kaujas kārtis. Neizšķirta gadījumā kārtis paliek bankā līdz nākamajai uzvarai.</small></div>;
}
function createSolitaire(){
 const d=deck(),piles=[];let n=0;
 for(let i=0;i<7;i++){piles.push(d.slice(n,n+i+1).map((c,j)=>({...c,up:j===i})));n+=i+1;}
 return {stock:d.slice(n),waste:[],foundations:{'♠':[],'♥':[],'♦':[],'♣':[]},piles,selected:null,moves:0};
}
function Solitaire(){
 const [game,setGame]=useState(null),[notice,setNotice]=useState('Sāc Solitaire un kārto kārtis četrās masta kaudzītēs.');
 const begin=()=>{setGame(createSolitaire());setNotice('Atver kavu vai pārvieto atvērtās kārtis starp kolonnām.');};
 const clone=g=>({...g,stock:[...g.stock],waste:[...g.waste],piles:g.piles.map(p=>[...p]),foundations:Object.fromEntries(SUITS.map(s=>[s,[...g.foundations[s]]]))});
 const top=g=>g?.waste?.at(-1);
 const selectedCard=g=>g.selected?.type==='waste'?top(g):g.selected?.type==='pile'?g.piles[g.selected.pile]?.[g.selected.index]:null;
 const flip=g=>g.piles.forEach(p=>{if(p.length&&!p[p.length-1].up)p[p.length-1].up=true;});
 const stockClick=()=>setGame(g=>{if(!g)return g;const n=clone(g);n.selected=null;if(n.stock.length)n.waste.push(n.stock.shift());else if(n.waste.length){n.stock=n.waste.reverse();n.waste=[];}else return g;n.moves++;return n;});
 const wasteClick=()=>setGame(g=>g?.waste.length?{...g,selected:{type:'waste'}}:g);
 const foundationClick=s=>setGame(g=>{if(!g)return g;const card=selectedCard(g);if(!card||card.s!==s||(g.selected?.type==='pile'&&g.selected.index!==g.piles[g.selected.pile].length-1))return g;const n=clone(g),pile=n.foundations[s],expected=pile.length?value(pile[pile.length-1])+1:0;if(value(card)!==expected){setNotice('Pamatu kaudzītē kārtis liek augošā secībā no dūža.');return g;}if(g.selected.type==='waste')n.waste.pop();else n.piles[g.selected.pile].splice(g.selected.index);flip(n);pile.push(card);n.selected=null;n.moves++;setNotice('Kārts pārvietota uz pamata kaudzīti.');return n;});
 const pileClick=i=>setGame(g=>{if(!g)return g;const n=clone(g),sel=g.selected,card=selectedCard(g),dest=n.piles[i],target=dest[dest.length-1];if(!sel){const idx=dest.findIndex(c=>c.up);if(idx>=0)n.selected={type:'pile',pile:i,index:idx};return n;}if(sel.type==='pile'&&sel.pile===i){n.selected=null;return n;}const valid=card&&(!target?(card.r==='K'):solRank(card)===solRank(target)-1&&red(card.s)!==red(target.s));if(valid){if(sel.type==='waste')n.waste.pop();else n.piles[sel.pile].splice(sel.index);if(sel.type==='pile')dest.push(...g.piles[sel.pile].slice(sel.index));else dest.push(card);flip(n);n.selected=null;n.moves++;setNotice('Kārtis pārvietotas.');return n;}const idx=dest.findIndex(c=>c.up);n.selected=idx>=0?{type:'pile',pile:i,index:idx}:null;return n;});
 const won=game&&SUITS.every(s=>game.foundations[s].length===13);
 return <div className="sjcg-table sjcg-solitaire"><div className="sjcg-sol-top"><div><small>KAVA</small><button className="sjcg-deck" onClick={stockClick}>{game?.stock.length?'✦':'↻'}<small>{game?.stock.length??24}</small></button></div><div><small>ATVĒRTĀ</small>{top(game||{})?<button className="sjcg-card" onClick={wasteClick}><b>{top(game).r}</b><span>{top(game).s}</span></button>:<button className="sjcg-empty-slot" onClick={wasteClick}>—</button>}</div><div className="sjcg-foundations">{SUITS.map(s=><button key={s} className={'sjcg-empty-slot '+(red(s)?'red':'')} onClick={()=>foundationClick(s)}><small>{s}</small>{game?.foundations[s].length?game.foundations[s].at(-1).r:'A'}</button>)}</div></div><div className="sjcg-sol-piles">{(game?.piles||Array.from({length:7},()=>[])).map((p,i)=><div className="sjcg-sol-pile" key={i} onClick={()=>pileClick(i)}>{p.map((c,j)=><div key={c.id} className={'sjcg-sol-card '+(c.up?'up':'down')+(game?.selected?.type==='pile'&&game.selected.pile===i&&j>=game.selected.index?' selected':'')} style={{top:j*22,zIndex:j+1}}>{c.up?<PlayingCard card={c}/>:<PlayingCard back/>}</div>)}</div>)}</div><p className="sjcg-notice">{won?'🏆 Tu uzvarēji Solitaire!':notice}</p><div className="sjcg-actions"><button onClick={begin}><RefreshCw size={15}/> {game?'Jauna spēle':'Sākt Solitaire'}</button><small>Gājieni: {game?.moves??0}</small></div><small className="sjcg-rules">Kolonnās kārtis liek dilstoši, mainot sarkanu un melnu krāsu. Pamatos katru mastu kārto no dūža līdz karalim. Tukšā kolonnā liek karali.</small></div>;
}

const deadwoodValue=c=>c.r==='A'?1:['J','Q','K'].includes(c.r)?10:Number(c.r);
function ginScore(hand){
 const used=new Set(),groups={};
 hand.forEach(c=>(groups[c.r]??=[]).push(c));
 Object.values(groups).filter(g=>g.length>=3).forEach(g=>g.forEach(c=>used.add(c.id)));
 SUITS.forEach(s=>{const run=hand.filter(c=>c.s===s&&!used.has(c.id)).sort((a,b)=>value(a)-value(b));let seq=[];for(const c of run){if(!seq.length||value(c)===value(seq[seq.length-1])+1)seq.push(c);else{if(seq.length>=3)seq.forEach(x=>used.add(x.id));seq=[c];}}if(seq.length>=3)seq.forEach(x=>used.add(x.id));});
 return hand.filter(c=>!used.has(c.id)).reduce((n,c)=>n+deadwoodValue(c),0);
}
function GinRummy(){
 const [g,setG]=useState(null),[notice,setNotice]=useState('Sāc jaunu Gin Rummy spēli.'),[picked,setPicked]=useState(null);
 const start=()=>{const d=deck(),you=d.slice(0,10),bot=d.slice(10,20),discard=[d[20]];setG({you,bot,stock:d.slice(21),discard,phase:'draw',over:false,winner:null,round:1});setPicked(null);setNotice('Paņem kārti no kavas vai no izmesto kāršu kaudzes.');};
 const end=(state)=>{const a=ginScore(state.you),b=ginScore(state.bot);return {...state,over:true,winner:a===b?'tie':a<b?'you':'bot',youDeadwood:a,botDeadwood:b};};
 const botTurn=(state)=>{let bot=[...state.bot],stock=[...state.stock],discard=[...state.discard];const top=discard[discard.length-1];const matching=bot.some(c=>c.r===top.r||c.s===top.s&&Math.abs(value(c)-value(top))<=1);if(matching)bot.push(discard.pop());else if(stock.length)bot.push(stock.shift());else return end({...state,bot,stock,discard});let candidates=[...bot].sort((a,b)=>deadwoodValue(b)-deadwoodValue(a));const discardCard=candidates[0];bot=bot.filter(c=>c.id!==discardCard.id);discard.push(discardCard);const next={...state,bot,stock,discard,phase:'draw',round:state.round+1};if(ginScore(bot)===0||ginScore(bot)<=10)return end(next);if(stock.length<=2)return end(next);return next;};
 const draw=fromDiscard=>{setG(state=>{if(!state||state.over||state.phase!=='draw')return state;let next={...state,you:[...state.you],stock:[...state.stock],discard:[...state.discard],bot:[...state.bot]};if(fromDiscard){if(!next.discard.length)return state;next.you.push(next.discard.pop());}else{if(!next.stock.length)return end(next);next.you.push(next.stock.shift());}next.phase='discard';setNotice('Izvēlies vienu kārti, ko izmest. Pēc tam spēlēs dators.');setPicked(null);return next;});};
 const discard=()=>{if(!g||g.phase!=='discard'||!picked)return;const next={...g,you:g.you.filter(c=>c.id!==picked),discard:[...g.discard,g.you.find(c=>c.id===picked)],phase:'draw'};const score=ginScore(next.you);setPicked(null);if(score===0||score<=10){setG(end(next));setNotice(score===0?'Gin! Tu izveidoji pilnu kombināciju.':'Tu pieteici beigu gājienu. Salīdzinām punktus.');return;}const result=botTurn(next);setG(result);setNotice(result.over?(result.winner==='you'?'Tu uzvarēji!':'Dators uzvarēja!'):'Datora gājiens pabeigts. Tava kārta.');};
 const top=g?.discard?.at(-1),score=g?ginScore(g.you):0;
 return <div className="sjcg-table"><div className="sjcg-war-score"><span><Bot size={15}/> Dators <b>{g?.bot.length??10} kārtis</b></span><span>Raunds {g?.round??0}</span><span>Tavas kārtis <b>{g?.you.length??10}</b></span></div><div className="sjcg-middle"><div className="sjcg-pile"><small>IZMESTĀS</small>{top?<PlayingCard card={top}/>:<span>—</span>}</div><div className="sjcg-pile"><small>KAVA · {g?.stock.length??31}</small><button className="sjcg-deck" disabled={!g||g.phase!=='draw'||g.over||!g.stock.length} onClick={()=>draw(false)}>✦</button></div><button className="sjcg-room-leave" disabled={!g||g.phase!=='draw'||g.over||!g.discard.length} onClick={()=>draw(true)}>Paņemt izmesto</button></div><p className="sjcg-notice">{g?.over?(g.winner==='you'?'🏆 Tu uzvarēji!':g.winner==='bot'?'Dators uzvarēja.':'Neizšķirts.'):notice}</p><div className="sjcg-player-label"><b>Tavas kārtis</b><span>Neizmantotie punkti: {score}</span></div><div className="sjcg-hand">{(g?.you||[]).map(c=><PlayingCard key={c.id} card={c} selected={picked===c.id} onClick={()=>g?.phase==='discard'&&setPicked(c.id)}/>)}</div><div className="sjcg-actions"><button onClick={start}><RefreshCw size={15}/> {g?'Jauna spēle':'Sākt Gin Rummy'}</button><button className="secondary" disabled={!g||g.phase!=='discard'||!picked||g.over} onClick={discard}>Izmest izvēlēto kārti</button></div><small className="sjcg-rules">Izveido vienāda ranga komplektus vai vismaz trīs secīgas viena masta kārtis. Dūzis skaitās 1, bildes — 10. Ja neizmantoto punktu summa ir 10 vai mazāk, vari pieteikt spēles beigas.</small></div>;
}


const pokerRank=c=>c.r==='A'?14:c.r==='K'?13:c.r==='Q'?12:c.r==='J'?11:Number(c.r);
function evaluatePoker(hand){
 const vals=hand.map(pokerRank).sort((a,b)=>b-a),counts={};hand.forEach(c=>counts[c.r]=(counts[c.r]||0)+1);
 const groups=Object.entries(counts).map(([r,n])=>({r,n,v:pokerRank({r})})).sort((a,b)=>b.n-a.n||b.v-a.v);
 const flush=hand.every(c=>c.s===hand[0].s),unique=[...new Set(vals)].sort((a,b)=>b-a);
 let straight=unique.length===5&&unique[0]-unique[4]===4?unique[0]:0;if(unique.join(',')==='14,5,4,3,2')straight=5;
 let rank=0,tie=vals,label='Augstā kārts';
 if(straight&&flush){rank=8;tie=[straight];label='Straight flush';}
 else if(groups[0].n===4){rank=7;tie=[groups[0].v,groups[1].v];label='Četras vienādas';}
 else if(groups[0].n===3&&groups[1].n===2){rank=6;tie=[groups[0].v,groups[1].v];label='Full house';}
 else if(flush){rank=5;tie=vals;label='Flush';}
 else if(straight){rank=4;tie=[straight];label='Straight';}
 else if(groups[0].n===3){rank=3;tie=[groups[0].v,...groups.slice(1).map(x=>x.v)];label='Trīs vienādas';}
 else if(groups[0].n===2&&groups[1].n===2){rank=2;tie=[Math.max(groups[0].v,groups[1].v),Math.min(groups[0].v,groups[1].v),groups[2].v];label='Divi pāri';}
 else if(groups[0].n===2){rank=1;tie=[groups[0].v,...groups.slice(1).map(x=>x.v)];label='Pāris';}
 return {rank,tie,label};
}
function comparePoker(a,b){if(a.rank!==b.rank)return a.rank>b.rank?1:-1;for(let i=0;i<Math.max(a.tie.length,b.tie.length);i++){const x=a.tie[i]||0,y=b.tie[i]||0;if(x!==y)return x>y?1:-1;}return 0;}
function Poker(){
 const [g,setG]=useState(null),[hold,setHold]=useState([]),[notice,setNotice]=useState('Sāc piecu kāršu pokeru bez naudas likmēm.');
 const start=()=>{const d=deck();setG({you:d.slice(0,5),bot:d.slice(5,10),stock:d.slice(10),over:false,result:null});setHold([]);setNotice('Atzīmē kārtis, kuras vēlies paturēt, un nomaini pārējās.');};
 const exchange=()=>{if(!g||g.over)return;const stock=[...g.stock],you=[...g.you.filter(c=>hold.includes(c.id))],bot=[...g.bot];const counts={};bot.forEach(c=>counts[c.r]=(counts[c.r]||0)+1);const keep=bot.filter(c=>counts[c.r]>=2);const botKept=keep.length?keep:bot.slice(0,1);const botNew=bot.filter(c=>!botKept.some(k=>k.id===c.id));const newYou=[...you,...stock.splice(0,5-you.length)],newBot=[...botKept,...stock.splice(0,5-botKept.length)];const a=evaluatePoker(newYou),b=evaluatePoker(newBot),cmp=comparePoker(a,b),result=cmp===0?'Neizšķirts':cmp>0?'Tu uzvarēji!':'Dators uzvarēja.';setG({...g,you:newYou,bot:newBot,stock,over:true,result,youRank:a.label,botRank:b.label,winner:cmp});setHold([]);setNotice(result);};
 return <div className="sjcg-table"><div className="sjcg-war-score"><span><Bot size={15}/> Dators</span><span>Piecu kāršu pokers</span><span>Tu</span></div><div className="sjcg-opponent">{(g?.bot||Array.from({length:5})).map((c,i)=><PlayingCard key={i} back={!g?.over} card={c}/>)}</div>{g?.over&&<p className="sjcg-notice">Dators: {g.botRank} · Tu: {g.youRank} · {g.result}</p>}<div className="sjcg-player-label"><b>Tavas kārtis</b><span>Atzīmē, kuras paturēt</span></div><div className="sjcg-hand">{(g?.you||[]).map(c=><PlayingCard key={c.id} card={c} selected={hold.includes(c.id)} onClick={()=>!g?.over&&setHold(v=>v.includes(c.id)?v.filter(x=>x!==c.id):[...v,c.id])}/>)}</div><div className="sjcg-actions"><button onClick={start}><RefreshCw size={15}/> {g?'Jauna spēle':'Sākt spēli'}</button><button className="secondary" disabled={!g||g.over} onClick={exchange}>Nomainīt kārtis</button></div><small className="sjcg-rules">Izvēlies kārtis, kuras paturēt. Pārējās nomaini; dators izvēlas savas kārtis. Uzvar labākā piecu kāršu kombinācija. Bez likmēm un naudas spēles.</small></div>;
}

export default function CardGameSolo({gameId}) { return gameId==='war'?<War/>:gameId==='solitaire'?<Solitaire/>:gameId==='gin-rummy'?<GinRummy/>:gameId==='poker'?<Poker/>:null; }
