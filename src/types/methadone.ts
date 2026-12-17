export type PatientStatus =
  | 'Aktif'
  | 'Cicir'
  | 'Berhenti'
  | 'Diberhentikan'
  | 'Pindah Keluar'
  | 'Meninggal Dunia';

export type ReferralSource = 'Walk-In' | 'AADK' | 'NGO' | 'NSEP' | 'Lain-Lain';

export type TreatmentPhase = 'Induksi' | 'Pentitratan' | 'Pengekalan' | 'Detoksifikasi';

export type SpecialCategory =
  | 'Biasa'
  | 'Nelayan Laut Dalam'
  | 'Tahanan Lokap (OKT)'
  | 'Split-Dose'
  | 'Perjalanan Luar Negara / Haji';

export type SupervisionTier = 'Tinggi' | 'Sederhana' | 'Rendah' | 'Sangat Rendah';

export interface Patient {
  id: string;
  methadoneId: string; // e.g., MTH-2026-001
  name: string;
  icNumber: string;
  gender: 'L' | 'P';
  age: number;
  phone: string;
  address: string;
  nextOfKinName: string;
  nextOfKinPhone: string;
  registrationDate: string; // YYYY-MM-DD
  referralSource: ReferralSource;
  status: PatientStatus;
  phase: TreatmentPhase;
  specialCategory: SpecialCategory;
  currentDoseMg: number;
  splitDoseEveningMg?: number;
  prescriptionSerial: string;
  prescriptionStartDate: string; // YYYY-MM-DD
  prescriptionExpiryDate: string; // YYYY-MM-DD (max 3 months)
  prescriberName: string;
  dbbAllowed: boolean;
  dbbMaxDays: number; // 0 for DOT only, 1-3 normal, 4-6 extended, up to 14 fisherman
  supervisionTier: SupervisionTier;
  dbbContractSigned: boolean;
  consentSigned: boolean;
  isTransferIn?: boolean;
  isReRegistered?: boolean;
  lastDispensedDate: string; // YYYY-MM-DD
  allergies?: string;
  comorbidities?: string;
  citizenship?: 'Warganegara' | 'Bukan Warganegara';
  nextOfKinRelation?: string;
  employmentStatus?: 'Bekerja' | 'Bekerja Sendiri' | 'Tidak Bekerja';
  housingStatus?: 'Tetap' | 'Tidak Tetap';
  previousFacility?: string;
  primaryDrug?: string;
  routeOfUse?: 'Suntikan (PWID)' | 'Hidu / Chasing' | 'Oral / Lain';
  yearsOfOpioidUse?: number;
  priorTreatmentHistory?: string;
  baselineVitals?: {
    bp?: string;
    pulse?: string;
    weightKg?: string;
    physicalExamDone?: boolean;
  };
  baselineChecklist?: {
    preInductionUrine: boolean;
    hivRtk: boolean;
    hepBC: boolean;
    lft: boolean;
    cxrTb: boolean;
    otiWhoqol: boolean;
    idCardIssued: boolean;
  };
}

export type DispensingMode = 'DOT' | 'DBB' | 'Ramadan-DBB' | 'Lokap-DOT' | 'Split-Dose';

export interface DispensingRecord {
  id: string;
  patientId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  mode: DispensingMode;
  doseMg: number;
  dbbDays: number; // 0 if DOT only, >=1 if DBB supplied
  totalDispensedMg: number;
  syrupVolumeMl: number; // at 5mg/ml
  dilutedToMl: number | null; // null if >6 days undiluted exception
  missedDaysBeforeVisit: number;
  intoxicationScreened: boolean;
  heldDueToIntoxication: boolean;
  dispensedBy: string;
  witnessedBy: string; // Seksyen 11.4.6 requires >=2 staff present
  notes?: string;
}

export type AppointmentType =
  | 'Rawatan Susulan MO'
  | 'Penilaian Stabiliti DBB'
  | 'Kaunseling Individu'
  | 'Kaunseling Keluarga'
  | 'Kaunseling Berkumpulan'
  | 'Ujian Makmal / EKG';

export interface TbSymptomScreen {
  coughOver2Weeks: boolean;
  fever: boolean;
  nightSweats: boolean;
  weightLoss: boolean;
  referredForWorkup: boolean;
}

