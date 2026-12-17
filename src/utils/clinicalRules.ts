import type {
  BloodAndScreeningRecord,
  DbbStabilityInput,
  DispensingMode,
  Patient,
  SupervisionTier,
} from '../types/methadone';

export const METHADONE_CONCENTRATION_MG_PER_ML = 5; // Standard KKM Syrup Methadone 5mg/ml

export interface MissedDoseRecommendation {
  missedDays: number;
  severity: 'normal' | 'warning' | 'critical';
  recommendedDoseMg: number | null; // null = hold / re-induction by MO
  requiresDoctorReview: boolean;
  requiresReInduction: boolean;
  title: string;
  actionSummary: string;
  cpgReference: string;
}

/**
 * Seksyen 9.7.1 — Jadual Pengurusan Kes Tertinggal Dos Methadone (m/s 20–21)
 */
export function calculateMissedDoseProtocol(
  normalDoseMg: number,
  missedDays: number
): MissedDoseRecommendation {
  if (missedDays <= 0) {
    return {
      missedDays: 0,
      severity: 'normal',
      recommendedDoseMg: normalDoseMg,
      requiresDoctorReview: false,
      requiresReInduction: false,
      title: 'Kehadiran Harian Teratur',
      actionSummary: 'Teruskan dos semasa secara DOT/DBB selepas pengesahan identiti.',
      cpgReference: 'Seksyen 9.7.1',
    };
  }

  if (missedDays === 1) {
    return {
      missedDays,
      severity: 'normal',
      recommendedDoseMg: normalDoseMg,
      requiresDoctorReview: false,
      requiresReInduction: false,
      title: 'Tertinggal 1 Hari',
      actionSummary: 'Tiada perubahan dos. Berikan dos asal selepas semakan klinikal ringkas.',
      cpgReference: 'Jadual 9.7.1 (1 hari)',
    };
  }

  if (missedDays === 2) {
    return {
      missedDays,
      severity: 'warning',
      recommendedDoseMg: normalDoseMg,
      requiresDoctorReview: false,
      requiresReInduction: false,
      title: 'Tertinggal 2 Hari',
      actionSummary:
        'Periksa tanda intoksikasi terlebih dahulu. Jika tiada tanda intoksikasi, berikan dos asal.',
      cpgReference: 'Jadual 9.7.1 (2 hari)',
    };
  }

  if (missedDays === 3) {
    let adjustedDose = normalDoseMg;
    let detail = 'Dos asal kurang daripada 30mg — berikan dos asal.';
    if (normalDoseMg > 60) {
      adjustedDose = Math.round((normalDoseMg / 2) * 2) / 2;
      detail = `Dos asal melebihi 60mg — berikan separuh dos asal (${adjustedDose} mg).`;
    } else if (normalDoseMg >= 30) {
      adjustedDose = 30;
      detail = 'Dos asal 30mg – 60mg — berikan 30 mg.';
    }

    return {
      missedDays,
      severity: 'warning',
      recommendedDoseMg: adjustedDose,
      requiresDoctorReview: true,
      requiresReInduction: false,
      title: 'Tertinggal 3 Hari — Tolerans Menurun',
      actionSummary: `Bincang dengan Pengamal Perubatan. ${detail} Peningkatan seterusnya 5–10mg setiap 3 hari.`,
      cpgReference: 'Jadual 9.7.1 & 9.7.2',
    };
  }

  if (missedDays === 4) {
    const halfDose = Math.round((normalDoseMg / 2) * 2) / 2;
    const recommended = Math.min(40, halfDose);
    return {
      missedDays,
      severity: 'critical',
      recommendedDoseMg: recommended,
      requiresDoctorReview: true,
      requiresReInduction: false,
      title: 'Tertinggal 4 Hari — Dos Sementara & Rujuk MO Segera',
      actionSummary: `Bincang & dapatkan kebenaran Pengamal Perubatan. Disyorkan ${recommended} mg (40mg atau separuh dos yang mana lebih rendah) dan rujuk MO secepat mungkin.`,
      cpgReference: 'Jadual 9.7.1 (4 hari)',
    };
  }

  return {
    missedDays,
    severity: 'critical',
    recommendedDoseMg: null,
    requiresDoctorReview: true,
    requiresReInduction: true,
    title: `Tertinggal ${missedDays} Hari (≥ 5 Hari) — Induksi Semula Diperlukan`,
    actionSummary:
      'Tangguh pendispensan dos biasa. Pesakit wajib diperiksa semula oleh Pengamal Perubatan untuk rawatan permulaan semula (20–30mg).',
    cpgReference: 'Jadual 9.7.1 & Seksyen 9.7.4',
  };
}

