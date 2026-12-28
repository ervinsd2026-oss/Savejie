import React, { useEffect, useMemo, useState } from 'react';
import { Newspaper, RefreshCw, ExternalLink, Clock3, Sparkles, Sun, Moon, Heart, Trophy, Globe2, MapPin, Clapperboard, BookOpen, Cpu } from 'lucide-react';

const TABS = [
  ['visi', 'Visi', Newspaper], ['latvija', 'Latvijā', MapPin], ['riga', 'Rīga', MapPin], ['pasaule', 'Pasaulē', Globe2],
  ['sports', 'Sports', Trophy], ['izklaide', 'Izklaide', Clapperboard], ['kultura', 'Kultūra', BookOpen],
  ['dzive', 'Dzīve', Heart], ['tehnologijas', 'Tehnoloģijas', Cpu], ['horoskopi', 'Horoskopi', Sparkles]
];

const SIGNS = [
  ['Auns','♈','21.03.–19.04.'],['Vērsis','♉','20.04.–20.05.'],['Dvīņi','♊','21.05.–20.06.'],
  ['Vēzis','♋','21.06.–22.07.'],['Lauva','♌','23.07.–22.08.'],['Jaunava','♍','23.08.–22.09.'],
  ['Svari','♎','23.09.–22.10.'],['Skorpions','♏','23.10.–21.11.'],['Strēlnieks','♐','22.11.–21.12.'],
  ['Mežāzis','♑','22.12.–19.01.'],['Ūdensvīrs','♒','20.01.–18.02.'],['Zivis','♓','19.02.–20.03.']
];
const HOROSCOPE_LINES = [
  ['Šodien vari pamanīt iespēju, kurai iepriekš pagāji garām. Nesteidzies — mierīgs lēmums būs vērtīgāks par spontānu soli.','Saruna ar tuvu cilvēku var palīdzēt paskatīties uz kādu jautājumu no cita skatpunkta.','Ieplāno nelielu pauzi un atvēli laiku tam, kas tev patiesi patīk.'],
  ['Dienas noskaņa mudina sakārtot iesāktos darbus un pabeigt vienu svarīgu lietu.','Atklāta un laipna saruna var atrisināt nelielu pārpratumu.','Labs brīdis pastaigai, atpūtai un spēku atjaunošanai.'],
  ['Esi ziņkārīgs — jauna ideja var rasties pavisam ikdienišķā situācijā.','Pievērs uzmanību cilvēkiem, kuri piedāvā palīdzību vai labu padomu.','Nepārpildi dienu ar pienākumiem; atstāj vietu spontānam priekam.'],
  ['Šodien vairāk iegūsi, ja uzticēsies savai pieredzei un rīkosies soli pa solim.','Neliels uzmanības apliecinājums var uzlabot gan tavu, gan otra cilvēka dienu.','Mājīga vide un mierīgs vakars palīdzēs atgūt līdzsvaru.']
];
const dateKey = date => Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
function horoscopeFor(index, day) { const lines = HOROSCOPE_LINES[(day + index * 3) % HOROSCOPE_LINES.length]; return { day: lines[0], love: lines[1], wellbeing: lines[2] }; }
function formatDate(value) { try { return new Intl.DateTimeFormat('lv-LV', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(value)); } catch { return ''; } }

