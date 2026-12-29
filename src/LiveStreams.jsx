import React, { useCallback, useEffect, useState } from 'react';
import './LiveStreams.css';
import { Radio, RefreshCw, ExternalLink, Users, Gamepad2, Twitch, Youtube } from 'lucide-react';

const PLATFORMS = [['visi','Visas'],['twitch','Twitch'],['youtube','YouTube'],['tiktok','TikTok']];
const platformName = p => p === 'youtube' ? 'YouTube' : p === 'twitch' ? 'Twitch' : 'TikTok';

export default function LiveStreams() {
  const [platform, setPlatform] = useState('visi');
  const [streams, setStreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [configured, setConfigured] = useState({twitch:false,youtube:false,tiktok:false});

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/live-streams?platform=' + encodeURIComponent(platform), {cache:'no-store', headers:{accept:'application/json'}});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Neizdevās ielādēt tiešraides.');
      setStreams(data.streams || []);
      setUpdatedAt(data.updatedAt || null);
      setConfigured(data.configured || {});
    } catch (e) { setError(e.message || 'Neizdevās ielādēt tiešraides.'); }
    finally { if (!silent) setLoading(false); }
  }, [platform]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') load(true); }, 5 * 60 * 1000);
    const visible = () => { if (document.visibilityState === 'visible') load(true); };
    document.addEventListener('visibilitychange', visible);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', visible); };
  }, [load]);

  const shown = streams.filter(s => platform === 'visi' || s.platform === platform);
  return <section className="sj-reading-room sj-live-streams">
    <header className="sj-reading-hero"><div className="sj-reading-hero-icon"><Radio size={25}/></div><div><span>ATRODI SAVU NĀKAMO SKATĀMO</span><h1>Spēļu tiešraides</h1><p>Atrodi spēļu straumētājus un ar vienu klikšķi dodies uz tiešraidi tās platformā.</p></div></header>
    <div className="sj-reading-tabs" role="tablist" aria-label="Tiešraižu platformas">
      {PLATFORMS.map(([id,label]) => <button key={id} type="button" role="tab" aria-selected={platform===id} className={platform===id?'active':''} onClick={()=>setPlatform(id)}>{id==='twitch'?<Twitch size={16}/>:id==='youtube'?<Youtube size={16}/>:id==='tiktok'?<Radio size={16}/>:<Gamepad2 size={16}/>} {label}</button>)}
    </div>
    <div className="sj-reading-content">
      <div className="sj-reading-list-heading"><div><span>AKTĪVĀS TIEŠRAIDES</span><h2>{PLATFORMS.find(p=>p[0]===platform)?.[1]}</h2><small>{updatedAt ? 'Pēdējā pārbaude: '+new Intl.DateTimeFormat('lv-LV',{hour:'2-digit',minute:'2-digit',day:'numeric',month:'long'}).format(new Date(updatedAt)) : 'Meklējam pašlaik aktīvos straumētājus'}</small></div><button type="button" onClick={()=>load()} disabled={loading}><RefreshCw size={16} className={loading?'spinning':''}/> Atjaunot</button></div>
      {loading && <div className="sj-reading-state"><RefreshCw size={22} className="spinning"/> Meklējam tiešraides…</div>}
      {!loading && error && <div className="sj-reading-state error">{error}<button onClick={()=>load()}>Mēģināt vēlreiz</button></div>}
      {!loading && !error && shown.length>0 && <div className="sj-reading-articles">{shown.map((s,i)=><article className={'sj-reading-article-card '+(i===0?'featured':'')} key={s.id}><a className="sj-reading-image" href={s.url} target="_blank" rel="noopener noreferrer"><img src={s.imageUrl} alt={s.title} loading={i<4?'eager':'lazy'}/><span className="sj-live-badge">● TIEŠRAIDĒ</span></a><div className="sj-reading-article-body"><span>{platformName(s.platform)}{s.game?' · '+s.game:''}</span><h3><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}<ExternalLink size={14}/></a></h3>{s.description&&<p className="sj-reading-summary">{s.description}</p>}<small>{s.viewers!=null?<><Users size={12}/>{Number(s.viewers).toLocaleString('lv-LV')} skatītāji</>: 'Aktīva tiešraide'} <a className="sj-live-open" href={s.url} target="_blank" rel="noopener noreferrer">Skatīties tiešraidi <ExternalLink size={12}/></a></small></div></article>)}</div>}
      {!loading && !error && !shown.length && <div className="sj-reading-state">{Object.values(configured).some(Boolean)?'Pašlaik neatrodam aktīvas tiešraides šajā platformā.':'Automātiskā straumju meklēšana vēl nav pieslēgta. Twitch un YouTube pieprasa oficiālo API piekļuves atslēgas; TikTok publisko LIVE straumju vispārēja meklēšana nav pieejama ar atvērtu publisku API.'}</div>}
      <p className="sj-reading-credit">Savējie apkopo publiski pieejamu tiešraižu informāciju. Nospiežot uz kartītes vai pogas, atvērsies straumētāja oriģinālā lapa Twitch, YouTube vai TikTok. Video netiek atskaņots Savējos.</p>
    </div>
  </section>;
}