export interface DilutionCalculation {
  syrupVolumeMl: number;
  dilutedToMl: number | null;
  isUndilutedException: boolean;
  instruction: string;
}

/**
 * Seksyen 11.4.2, 11.4.4, 9.6.5, 10.3.7 & Bab 3 (4.3.4)
 */
export function calculateDilutionVolume(
  doseMg: number,
  mode: DispensingMode,
  dbbDays: number
): DilutionCalculation {
  const syrupVolumeMl = Number((doseMg / METHADONE_CONCENTRATION_MG_PER_ML).toFixed(2));

  if (mode === 'DOT' || mode === 'Lokap-DOT' || dbbDays <= 0) {
    return {
      syrupVolumeMl,
      dilutedToMl: Math.max(30, Math.ceil(syrupVolumeMl)),
      isUndilutedException: false,
      instruction: `Sukat ${syrupVolumeMl} ml sirap (5mg/ml) dan cairkan dengan air bersih/kordial hingga ≥ 30 ml untuk DOT.`,
    };
  }

  // DBB > 6 days (e.g., Nelayan Laut Dalam 7-14 days, Overseas >1 week)
  if (dbbDays > 6) {
    return {
      syrupVolumeMl,
      dilutedToMl: null,
      isUndilutedException: true,
      instruction: `Pengecualian pencairan (> 6 hari): Bekal ${syrupVolumeMl} ml/botol dalam kepekatan asal (5mg/ml) secara unit dos berasingan dan serah arahan pencairan bertulis kepada pesakit.`,
    };
  }

  // Standard DBB <= 6 days
  const targetMl = doseMg <= 25 ? 30 : 50;
  return {
    syrupVolumeMl,
    dilutedToMl: targetMl,
    isUndilutedException: false,
    instruction:
      doseMg <= 25
        ? `DBB dos ≤ 25mg: Sukat ${syrupVolumeMl} ml sirap/botol dan cairkan hingga ≥ 30 ml setiap botol unit dos.`
        : `DBB dos > 25mg: Sukat ${syrupVolumeMl} ml sirap/botol dan cairkan hingga ≥ 50 ml setiap botol unit dos.`,
  };
}

export interface QtcEvaluation {
  ekgRequired: boolean;
  status: 'tidak_perlu' | 'perlu_ekg' | 'normal' | 'amaran' | 'kritikal';
  label: string;
  guidance: string;
}

/**
 * Seksyen 8.3.5 — Ujian Saringan Keabnormalan Rentak Jantung (EKG QTc)
 */
