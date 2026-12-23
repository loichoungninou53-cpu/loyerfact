// Publication d'un instantané du dossier locataire pour le lien de partage.
// Les données sont envoyées à une fonction Netlify qui les range dans Netlify Blobs.
import { computeTenant } from './format.js';

export function buildSnapshot(owner, tenant, payments) {
  const computed = computeTenant(tenant, payments);
  return {
    owner: { name: owner.name, address: owner.address, phone: owner.phone || '' },
    tenant: { name: tenant.name, property: tenant.property, monthlyRent: tenant.monthlyRent, deposit: tenant.deposit, startMonth: tenant.startMonth },
    payments: payments
      .filter((p) => p.tenantId === tenant.id)
      .map(({ date, amount, mode, periodMonth, type, receiptNo }) => ({ date, amount, mode, periodMonth, type, receiptNo })),
    computed,
    updatedAt: new Date().toISOString(),
  };
}

export async function publishTenant(owner, tenant, payments) {
  const res = await fetch('/api/share', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: tenant.token, snapshot: buildSnapshot(owner, tenant, payments) }),
  });
  if (!res.ok) throw new Error('Publication impossible (vérifiez la connexion)');
  return true;
}

export function shareUrl(token) {
  return `${window.location.origin}/locataire/${token}`;
}
