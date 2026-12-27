import React,{useMemo,useState} from 'react';
import {ArrowLeft,ExternalLink,Gamepad2,Maximize2,Search,Smartphone,Monitor,AlertTriangle} from 'lucide-react';
import './games.css';

const GAMES=[
{id:'hexgl',name:'HexGL',genre:'3D sacīkstes',type:'3D',emoji:'🏎️',url:'https://hexgl.bkcore.com/play/',device:'Dators',desc:'Futūristiskas ātruma sacīkstes ar WebGL grafiku.',tested:'Spēles sākuma ekrāns atveras; spēles lapa norāda Desktop platformu.'},
{id:'ancient',name:'Ancient Beast',genre:'Stratēģija',type:'2D',emoji:'🧙',url:'https://play.ancientbeast.com/',device:'Dators / horizontāls telefons',desc:'Turn-based taktiskā cīņa ar fantastiskām būtnēm.',tested:'Spēles saskarne un spēles režīmi ielādējas; agrīna alfa.'},
{id:'hextris',name:'Hextris',genre:'Arkādes puzle',type:'2D',emoji:'⬡',url:'https://hextris.io/',device:'Dators / telefons',desc:'Ātra sešstūru bloku puzle ar vienkāršu vadību.',tested:'Viegls HTML5/JavaScript projekts; lapa jāizmēģina spēles logā.'},
{id:'3dcity',name:'3D City',genre:'Pilsētas simulators',type:'3D',emoji:'🏙️',url:'https://lo-th.github.io/3d.city/index.html',device:'Dators',desc:'3D pilsētas veidošanas un simulācijas projekts.',tested:'Spēles adrese sasniedzama; interaktīvo darbību šeit nevarēju pārbaudīt.'},
{id:'2048',name:'2048',genre:'Loģikas puzle',type:'2D',emoji:'🔢',url:'https://play2048.co/',device:'Dators / telefons',desc:'Apvieno vienādus skaitļus un tiecies uz 2048.',tested:'Viegls HTML5 spēles klients, piemērots skārienekrāniem.'},
{id:'diablo',name:'Diablo JS',genre:'Piedzīvojumi',type:'2D',emoji:'⚔️',url:'https://mitallast.github.io/diablo-js/',device:'Dators / telefons',desc:'Izometriska piedzīvojumu spēle HTML5 Canvas vidē.',tested:'Spēles lapa un tās apraksts ielādējas.'},
{id:'ohhi',name:'0hh1',genre:'Loģikas puzle',type:'2D',emoji:'🔴',url:'https://0hh1.com/',device:'Dators / telefons',desc:'Aizpildi režģi pēc krāsu un rindu loģikas noteikumiem.',tested:'Viegls pārlūka loģikas projekts.'},
{id:'cube',name:'Cube Engine',genre:'3D smilškaste',type:'3D',emoji:'🧱',url:'https://nurgak.github.io/Cube-engine/',device:'Dators',desc:'Veido un izpēti 3D kubu pasauli.',tested:'Spēles saskarne un vadības apraksts ielādējas.'},
{id:'ohho',name:'0hh0',genre:'Loģikas puzle',type:'2D',emoji:'🔵',url:'https://0hh0.com/',device:'Dators / telefons',desc:'Atrodi pareizo ceļu, ievērojot skaitļu norādes.',tested:'Viegls pārlūka loģikas projekts.'},
{id:'adarkroom',name:'A Dark Room',genre:'Piedzīvojumu / izdzīvošana',type:'2D',emoji:'🔥',url:'https://adarkroom.doublespeakgames.com/',device:'Dators / telefons',desc:'Teksta piedzīvojums, resursu vākšana un izdzīvošanas attīstība.',tested:'JavaScript spēle ar ļoti vieglu grafiku.'},
{id:'tetris',name:'Tetris',genre:'Arkādes puzle',type:'2D',emoji:'🧩',url:'https://tetris.com/play-tetris',device:'Dators / telefons',desc:'Klasiskā krītošo bloku spēle ar līmeņiem un punktiem.',tested:'Oficiālā tīmekļa spēles lapa; iegulšana var būt ierobežota.'},
{id:'pacman',name:'Pac-Man',genre:'Arkādes labirints',type:'2D',emoji:'👾',url:'https://www.google.com/logos/2010/pacman10-i.html',device:'Dators / telefons',desc:'Klasisks labirints ar punktu vākšanu un spoku izvairīšanos.',tested:'Viegls HTML/JavaScript spēles eksperiments.'},
{id:'hexgl-lite',name:'Little Alchemy 2',genre:'Eksperimentu puzle',type:'2D',emoji:'⚗️',url:'https://littlealchemy2.com/',device:'Dators / telefons',desc:'Apvieno elementus, lai atklātu jaunus priekšmetus un pasaules lietas.',tested:'Viegls 2D pārlūka eksperiments; iespējami iegulšanas ierobežojumi.'},
{id:'chess',name:'Lichess',genre:'Šahs',type:'2D',emoji:'♟️',url:'https://lichess.org/',device:'Dators / telefons',desc:'Šahs pret datoru vai citiem spēlētājiem, treniņi un uzdevumi.',tested:'Pārlūka šaha platforma; pilna lapa var neatļaut iegulšanu.'},
{id:'minesweeper',name:'Minesweeper Online',genre:'Loģikas puzle',type:'2D',emoji:'💣',url:'https://minesweeper.online/',device:'Dators / telefons',desc:'Atrodi drošos laukumus un atzīmē mīnas klasiskajā loģikas spēlē.',tested:'Viegls 2D pārlūka spēles klients.'}
];

