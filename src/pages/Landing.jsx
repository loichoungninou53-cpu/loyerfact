import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight, Receipt, PenLine, Calculator, ShieldCheck, Share2, Smartphone, WifiOff,
  MapPin, Navigation, Building2, Landmark, Clock, Wallet, UserPlus, Banknote,
} from 'lucide-react';

const MAP_EMBED = 'https://www.google.com/maps?q=CEG+Agassa+Godomey+B%C3%A9nin&output=embed';
const MAP_LINK = 'https://www.google.com/maps/search/?api=1&query=CEG+Agassa+Godomey+B%C3%A9nin';

// Prépare les icônes SVG : chaque tracé se dessine quand la section entre dans l'écran.
function prepIcons(el) {
  el.querySelectorAll('svg').forEach((svg) => {
    svg.classList.add('ico-anim');
    svg.querySelectorAll('path,rect,circle,line,polyline,polygon').forEach((p, i) => {
      p.setAttribute('pathLength', '1');
      p.style.transitionDelay = `${0.12 + i * 0.1}s`;
    });
  });
}

function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        prepIcons(e.target);
        requestAnimationFrame(() => e.target.classList.add('in'));
        io.unobserve(e.target);
      });
    }, { threshold: 0.15 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

function Logo() {
  return (
    <Link to="/" className="logo">
      <span className="logo-mark"><Receipt size={18} strokeWidth={2.4} /></span>
      <span className="logo-text">Loyer<span>Fact</span></span>
    </Link>
  );
}

const FEATURES = [
  { icon: Calculator, title: 'Calcul automatique', text: 'Loyers dus, impayés, avances et cautions se mettent à jour à chaque versement.' },
  { icon: Receipt, title: 'Quittances PDF', text: 'Une quittance numérotée par paiement, prête à télécharger ou partager en un geste.' },
  { icon: PenLine, title: 'Signature unique', text: 'Dessinez votre signature une seule fois. Elle apparaît sur chaque document.' },
  { icon: Wallet, title: 'Cautions suivies', text: 'Caution demandée, encaissée, restituée et encore détenue, toujours à jour.' },
  { icon: Share2, title: 'Lien pour le locataire', text: 'Chaque locataire reçoit un lien personnel pour voir son historique et sa caution.' },
  { icon: Smartphone, title: 'Installable', text: "Ajoutez LoyerFact à l'écran d'accueil de votre téléphone, comme une application." },
  { icon: WifiOff, title: 'Hors ligne', text: 'Enregistrez vos paiements sans connexion. Vos données restent sur votre appareil.' },
  { icon: ShieldCheck, title: 'Accès protégé', text: 'Un code à 4-6 chiffres protège votre tableau de bord sur chaque appareil.' },
];

const STEPS = [
  { n: '01', icon: UserPlus, title: 'Ajoutez vos locataires', text: 'Nom, téléphone, logement, loyer, caution et mois de début du bail.' },
  { n: '02', icon: Banknote, title: 'Enregistrez les versements', text: 'Loyer, caution ou restitution : le solde se recalcule seul.' },
  { n: '03', icon: Share2, title: 'Partagez le dossier', text: 'Envoyez le lien personnel au locataire. Il consulte son historique.' },
];

export default function Landing() {
  useReveal();
  const [menu, setMenu] = useState(false);
  const ticker = useRef(['Quittances PDF', 'Cautions suivies', 'Historique automatique', 'Signature unique', 'Lien locataire', 'Installable & hors ligne']);

  return (
    <div className="landing">
      <header className="header">
        <div className="nav-wrap">
          <Logo />
          <nav className={menu ? 'navigation open' : 'navigation'}>
            <a href="#fonctions" onClick={() => setMenu(false)}>Fonctions</a>
            <a href="#methode" onClick={() => setMenu(false)}>Utilisation</a>
            <a href="#maison" onClick={() => setMenu(false)}>La maison</a>
            <a href="#acces" onClick={() => setMenu(false)}>Accès</a>
          </nav>
          <Link to="/espace" className="nav-cta">Espace propriétaire <ArrowUpRight size={15} /></Link>
          <button className="menu-btn" onClick={() => setMenu(!menu)} aria-label="Menu">{menu ? '×' : '☰'}</button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-pattern" aria-hidden />
        <div className="hero-glow" aria-hidden />
        <div className="hero-content">
          <div className="kicker"><span className="pulse" /> Godomey · Abomey-Calavi · Bénin</div>
          <h1 className="hero-title">
            Vos loyers, <span>clairs</span> et <span className="accent">signés.</span>
          </h1>
          <p className="hero-lead">Quittances, cautions et historique, sans papier.</p>
          <p className="hero-text">
            LoyerFact calcule les impayés et les cautions à votre place, produit une quittance PDF signée
            à chaque versement, et donne à chaque locataire un lien pour suivre son dossier.
          </p>
          <div className="hero-actions">
            <Link to="/espace" className="btn btn-dark">Ouvrir mon espace <span className="btn-ico"><ArrowUpRight size={16} /></span></Link>
            <a href="#acces" className="btn-plain">J'ai un lien locataire</a>
          </div>
          <figure className="demo reveal">
            <div className="demo-bar"><i /><i /><i /><span>Démo · LoyerFact</span></div>
            <video src="/video/loyerfact-demo.mp4" poster="/video/poster.jpg" autoPlay muted loop playsInline preload="metadata" aria-label="Démonstration de LoyerFact" />
          </figure>
        </div>
        <div className="hero-word" aria-hidden>LOYERFACT</div>
      </section>

      <div className="ticker" aria-hidden>
        <div className="ticker-track">
          {[...ticker.current, ...ticker.current].map((t, i) => (
            <span key={i}>{t} <b>✦</b></span>
          ))}
        </div>
      </div>

      <section id="fonctions" className="section">
        <div className="section-head reveal">
          <p className="eyebrow">Fonctions</p>
          <h2>Tout ce qu'il faut pour <em>gérer la location</em></h2>
          <p className="muted">Un outil simple, pensé pour un propriétaire qui veut des comptes justes et des documents propres.</p>
        </div>
        <div className="feature-grid">
          {FEATURES.map(({ icon: Icon, title, text }, i) => (
            <article key={title} className="feature reveal" style={{ transitionDelay: `${(i % 4) * 80}ms` }}>
              <span className="feature-ico"><Icon size={22} strokeWidth={2.1} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="methode" className="section alt">
        <div className="section-head reveal">
          <p className="eyebrow">Utilisation</p>
          <h2>Trois gestes, <em>pas plus</em></h2>
        </div>
        <div className="steps">
          {STEPS.map((s, i) => (
            <div key={s.n} className="step reveal" style={{ transitionDelay: `${i * 120}ms` }}>
              <span className="step-n">{s.n}</span>
              <span className="feature-ico"><s.icon size={22} strokeWidth={2.1} /></span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="maison" className="section">
        <div className="section-head reveal">
          <p className="eyebrow">La maison</p>
          <h2>Située à Agassa, <em>à Godomey</em></h2>
          <p className="muted">Repère : la maison se trouve en face du CEG Agassa.</p>
        </div>
        <div className="locate reveal">
          <div className="locate-info">
            <span className="feature-ico big"><MapPin size={26} /></span>
            <h3>Agassa, Godomey</h3>
            <p className="muted">En face du CEG Agassa, dans la commune d'Abomey-Calavi, au Bénin.</p>
            <ul className="locate-list">
              <li><Navigation size={16} /> Repère : CEG Agassa (en face)</li>
              <li><Building2 size={16} /> Maison en location</li>
              <li><Landmark size={16} /> Commune d'Abomey-Calavi</li>
              <li><Clock size={16} /> Visites sur rendez-vous</li>
            </ul>
            <a className="btn btn-dark" href={MAP_LINK} target="_blank" rel="noreferrer">Ouvrir dans Google Maps <span className="btn-ico"><ArrowUpRight size={16} /></span></a>
          </div>
          <div className="map-frame">
            <iframe title="Carte : CEG Agassa, Godomey" src={MAP_EMBED} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
        </div>
      </section>

      <section id="acces" className="section access-wrap">
        <div className="access reveal">
          <div className="access-card dark">
            <ShieldCheck size={28} />
            <h2>Propriétaire</h2>
            <p>Gérez locataires, paiements, cautions et quittances depuis votre espace protégé par code.</p>
            <Link className="btn btn-light" to="/espace">Espace propriétaire <span className="btn-ico"><ArrowUpRight size={16} /></span></Link>
          </div>
          <div className="access-card">
            <Share2 size={28} />
            <h2>Locataire</h2>
            <p>Votre propriétaire vous a envoyé un lien personnel ? Ouvrez-le pour voir votre historique et votre caution.</p>
            <p className="small muted">Le lien ressemble à : <code>/locataire/…</code></p>
          </div>
        </div>
      </section>

      <footer className="footer">
        <Logo />
        <span className="muted small">LoyerFact · Godomey, Bénin · Les quittances ne remplacent pas une facture e-MECeF pour les entreprises assujetties.</span>
      </footer>
    </div>
  );
}
