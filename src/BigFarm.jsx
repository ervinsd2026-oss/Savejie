import React from 'react';
import { Sprout, ShieldCheck, ExternalLink } from 'lucide-react';
import './big-farm.css';

const PUBLISHER_URL = 'https://publishers.goodgamestudios.com/';

export default function BigFarm() {
  return (
    <section className="sj-big-farm">
      <header className="sj-big-farm-hero">
        <div className="sj-big-farm-copy">
          <span className="sj-big-farm-kicker"><Sprout size={15} /> SAVĒJO SPĒĻU PASAULE</span>
          <h1>Lielā <em>ferma</em></h1>
          <p>Izveido un attīsti savu saimniecību — sēj, novāc ražu, rūpējies par dzīvniekiem un paplašini savu fermu.</p>
        </div>
      </header>
      <div className="sj-big-farm-stage sj-big-farm-pending">
        <div className="sj-big-farm-pending-card">
          <div className="sj-big-farm-pending-icon"><ShieldCheck size={30} /></div>
          <span>GOODGAME BIG FARM</span>
          <h2>Spēles pieslēgšana tiek sagatavota</h2>
          <p>Goodgame Studios ļauj ievietot spēli mājaslapās, izmantojot oficiālo spēles logu. Vispirms Savējiem jāsaņem publicētāja programmas apstiprinājums. Pēc tam spēle būs pieejama šeit lielā izmērā, nepametot Savējo mājaslapu.</p>
          <a href={PUBLISHER_URL} target="_blank" rel="noopener noreferrer">Goodgame publicētāju programma <ExternalLink size={15} /></a>
        </div>
      </div>
      <p className="sj-big-farm-note">Pēc Goodgame Studios apstiprinājuma šajā vietā tiks ielādēta pilna spēles versija.</p>
    </section>
  );
}
