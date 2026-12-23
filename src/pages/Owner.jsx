import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Receipt, Home, PenLine, Lock, Plus, ArrowLeft, Download, Share2, Copy, Check, Trash2, Pencil, UserPlus, Banknote, Wallet, Settings, Phone,
} from 'lucide-react';
import { loadDb, saveDb, uid, randomToken, sha256, nextReceiptNo } from '../lib/store.js';
import { fcfa, currentYM, todayISO, monthLabel, dateLabel, computeTenant } from '../lib/format.js';
import { buildQuittance, buildHistorique, downloadPdf } from '../lib/pdf.js';
import { publishTenant, shareUrl } from '../lib/share.js';
import SignaturePad from '../components/SignaturePad.jsx';

const MODES = ['Espèces', 'Mobile Money', 'Virement', 'Chèque'];
const TYPES = [
  { v: 'loyer', l: 'Loyer', icon: Banknote },
  { v: 'caution', l: 'Caution reçue', icon: Wallet },
  { v: 'remboursement_caution', l: 'Restitution caution', icon: Receipt },
];
const TYPE_LABEL = { loyer: 'Loyer', caution: 'Caution', remboursement_caution: 'Restitution' };

export default function Owner() {
  const [db, setDb] = useState(null);
  const [unlocked, setUnlocked] = useState(false);
  const [tab, setTab] = useState('home'); // home | sign | settings
  const [openId, setOpenId] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => { loadDb().then(setDb); }, []);

  async function update(mutator) {
    const next = structuredClone(db);
    mutator(next);
    setDb(next);
    await saveDb(next);
    return next;
  }
  function flash(msg) {
    setToast(msg);
    clearTimeout(flash.t);
    flash.t = setTimeout(() => setToast(''), 4200);
  }

  if (!db) return <div className="center"><p className="muted">Chargement…</p></div>;
  if (!unlocked) return <Gate db={db} update={update} onOk={() => setUnlocked(true)} />;

  const openTenant = db.tenants.find((t) => t.id === openId);

  return (
    <div className="owner">
      <header className="owner-top">
        <Link to="/" className="logo small"><span className="logo-mark"><Receipt size={16} strokeWidth={2.4} /></span><span className="logo-text">Loyer<span>Fact</span></span></Link>
        <nav className="tabs">
          <button className={tab === 'home' && !openTenant ? 'tab on' : 'tab'} onClick={() => { setTab('home'); setOpenId(null); }}><Home size={16} /> Accueil</button>
          <button className={tab === 'sign' ? 'tab on' : 'tab'} onClick={() => setTab('sign')}><PenLine size={16} /> Ma signature</button>
          <button className={tab === 'settings' ? 'tab on' : 'tab'} onClick={() => { setTab('settings'); setOpenId(null); }}><Settings size={16} /> Réglages</button>
        </nav>
        <button className="lock" onClick={() => setUnlocked(false)} title="Verrouiller"><Lock size={16} /> Verrouiller</button>
      </header>

      <main className="owner-main">
        {toast && <div className="toast" role="status">{toast}</div>}

        {tab === 'sign' && (
          <SignatureScreen db={db} update={update} onSaved={() => flash('Signature enregistrée. Elle apparaîtra sur vos PDF.')} />
        )}

        {tab === 'settings' && (
          <SettingsScreen db={db} update={update} flash={flash} />
        )}

        {tab === 'home' && !openTenant && (
          <Home2 db={db} update={update} onOpen={(id) => setOpenId(id)} flash={flash} />
        )}

        {tab === 'home' && openTenant && (
          <TenantScreen key={openTenant.id} db={db} tenant={openTenant} update={update} flash={flash} onBack={() => setOpenId(null)} onDeleted={() => setOpenId(null)} />
        )}
      </main>
    </div>
  );
}