export function evaluateQTCInterval(doseMg: number, qtcMs?: number | null): QtcEvaluation {
  const ekgRequired = doseMg > 100;

  if (qtcMs == null) {
    if (ekgRequired) {
      return {
        ekgRequired: true,
        status: 'perlu_ekg',
        label: 'EKG Tahunan Diperlukan (Dos > 100mg)',
        guidance:
          'Pesakit menerima dos melebihi 100mg. Wajib jalankan saringan EKG berkala setahun sekali.',
      };
    }
    return {
      ekgRequired: false,
      status: 'tidak_perlu',
      label: 'Tiada Indikasi Rutin (Dos ≤ 100mg)',
      guidance: 'Saringan EKG wajib jika dos melebihi 100mg atau terdapat faktor risiko interaksi ubat.',
    };
  }

  if (qtcMs > 500) {
    return {
      ekgRequired: true,
      status: 'kritikal',
      label: `QTc Memanjang Kritikal (${qtcMs} ms > 500 ms)`,
      guidance:
        'Rujuk Pakar segera. Pertimbangkan pemberhentian, pengurangan dos atau pertukaran kepada Buprenorphine-Naloxone serta semak hipokalemia/interaksi ubat.',
    };
  }

  if (qtcMs >= 450) {
    return {
      ekgRequired: true,
      status: 'amaran',
      label: `QTc Sempadan (${qtcMs} ms: 450–500 ms)`,
      guidance:
        'Nilai semula risiko dan manfaat rawatan methadone serta lakukan pemantauan EKG yang lebih kerap.',
    };
  }

  return {
    ekgRequired,
    status: 'normal',
    label: `QTc Normal (${qtcMs} ms)`,
    guidance: ekgRequired
      ? 'Teruskan pemantauan EKG tahunan memandangkan dos melebihi 100mg.'
      : 'Keputusan QTc dalam julat normal (< 450 ms).',
  };
}

export interface DbbStabilityEvaluation {
  tier: SupervisionTier;
  maxTakeAwayDaysPerWeek: number;
  summary: string;
  highRiskFactors: string[];
}

/**
 * Lampiran 12 — Assessment of Patient's Stability for Take Away Doses (m/s 63–64)
 */
export function evaluateDbbStability(input: DbbStabilityInput): DbbStabilityEvaluation {
  const highRiskFactors: string[] = [];
  if (input.attendanceRisk === 'HIGH') highRiskFactors.push('Kekerapan DNA tinggi (≥ 2/4 temujanji)');
  if (input.opioidUseRisk === 'HIGH') highRiskFactors.push('Penggunaan opiat tambahan kerap (≥ 3x/minggu)');
  if (input.benzoUseRisk === 'HIGH') highRiskFactors.push('Penyalahgunaan/dos tinggi benzodiazepine');
  if (input.alcoholUseRisk === 'HIGH') highRiskFactors.push('Penyalahgunaan alkohol');
  if (input.stimulantUseRisk === 'HIGH') highRiskFactors.push('Penyalahgunaan stimulan/ATS');
  if (input.mentalStateRisk === 'HIGH') highRiskFactors.push('Risiko kesihatan mental tidak stabil');
  if (input.recentInjectionRisk === 'HIGH') highRiskFactors.push('Bukti suntikan terkini');
  if (input.missedDosesRisk === 'HIGH') highRiskFactors.push('Kerap tertinggal dos (≥ 2/minggu)');
  if (input.intoxicationRisk === 'HIGH') highRiskFactors.push('Intoksikasi/overdos dalam sebulan lepas');
  if (input.behaviourRisk === 'HIGH') highRiskFactors.push('Tingkah laku negatif di klinik');
  if (input.diversionRisk === 'HIGH') highRiskFactors.push('Sejarah salah guna/penyelewengan DBB');
  if (!input.udsProvided) highRiskFactors.push('Tidak memberikan sampel urin (UDS) bila diminta');
  if (!input.stableAccommodation) highRiskFactors.push('Tempat tinggal tidak stabil');
  if (!input.stableOccupation) highRiskFactors.push('Tiada pekerjaan stabil');

  if (highRiskFactors.length > 0 || input.monthsStable < 2) {
    return {
      tier: 'Tinggi',
      maxTakeAwayDaysPerWeek: 0,
      summary:
        highRiskFactors.length > 0
          ? 'Penyeliaan Tinggi (DOT Harian sahaja) — terdapat faktor risiko tinggi.'
          : 'Penyeliaan Tinggi (DOT Harian) — belum mencapai sekurang-kurangnya 2 bulan rawatan stabil.',
      highRiskFactors,
    };
  }

  const hasMediumRisk =
    input.attendanceRisk === 'MEDIUM' ||
    input.opioidUseRisk === 'MEDIUM' ||
    input.benzoUseRisk === 'MEDIUM' ||
    input.alcoholUseRisk === 'MEDIUM' ||
    input.stimulantUseRisk === 'MEDIUM' ||
    input.comorbidityRisk === 'MEDIUM' ||
    input.missedDosesRisk === 'MEDIUM' ||
    input.intoxicationRisk === 'MEDIUM' ||
    input.behaviourRisk === 'MEDIUM' ||
    input.diversionRisk === 'MEDIUM';

  if (hasMediumRisk || input.monthsStable < 3) {
    return {
      tier: 'Sederhana',
      maxTakeAwayDaysPerWeek: 2,
      summary:
        'Penyeliaan Sederhana (1–2 DBB/minggu). Pesakit wajib hadir DOT sekurang-kurangnya 5 hari/minggu.',
      highRiskFactors: [],
    };
  }

  if (input.monthsStable >= 6 && input.remoteOrSeaWorkWithDoc) {
    return {
      tier: 'Sangat Rendah',
      maxTakeAwayDaysPerWeek: 6,
      summary:
        'Penyeliaan Sangat Rendah (4–6 DBB/minggu; atau hingga 14 hari bagi Nelayan Laut Dalam berdokumen). Wajib DOT ≥ 1 kali/minggu bagi kes biasa.',
      highRiskFactors: [],
    };
  }

  return {
    tier: 'Rendah',
    maxTakeAwayDaysPerWeek: 3,
    summary:
      'Penyeliaan Rendah (2–3 DBB/minggu selepas ≥ 3 bulan stabil). Wajib hadir DOT sekurang-kurangnya 2 kali/minggu.',
    highRiskFactors: [],
  };
}

