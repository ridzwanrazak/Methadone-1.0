import type {
  AppointmentRecord,
  BloodAndScreeningRecord,
  DispensingRecord,
  KeyMovementLog,
  MethaCareDatabase,
  Patient,
  StockLedgerEntry,
  UrineDrugRecord,
} from '../types/methadone';
import {
  calculateMissedDoseProtocol,
  computeReten24A,
  computeReten24B,
  daysBetween,
  evaluateQTCInterval,
  getRecommendedFollowUpCadence,
  getRecommendedUrinePhase,
  isPrescriptionExpired,
  type MissedDoseRecommendation,
  type QtcEvaluation,
  type Reten24ASummary,
  type Reten24BSummary,
} from './clinicalRules';

export type OfficialReportType =
  | 'monthly'
  | 'individual_attendance'
  | 'lab_urine'
  | 'psychotropic'
  | 'audit_defaulters';

const MALAY_MONTHS = [
  'Januari',
  'Februari',
  'Mac',
  'April',
  'Mei',
  'Jun',
  'Julai',
  'Ogos',
  'September',
  'Oktober',
  'November',
  'Disember',
] as const;

export function getMonthDays(yearMonth: string): number {
  const [yStr, mStr] = yearMonth.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return 30;
  }
  return new Date(year, month, 0).getDate();
}

export function formatMonthLabelMalay(yearMonth: string): string {
  const [yStr, mStr] = yearMonth.split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  if (!Number.isFinite(year) || monthIndex < 0 || monthIndex > 11) {
    return yearMonth;
  }
  return `${MALAY_MONTHS[monthIndex]} ${year}`;
}

export interface MonthlySummaryReport {
  yearMonth: string;
  monthLabel: string;
  reten24A: Reten24ASummary;
  reten24B: Reten24BSummary;
  newRegistrationsInMonth: Patient[];
  dispensingCount: number;
  uniquePatientsDispensed: number;
  dotCount: number;
  dbbCount: number;
  splitDoseCount: number;
  heldCount: number;
  totalDispensedMg: number;
  totalSyrupMl: number;
  urineTestsInMonth: number;
  urinePositiveInMonth: number;
  bloodTestsInMonth: number;
  appointmentsInMonth: number;
}

export function buildMonthlySummaryReport(
  db: MethaCareDatabase,
  yearMonth: string
): MonthlySummaryReport {
  const reten24A = computeReten24A(db.patients);
  const reten24B = computeReten24B(db.patients, db.bloodRecords);
  const monthRecords = db.dispensingRecords.filter((r) => r.date.startsWith(yearMonth));

  const uniquePatients = new Set<string>();
  let dotCount = 0;
  let dbbCount = 0;
  let splitDoseCount = 0;
  let heldCount = 0;
  let totalDispensedMg = 0;
  let totalSyrupMl = 0;

  for (const r of monthRecords) {
    uniquePatients.add(r.patientId);
    if (r.heldDueToIntoxication) {
      heldCount += 1;
      continue;
    }
    if (r.mode === 'DBB' || r.dbbDays > 0) dbbCount += 1;
    else if (r.mode === 'Split-Dose') splitDoseCount += 1;
    else dotCount += 1;

    totalDispensedMg += r.totalDispensedMg;
    totalSyrupMl += r.syrupVolumeMl;
  }

  const urineMonth = db.urineRecords.filter((u) => u.date.startsWith(yearMonth));
  const urinePositiveInMonth = urineMonth.filter(
    (u) =>
      u.opiate === 'Positif' ||
      u.cannabis === 'Positif' ||
      u.ats === 'Positif' ||
      u.benzo === 'Positif'
  ).length;

  return {
    yearMonth,
    monthLabel: formatMonthLabelMalay(yearMonth),
    reten24A,
    reten24B,
    newRegistrationsInMonth: db.patients.filter((p) => p.registrationDate.startsWith(yearMonth)),
    dispensingCount: monthRecords.length,
    uniquePatientsDispensed: uniquePatients.size,
    dotCount,
    dbbCount,
    splitDoseCount,
    heldCount,
    totalDispensedMg: Number(totalDispensedMg.toFixed(1)),
    totalSyrupMl: Number(totalSyrupMl.toFixed(2)),
    urineTestsInMonth: urineMonth.length,
    urinePositiveInMonth,
    bloodTestsInMonth: db.bloodRecords.filter((b) => b.date.startsWith(yearMonth)).length,
    appointmentsInMonth: db.appointments.filter((a) => a.date.startsWith(yearMonth)).length,
  };
}