// ---------- Accès par code ----------
function Gate({ db, update, onOk }) {
  const isNew = !db.owner.pinHash;
  const [name, setName] = useState(db.owner.name);
  const [address, setAddress] = useState(db.owner.address);
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!/^\d{4,6}$/.test(pin)) return setError('Le code doit contenir 4 à 6 chiffres.');
    if (isNew) {
      if (pin !== pin2) return setError('Les deux codes ne correspondent pas.');
      const salt = randomToken().slice(0, 16);
      const pinHash = await sha256(salt + pin);
      await update((d) => { d.owner.name = name.trim() || d.owner.name; d.owner.address = address.trim(); d.owner.pinSalt = salt; d.owner.pinHash = pinHash; });
      return onOk();
    }
    const hash = await sha256(db.owner.pinSalt + pin);
    if (hash !== db.owner.pinHash) return setError('Code incorrect.');
    onOk();
  }

  return (
    <div className="gate">
      <div className="gate-card">
        <Link to="/" className="logo small"><span className="logo-mark"><Receipt size={16} strokeWidth={2.4} /></span><span className="logo-text">Loyer<span>Fact</span></span></Link>
        <h1>{isNew ? 'Créer votre espace' : 'Bienvenue'}</h1>
        <p className="muted">{isNew ? 'Choisissez un code pour protéger votre tableau de bord.' : 'Entrez votre code pour continuer.'}</p>
        <form onSubmit={submit} className="gate-form">
          {isNew && (
            <>
              <label>Votre nom<input value={name} onChange={(e) => setName(e.target.value)} /></label>
              <label>Adresse de la maison<input value={address} onChange={(e) => setAddress(e.target.value)} /></label>
            </>
          )}
          <label>{isNew ? 'Code (4 à 6 chiffres)' : 'Code'}
            <input className="pin" type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} autoComplete="current-password" autoFocus />
          </label>
          {isNew && <label>Confirmez le code<input className="pin" type="password" inputMode="numeric" value={pin2} onChange={(e) => setPin2(e.target.value)} /></label>}
          {error && <p className="error">{error}</p>}
          <button className="btn btn-dark block" type="submit">{isNew ? 'Créer mon espace' : 'Ouvrir mon espace'}</button>
        </form>
        <p className="muted small">Vos données restent sur cet appareil.</p>
      </div>
    </div>
  );
}