export default function Games(){
 const [selected,SEL]=useState(null),[search,SEARCH]=useState(''),[category,CAT]=useState('Visas');
 const cats=['Visas','3D','2D','Sacīkstes','Stratēģija','Simulators','Piedzīvojumi'];
 const filtered=useMemo(()=>GAMES.filter(g=>(category==='Visas'||g.type===category||(category==='Sacīkstes'&&g.genre.toLowerCase().includes('sacīk'))||(category==='Stratēģija'&&g.genre.toLowerCase().includes('stratēģ'))||(category==='Simulators'&&g.genre.toLowerCase().includes('simulator'))||(category==='Piedzīvojumi'&&g.genre.toLowerCase().includes('piedzīvoj')))&& (g.name+' '+g.genre).toLowerCase().includes(search.toLowerCase())),[category,search]);
 return <section className="sj-games-page">
  <div className="sj-games-hero"><div><span className="sj-games-eyebrow">SAVĒJO SPĒĻU ZONA</span><h1>Īstas spēles. <em>Īsta darbība.</em></h1><p>2D un 3D pārlūka spēļu izlase — atver spēli tepat Savējos.</p><div className="sj-games-tags"><span>15 spēļu projekti</span><span><Monitor size={12}/> Dators</span><span><Smartphone size={12}/> Daļa atbalsta telefonu</span></div></div><div className="sj-games-hero-art"><Gamepad2 size={62}/><span>✦</span></div></div>
  {selected?<div className="sj-game-play"><button className="sj-games-back" onClick={()=>SEL(null)}><ArrowLeft size={17}/> Visas spēles</button><div className="sj-game-heading"><span>{selected.emoji}</span><div><h2>{selected.name}</h2><p>{selected.genre} · {selected.type} · {selected.device}</p></div></div>
   <div className="sj-game-frame-wrap"><div className="sj-game-frame-top"><span><i/> SPĒLE IETVARĀ</span><a href={selected.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/> Atvērt atsevišķā cilnē</a></div><iframe key={selected.id} className="sj-game-frame" src={selected.url} title={selected.name} allow="fullscreen; autoplay; gamepad; clipboard-read; clipboard-write" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></div>
   <div className="sj-game-launch-note"><AlertTriangle size={16}/><div><b>Ja spēle šeit neielādējas</b><p>Dažas spēles savā serverī aizliedz iegulšanu citās vietnēs. Tad atver to atsevišķā cilnē. Tas nav Savējo konta vai paroles pieprasījums.</p></div></div><p className="sj-game-device-note">{selected.desc}</p><p className="sj-game-device-note">Pārbaudes piezīme: {selected.tested}</p>
  </div>:<>
   <div className="sj-games-toolbar"><div><span className="sj-games-eyebrow">IZVĒLIES SPĒLI</span><h2>Spēļu bibliotēka <small>15 projekti</small></h2></div><label className="sj-games-search"><Search size={16}/><input value={search} onChange={e=>SEARCH(e.target.value)} placeholder="Meklēt spēli…"/></label></div>
   <div className="sj-games-categories">{cats.map(c=><button className={category===c?'active':''} onClick={()=>CAT(c)}>{c}</button>)}</div>
   <div className="sj-games-grid">{filtered.map(g=><article className="sj-game-card" key={g.id}><div className={'sj-game-art '+(g.type==='3D'?'is-3d':'is-2d')}><span>{g.emoji}</span><small>{g.type}</small></div><div className="sj-game-card-copy"><small>{g.genre}</small><h3>{g.name}</h3><p>{g.desc}</p><div className="sj-game-device">{g.device}</div><button onClick={()=>SEL(g)}><Gamepad2 size={15}/> Spēlēt Savējos</button><a href={g.url} target="_blank" rel="noopener noreferrer">Atvērt oriģinālo lapu <ExternalLink size={11}/></a></div></article>)}</div>
   {filtered.length===0&&<div className="sj-games-empty">Nekas netika atrasts. Pamēģini citu nosaukumu.</div>}
  </>}
 </section>
}
