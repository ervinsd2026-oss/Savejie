import React, { useCallback, useEffect, useState } from 'react';
import { Gamepad2, RefreshCw, ExternalLink, Clock3, Trophy, Monitor, Gamepad, Cpu, Users, Radio, Newspaper } from 'lucide-react';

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
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [failedImages, setFailedImages] = useState({});

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/gaming-news?category=' + encodeURIComponent(tab), {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { accept: 'application/json' }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Neizdevās ielādēt spēļu jaunumus.');
      setArticles(data.articles || []);
      setUpdatedAt(data.updatedAt || null);
      setFailedImages({});
    } catch (err) {
      setError(err.message || 'Neizdevās ielādēt spēļu jaunumus.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [tab]);

  useEffect(() => { load(); }, [load, refreshKey]);

  // Atjauno atvērto sadaļu ik pēc piecām minūtēm un pēc atgriešanās pārlūkā.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') load(true);
    }, 5 * 60 * 1000);
    const onVisible = () => { if (document.visibilityState === 'visible') load(true); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [load]);

  return <section className="sj-reading-room sj-gaming-world">
    <header className="sj-reading-hero">
      <div className="sj-reading-hero-icon"><Gamepad2 size={25}/></div>
      <div><span>JAUNUMI NO SPĒĻU PASAULES</span><h1>Gaming pasaule</h1><p>Jaunākās ziņas par konsolēm, datorspēlēm, turnīriem un spēļu kopienu.</p></div>
    </header>
    <div className="sj-reading-tabs" role="tablist" aria-label="Gaming pasaules kategorijas">
      {TABS.map(([id, label, Icon]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}><Icon size={16}/>{label}</button>)}
    </div>
    <div className="sj-reading-content">
      <div className="sj-reading-list-heading">
        <div><span>JAUNĀKIE SPĒĻU JAUNUMI</span><h2>{TABS.find(item => item[0] === tab)?.[1]}</h2><small>{updatedAt ? 'Atjaunots ' + formatDate(updatedAt) : 'Apkopojam jaunākās ziņas no spēļu nozares avotiem'}</small></div>
        <button type="button" onClick={() => setRefreshKey(v => v + 1)} disabled={loading}><RefreshCw size={16} className={loading ? 'spinning' : ''}/> Atjaunot</button>
      </div>
      {loading && <div className="sj-reading-state"><RefreshCw className="spinning" size={22}/> Ielādē jaunākās spēļu ziņas…</div>}
      {!loading && error && <div className="sj-reading-state error">{error}<button type="button" onClick={() => setRefreshKey(v => v + 1)}>Mēģināt vēlreiz</button></div>}
      {!loading && !error && !articles.length && <div className="sj-reading-state">Pašlaik šajā kategorijā nav pieejamu jaunumu. Pamēģini vēlāk.</div>}
      {!loading && !error && articles.length > 0 && <div className="sj-reading-articles">{articles.map((article, index) => <article className={'sj-reading-article-card ' + (index === 0 ? 'featured' : '')} key={article.url}>
        {article.imageUrl && !failedImages[article.url] ? <a className="sj-reading-image" href={article.url} target="_blank" rel="noopener noreferrer"><img src={article.imageUrl} alt={article.title} loading={index < 4 ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer" onError={() => setFailedImages(current => ({...current, [article.url]: true}))}/></a> : <a className="sj-reading-image sj-reading-image-placeholder" href={article.url} target="_blank" rel="noopener noreferrer"><Gamepad2 size={28}/><span>{article.source || 'Gaming jaunumi'}</span><small>Attēls šim rakstam nav pieejams</small></a>}
        <div className="sj-reading-article-body"><span>{article.source}{article.platform ? ' · ' + article.platform : ''}</span><h3><a href={article.url} target="_blank" rel="noopener noreferrer">{article.title}<ExternalLink size={14}/></a></h3>{article.description && <p className="sj-reading-summary">{article.description}</p>}<small><Clock3 size={12}/>{formatDate(article.publishedAt)}</small></div>
      </article>)}</div>}
      <p className="sj-reading-credit">Ziņu virsraksti, īsie apraksti un attēli tiek iegūti no norādīto izdevēju publiskajām RSS plūsmām. Katras ziņas saite ved uz oriģinālo avotu. Pilns raksta saturs paliek attiecīgā izdevēja vietnē.</p>
    </div>
  </section>;
}