export interface AppointmentRecord {
  id: string;
  patientId: string;
  date: string; // YYYY-MM-DD
  type: AppointmentType;
  counsellingWeek?: number; // Lampiran 23: 2,3,4,5,7,9,11,13,15,18,21,24
  status: 'Dijadualkan' | 'Selesai' | 'Tidak Hadir (DNA)';
  clinician: string;
  tbScreen?: TbSymptomScreen;
  notes?: string;
}

export type HivRtkResult = 'Belum Diuji' | 'Tidak Reaktif' | 'Reaktif';
export type ConfirmatoryResult = 'Tidak Berkaitan' | 'Menunggu' | 'Negatif' | 'Positif';
export type HepBResult = 'Belum Diuji' | 'Ag +ve' | 'Ab +ve' | 'Ab -ve';
export type HepCResult = 'Belum Diuji' | 'Ab +ve' | 'Ab -ve';
export type LftResult = 'Belum Diuji' | 'Normal' | 'Abnormal';

export interface BloodAndScreeningRecord {
  id: string;
  patientId: string;
  date: string; // YYYY-MM-DD
  yearSchedule: number; // Lampiran 10: 0, 1, 2...
  preTestCounsellingDone: boolean;
  hivRtk: HivRtkResult;
  hivConfirmatory: ConfirmatoryResult;
  hivNotifiedPkd: boolean;
  hepB: HepBResult;
  hepC: HepCResult;
  lft: LftResult;
  lftNotes?: string;
  cxrTbResult?: 'Normal' | 'Abnormal / Rujuk' | 'Belum Dibuat';
  ekgQtcMs?: number | null;
  recordedBy: string;
  referralPlace?: string;
}

export type DrugScreenResult = 'Negatif' | 'Positif' | 'Tidak Diuji';

export interface UrineDrugRecord {
  id: string;
  patientId: string;
  date: string; // YYYY-MM-DD
  scheduleLabel: string; // e.g., Pra-Induksi, M1, M2, M3, M4, M6, M8, Bulan ke-3 (Rawak)
  doseAtTestMg: number;
  opiate: DrugScreenResult;
  cannabis: DrugScreenResult;
  ats: DrugScreenResult;
  benzo: DrugScreenResult;
  accompaniedBy: string;
  verifiedBy: string;
  notes?: string;
}

export interface DbbStabilityInput {
  attendanceRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  opioidUseRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  benzoUseRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  alcoholUseRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  stimulantUseRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  mentalStateRisk: 'LOW' | 'HIGH';
  comorbidityRisk: 'LOW' | 'MEDIUM';
  recentInjectionRisk: 'LOW' | 'HIGH';
  missedDosesRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  intoxicationRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  behaviourRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  diversionRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  udsProvided: boolean;
  stableAccommodation: boolean;
  stableOccupation: boolean;
  monthsStable: number;
  remoteOrSeaWorkWithDoc: boolean;
}

export interface StockLedgerEntry {
  id: string;
  serialNo: string;
  date: string; // YYYY-MM-DD
  type: 'TERIMA' | 'DISPEN' | 'PELARASAN';
  partyName: string; // Supplier or Patient Name
  icOrInvoice: string;
  address: string;
  receivedMl: number;
  dispensedMl: number;
  balanceMl: number;
  officerName: string;
  footnote?: string; // Peraturan 22(vi) dated footnote for corrections
}

export interface KeyMovementLog {
  id: string;
  date: string; // YYYY-MM-DD
  timeOut: string;
  timeIn?: string;
  officerName: string;
  purpose: string;
}

export interface ClinicProfile {
  facilityName: string;
  district: string;
  state: string;
  phone: string;
  activeOfficer: string;
  activeWitness: string;
  ramadanMode: boolean;
  lastCheckAndFoundDate?: string;
  lastCheckAndFoundPhysicalMl?: number;
  naloxoneAmpoulesInStock?: number;
}

export interface MethaCareDatabase {
  version: number;
  clinic: ClinicProfile;
  patients: Patient[];
  dispensingRecords: DispensingRecord[];
  appointments: AppointmentRecord[];
  bloodRecords: BloodAndScreeningRecord[];
  urineRecords: UrineDrugRecord[];
  stockLedger: StockLedgerEntry[];
  keyMovementLogs?: KeyMovementLog[];
}
