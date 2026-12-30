import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Sprout, Coins, Star, ShoppingBasket, Shovel, RefreshCw, Store, Warehouse } from 'lucide-react';
import './farm-game.css';

const CROPS = {
  wheat: { name: 'Kvieši', emoji: '🌾', growSeconds: 120, sell: 8, seed: 4 },
  carrot: { name: 'Burkāni', emoji: '🥕', growSeconds: 240, sell: 14, seed: 7 },
  corn: { name: 'Kukurūza', emoji: '🌽', growSeconds: 420, sell: 24, seed: 12 }
};
const SEED_KEYS = { wheat: 'wheat_seed', carrot: 'carrot_seed', corn: 'corn_seed' };
const fmt = seconds => seconds <= 0 ? 'Gatavs!' : seconds >= 60 ? Math.ceil(seconds / 60) + ' min' : seconds + ' s';

export default function FarmGame() {
  const [farm, setFarm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [tool, setTool] = useState('plant');
  const [crop, setCrop] = useState('wheat');
  const [now, setNow] = useState(Date.now());

  const load = useCallback(async () => {
    setError('');
    try {
      const response = await fetch('/api/farm/state', { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Neizdevās ielādēt fermu.');
      setFarm(data.farm);
    } catch (err) { setError(err.message || 'Neizdevās ielādēt fermu.'); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);

  const run = useCallback(async (action, extra = {}) => {
    if (busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch('/api/farm/action', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ action, ...extra }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Darbību neizdevās izpildīt.');
      setFarm(data.farm); setNotice(data.message || 'Darbība izpildīta!');
    } catch (err) { setError(err.message || 'Darbību neizdevās izpildīt.'); }
    finally { setBusy(false); }
  }, [busy]);

  const inventory = farm?.inventory || {};
  const levelNeed = [0,40,100,190,310,470,680,940,1260,1650][farm?.level || 1] || 1650;
  const progress = farm ? Math.min(100, (farm.xp / levelNeed) * 100) : 0;
  const selectedCrop = CROPS[crop];

  const plotInfo = useMemo(() => (farm?.plots || []).map(plot => {
    const cropInfo = plot.crop ? CROPS[plot.crop] : null;
    const remaining = cropInfo && plot.plantedAt ? Math.max(0, Math.ceil((Date.parse(plot.plantedAt) + cropInfo.growSeconds * 1000 - now) / 1000)) : 0;
    return { ...plot, cropInfo, remaining, ready: !!cropInfo && remaining === 0 };
  }), [farm, now]);

  const onPlot = plot => {
    if (busy) return;
    if (tool === 'harvest') {
      if (!plot.crop) { setNotice('Šis lauciņš vēl nav apsēts.'); return; }
      if (!plot.ready) { setNotice('Raža vēl aug — ' + fmt(plot.remaining) + '.'); return; }
      run('harvest', { plotId: plot.id });
    } else {
      if (plot.crop) { setNotice(plot.ready ? 'Raža ir gatava! Izvēlies novākšanas rīku.' : 'Šajā lauciņā vēl aug raža.'); return; }
      run('plant', { plotId: plot.id, crop });
    }
  };

  if (!farm && !error) return <div className="sj-farm-message">{<RefreshCw size={15} className="spinning"/>} Ielādē tavu fermu…</div>;
  if (!farm) return <div className="sj-farm-message error">{error} <button type="button" onClick={load}>Mēģināt vēlreiz</button></div>;

  return <section className="sj-farm-game">
    <div className="sj-farm-head">
      <div className="sj-farm-title"><span className="sj-farm-mark">🚜</span><div><h2>Tava lauku saimniecība</h2><p>Katrs lauciņš glabā savu ražas progresu arī tad, kad esi prom.</p></div></div>
      <div className="sj-farm-stats"><span className="sj-farm-stat"><Coins size={15}/> {farm.coins} monētas</span><span className="sj-farm-stat"><Star size={15}/> {farm.level}. līmenis · {farm.xp} XP</span></div>
    </div>
    <div className="sj-farm-progress"><span style={{width: progress + '%'}}/></div>
    <p className="sj-farm-hint">Līdz nākamajam līmenim: {Math.max(0, levelNeed - farm.xp)} XP</p>
    <div className="sj-farm-toolbar">
      <button type="button" className={tool === 'plant' ? 'active' : ''} onClick={() => setTool('plant')}><Sprout size={15}/> Sēt</button>
      <button type="button" className={tool === 'harvest' ? 'active' : ''} onClick={() => setTool('harvest')}><Shovel size={15}/> Novākt</button>
      <button type="button" onClick={load} disabled={busy}><RefreshCw size={15}/> Atjaunot</button>
    </div>
    {tool === 'plant' && <div className="sj-farm-toolbar" aria-label="Izvēlies sēklas">{Object.entries(CROPS).map(([id,item]) => <button key={id} type="button" className={crop === id ? 'active' : ''} onClick={() => setCrop(id)}>{item.emoji} {item.name} · {inventory[SEED_KEYS[id]] || 0}</button>)}</div>}
    <div className="sj-farm-scene">
      <div className="sj-farm-sky"/><span className="sj-farm-cloud" style={{left:'12%'}}>☁️</span><span className="sj-farm-cloud" style={{left:'58%',top:'13%'}}>☁️</span><span className="sj-farm-sun">☀️</span>
      <span className="sj-farm-scene-label">🌻 SAIMNIECĪBA “SAVĒJIE”</span>
      <div className="sj-farm-landscape" style={{gridTemplateColumns:'repeat(' + Math.min(5, Math.max(3, Math.ceil(Math.sqrt(farm.plots.length)))) + ',minmax(0,1fr))'}}>
        {plotInfo.map(plot => <button key={plot.id} type="button" className={'sj-farm-plot ' + (!plot.crop ? 'empty' : '') + (plot.ready ? ' ready' : '')} onClick={() => onPlot(plot)} disabled={busy} aria-label={'Lauciņš ' + plot.id + (plot.crop ? ', ' + CROPS[plot.crop].name : ', tukšs')}>
          <span className="crop-art">{plot.crop ? (plot.ready ? plot.cropInfo.emoji : '🌱') : '＋'}</span>
          <small>{plot.crop ? (plot.ready ? 'Gatavs!' : fmt(plot.remaining)) : 'Tukšs lauks'}</small>
        </button>)}
      </div>
      <div className="sj-farm-landmark-row"><span>🌳 🏡</span><span>🐔 🐄 🐑</span><span>🌲 🪵</span></div>
    </div>
    <div className="sj-farm-panels">
      <div className="sj-farm-panel"><h3><Warehouse size={17}/> Noliktava</h3><div className="sj-farm-inventory">
        {Object.entries(CROPS).map(([id,item]) => <span className="sj-farm-item" key={id}>{item.emoji} {item.name}: {inventory[id] || 0}</span>)}
        {Object.entries(CROPS).map(([id,item]) => <span className="sj-farm-item" key={id + '-seed'}>🌱 {item.name} sēklas: {inventory[SEED_KEYS[id]] || 0}</span>)}
      </div></div>
      <div className="sj-farm-panel"><h3><Store size={17}/> Sēklu veikals</h3><div className="sj-farm-shop">
        {Object.entries(CROPS).map(([id,item]) => <div className="sj-farm-shop-row" key={id}><span>{item.emoji} {item.name} sēklas · {item.seed} 🪙</span><button type="button" disabled={busy || farm.coins < item.seed * 5} onClick={() => run('buy-seeds',{crop:id,amount:5})}>Pirkt 5</button></div>)}
      </div></div>
      <div className="sj-farm-panel"><h3><ShoppingBasket size={17}/> Ražas tirgus</h3><div className="sj-farm-shop">
        {Object.entries(CROPS).map(([id,item]) => <div className="sj-farm-shop-row" key={id}><span>{item.emoji} {item.name}: {inventory[id] || 0} · {item.sell} 🪙/gab.</span><button type="button" disabled={busy || !(inventory[id] > 0)} onClick={() => run('sell',{crop:id,amount:Math.min(10,inventory[id] || 0)})}>Pārdot līdz 10</button></div>)}
      </div></div>
      <div className="sj-farm-panel"><h3>🌱 Fermas paplašināšana</h3><p className="sj-farm-hint">Atver papildu lauciņu, lai audzētu vairāk ražas. Pašlaik: {farm.plots.length}/25.</p><button className="sj-farm-action" type="button" disabled={busy || farm.plots.length >= 25} onClick={() => run('expand')}>Paplašināt · {80 + Math.max(0,farm.plots.length-9)*35} 🪙</button></div>
    </div>
    {(notice || error) && <p className={'sj-farm-message' + (error ? ' error' : '')} role="status">{error || notice}</p>}
    <p className="sj-farm-hint">Raža aug pēc servera laika. Monētas, inventārs, līmenis un darbības tiek saglabātas tavā Savējo kontā.</p>
  </section>;
}