export type DayAttendanceCode = 'DOT' | 'DBB' | 'DBB*' | 'SD' | 'TH' | '';

export interface DayAttendanceCell {
  day: number;
  dateIso: string;
  code: DayAttendanceCode;
  doseMg?: number;
}

export interface IndividualAttendanceReport {
  patient: Patient;
  yearMonth: string;
  monthLabel: string;
  daysInMonth: number;
  calendarCells: DayAttendanceCell[];
  records: DispensingRecord[];
  attendedVisits: number;
  coveredDays: number;
  dotVisits: number;
  dbbVisits: number;
  heldVisits: number;
  totalDispensedMg: number;
  totalSyrupMl: number;
  urineRecordsInMonth: UrineDrugRecord[];
  latestBloodRecord: BloodAndScreeningRecord | null;
}

export function buildIndividualAttendanceReport(
  db: MethaCareDatabase,
  patientId: string,
  yearMonth: string
): IndividualAttendanceReport | null {
  const patient = db.patients.find((p) => p.id === patientId);
  if (!patient) return null;

  const daysInMonth = getMonthDays(yearMonth);
  const records = db.dispensingRecords
    .filter((r) => r.patientId === patient.id && r.date.startsWith(yearMonth))
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

  const cellMap = new Map<number, DayAttendanceCell>();
  for (let d = 1; d <= daysInMonth; d++) {
    const dayPadded = String(d).padStart(2, '0');
    cellMap.set(d, {
      day: d,
      dateIso: `${yearMonth}-${dayPadded}`,
      code: '',
    });
  }

  let attendedVisits = 0;
  let dotVisits = 0;
  let dbbVisits = 0;
  let heldVisits = 0;
  let totalDispensedMg = 0;
  let totalSyrupMl = 0;

  for (const r of records) {
    const dayNum = Number(r.date.slice(8, 10));
    if (r.heldDueToIntoxication) {
      heldVisits += 1;
      if (cellMap.has(dayNum)) {
        cellMap.set(dayNum, {day: dayNum, dateIso: r.date, code: 'TH', doseMg: 0});
      }
      continue;
    }

    attendedVisits += 1;
    totalDispensedMg += r.totalDispensedMg;
    totalSyrupMl += r.syrupVolumeMl;

    let code: DayAttendanceCode = 'DOT';
    if (r.mode === 'DBB' || r.dbbDays > 0) {
      code = 'DBB';
      dbbVisits += 1;
    } else if (r.mode === 'Split-Dose') {
      code = 'SD';
      dotVisits += 1;
    } else {
      dotVisits += 1;
    }

    if (cellMap.has(dayNum)) {
      cellMap.set(dayNum, {day: dayNum, dateIso: r.date, code, doseMg: r.doseMg});
    }

    // Mark subsequent DBB-covered days inside the same month as DBB*
    if (r.dbbDays > 0) {
      for (let offset = 1; offset <= r.dbbDays; offset++) {
        const coveredDay = dayNum + offset;
        if (coveredDay <= daysInMonth) {
          const existing = cellMap.get(coveredDay);
          if (existing && existing.code === '') {
            cellMap.set(coveredDay, {
              day: coveredDay,
              dateIso: `${yearMonth}-${String(coveredDay).padStart(2, '0')}`,
              code: 'DBB*',
              doseMg: r.doseMg,
            });
          }
        }
      }
    }
  }

  const calendarCells = Array.from(cellMap.values());
  const coveredDays = calendarCells.filter(
    (c) => c.code === 'DOT' || c.code === 'DBB' || c.code === 'DBB*' || c.code === 'SD'
  ).length;

  const latestBloodRecord =
    db.bloodRecords
      .filter((b) => b.patientId === patient.id)
      .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;

  return {
    patient,
    yearMonth,
    monthLabel: formatMonthLabelMalay(yearMonth),
    daysInMonth,
    calendarCells,
    records,
    attendedVisits,
    coveredDays,
    dotVisits,
    dbbVisits,
    heldVisits,
    totalDispensedMg: Number(totalDispensedMg.toFixed(1)),
    totalSyrupMl: Number(totalSyrupMl.toFixed(2)),
    urineRecordsInMonth: db.urineRecords
      .filter((u) => u.patientId === patient.id && u.date.startsWith(yearMonth))
      .sort((a, b) => b.date.localeCompare(a.date)),
    latestBloodRecord,
  };
}