// ---------- Accueil : chiffres + locataires + ajout ----------
function Home2({ db, update, onOpen, flash }) {
  const ym = currentYM();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(emptyTenant(ym));

  const rows = useMemo(() => db.tenants.map((t) => ({ t, c: computeTenant(t, db.payments) })), [db]);
  const totals = useMemo(() => ({
    month: db.payments.filter((p) => p.type === 'loyer' && p.periodMonth === ym).reduce((s, p) => s + Number(p.amount), 0),
    arrears: rows.reduce((s, r) => s + Math.max(r.c.arrears, 0), 0),
    cautions: rows.reduce((s, r) => s + r.c.cautionHeld, 0),
  }), [db, rows, ym]);

  async function addTenant(e) {
    e.preventDefault();
    if (!form.name.trim() || !Number(form.monthlyRent)) return flash('Indiquez au moins le nom et le loyer.');
    await update((d) => {
      d.tenants.push({ id: uid(), name: form.name.trim(), phone: form.phone.trim(), property: form.property.trim() || 'Maison, Godomey', monthlyRent: Number(form.monthlyRent), deposit: Number(form.deposit || 0), startMonth: form.startMonth, token: randomToken() });
    });
    setForm(emptyTenant(ym));
    setAdding(false);
    flash('Locataire ajouté. Ouvrez sa fiche pour enregistrer un paiement.');
  }

  return (
    <>
      <section className="hello">
        <div>
          <p className="eyebrow">Tableau de bord</p>
          <h1>Bonjour {db.owner.name.split(' ')[0]}</h1>
          <p className="muted">Situation au {dateLabel(todayISO())}</p>
        </div>
        <button className="btn btn-dark" onClick={() => setAdding(!adding)}>
          {adding ? 'Fermer' : <><UserPlus size={16} /> Nouveau locataire</>}
        </button>
      </section>

      <section className="kpis">
        <div className="kpi"><span>Locataires</span><strong>{db.tenants.length}</strong></div>
        <div className="kpi"><span>Loyers reçus ce mois</span><strong>{fcfa(totals.month)}</strong></div>
        <div className={totals.arrears > 0 ? 'kpi warn' : 'kpi'}><span>Impayés</span><strong>{fcfa(totals.arrears)}</strong></div>
        <div className="kpi"><span>Cautions détenues</span><strong>{fcfa(totals.cautions)}</strong></div>
      </section>

      {adding && (
        <form className="card form-grid" onSubmit={addTenant}>
          <h2 className="span-2">Nouveau locataire</h2>
          <label>Nom complet<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus /></label>
          <label>Téléphone<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <label>Logement<input value={form.property} onChange={(e) => setForm({ ...form, property: e.target.value })} /></label>
          <label>Mois de début du bail<input type="month" value={form.startMonth} onChange={(e) => setForm({ ...form, startMonth: e.target.value })} /></label>
          <label>Loyer mensuel (FCFA)<input type="number" min="0" value={form.monthlyRent} onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })} /></label>
          <label>Caution demandée (FCFA)<input type="number" min="0" value={form.deposit} onChange={(e) => setForm({ ...form, deposit: e.target.value })} /></label>
          <button className="btn btn-dark span-2" type="submit">Ajouter ce locataire</button>
        </form>
      )}

      <section className="tenant-grid">
        {db.tenants.length === 0 && !adding && (
          <div className="empty card">
            <Plus size={28} />
            <h2>Aucun locataire pour le moment</h2>
            <p className="muted">Ajoutez votre premier locataire pour commencer à enregistrer les loyers.</p>
            <button className="btn btn-dark" onClick={() => setAdding(true)}>Ajouter un locataire</button>
          </div>
        )}
        {rows.map(({ t, c }) => (
          <button key={t.id} className="tenant-card card" onClick={() => onOpen(t.id)}>
            <div className="tc-top">
              <span className="avatar">{t.name.charAt(0).toUpperCase()}</span>
              <div>
                <strong>{t.name}</strong>
                <div className="muted small">{t.property}</div>
              </div>
            </div>
            <div className="tc-row"><span>Loyer</span><b>{fcfa(t.monthlyRent)}</b></div>
            <div className="tc-row"><span>Situation</span>
              {c.arrears > 0 ? <span className="badge bad">Impayé {fcfa(c.arrears)}</span>
                : c.arrears < 0 ? <span className="badge ok">Avance {fcfa(-c.arrears)}</span>
                : <span className="badge ok">À jour</span>}
            </div>
            <span className="tc-go">Ouvrir la fiche <span aria-hidden>→</span></span>
          </button>
        ))}
      </section>
    </>
  );
}

function emptyTenant(ym) {
  return { name: '', phone: '', property: 'Maison, Godomey', monthlyRent: '', deposit: '', startMonth: ym };
}

// ---------- Signature ----------
function SignatureScreen({ db, update, onSaved }) {
  const [sig, setSig] = useState(db.owner.signature);
  const [changed, setChanged] = useState(false);
  async function save() {
    await update((d) => { d.owner.signature = sig; });
    setChanged(false);
    onSaved();
  }
  return (
    <section className="card sign-card">
      <p className="eyebrow">Une seule fois</p>
      <h1>Ma signature</h1>
      <p className="muted">Dessinez votre signature. Elle sera ajoutée automatiquement sur chaque quittance et historique PDF.</p>
      <SignaturePad initial={db.owner.signature} onChange={(v) => { setSig(v); setChanged(true); }} />
      <div className="row-between mt">
        <button className="btn btn-dark" onClick={save} disabled={!sig || !changed}><Check size={16} /> Enregistrer ma signature</button>
        {db.owner.signature && !changed && <span className="badge ok">Signature enregistrée</span>}
      </div>
    </section>
  );
}

// ---------- Réglages : numéros du propriétaire et des locataires ----------
export function cleanPhone(v) {
  return String(v || '').replace(/[^\d+ ]/g, '').replace(/\s+/g, ' ').trim();
}
function validPhone(v) {
  return !v || v.replace(/\D/g, '').length >= 8;
}

