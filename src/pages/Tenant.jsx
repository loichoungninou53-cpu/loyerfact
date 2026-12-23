import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Receipt, Wallet, Clock, ShieldCheck, Phone } from 'lucide-react';
import { fcfa, monthLabel, dateLabel, computeTenant } from '../lib/format.js';

const TYPE_LABEL = { loyer: 'Loyer', caution: 'Caution reçue', remboursement_caution: 'Restitution de caution' };

export default function Tenant() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    fetch(`/api/share?token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Lien introuvable');
        return r.json();
      })
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message));
    return () => { alive = false; };
  }, [token]);

  if (error) {
    return (
      <div className="gate">
        <div className="gate-card">
          <Link to="/" className="logo small"><span className="logo-mark"><Receipt size={16} strokeWidth={2.4} /></span><span className="logo-text">Loyer<span>Fact</span></span></Link>
          <h1>Lien introuvable</h1>
          <p className="muted">{error}. Demandez à votre propriétaire de vous envoyer un lien à jour.</p>
        </div>
      </div>
    );
  }
  if (!data) return <div className="center"><p className="muted">Chargement de votre dossier…</p></div>;

  const tenant = { ...data.tenant, id: 'me' };
  const payments = data.payments.map((p) => ({ ...p, tenantId: 'me' }));
  const c = computeTenant(tenant, payments);
  const rows = [...data.payments].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="tenant-page">
      <header className="owner-top">
        <Link to="/" className="logo small"><span className="logo-mark"><Receipt size={16} strokeWidth={2.4} /></span><span className="logo-text">Loyer<span>Fact</span></span></Link>
        <span className="muted small"><Clock size={14} /> Mis à jour le {dateLabel(data.updatedAt?.slice(0, 10))}</span>
      </header>

      <main className="owner-main">
        <section className="hello">
          <div>
            <p className="eyebrow">Espace locataire</p>
            <h1>Bonjour {data.tenant.name}</h1>
            <p className="muted">{data.tenant.property} · {data.owner.address}</p>
          </div>
        </section>

        {data.owner.phone && (
          <a className="contact-card" href={`tel:${data.owner.phone.replace(/\s+/g, '')}`}>
            <span className="feature-ico"><Phone size={22} strokeWidth={2.1} /></span>
            <span><strong>Contacter le propriétaire</strong><small>{data.owner.phone}</small></span>
          </a>
        )}

        <section className="kpis">
          <div className="kpi"><span>Loyer mensuel</span><strong>{fcfa(data.tenant.monthlyRent)}</strong></div>
          <div className="kpi"><span>Loyers payés</span><strong>{fcfa(c.rentPaid)}</strong></div>
          <div className={c.arrears > 0 ? 'kpi warn' : 'kpi'}><span>{c.arrears > 0 ? 'Reste à payer' : 'Avance ou à jour'}</span><strong>{fcfa(Math.abs(c.arrears))}</strong></div>
          <div className="kpi"><span>Caution détenue</span><strong>{fcfa(c.cautionHeld)}</strong><small className="muted">sur {fcfa(c.cautionDue)}</small></div>
        </section>

        <section className="card">
          <div className="row-between">
            <h2><ShieldCheck size={20} /> Mon historique</h2>
            <span className="muted small">Consultation en ligne</span>
          </div>
          {rows.length === 0 && <p className="muted">Aucun versement enregistré pour le moment.</p>}
          {rows.length > 0 && (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Date</th><th>Quittance</th><th>Nature</th><th>Mois</th><th className="r">Montant</th></tr></thead>
                <tbody>
                  {rows.map((x, i) => (
                    <tr key={i}>
                      <td>{dateLabel(x.date)}</td>
                      <td>{x.receiptNo}</td>
                      <td><span className={`badge ${x.type === 'loyer' ? 'ok' : 'info'}`}>{TYPE_LABEL[x.type]}</span></td>
                      <td>{x.periodMonth ? monthLabel(x.periodMonth) : '—'}</td>
                      <td className="r">{fcfa(x.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="muted small mt"><Wallet size={14} /> Pour recevoir une quittance PDF signée, adressez-vous à votre propriétaire.</p>
        </section>
      </main>
    </div>
  );
}