export interface PsychotropicStockReport {
  yearMonth: string;
  monthLabel: string;
  openingBalanceMl: number;
  totalReceivedMl: number;
  totalDispensedMl: number;
  closingBalanceMl: number;
  entries: StockLedgerEntry[];
  keyLogs: KeyMovementLog[];
  lastCheckDate: string | null;
  lastCheckPhysicalMl: number | null;
  varianceMl: number | null;
  naloxoneAmpoules: number;
}

export function buildPsychotropicStockReport(
  db: MethaCareDatabase,
  yearMonth: string
): PsychotropicStockReport {
  const monthStart = `${yearMonth}-01`;
  const priorEntries = db.stockLedger.filter((e) => e.date < monthStart);
  const openingBalanceMl =
    priorEntries.length > 0 ? priorEntries[priorEntries.length - 1].balanceMl : 0;

  const entries = db.stockLedger.filter((e) => e.date.startsWith(yearMonth));
  const totalReceivedMl = Number(
    entries.reduce((sum, e) => sum + e.receivedMl, 0).toFixed(2)
  );
  const totalDispensedMl = Number(
    entries.reduce((sum, e) => sum + e.dispensedMl, 0).toFixed(2)
  );

  const closingBalanceMl =
    entries.length > 0
      ? entries[entries.length - 1].balanceMl
      : openingBalanceMl;

  const lastCheckPhysicalMl = db.clinic.lastCheckAndFoundPhysicalMl ?? null;
  const varianceMl =
    lastCheckPhysicalMl !== null
      ? Number((lastCheckPhysicalMl - closingBalanceMl).toFixed(2))
      : null;

  return {
    yearMonth,
    monthLabel: formatMonthLabelMalay(yearMonth),
    openingBalanceMl,
    totalReceivedMl,
    totalDispensedMl,
    closingBalanceMl,
    entries,
    keyLogs: (db.keyMovementLogs ?? []).filter((k) => k.date.startsWith(yearMonth)),
    lastCheckDate: db.clinic.lastCheckAndFoundDate ?? null,
    lastCheckPhysicalMl,
    varianceMl,
    naloxoneAmpoules: db.clinic.naloxoneAmpoulesInStock ?? 0,
  };
}

export interface RiskAuditRow {
  patient: Patient;
  category: 'Luput Dos' | 'Preskripsi Tamat' | 'Makmal / QTc' | 'Cicir';
  severity: 'kritikal' | 'amaran';
  finding: string;
  recommendedAction: string;
}

export interface RiskAndDefaulterReport {
  generatedDateIso: string;
  rows: RiskAuditRow[];
  totalActive: number;
  totalCicir: number;
  criticalCount: number;
}

export function buildRiskAndDefaulterReport(
  db: MethaCareDatabase,
  todayIso: string
): RiskAndDefaulterReport {
  const rows: RiskAuditRow[] = [];

  for (const pt of db.patients) {
    if (pt.status === 'Cicir') {
      const daysMissed = daysBetween(pt.lastDispensedDate, todayIso);
      rows.push({
        patient: pt,
        category: 'Cicir',
        severity: 'amaran',
        finding: `Tidak hadir ${daysMissed} hari (terakhir ${pt.lastDispensedDate}).`,
        recommendedAction: 'Jejak pesakit/waris; wajib daftar semula & induksi MO jika kembali.',
      });
      continue;
    }

    if (pt.status !== 'Aktif') continue;

    const missedDays = daysBetween(pt.lastDispensedDate, todayIso);
    if (missedDays >= 3) {
      const proto = calculateMissedDoseProtocol(pt.currentDoseMg, missedDays);
      rows.push({
        patient: pt,
        category: 'Luput Dos',
        severity: proto.severity === 'critical' ? 'kritikal' : 'amaran',
        finding: `Tertinggal ${missedDays} hari (terakhir ${pt.lastDispensedDate}, dos ${pt.currentDoseMg} mg).`,
        recommendedAction: proto.requiresReInduction
          ? 'Tangguh dos biasa — wajib penilaian MO untuk induksi semula.'
          : `Cadangan dos selamat: ${proto.recommendedDoseMg} mg (bincang MO).`,
      });
    }

    if (isPrescriptionExpired(pt.prescriptionExpiryDate, todayIso)) {
      rows.push({
        patient: pt,
        category: 'Preskripsi Tamat',
        severity: 'kritikal',
        finding: `Preskripsi ${pt.prescriptionSerial} tamat pada ${pt.prescriptionExpiryDate}.`,
        recommendedAction: 'Perbaharui preskripsi 3 bulan dengan MO; kelayakan DBB terbatal sementara.',
      });
    }

    const latestBlood = db.bloodRecords
      .filter((b) => b.patientId === pt.id)
      .sort((a, b) => b.date.localeCompare(a.date))[0];

    if (latestBlood?.hivRtk === 'Reaktif' && latestBlood.hivConfirmatory === 'Menunggu') {
      rows.push({
        patient: pt,
        category: 'Makmal / QTc',
        severity: 'kritikal',
        finding: `HIV RTK Reaktif (${latestBlood.date}) — pengesahan makmal masih menunggu.`,
        recommendedAction: 'Susuli keputusan pengesahan makmal, kaunseling pasca-ujian & notifikasi PKD jika positif.',
      });
    }

    const qtc = evaluateQTCInterval(pt.currentDoseMg, latestBlood?.ekgQtcMs ?? null);
    if (qtc.status === 'perlu_ekg' || qtc.status === 'amaran' || qtc.status === 'kritikal') {
      rows.push({
        patient: pt,
        category: 'Makmal / QTc',
        severity: qtc.status === 'kritikal' ? 'kritikal' : 'amaran',
        finding: `${qtc.label} (dos ${pt.currentDoseMg} mg).`,
        recommendedAction: qtc.guidance,
      });
    }
  }

  return {
    generatedDateIso: todayIso,
    rows,
    totalActive: db.patients.filter((p) => p.status === 'Aktif').length,
    totalCicir: db.patients.filter((p) => p.status === 'Cicir').length,
    criticalCount: rows.filter((r) => r.severity === 'kritikal').length,
  };
}