function SettingsScreen({ db, update, flash }) {
  const [owner, setOwner] = useState({ name: db.owner.name || '', address: db.owner.address || '', phone: db.owner.phone || '' });
  const [phones, setPhones] = useState(() => Object.fromEntries(db.tenants.map((t) => [t.id, t.phone || ''])));
  const [error, setError] = useState('');

  async function save(e) {
    e.preventDefault();
    setError('');
    const all = [owner.phone, ...Object.values(phones)];
    if (all.some((v) => !validPhone(cleanPhone(v)))) return setError('Un numéro doit contenir au moins 8 chiffres.');
    await update((d) => {
      d.owner.name = owner.name.trim() || d.owner.name;
      d.owner.address = owner.address.trim();
      d.owner.phone = cleanPhone(owner.phone);
      d.tenants.forEach((t) => { if (phones[t.id] !== undefined) t.phone = cleanPhone(phones[t.id]); });
    });
    flash('Réglages enregistrés. Les nouveaux PDF et le lien locataire affichent ces numéros.');
  }

  return (
    <form className="settings" onSubmit={save}>
      <section className="card">
        <p className="eyebrow">Propriétaire</p>
        <h1>Mes coordonnées</h1>
        <p className="muted">Ces informations apparaissent en haut de chaque quittance et sur l'espace locataire.</p>
        <div className="form-grid mt">
          <label>Nom<input value={owner.name} onChange={(e) => setOwner({ ...owner, name: e.target.value })} /></label>
          <label>Téléphone<span className="input-ico"><Phone size={16} /><input type="tel" inputMode="tel" placeholder="+229 97 00 00 00" value={owner.phone} onChange={(e) => setOwner({ ...owner, phone: e.target.value })} /></span></label>
          <label className="span-2">Adresse de la maison<input value={owner.address} onChange={(e) => setOwner({ ...owner, address: e.target.value })} /></label>
        </div>
      </section>

      <section className="card">
        <p className="eyebrow">Locataires</p>
        <h2>Numéros de téléphone</h2>
        <p className="muted">Modifiez le numéro de chaque locataire. Le numéro reste visible dans sa fiche.</p>
        {db.tenants.length === 0 && <p className="muted mt">Aucun locataire pour le moment. Ajoutez-en depuis l'accueil.</p>}
        <div className="phone-list">
          {db.tenants.map((t) => (
            <div key={t.id} className="phone-row">
              <div>
                <strong>{t.name}</strong>
                <div className="muted small">{t.property}</div>
              </div>
              <span className="input-ico"><Phone size={16} /><input type="tel" inputMode="tel" placeholder="Numéro" value={phones[t.id] ?? ''} onChange={(e) => setPhones({ ...phones, [t.id]: e.target.value })} /></span>
            </div>
          ))}
        </div>
      </section>

      {error && <p className="error">{error}</p>}
      <div className="row-between">
        <p className="muted small">Les numéros sont enregistrés sur cet appareil.</p>
        <button className="btn btn-dark" type="submit"><Check size={16} /> Enregistrer les réglages</button>
      </div>
    </form>
  );
}

// ---------- Fiche locataire ----------
function TenantScreen({ db, tenant, update, flash, onBack, onDeleted }) {
  const c = computeTenant(tenant, db.payments);
  const payments = db.payments.filter((p) => p.tenantId === tenant.id).sort((a, b) => b.date.localeCompare(a.date));
  const [form, setForm] = useState({ type: 'loyer', date: todayISO(), amount: tenant.monthlyRent, periodMonth: currentYM(), mode: MODES[0] });
  const [last, setLast] = useState(null); // dernier paiement enregistré, pour téléchargement immédiat
  const [editing, setEditing] = useState(false);
  const [edit, setEdit] = useState({ ...tenant });
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const link = shareUrl(tenant.token);

  async function addPayment(e) {
    e.preventDefault();
    if (!Number(form.amount)) return flash('Indiquez un montant.');
    const receiptNo = nextReceiptNo(db);
    const payment = {
      id: uid(), tenantId: tenant.id, date: form.date, amount: Number(form.amount), mode: form.mode,
      periodMonth: form.type === 'loyer' ? form.periodMonth : '', type: form.type, receiptNo,
    };
    const next = await update((d) => { d.payments.push(payment); });
    const after = computeTenant(tenant, next.payments);
    setLast({ payment, computed: after });
    flash(`Paiement enregistré : quittance ${receiptNo}.`);
    setForm({ ...form, amount: tenant.monthlyRent });
  }

  function downloadReceipt(payment, computed) {
    const { doc, filename } = buildQuittance({ owner: db.owner, tenant, payment, computed: computed ?? computeTenant(tenant, db.payments.filter((p) => p.date <= payment.date || p.id === payment.id)) });
    downloadPdf(doc, filename);
  }
  function downloadHistory() {
    const { doc, filename } = buildHistorique({ owner: db.owner, tenant, payments, computed: c });
    downloadPdf(doc, filename);
  }

  async function removePayment(id) {
    if (!window.confirm('Supprimer ce paiement ? Cette action est définitive.')) return;
    await update((d) => { d.payments = d.payments.filter((x) => x.id !== id); });
    if (last && last.payment.id === id) setLast(null);
  }

  async function saveEdit(e) {
    e.preventDefault();
    await update((d) => {
      const t = d.tenants.find((x) => x.id === tenant.id);
      Object.assign(t, { name: edit.name, phone: edit.phone, property: edit.property, monthlyRent: Number(edit.monthlyRent), deposit: Number(edit.deposit), startMonth: edit.startMonth });
    });
    setEditing(false);
    flash('Fiche mise à jour.');
  }

  async function removeTenant() {
    if (!window.confirm(`Supprimer ${tenant.name} et tous ses paiements ?`)) return;
    await update((d) => { d.tenants = d.tenants.filter((x) => x.id !== tenant.id); d.payments = d.payments.filter((x) => x.tenantId !== tenant.id); });
    onDeleted();
  }

  async function share() {
    setBusy(true);
    try {
      await publishTenant(db.owner, tenant, db.payments);
      flash('Dossier publié. Envoyez le lien à votre locataire.');
    } catch (err) {
      flash(`${err.message}. Réessayez quand vous êtes connecté.`);
    } finally { setBusy(false); }
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2200); }
    catch { flash('Copiez le lien affiché ci-dessous.'); }
  }

  return (
    <>
      <button className="back" onClick={onBack}><ArrowLeft size={16} /> Tous les locataires</button>

      <section className="hello">
        <div>
          <p className="eyebrow">Fiche locataire</p>
          <h1>{tenant.name}</h1>
          <p className="muted">{tenant.property} · loyer {fcfa(tenant.monthlyRent)} · bail depuis {monthLabel(tenant.startMonth)}</p>
        </div>
        <div className="actions-row">
          <button className="btn btn-ghost" onClick={downloadHistory}><Download size={16} /> Historique PDF</button>
          <button className="btn btn-dark" onClick={share} disabled={busy}><Share2 size={16} /> {busy ? 'Publication…' : 'Publier le lien locataire'}</button>
        </div>
      </section>

      <section className="kpis">
        <div className="kpi"><span>Mois écoulés</span><strong>{c.monthsDue}</strong></div>
        <div className="kpi"><span>Loyers payés</span><strong>{fcfa(c.rentPaid)}</strong></div>
        <div className={c.arrears > 0 ? 'kpi warn' : 'kpi'}><span>{c.arrears > 0 ? 'Impayé' : 'Avance ou à jour'}</span><strong>{fcfa(Math.abs(c.arrears))}</strong></div>
        <div className="kpi"><span>Caution détenue</span><strong>{fcfa(c.cautionHeld)}</strong><small className="muted">sur {fcfa(c.cautionDue)}</small></div>
      </section>

      <section className="link-box card">
        <div>
          <strong>Lien du locataire</strong>
          <p className="muted small">Il voit son historique et sa caution. Publiez le dossier après chaque paiement.</p>
        </div>
        <div className="link-row">
          <code>{link}</code>
          <button className="btn btn-ghost small" onClick={copyLink}>{copied ? <><Check size={15} /> Copié</> : <><Copy size={15} /> Copier</>}</button>
        </div>
      </section>

      <div className="two-col">
        <form className="card form-grid" onSubmit={addPayment}>
          <h2 className="span-2">Enregistrer un versement</h2>
          <div className="type-chips span-2">
            {TYPES.map(({ v, l, icon: Icon }) => (
              <button type="button" key={v} className={form.type === v ? 'chip on' : 'chip'} onClick={() => setForm({ ...form, type: v, amount: v === 'loyer' ? tenant.monthlyRent : form.amount })}>
                <Icon size={15} /> {l}
              </button>
            ))}
          </div>
          <label>Date<input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
          <label>Montant (FCFA)<input type="number" min="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label>
          {form.type === 'loyer' && <label>Mois couvert<input type="month" value={form.periodMonth} onChange={(e) => setForm({ ...form, periodMonth: e.target.value })} /></label>}
          <label>Mode de paiement<select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>{MODES.map((m) => <option key={m}>{m}</option>)}</select></label>
          <button className="btn btn-dark span-2" type="submit"><Receipt size={16} /> Enregistrer et générer la quittance</button>

          {last && (
            <div className="done span-2">
              <Check size={18} />
              <span>Quittance <strong>{last.payment.receiptNo}</strong> prête.</span>
              <button type="button" className="btn btn-dark small" onClick={() => downloadReceipt(last.payment, last.computed)}><Download size={15} /> Télécharger le PDF</button>
            </div>
          )}
        </form>

        <section className="card">
          <div className="row-between">
            <h2>Fiche</h2>
            <button className="btn btn-ghost small" onClick={() => { setEdit({ ...tenant }); setEditing(!editing); }}><Pencil size={14} /> {editing ? 'Fermer' : 'Modifier'}</button>
          </div>
          {!editing && (
            <ul className="facts">
              <li><span>Téléphone</span>{tenant.phone || '—'}</li>
              <li><span>Caution demandée</span>{fcfa(tenant.deposit)}</li>
              <li><span>Caution restituée</span>{fcfa(c.cautionRefunded)}</li>
              <li><span>Début du bail</span>{monthLabel(tenant.startMonth)}</li>
            </ul>
          )}
          {editing && (
            <form onSubmit={saveEdit} className="form-stack">
              <label>Nom<input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
              <label>Téléphone<input value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></label>
              <label>Logement<input value={edit.property} onChange={(e) => setEdit({ ...edit, property: e.target.value })} /></label>
              <label>Loyer (FCFA)<input type="number" value={edit.monthlyRent} onChange={(e) => setEdit({ ...edit, monthlyRent: e.target.value })} /></label>
              <label>Caution (FCFA)<input type="number" value={edit.deposit} onChange={(e) => setEdit({ ...edit, deposit: e.target.value })} /></label>
              <label>Début du bail<input type="month" value={edit.startMonth} onChange={(e) => setEdit({ ...edit, startMonth: e.target.value })} /></label>
              <button className="btn btn-dark" type="submit">Enregistrer</button>
              <button type="button" className="btn btn-ghost danger" onClick={removeTenant}><Trash2 size={14} /> Supprimer ce locataire</button>
            </form>
          )}
        </section>
      </div>

      <section className="card">
        <h2>Historique des versements</h2>
        {payments.length === 0 && <p className="muted">Aucun versement pour le moment.</p>}
        {payments.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Date</th><th>Quittance</th><th>Nature</th><th>Mois</th><th>Mode</th><th className="r">Montant</th><th></th></tr></thead>
              <tbody>
                {payments.map((x) => (
                  <tr key={x.id}>
                    <td>{dateLabel(x.date)}</td>
                    <td>{x.receiptNo}</td>
                    <td><span className={`badge ${x.type === 'loyer' ? 'ok' : 'info'}`}>{TYPE_LABEL[x.type]}</span></td>
                    <td>{x.periodMonth ? monthLabel(x.periodMonth) : '—'}</td>
                    <td>{x.mode}</td>
                    <td className="r">{fcfa(x.amount)}</td>
                    <td className="actions">
                      <button className="btn btn-ghost small" onClick={() => downloadReceipt(x)}><Download size={14} /> PDF</button>
                      <button className="btn btn-ghost small danger" onClick={() => removePayment(x.id)}><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