export default function ReadingRoom() {
  const [tab, setTab] = useState('visi');
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [selectedSign, setSelectedSign] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [failedImages, setFailedImages] = useState({});
  const today = useMemo(() => new Date(), [refreshKey]);
  const day = dateKey(today);

  useEffect(() => {
    if (tab === 'horoskopi') return;
    let alive = true;
    setLoading(true); setError('');
    fetch('/api/reading-room?category=' + encodeURIComponent(tab), { credentials: 'same-origin', headers: { accept: 'application/json' } })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Neizdevās ielādēt jaunumus.'); return data; })
      .then(data => { if (!alive) return; setArticles(data.articles || []); setUpdatedAt(data.updatedAt || null); })
      .catch(err => { if (alive) setError(err.message || 'Neizdevās ielādēt jaunumus.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [tab, refreshKey]);

  return <section className="sj-reading-room">
    <header className="sj-reading-hero">
      <div className="sj-reading-hero-icon"><Newspaper size={25}/></div>
      <div><span>LASI, UZZINI, IEDVESMOJIES</span><h1>Lasītava</h1><p>Jaunākās ziņas un ikdienas horoskops vienuviet.</p></div>
    </header>
    <div className="sj-reading-tabs" role="tablist" aria-label="Lasītavas kategorijas">
      {TABS.map(([id, label, Icon]) => <button key={id} type="button" className={tab === id ? 'active' : ''} onClick={() => setTab(id)}><Icon size={16}/>{label}</button>)}
    </div>
    {tab === 'horoskopi' ? <div className="sj-horoscope-layout">
      <div className="sj-horoscope-heading"><div><span>ŠODIENAS IESKATS</span><h2>Horoskops</h2><p>{new Intl.DateTimeFormat('lv-LV', { weekday: 'long', day: 'numeric', month: 'long' }).format(today)}</p></div><div className="sj-horoscope-moon">✦</div></div>
      <div className="sj-horoscope-grid">{SIGNS.map(([name, symbol, dates], index) => <button key={name} type="button" className={'sj-horoscope-sign ' + (selectedSign === index ? 'active' : '')} onClick={() => setSelectedSign(index)}><span>{symbol}</span><b>{name}</b><small>{dates}</small></button>)}</div>
      <article className="sj-horoscope-reading"><div className="sj-horoscope-reading-top"><span>{SIGNS[selectedSign][1]} {SIGNS[selectedSign][0]}</span><small>IZKLAIDĒJOŠAI LASĪŠANAI</small></div><h3>Tava dienas prognoze</h3><p>{horoscopeFor(selectedSign, day).day}</p><div className="sj-horoscope-topics"><div><Heart size={17}/><b>Attiecības</b><p>{horoscopeFor(selectedSign, day).love}</p></div><div><Sun size={17}/><b>Pašsajūta</b><p>{horoscopeFor(selectedSign, day).wellbeing}</p></div></div><small className="sj-horoscope-disclaimer">Horoskops ir izklaidējošs saturs, nevis zinātniska prognoze.</small></article>
    </div> : <div className="sj-reading-content">
      <div className="sj-reading-list-heading"><div><span>JAUNĀKAIS SATURS</span><h2>{TABS.find(item => item[0] === tab)?.[1]}</h2><small>{updatedAt ? 'Atjaunots ' + formatDate(updatedAt) : 'Ziņas no LSM RSS plūsmām'}</small></div><button type="button" onClick={() => setRefreshKey(v => v + 1)} disabled={loading}><RefreshCw size={16} className={loading ? 'spinning' : ''}/> Atjaunot</button></div>
      {loading && <div className="sj-reading-state"><RefreshCw className="spinning" size={22}/> Ielādē jaunākās ziņas…</div>}
      {!loading && error && <div className="sj-reading-state error">{error}<button type="button" onClick={() => setRefreshKey(v => v + 1)}>Mēģināt vēlreiz</button></div>}
      {!loading && !error && !articles.length && <div className="sj-reading-state">Pašlaik šajā sadaļā nav pieejamu ziņu. Pamēģini vēlāk.</div>}
      {!loading && !error && articles.length > 0 && <div className="sj-reading-articles">{articles.map((article, index) => <article className={'sj-reading-article-card ' + (index === 0 ? 'featured' : '')} key={article.url}>
        {article.imageUrl && !failedImages[article.url] ? <a className="sj-reading-image" href={article.url} target="_blank" rel="noopener noreferrer"><img src={article.imageUrl} alt={article.title} loading={index < 4 ? 'eager' : 'lazy'} decoding="async" referrerPolicy="same-origin" onError={() => setFailedImages(current => ({...current, [article.url]: true}))}/>{article.videoUrl && <span className="sj-reading-video-tag">▶ Video</span>}</a> : <a className="sj-reading-image sj-reading-image-placeholder" href={article.url} target="_blank" rel="noopener noreferrer"><Newspaper size={28}/><span>{article.source || (tab === 'riga' ? 'LSM · Rīga' : 'LSM · Jaunumi')}</span><small>Attēls šim rakstam nav pieejams</small></a>}
        <div className="sj-reading-article-body"><span>{article.source}</span><h3><a href={article.url} target="_blank" rel="noopener noreferrer">{article.title}<ExternalLink size={14}/></a></h3>{article.description && <p className="sj-reading-summary">{article.description}</p>}<small>{article.publishedAt ? <><Clock3 size={12}/>{formatDate(article.publishedAt)}</> : 'LSM jaunums'}{article.videoUrl && <a className="sj-reading-video-link" href={article.videoUrl} target="_blank" rel="noopener noreferrer">Skatīties video <ExternalLink size={11}/></a>}</small></div>
      </article>)}</div>}
      <p className="sj-reading-credit">Ziņu virsraksti, attēli un saites: LSM.lv. Attēli tiek rādīti, ja tie ir iekļauti LSM RSS plūsmā. Atverot virsrakstu, lasīsi oriģinālo rakstu LSM vietnē.</p>
    </div>}
  </section>;
}