/**
 * Seksyen 9.8.3 — Rawatan Susulan Yang Disarankan (m/s 22)
 */
export function getRecommendedFollowUpCadence(daysInTreatment: number): {
  stage: string;
  frequency: string;
  nextIntervalDays: number;
} {
  if (daysInTreatment <= 14) {
    return {
      stage: 'Dua minggu pertama (M1–M2)',
      frequency: '2 kali setiap minggu',
      nextIntervalDays: 3,
    };
  }
  if (daysInTreatment <= 28) {
    return {
      stage: 'Dua minggu kedua (M3–M4)',
      frequency: 'Sekali seminggu',
      nextIntervalDays: 7,
    };
  }
  if (daysInTreatment <= 56) {
    return {
      stage: 'Satu bulan seterusnya (M5–M8)',
      frequency: '2 kali dalam tempoh sebulan',
      nextIntervalDays: 14,
    };
  }
  return {
    stage: 'Fasa Pengekalan Stabil',
    frequency: 'Sekurang-kurangnya setiap 3 bulan',
    nextIntervalDays: 90,
  };
}

/**
 * Seksyen 8.3.4 & Lampiran 11 — Jadual Ujian Urin Saringan Dadah
 */
export function getRecommendedUrinePhase(daysInTreatment: number): string {
  if (daysInTreatment <= 0) return 'Pra-Induksi';
  if (daysInTreatment <= 7) return 'M1 (Mingguan)';
  if (daysInTreatment <= 14) return 'M2 (Mingguan)';
  if (daysInTreatment <= 21) return 'M3 (Mingguan)';
  if (daysInTreatment <= 28) return 'M4 (Mingguan)';
  if (daysInTreatment <= 42) return 'M6 (2-Mingguan)';
  if (daysInTreatment <= 56) return 'M8 (2-Mingguan)';
  const monthNum = Math.min(12, Math.max(3, Math.ceil(daysInTreatment / 30)));
  return `Bulan ke-${monthNum} (Rawak)`;
}

