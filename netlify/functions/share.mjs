// Fonction Netlify : enregistre et lit les dossiers locataires partagés (Netlify Blobs).
import { getStore } from '@netlify/blobs';

const TOKEN = /^[a-f0-9]{24,80}$/;

export default async (req) => {
  const store = getStore('loyerfact-shares');

  if (req.method === 'POST') {
    let body;
    try { body = await req.json(); } catch { return Response.json({ error: 'JSON invalide' }, { status: 400 }); }
    const token = String(body.token || '');
    if (!TOKEN.test(token) || !body.snapshot) return Response.json({ error: 'Données invalides' }, { status: 400 });
    await store.setJSON(token, body.snapshot);
    return Response.json({ ok: true });
  }

  if (req.method === 'GET') {
    const token = new URL(req.url).searchParams.get('token') || '';
    if (!TOKEN.test(token)) return Response.json({ error: 'Lien invalide' }, { status: 400 });
    const data = await store.get(token, { type: 'json' });
    if (!data) return Response.json({ error: 'Dossier introuvable' }, { status: 404 });
    return Response.json(data, { headers: { 'Cache-Control': 'no-cache' } });
  }

  return new Response('Méthode non autorisée', { status: 405 });
};

export const config = { path: '/api/share' };
