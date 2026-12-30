import React from 'react';
import { ExternalLink, Sprout } from 'lucide-react';
import './big-farm.css';

const GAME_URL = 'https://lp.bigfarm.goodgamestudios.com/?lp=bdlp';

export default function BigFarm() {
  return (
    <section className="sj-big-farm">
      <header className="sj-big-farm-hero">
        <div className="sj-big-farm-copy">
          <span className="sj-big-farm-kicker"><Sprout size={15} /> SAVĒJO SPĒĻU PASAULE</span>
          <h1>Lielā <em>ferma</em></h1>
          <p>Izveido un attīsti savu saimniecību — sēj, novāc ražu, rūpējies par dzīvniekiem un paplašini savu fermu.</p>
        </div>
        <a className="sj-big-farm-open" href={GAME_URL} target="_blank" rel="noopener noreferrer">
          Atvērt atsevišķā logā <ExternalLink size={16} />
        </a>
      </header>
      <div className="sj-big-farm-stage">
        <iframe
          title="Goodgame Big Farm — Lielā ferma"
          src={GAME_URL}
          width="800"
          height="600"
          loading="lazy"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
      <p className="sj-big-farm-note">Spēle darbojas Goodgame Studios vidē. Vari spēlēt šeit un jebkurā brīdī atgriezties Savējos, izmantojot lapas izvēlni.</p>
    </section>
  );
}