export function daysBetween(fromIso: string, toIso: string): number {
  const from = new Date(`${fromIso}T00:00:00`);
  const to = new Date(`${toIso}T00:00:00`);
  const diffMs = to.getTime() - from.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function isPrescriptionExpired(expiryDateIso: string, todayIso: string): boolean {
  return expiryDateIso < todayIso;
}

export interface Reten24ASummary {
  totalRegistered: number;
  maleCount: number;
  femaleCount: number;
  byReferral: Record<string, number>;
  aktif: number;
  cicir: number;
  mati: number;
  berhenti: number;
  diberhentikan: number;
  transferIn: number;
  transferOut: number;
  semula: number;
  denominator: number;
  retentionRatePercent: number;
}

/**
 * Lampiran 24A — Pengiraan Reten Bulanan & Kadar Retensi (m/s 78–79)
 * Denominator = Kumulatif - Berhenti - Diberhentikan - Mati - TO + TI + Semula
 */
export function calculateRetentionRate(input: {
  aktif: number;
  totalCumulative: number;
  berhenti: number;
  diberhentikan: number;
  mati: number;
  transferOut: number;
  transferIn: number;
  semula: number;
}): {denominator: number; retentionRatePercent: number} {
  const denominator =
    input.totalCumulative -
    input.berhenti -
    input.diberhentikan -
    input.mati -
    input.transferOut +
    input.transferIn +
    input.semula;

  if (denominator <= 0) {
    return {denominator: 0, retentionRatePercent: 0};
  }

  const rate = Math.min(100, Number(((input.aktif / denominator) * 100).toFixed(1)));
  return {denominator, retentionRatePercent: rate};
}

export function computeReten24A(patients: Patient[]): Reten24ASummary {
  const byReferral: Record<string, number> = {
    NGO: 0,
    AADK: 0,
    NSEP: 0,
    'Walk-In': 0,
    'Lain-Lain': 0,
  };

  let maleCount = 0;
  let femaleCount = 0;
  let aktif = 0;
  let cicir = 0;
  let mati = 0;
  let berhenti = 0;
  let diberhentikan = 0;
  let transferOut = 0;
  let transferIn = 0;
  let semula = 0;

  for (const p of patients) {
    byReferral[p.referralSource] = (byReferral[p.referralSource] ?? 0) + 1;
    if (p.gender === 'L') maleCount += 1;
    else femaleCount += 1;

    if (p.status === 'Aktif') aktif += 1;
    if (p.status === 'Cicir') cicir += 1;
    if (p.status === 'Meninggal Dunia') mati += 1;
    if (p.status === 'Berhenti') berhenti += 1;
    if (p.status === 'Diberhentikan') diberhentikan += 1;
    if (p.status === 'Pindah Keluar') transferOut += 1;
    if (p.isTransferIn) transferIn += 1;
    if (p.isReRegistered) semula += 1;
  }

  const {denominator, retentionRatePercent} = calculateRetentionRate({
    aktif,
    totalCumulative: patients.length,
    berhenti,
    diberhentikan,
    mati,
    transferOut,
    transferIn,
    semula,
  });

  return {
    totalRegistered: patients.length,
    maleCount,
    femaleCount,
    byReferral,
    aktif,
    cicir,
    mati,
    berhenti,
    diberhentikan,
    transferIn,
    transferOut,
    semula,
    denominator,
    retentionRatePercent,
  };
}

export interface Reten24BSummary {
  hivOnly: number;
  hepBOnly: number;
  hepCOnly: number;
  coInfectionHivHepB: number;
  coInfectionHivHepC: number;
}

/**
 * Lampiran 24B — Reten Bulanan Status Penyakit Pesakit Rawatan Methadone (m/s 80)
 */
export function computeReten24B(
  patients: Patient[],
  bloodRecords: BloodAndScreeningRecord[]
): Reten24BSummary {
  const summary: Reten24BSummary = {
    hivOnly: 0,
    hepBOnly: 0,
    hepCOnly: 0,
    coInfectionHivHepB: 0,
    coInfectionHivHepC: 0,
  };

  for (const patient of patients) {
    const records = bloodRecords
      .filter((r) => r.patientId === patient.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    const latest = records[0];
    if (!latest) continue;

    const hasHiv = latest.hivConfirmatory === 'Positif';
    const hasHepB = latest.hepB === 'Ag +ve';
    const hasHepC = latest.hepC === 'Ab +ve';

    if (hasHiv && hasHepB) summary.coInfectionHivHepB += 1;
    if (hasHiv && hasHepC) summary.coInfectionHivHepC += 1;
    if (hasHiv && !hasHepB && !hasHepC) summary.hivOnly += 1;
    if (!hasHiv && hasHepB && !hasHepC) summary.hepBOnly += 1;
    if (!hasHiv && !hasHepB && hasHepC) summary.hepCOnly += 1;
  }

  return summary;
}

export interface VomitedDoseGuidance {
  replacementDoseMg: number;
  replacementPercent: 0 | 50 | 100;
  requiresNewPrescription: boolean;
  title: string;
  guidance: string;
  reference: string;
}

/**
 * Garis Panduan Pendispensan RTG Methadone (BPF KKM) — PR4 Langkah 7 (m/s 26) & Seksyen 11 (m/s 7)
 * < 15 min: ganti dos penuh (100%)
 * 15–30 min: ganti 50% dos
 * > 30 min: tiada gantian dos
 */
export function evaluateVomitedDoseProtocol(
  originalDoseMg: number,
  minutesAfterIngestion: number
): VomitedDoseGuidance {
  const safeMinutes = Math.max(0, minutesAfterIngestion);
  if (safeMinutes < 15) {
    return {
      replacementDoseMg: originalDoseMg,
      replacementPercent: 100,
      requiresNewPrescription: true,
      title: 'Muntah < 15 Minit — Ganti Dos Penuh (100%)',
      guidance: `Disaksikan muntah kurang 15 minit selepas pengambilan. Cadangan gantian: ${originalDoseMg} mg (wajib dengan preskripsi baharu / pengesahan preskriber, Seksyen 11.2).`,
      reference: 'BPF PR4 Langkah 7 (m/s 26)',
    };
  }

  if (safeMinutes <= 30) {
    const halfDose = Math.round((originalDoseMg / 2) * 2) / 2;
    return {
      replacementDoseMg: halfDose,
      replacementPercent: 50,
      requiresNewPrescription: true,
      title: 'Muntah 15–30 Minit — Ganti 50% Dos',
      guidance: `Disaksikan muntah antara 15 hingga 30 minit selepas pengambilan. Cadangan gantian: ${halfDose} mg (50% dos asal) dengan preskripsi baharu preskriber.`,
      reference: 'BPF PR4 Langkah 7 (m/s 26)',
    };
  }

  return {
    replacementDoseMg: 0,
    replacementPercent: 0,
    requiresNewPrescription: false,
    title: 'Muntah > 30 Minit — Tiada Gantian Dos',
    guidance:
      'Penyerapan sirap methadone telah berlaku. Tiada gantian dos dibenarkan; pantau pesakit dan teruskan jadual harian esok.',
    reference: 'BPF PR4 Langkah 7 (m/s 26)',
  };
}

/**
 * Synchronized Individual Patient Hub matcher using No. KP (normalized), No. Daftar, or Name.
 */
export function matchPatientByHubQuery(patient: Patient, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const normalizedQ = q.replace(/[-\s]/g, '');
  const normalizedIc = patient.icNumber.toLowerCase().replace(/[-\s]/g, '');
  const normalizedId = patient.methadoneId.toLowerCase().replace(/[-\s]/g, '');

  return (
    patient.name.toLowerCase().includes(q) ||
    patient.icNumber.toLowerCase().includes(q) ||
    patient.methadoneId.toLowerCase().includes(q) ||
    normalizedIc.includes(normalizedQ) ||
    normalizedId.includes(normalizedQ)
  );
}

export interface RegistrationValidationInput {
  enrollmentType: 'Baharu' | 'Pindah Masuk' | 'Daftar Semula';
  methadoneId: string;
  name: string;
  icNumber: string;
  age: number;
  specialistUnder18Override?: boolean;
  phone: string;
  address: string;
  nextOfKinName: string;
  nextOfKinPhone: string;
  initialDoseMg: number;
  dsm5Confirmed: boolean;
  voluntaryConfirmed: boolean;
  noSevereHepaticFailure: boolean;
  noHypersensitivity: boolean;
  noRecentMaoi: boolean;
  noUncontrolledPsychiatric: boolean;
  consentSigned: boolean;
}

export function validatePatientRegistration(
  input: RegistrationValidationInput,
  existingPatients: Pick<Patient, 'id' | 'icNumber' | 'methadoneId' | 'name'>[]
): string | null {
  if (!input.name.trim()) return 'Nama penuh pesakit wajib diisi.';
  if (!input.icNumber.trim()) return 'No. Kad Pengenalan atau Pasport wajib diisi.';
  if (!input.methadoneId.trim()) return 'No. Daftar Methadone wajib diisi.';

  const normIc = input.icNumber.trim().toLowerCase().replace(/[-\s]/g, '');
  const normId = input.methadoneId.trim().toLowerCase().replace(/[-\s]/g, '');

  const dupIc = existingPatients.find(
    (p) => p.icNumber.toLowerCase().replace(/[-\s]/g, '') === normIc
  );
  if (dupIc) {
    return `No. KP ini telah berdaftar atas nama ${dupIc.name} (${dupIc.methadoneId}).`;
  }

  const dupId = existingPatients.find(
    (p) => p.methadoneId.toLowerCase().replace(/[-\s]/g, '') === normId
  );
  if (dupId) {
    return `No. Daftar ${input.methadoneId} telah digunakan oleh ${dupId.name}.`;
  }

  if (!Number.isFinite(input.age) || input.age < 12 || input.age > 95) {
    return 'Masukkan umur pesakit yang sah.';
  }
  if (input.age < 18 && !input.specialistUnder18Override) {
    return 'Pesakit berumur di bawah 18 tahun memerlukan pengesahan kelulusan pakar.';
  }
  if (!input.phone.trim()) return 'No. telefon pesakit wajib diisi.';
  if (!input.address.trim()) return 'Alamat tempat tinggal wajib diisi.';
  if (!input.nextOfKinName.trim() || !input.nextOfKinPhone.trim()) {
    return 'Nama dan nombor telefon waris terdekat wajib diisi.';
  }

  const maxDose = input.enrollmentType === 'Pindah Masuk' ? 160 : 40;
  if (!Number.isFinite(input.initialDoseMg) || input.initialDoseMg < 10 || input.initialDoseMg > maxDose) {
    return input.enrollmentType === 'Pindah Masuk'
      ? 'Dos pindahan mestilah antara 10 mg hingga 160 mg.'
      : 'Dos induksi awal mestilah antara 10 mg hingga maksima 40 mg.';
  }

  if (!input.dsm5Confirmed || !input.voluntaryConfirmed) {
    return 'Sahkan kriteria inklusi DSM-5 dan persetujuan sukarela pesakit.';
  }

  if (
    !input.noSevereHepaticFailure ||
    !input.noHypersensitivity ||
    !input.noRecentMaoi ||
    !input.noUncontrolledPsychiatric
  ) {
    return 'Semua saringan kriteria eksklusi wajib disahkan sebelum pendaftaran.';
  }

  if (!input.consentSigned) {
    return 'Kontrak Persetujuan Rawatan wajib ditandatangani oleh pesakit.';
  }

  return null;
}


