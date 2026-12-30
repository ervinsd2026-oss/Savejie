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
export default function CardGameSolo({gameId}) { return gameId==='war'?<War/>:gameId==='solitaire'?<Solitaire/>:null; }
