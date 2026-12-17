import test from 'node:test';
import assert from 'node:assert/strict';
import {createSeedDatabase, DEMO_TODAY_ISO} from '../data/seedData';
import {
  buildIndividualAttendanceReport,
  buildMonthlySummaryReport,
  buildPatientRecordPrintSummary,
  buildPsychotropicStockReport,
  buildReportCsvRows,
  buildRiskAndDefaulterReport,
  formatMonthLabelMalay,
  getMonthDays,
} from './reportGenerators';

test('Month helpers compute calendar days and Malay month labels accurately', () => {
  assert.equal(getMonthDays('2026-11'), 30);
  assert.equal(getMonthDays('2024-02'), 29); // leap year
  assert.equal(getMonthDays('2026-02'), 28);
  assert.equal(formatMonthLabelMalay('2026-11'), 'November 2026');
  assert.equal(formatMonthLabelMalay('2026-05'), 'Mei 2026');
});

test('buildMonthlySummaryReport aggregates Reten 24A/24B and monthly dispensing totals', () => {
  const db = createSeedDatabase();
  const report = buildMonthlySummaryReport(db, '2026-11');

  assert.equal(report.monthLabel, 'November 2026');
  assert.equal(report.reten24A.totalRegistered, 8);
  assert.equal(report.reten24A.retentionRatePercent, 77.8);
  assert.equal(report.newRegistrationsInMonth.length, 1); // pt-04 registered 2026-11-20
  assert.equal(report.dispensingCount, 5);
  assert.equal(report.uniquePatientsDispensed, 5);
  assert.equal(report.totalDispensedMg, 315); // 60+30+110+45+70
  assert.equal(report.totalSyrupMl, 63); // 12+6+22+9+14
  assert.equal(report.urineTestsInMonth, 4);
  assert.equal(report.urinePositiveInMonth, 2); // pt-02 and pt-04
});

test('buildIndividualAttendanceReport maps DOT, Split-Dose, and DBB covered days on 1..N calendar grid', () => {
  const db = createSeedDatabase();
  // Add a 3-day DBB dispense on 2026-11-10 for pt-01 to verify DBB* day expansion
  db.dispensingRecords.push({
    id: 'disp-test-dbb',
    patientId: 'pt-01',
    date: '2026-11-10',
    time: '09:00',
    mode: 'DBB',
    doseMg: 60,
    dbbDays: 2,
    totalDispensedMg: 180,
    syrupVolumeMl: 36,
    dilutedToMl: 50,
    missedDaysBeforeVisit: 0,
    intoxicationScreened: true,
    heldDueToIntoxication: false,
    dispensedBy: db.clinic.activeOfficer,
    witnessedBy: db.clinic.activeWitness,
  });

  const report = buildIndividualAttendanceReport(db, 'pt-01', '2026-11');
  assert.ok(report);
  assert.equal(report.daysInMonth, 30);
  assert.equal(report.calendarCells.length, 30);
  assert.equal(report.calendarCells[9].code, 'DBB'); // day 10
  assert.equal(report.calendarCells[10].code, 'DBB*'); // day 11 covered
  assert.equal(report.calendarCells[11].code, 'DBB*'); // day 12 covered
  assert.equal(report.calendarCells[25].code, 'DOT'); // day 26
  assert.equal(report.coveredDays, 4);
  assert.equal(report.attendedVisits, 2);
  assert.equal(report.totalSyrupMl, 48); // 36 + 12
});

test('buildPsychotropicStockReport computes opening/received/dispensed/closing balances', () => {
  const db = createSeedDatabase();
  const report = buildPsychotropicStockReport(db, '2026-11');

  assert.equal(report.openingBalanceMl, 0);
  assert.equal(report.totalReceivedMl, 2000);
  assert.equal(report.totalDispensedMl, 49); // 12+6+22+9
  assert.equal(report.closingBalanceMl, 1951);
  assert.equal(report.entries.length, 5);
  assert.equal(report.keyLogs.length, 2);
});

test('buildRiskAndDefaulterReport flags missed doses, expired Rx, pending HIV, QTc, and Cicir', () => {
  const db = createSeedDatabase();
  const report = buildRiskAndDefaulterReport(db, DEMO_TODAY_ISO);

  assert.equal(report.totalActive, 7);
  assert.equal(report.totalCicir, 1);
  assert.ok(report.rows.some((r) => r.patient.id === 'pt-02' && r.category === 'Luput Dos'));
  assert.ok(report.rows.some((r) => r.patient.id === 'pt-06' && r.category === 'Preskripsi Tamat'));
  assert.ok(report.rows.some((r) => r.patient.id === 'pt-04' && r.category === 'Makmal / QTc'));
  assert.ok(report.rows.some((r) => r.patient.id === 'pt-05' && r.category === 'Makmal / QTc'));
  assert.ok(report.rows.some((r) => r.patient.id === 'pt-08' && r.category === 'Cicir'));

  const csv = buildReportCsvRows('monthly', db, '2026-11', 'pt-01', DEMO_TODAY_ISO);
  assert.equal(csv.filename, 'Laporan_Bulanan_KKM_2026-11.csv');
  assert.ok(csv.rows.length > 10);
});

test('buildPatientRecordPrintSummary builds A4 profile, dose history, and treatment status summary', () => {
  const db = createSeedDatabase();

  const sureshSummary = buildPatientRecordPrintSummary(db, 'pt-05', DEMO_TODAY_ISO);
  assert.ok(sureshSummary);
  assert.equal(sureshSummary.patient.methadoneId, 'MTH-2023-112');
  assert.equal(sureshSummary.totalVisits, 1);
  assert.equal(sureshSummary.totalDispensedMg, 110);
  assert.equal(sureshSummary.totalSyrupMl, 22);
  assert.equal(sureshSummary.qtcEvaluation.status, 'amaran');
  assert.ok(sureshSummary.clinicalWarnings.some((w) => w.includes('QTc Sempadan')));
  assert.equal(sureshSummary.upcomingAppointments.length, 1);

  const rizalSummary = buildPatientRecordPrintSummary(db, 'pt-02', DEMO_TODAY_ISO);
  assert.ok(rizalSummary);
  assert.equal(rizalSummary.missedDays, 3);
  assert.equal(rizalSummary.missedDoseGuidance.recommendedDoseMg, 35);
  assert.ok(rizalSummary.clinicalWarnings.some((w) => w.includes('Tertinggal 3 Hari')));
});