export function buildReportCsvRows(
  reportType: OfficialReportType,
  db: MethaCareDatabase,
  yearMonth: string,
  patientId: string,
  todayIso: string
): {filename: string; rows: string[][]} {
  if (reportType === 'monthly') {
    const r = buildMonthlySummaryReport(db, yearMonth);
    return {
      filename: `Laporan_Bulanan_KKM_${yearMonth}.csv`,
      rows: [
        ['LAPORAN BULANAN PROGRAM RAWATAN TERAPI GANTIAN METHADONE (KKM)'],
        ['Fasiliti', db.clinic.facilityName, 'Bulan', r.monthLabel],
        ['Daerah', db.clinic.district, 'Negeri', db.clinic.state],
        [],
        ['RINGKASAN LAMPIRAN 24A', 'NILAI'],
        ['Jumlah Kumulatif Berdaftar', String(r.reten24A.totalRegistered)],
        ['Lelaki / Perempuan', `${r.reten24A.maleCount} / ${r.reten24A.femaleCount}`],
        ['Pesakit Aktif', String(r.reten24A.aktif)],
        ['Pesakit Cicir (>3 Bulan)', String(r.reten24A.cicir)],
        ['Kadar Retensi Rasmi (%)', `${r.reten24A.retentionRatePercent}%`],
        ['Pendaftaran Baharu Bulan Ini', String(r.newRegistrationsInMonth.length)],
        [],
        ['AKTIVITI PENDISPENSAN BULAN INI', 'NILAI'],
        ['Jumlah Sesi Pendispensan', String(r.dispensingCount)],
        ['Bilangan Pesakit Unik Hadir', String(r.uniquePatientsDispensed)],
        ['Jumlah Dos Didispen (mg)', String(r.totalDispensedMg)],
        ['Jumlah Isipadu Sirap (ml)', String(r.totalSyrupMl)],
        [],
        ['RINGKASAN LAMPIRAN 24B (PENYAKIT BERJANGKIT)', 'BILANGAN'],
        ['HIV Sahaja', String(r.reten24B.hivOnly)],
        ['Hepatitis B Sahaja (Ag +ve)', String(r.reten24B.hepBOnly)],
        ['Hepatitis C Sahaja (Ab +ve)', String(r.reten24B.hepCOnly)],
        ['Ko-Infeksi HIV + Hep B', String(r.reten24B.coInfectionHivHepB)],
        ['Ko-Infeksi HIV + Hep C', String(r.reten24B.coInfectionHivHepC)],
      ],
    };
  }

  if (reportType === 'individual_attendance') {
    const r = buildIndividualAttendanceReport(db, patientId, yearMonth);
    if (!r) {
      return {filename: `Kedatangan_Individu_${yearMonth}.csv`, rows: [['Tiada data pesakit']]};
    }
    return {
      filename: `Kedatangan_${r.patient.methadoneId}_${yearMonth}.csv`,
      rows: [
        ['REKOD KEDATANGAN & PENDISPENSAN INDIVIDU (BR1 KKM)'],
        ['Fasiliti', db.clinic.facilityName, 'Bulan', r.monthLabel],
        ['Nama Pesakit', r.patient.name, 'No. Daftar', r.patient.methadoneId],
        ['No. KP', r.patient.icNumber, 'Dos Semasa', `${r.patient.currentDoseMg} mg`],
        ['Hari Diliputi', String(r.coveredDays), 'Jumlah Sirap (ml)', String(r.totalSyrupMl)],
        [],
        ['Tarikh', 'Masa', 'Kaedah', 'Dos (mg)', 'DBB (Hari)', 'Sirap (ml)', 'Pegawai', 'Nota'],
        ...r.records.map((rec) => [
          rec.date,
          rec.time,
          rec.heldDueToIntoxication ? 'Ditangguh' : rec.mode,
          String(rec.doseMg),
          String(rec.dbbDays),
          String(rec.syrupVolumeMl),
          rec.dispensedBy,
          rec.notes ?? '',
        ]),
      ],
    };
  }

  if (reportType === 'lab_urine') {
    const urine = db.urineRecords.filter((u) => u.date.startsWith(yearMonth));
    return {
      filename: `Laporan_Urin_Makmal_${yearMonth}.csv`,
      rows: [
        ['DAFTAR UJIAN URIN SARINGAN DADAH (LAMPIRAN 11 KKM)'],
        ['Fasiliti', db.clinic.facilityName, 'Bulan', formatMonthLabelMalay(yearMonth)],
        [],
        ['Tarikh', 'No. Daftar', 'Nama Pesakit', 'Fasa', 'Opiat', 'Kanabis', 'ATS', 'Benzo', 'Disahkan Oleh'],
        ...urine.map((u) => {
          const pt = db.patients.find((p) => p.id === u.patientId);
          return [
            u.date,
            pt?.methadoneId ?? u.patientId,
            pt?.name ?? '-',
            u.scheduleLabel,
            u.opiate,
            u.cannabis,
            u.ats,
            u.benzo,
            u.verifiedBy,
          ];
        }),
      ],
    };
  }

  if (reportType === 'psychotropic') {
    const r = buildPsychotropicStockReport(db, yearMonth);
    return {
      filename: `Buku_Daftar_Psikotropik_${yearMonth}.csv`,
      rows: [
        ['BUKU DAFTAR BAHAN PSIKOTROPIK (LAMPIRAN 22 / BR3)'],
        ['Fasiliti', db.clinic.facilityName, 'Bulan', r.monthLabel],
        ['Baki Awal (ml)', String(r.openingBalanceMl), 'Baki Akhir (ml)', String(r.closingBalanceMl)],
        [],
        ['No. Siri', 'Tarikh', 'Jenis', 'Pembekal / Pesakit', 'No. Invois / KP', 'Terima (ml)', 'Dispen (ml)', 'Baki (ml)', 'Pegawai'],
        ...r.entries.map((e) => [
          e.serialNo,
          e.date,
          e.type,
          e.partyName,
          e.icOrInvoice,
          String(e.receivedMl),
          String(e.dispensedMl),
          String(e.balanceMl),
          e.officerName,
        ]),
      ],
    };
  }

  const audit = buildRiskAndDefaulterReport(db, todayIso);
  return {
    filename: `Laporan_Audit_Risiko_${todayIso}.csv`,
    rows: [
      ['LAPORAN AUDIT PEMATUHAN, RISIKO & PESAKIT CICIR (KKM)'],
      ['Fasiliti', db.clinic.facilityName, 'Tarikh Jana', todayIso],
      [],
      ['Kategori', 'Tahap', 'No. Daftar', 'Nama Pesakit', 'No. KP', 'Penemuan', 'Tindakan Disyorkan'],
      ...audit.rows.map((r) => [
        r.category,
        r.severity.toUpperCase(),
        r.patient.methadoneId,
        r.patient.name,
        r.patient.icNumber,
        r.finding,
        r.recommendedAction,
      ]),
    ],
  };
}

