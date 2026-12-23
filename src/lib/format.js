// Formatage et calculs (loyers, cautions, soldes).

export function fcfa(n) {
  const v = Math.round(Number(n) || 0);
  return v.toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ') + ' FCFA';
}

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function currentYM() {
  return todayISO().slice(0, 7);
}

export function monthLabel(ym) {
  if (!ym) return '';
  const [y, m] = ym.split('-').map(Number);
  const s = new Date(y, m - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function dateLabel(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

// Nombre de mois entre deux "YYYY-MM" (inclus).
export function monthsBetween(startYM, endYM) {
  const [sy, sm] = startYM.split('-').map(Number);
  const [ey, em] = endYM.split('-').map(Number);
  return (ey - sy) * 12 + (em - sm) + 1;
}

// Calcule la situation d'un locataire à partir de ses paiements.
export function computeTenant(tenant, payments) {
  const mine = payments.filter((p) => p.tenantId === tenant.id);
  const sum = (arr) => arr.reduce((s, p) => s + Number(p.amount || 0), 0);
  const ym = currentYM();
  const validStart = /^\d{4}-(0[1-9]|1[0-2])$/.test(tenant.startMonth || '') && tenant.startMonth <= ym;
  const monthsDue = validStart ? monthsBetween(tenant.startMonth, ym) : 0;
  const rentDue = monthsDue * Number(tenant.monthlyRent || 0);
  const rentPaid = sum(mine.filter((p) => p.type === 'loyer'));
  const cautionPaid = sum(mine.filter((p) => p.type === 'caution'));
  const cautionRefunded = sum(mine.filter((p) => p.type === 'remboursement_caution'));
  const cautionDue = Number(tenant.deposit || 0);
  return {
    monthsDue,
    rentDue,
    rentPaid,
    // positif = impayé ; négatif = avance
    arrears: rentDue - rentPaid,
    cautionDue,
    cautionPaid,
    cautionRefunded,
    cautionHeld: cautionPaid - cautionRefunded,
    cautionMissing: Math.max(cautionDue - cautionPaid, 0),
  };
}
