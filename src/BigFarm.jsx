import React from 'react';
import { Sprout, ExternalLink, Play } from 'lucide-react';
import './big-farm.css';

const GAME_URL = 'https://bigfarm.goodgamestudios.com/';

export default function BigFarm() {
  return (
    <section className="sj-big-farm">
      <a className="sj-big-farm-launch" href={GAME_URL} target="_blank" rel="noopener noreferrer" aria-label="Spēlēt Lielo fermu Goodgame Big Farm oficiālajā mājaslapā">
        <div className="sj-big-farm-launch-art">
          <div className="sj-big-farm-launch-glow" />
          <span className="sj-big-farm-kicker"><Sprout size={15} /> SAVĒJO SPĒĻU PASAULE</span>
          <div className="sj-big-farm-launch-copy">
            <span className="sj-big-farm-original">GOODGAME BIG FARM</span>
            <h1>Lielā <em>ferma</em></h1>
            <p>Izveido savu saimniecību, audzē dzīvniekus, novāc ražu, attīsti ēkas un iepazīsties ar citiem spēlētājiem!</p>
          </div>
          <span className="sj-big-farm-play"><Play size={18} fill="currentColor" /> SPĒLĒT TAGAD <ExternalLink size={16} /></span>
        </div>
        <div className="sj-big-farm-launch-footer">
          <span>Spēle atvērsies Goodgame Big Farm oficiālajā mājaslapā.</span>
          <span className="sj-big-farm-launch-hint">Nospied, lai dotos uz spēli <ExternalLink size={13} /></span>
        </div>
      </a>
    </section>
  );
}
