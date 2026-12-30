import React, { useCallback, useEffect, useState } from 'react';
import { Gamepad2, RefreshCw, ExternalLink, Clock3, Trophy, Monitor, Gamepad, Radio } from 'lucide-react';
import FarmGame from './FarmGame.jsx';

const TABS = [
  ['visi', 'Visi', Gamepad2],
  ['playstation', 'PlayStation', Gamepad],
  ['xbox', 'Xbox', Gamepad2],
  ['pc', 'PC Gaming', Monitor],
  ['nintendo', 'Nintendo', Gamepad],
  ['esports', 'E-sports', Trophy],
  ['straumetaji', 'Straumētāji', Radio]
];

function formatDate(value) {
  if (!value) return 'Jaunums';
  try { return new Intl.DateTimeFormat('lv-LV', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(value)); }
  catch { return ''; }
}

export default function GamingWorld() {
  const [tab, setTab] = useState('visi');
  const [view, setView] = useState('news');
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [failedImages, setFailedImages] = useState({});
  const visibleArticles = articles.filter(article => !failedImages[article.url]);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/gaming-news?category=' + encodeURIComponent(tab), {
        credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Neizdevās ielādēt spēļu jaunumus.');
      setArticles(data.articles || []);
      setUpdatedAt(data.updatedAt || null);
      setFailedImages({});
    } catch (err) { setError(err.message || 'Neizdevās ielādēt spēļu jaunumus.'); }
    finally { if (!silent) setLoading(false); }
  }, [tab]);

  useEffect(() => { if (view === 'news') load(); }, [load, refreshKey, view]);
  useEffect(() => {
    if (view !== 'news') return undefined;
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') load(true); }, 5 * 60 * 1000);
    const onVisible = () => { if (document.visibilityState === 'visible') load(true); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [load, view]);

  return <section className="sj-reading-room sj-gaming-world">
    <header className="sj-gaming-world-hero">
      <div className="sj-gaming-world-hero-copy">
        <span className="sj-gaming-world-kicker">JAUNUMI NO SPĒĻU PASAULES</span>
        <h1>Gaming <em>pasaule</em></h1>
        <p>Jaunākās ziņas par PlayStation, Xbox, PC Gaming, Nintendo, e-sportu un spēļu kopienu — viss vienuviet.</p>
        <div className="sj-gaming-world-stats"><span><Gamepad2 size={16}/> PlayStation · Xbox · Nintendo</span><span><Monitor size={16}/> PC Gaming</span><span><Trophy size={16}/> E-sports un turnīri</span></div>
      </div>
      <div className="sj-gaming-world-hero-photo"><img src="https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=1200&auto=format&fit=crop&q=85" alt="Spēļu dators un izgaismota gaming darba vieta" loading="eager"/></div>
    </header>
    <div className="sj-reading-tabs" role="tablist" aria-label="Gaming pasaules sadaļas">
      <button type="button" role="tab" aria-selected={view === 'news'} className={view === 'news' ? 'active' : ''} onClick={() => setView('news')}><Gamepad2 size={16}/> Spēļu jaunumi</button>
      <button type="button" role="tab" aria-selected={view === 'farm'} className={view === 'farm' ? 'active' : ''} onClick={() => setView('farm')}><span aria-hidden="true">🚜</span> Lauku dzīve</button>
    </div>
    {view === 'farm' ? <div className="sj-reading-content"><FarmGame/></div> : <>
      <div className="sj-reading-tabs" role="tablist" aria-label="Gaming pasaules kategorijas">
        {TABS.map(([id, label, Icon]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}><Icon size={16}/>{label}</button>)}
      </div>
      <div className="sj-reading-content">
        <div className="sj-reading-list-heading"><div><span>JAUNĀKIE SPĒĻU JAUNUMI</span><h2>{TABS.find(item => item[0] === tab)?.[1]}</h2><small>{updatedAt ? 'Atjaunots ' + formatDate(updatedAt) : 'Apkopojam jaunākās ziņas no spēļu nozares avotiem'}</small></div><button type="button" onClick={() => setRefreshKey(v => v + 1)} disabled={loading}><RefreshCw size={16} className={loading ? 'spinning' : ''}/> Atjaunot</button></div>
        {loading && <div className="sj-reading-state"><RefreshCw className="spinning" size={22}/> Ielādē jaunākās spēļu ziņas…</div>}
        {!loading && error && <div className="sj-reading-state error">{error}<button type="button" onClick={() => setRefreshKey(v => v + 1)}>Mēģināt vēlreiz</button></div>}
        {!loading && !error && !articles.length && <div className="sj-reading-state">Pašlaik nav pieejamu jaunumu ar attēliem. Pamēģini vēlāk.</div>}
        {!loading && !error && articles.length > 0 && !visibleArticles.length && <div className="sj-reading-state">Šobrīd neizdevās ielādēt rakstu attēlus. Lūdzu, nospied “Atjaunot”.</div>}
        {!loading && !error && visibleArticles.length > 0 && <div className="sj-reading-articles">{visibleArticles.map((article, index) => <article className={'sj-reading-article-card ' + (index === 0 ? 'featured' : '')} key={article.url}><a className="sj-reading-image" href={article.url} target="_blank" rel="noopener noreferrer"><img src={article.imageUrl} alt={article.title} loading={index < 4 ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer" onError={() => setFailedImages(current => ({...current, [article.url]: true}))}/></a><div className="sj-reading-article-body"><span>{article.source}{article.platform ? ' · ' + article.platform : ''}</span><h3><a href={article.url} target="_blank" rel="noopener noreferrer">{article.title}<ExternalLink size={14}/></a></h3>{article.description && <p className="sj-reading-summary">{article.description}</p>}<small><Clock3 size={12}/>{formatDate(article.publishedAt)}</small></div></article>)}</div>}
        <p className="sj-reading-credit">Ziņu virsraksti, īsie apraksti un attēli tiek iegūti no norādīto izdevēju publiskajām RSS plūsmām. Katras ziņas saite ved uz oriģinālo avotu. Pilns raksta saturs paliek attiecīgā izdevēja vietnē.</p>
      </div>
    </>}
  </section>;
}
