import { jsPDF } from 'jspdf';
import { fcfa, monthLabel, dateLabel, todayISO } from './format.js';

const BLUE = [32, 91, 232];
const INK = [12, 23, 45];
const MUTED = [106, 120, 143];
const LINE = [229, 234, 241];

const TYPE_LABEL = { loyer: 'Loyer', caution: 'Caution reçue', remboursement_caution: 'Restitution de caution' };

function header(doc, owner, title) {
  doc.setFillColor(...BLUE);
  doc.rect(0, 0, 210, 8, 'F');
  doc.setFillColor(...BLUE);
  doc.roundedRect(20, 16, 12, 12, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('LF', 26, 23.5, { align: 'center' });
  doc.setTextColor(...INK);
  doc.setFontSize(15);
  doc.text('LoyerFact', 36, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(owner.name || '', 20, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...MUTED);
  doc.text(owner.address || '', 20, 41);
  if (owner.phone) doc.text(`Tél. ${owner.phone}`, 20, 46);
  doc.setTextColor(...BLUE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(title, 105, 58, { align: 'center' });
  doc.setDrawColor(...BLUE);
  doc.setLineWidth(0.7);
  doc.line(65, 62, 145, 62);
}

function row(doc, y, label, value) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...INK);
  doc.text(label, 22, y);
  doc.setFont('helvetica', 'normal');
  doc.text(String(value ?? ''), 88, y, { maxWidth: 100 });
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.3);
  doc.line(22, y + 3, 188, y + 3);
}

function footer(doc, text) {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(text, 105, 284, { align: 'center', maxWidth: 170 });
    doc.text(`Page ${i} / ${pages}`, 188, 290, { align: 'right' });
  }
}

// Quittance de loyer pour un paiement donné. Retourne { doc, filename }.
export function buildQuittance({ owner, tenant, payment, computed, place = 'Godomey' }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  header(doc, owner, 'QUITTANCE DE LOYER');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...INK);
  doc.text(`N° ${payment.receiptNo}`, 188, 72, { align: 'right' });

  let y = 86;
  const step = 11.5;
  row(doc, y, 'Locataire', tenant.name); y += step;
  row(doc, y, 'Logement', tenant.property); y += step;
  if (payment.type === 'loyer') { row(doc, y, 'Mois couvert', monthLabel(payment.periodMonth)); y += step; }
  row(doc, y, 'Nature du versement', TYPE_LABEL[payment.type] || 'Loyer'); y += step;
  row(doc, y, 'Montant reçu', fcfa(payment.amount)); y += step;
  row(doc, y, 'Mode de paiement', payment.mode); y += step;
  row(doc, y, 'Date du paiement', dateLabel(payment.date)); y += step;
  if (computed) {
    row(doc, y, 'Situation après versement',
      computed.arrears > 0 ? `Impayé : ${fcfa(computed.arrears)}` : computed.arrears < 0 ? `Avance : ${fcfa(-computed.arrears)}` : 'À jour'); y += step;
    row(doc, y, 'Caution détenue', fcfa(computed.cautionHeld)); y += step;
  }

  y += 12;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(...INK);
  doc.text(`Fait à ${place}, le ${dateLabel(payment.date || todayISO())}`, 188, y, { align: 'right' });
  if (owner.signature) {
    doc.addImage(owner.signature, 'PNG', 132, y + 4, 50, 22);
  }
  doc.setFont('helvetica', 'bold');
  doc.text('Signature du bailleur', 157, y + 33, { align: 'center' });

  footer(doc, 'Quittance générée par LoyerFact. Pour une facture normalisée e-MECeF, voir les obligations de la DGI (entreprises assujetties à la TVA ou au régime TPS).');
  return { doc, filename: `Quittance_${payment.receiptNo}_${tenant.name.replace(/\s+/g, '_')}.pdf` };
}

// Historique complet (loyers, cautions, restitutions) d'un locataire.
export function buildHistorique({ owner, tenant, payments, computed }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  header(doc, owner, 'HISTORIQUE DE LOCATION');
  let y = 74;
  [['Locataire', tenant.name], ['Logement', tenant.property], ['Loyer mensuel', fcfa(tenant.monthlyRent)], ['Caution demandée', fcfa(tenant.deposit)]].forEach(([l, v]) => {
    row(doc, y, l, v); y += 9;
  });
  y += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(...BLUE);
  doc.text('Situation à ce jour', 22, y); y += 8;
  const lines = [
    ['Loyers dus (mois écoulés)', fcfa(computed.rentDue)],
    ['Loyers payés', fcfa(computed.rentPaid)],
    [computed.arrears > 0 ? 'Impayé' : 'Avance', fcfa(Math.abs(computed.arrears))],
    ['Caution encaissée', fcfa(computed.cautionPaid)],
    ['Caution restituée', fcfa(computed.cautionRefunded)],
    ['Caution encore détenue', fcfa(computed.cautionHeld)],
  ];
  lines.forEach(([l, v]) => { row(doc, y, l, v); y += 8; });

  y += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(...BLUE);
  doc.text('Détail des versements', 22, y); y += 7;
  doc.setTextColor(...INK);
  doc.setFontSize(9);
  doc.text('Date', 22, y); doc.text('N° quittance', 50, y); doc.text('Nature', 90, y); doc.text('Mois', 130, y); doc.text('Montant', 188, y, { align: 'right' });
  y += 2; doc.setDrawColor(...LINE); doc.line(22, y, 188, y); y += 5.5;
  doc.setFont('helvetica', 'normal');
  payments.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach((p) => {
    if (y > 272) { doc.addPage(); y = 25; }
    doc.text(dateLabel(p.date), 22, y);
    doc.text(p.receiptNo || '', 50, y);
    doc.text(TYPE_LABEL[p.type] || 'Loyer', 90, y);
    doc.text(p.periodMonth ? monthLabel(p.periodMonth) : '-', 130, y);
    doc.text(fcfa(p.amount), 188, y, { align: 'right' });
    y += 6.5;
  });
  if (payments.length === 0) { doc.text('Aucun versement enregistré.', 22, y); }

  footer(doc, `Historique généré le ${dateLabel(todayISO())} par LoyerFact. Document d'information, non certifié par la DGI.`);
  return { doc, filename: `Historique_${tenant.name.replace(/\s+/g, '_')}.pdf` };
}

// Téléchargement fiable (ordinateur, Android, iPhone en mode application).
export function downloadPdf(doc, filename) {
  const blob = doc.output('blob');
  const file = typeof File !== 'undefined' ? new File([blob], filename, { type: 'application/pdf' }) : null;
  if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file], title: filename }).catch(() => openBlob(blob, filename));
    return;
  }
  openBlob(blob, filename);
}

function openBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