export interface PatientRecordPrintSummary {
  patient: Patient;
  generatedDateIso: string;
  daysInTreatment: number;
  missedDays: number;
  dispensedToday: boolean;
  rxExpired: boolean;
  missedDoseGuidance: MissedDoseRecommendation;
  followUpCadence: {
    stage: string;
    frequency: string;
    nextIntervalDays: number;
  };
  recommendedUrinePhase: string;
  qtcEvaluation: QtcEvaluation;
  clinicalWarnings: string[];
  doseRecords: DispensingRecord[];
  totalVisits: number;
  dotVisits: number;
  dbbVisits: number;
  heldVisits: number;
  totalDispensedMg: number;
  totalSyrupMl: number;
  latestBlood: BloodAndScreeningRecord | null;
  latestUrine: UrineDrugRecord | null;
  upcomingAppointments: AppointmentRecord[];
}

export function buildPatientRecordPrintSummary(
  db: MethaCareDatabase,
  patientId: string,
  todayIso: string
): PatientRecordPrintSummary | null {
  const patient = db.patients.find((p) => p.id === patientId);
  if (!patient) return null;

  const daysInTreatment = daysBetween(patient.registrationDate, todayIso);
  const dispensedToday = db.dispensingRecords.some(
    (r) => r.patientId === patient.id && r.date === todayIso && !r.heldDueToIntoxication
  );
  const missedDays = dispensedToday ? 0 : daysBetween(patient.lastDispensedDate, todayIso);
  const rxExpired = isPrescriptionExpired(patient.prescriptionExpiryDate, todayIso);
  const missedDoseGuidance = calculateMissedDoseProtocol(patient.currentDoseMg, missedDays);
  const followUpCadence = getRecommendedFollowUpCadence(daysInTreatment);
  const recommendedUrinePhase = getRecommendedUrinePhase(daysInTreatment);

  const doseRecords = db.dispensingRecords
    .filter((r) => r.patientId === patient.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));

  let totalVisits = 0;
  let dotVisits = 0;
  let dbbVisits = 0;
  let heldVisits = 0;
  let totalDispensedMg = 0;
  let totalSyrupMl = 0;

  for (const r of doseRecords) {
    if (r.heldDueToIntoxication) {
      heldVisits += 1;
      continue;
    }
    totalVisits += 1;
    totalDispensedMg += r.totalDispensedMg;
    totalSyrupMl += r.syrupVolumeMl;
    if (r.mode === 'DBB' || r.dbbDays > 0) dbbVisits += 1;
    else dotVisits += 1;
  }

  const latestBlood =
    db.bloodRecords
      .filter((b) => b.patientId === patient.id)
      .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;

  const latestUrine =
    db.urineRecords
      .filter((u) => u.patientId === patient.id)
      .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;

  const upcomingAppointments = db.appointments
    .filter((a) => a.patientId === patient.id && a.status === 'Dijadualkan')
    .sort((a, b) => a.date.localeCompare(b.date));

  const qtcEvaluation = evaluateQTCInterval(
    patient.currentDoseMg,
    latestBlood?.ekgQtcMs ?? null
  );

  const clinicalWarnings: string[] = [];
  if (patient.status === 'Aktif' && missedDays >= 3) {
    clinicalWarnings.push(
      `${missedDoseGuidance.title}: ${missedDoseGuidance.actionSummary}`
    );
  }
  if (rxExpired) {
    clinicalWarnings.push(
      `Preskripsi (${patient.prescriptionSerial}) telah tamat tempoh pada ${patient.prescriptionExpiryDate}; kelayakan DBB terbatal sementara.`
    );
  }
  if (latestBlood?.hivRtk === 'Reaktif' && latestBlood.hivConfirmatory === 'Menunggu') {
    clinicalWarnings.push('Saringan HIV RTK Reaktif — menunggu keputusan pengesahan makmal.');
  }
  if (
    qtcEvaluation.status === 'perlu_ekg' ||
    qtcEvaluation.status === 'amaran' ||
    qtcEvaluation.status === 'kritikal'
  ) {
    clinicalWarnings.push(`${qtcEvaluation.label}: ${qtcEvaluation.guidance}`);
  }

  return {
    patient,
    generatedDateIso: todayIso,
    daysInTreatment,
    missedDays,
    dispensedToday,
    rxExpired,
    missedDoseGuidance,
    followUpCadence,
    recommendedUrinePhase,
    qtcEvaluation,
    clinicalWarnings,
    doseRecords,
    totalVisits,
    dotVisits,
    dbbVisits,
    heldVisits,
    totalDispensedMg: Number(totalDispensedMg.toFixed(1)),
    totalSyrupMl: Number(totalSyrupMl.toFixed(2)),
    latestBlood,
    latestUrine,
    upcomingAppointments,
  };
}

