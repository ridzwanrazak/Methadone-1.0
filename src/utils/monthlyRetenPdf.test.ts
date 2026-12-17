import test from 'node:test';
import assert from 'node:assert/strict';
import {createSeedDatabase, DEMO_TODAY_ISO} from '../data/seedData';
import {
  buildMonthlyRetenPdfFilename,
  createMonthlyRetenPdfDocument,
  sanitizePdfText,
} from './monthlyRetenPdf';

test('buildMonthlyRetenPdfFilename and sanitizePdfText normalize output cleanly', () => {
  assert.equal(
    buildMonthlyRetenPdfFilename('2026-11'),
    'Ringkasan_Reten_Bulanan_KKM_2026-11.pdf'
  );
  assert.equal(sanitizePdfText('Cicir ≥ 3 bulan — baki −12 ml (≤ 5 ml)'), 'Cicir >= 3 bulan - baki -12 ml (<= 5 ml)');
});

test('createMonthlyRetenPdfDocument generates a valid A4 printable PDF with clinic reten data', () => {
  const db = createSeedDatabase();
  const {doc, filename, report, stockReport} = createMonthlyRetenPdfDocument(db, {
    yearMonth: '2026-11',
    generatedDateIso: DEMO_TODAY_ISO,
    preparedBy: 'Pn. Nurul Huda (PF)',
    checkedBy: 'En. Faizal (PPP)',
    approvedBy: 'Dr. Norazlin (MO)',
  });

  assert.equal(filename, 'Ringkasan_Reten_Bulanan_KKM_2026-11.pdf');
  assert.equal(report.reten24A.retentionRatePercent, 77.8);
  assert.equal(stockReport.closingBalanceMl, 1951);

  const pageSize = doc.internal.pageSize;
  assert.ok(Math.abs(pageSize.getWidth() - 210) < 0.5);
  assert.ok(Math.abs(pageSize.getHeight() - 297) < 0.5);
  assert.ok(doc.getNumberOfPages() >= 1);

  const pdfBytes = new Uint8Array(doc.output('arraybuffer'));
  const header = String.fromCharCode(...pdfBytes.slice(0, 5));
  assert.equal(header, '%PDF-');
  assert.ok(pdfBytes.byteLength > 1500);
});

test('createMonthlyRetenPdfDocument paginates cleanly when monthly registrations list is large', () => {
  const db = createSeedDatabase();
  const templatePatient = db.patients[0];
  for (let i = 1; i <= 25; i += 1) {
    db.patients.push({
      ...templatePatient,
      id: `pt-extra-${i}`,
      methadoneId: `MTH-2026-9${String(i).padStart(2, '0')}`,
      icNumber: `900101-04-${String(5000 + i)}`,
      name: `Pesakit Ujian ${i}`,
      registrationDate: '2026-11-15',
    });
  }

  const {doc, report} = createMonthlyRetenPdfDocument(db, {
    yearMonth: '2026-11',
    generatedDateIso: DEMO_TODAY_ISO,
  });

  assert.equal(report.newRegistrationsInMonth.length, 26);
  assert.ok(doc.getNumberOfPages() >= 2);
});
