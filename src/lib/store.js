import { get, set } from 'idb-keyval';

// Toutes les données restent dans le navigateur (IndexedDB) : l'application fonctionne hors ligne.
const KEY = 'loyerfact-v1';

export function emptyDb() {
  return {
    owner: {
      name: 'HOUNGNINOU JEAN',
      address: 'Agassa, Godomey (en face du CEG Agassa), Abomey-Calavi, Bénin',
      phone: '', // numéro du propriétaire (affiché sur les PDF et l'espace locataire)
      pinHash: null,
      pinSalt: null,
      signature: null, // image PNG (data URL) dessinée une seule fois, réutilisée partout
    },
    tenants: [], // { id, name, phone, property, monthlyRent, deposit, startMonth:'YYYY-MM', token }
    payments: [], // { id, tenantId, date, amount, mode, periodMonth, type, receiptNo }
  };
}

export async function loadDb() {
  return (await get(KEY)) || emptyDb();
}

export async function saveDb(db) {
  await set(KEY, db);
}

export function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function randomToken() {
  const a = new Uint8Array(20);
  crypto.getRandomValues(a);
  return [...a].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export async function sha256(text) {
  const bytes = new TextEncoder().encode(text);
  const h = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export function nextReceiptNo(db) {
  const year = new Date().getFullYear();
  const nums = db.payments
    .map((p) => String(p.receiptNo || '').match(/-(\d+)$/))
    .filter(Boolean)
    .map((m) => Number(m[1]));
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `QL-${year}-${String(next).padStart(4, '0')}`;
}
