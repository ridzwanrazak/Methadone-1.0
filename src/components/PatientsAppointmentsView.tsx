import React, {useEffect, useMemo, useState} from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Printer,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import type {
  AppointmentRecord,
  AppointmentType,
  DbbStabilityInput,
  MethaCareDatabase,
  Patient,
  PatientStatus,
  SupervisionTier,
  TbSymptomScreen,
} from '../types/methadone';
import {
  daysBetween,
  evaluateDbbStability,
  getRecommendedFollowUpCadence,
  isPrescriptionExpired,
} from '../utils/clinicalRules';

import {PatientRegistrationPage} from './PatientRegistrationPage';

export type PatientSubTab = 'registration' | 'appointments' | 'counselling' | 'dbb' | 'br1';

interface PatientsAppointmentsViewProps {
  db: MethaCareDatabase;
  activePatient: Patient;
  todayIso: string;
  activeTab: PatientSubTab;
  onChangeTab: (tab: PatientSubTab) => void;
  onRegisterPatient: (patient: Omit<Patient, 'id'>) => void;
  onSelectPatient: (patientId: string) => void;
  onAddAppointment: (appointment: Omit<AppointmentRecord, 'id'>) => void;
  onUpdateAppointmentStatus: (
    appointmentId: string,
    status: AppointmentRecord['status'],
    tbScreen?: TbSymptomScreen
  ) => void;
  onUpdatePatientDbb: (
    patientId: string,
    update: {
      supervisionTier: SupervisionTier;
      dbbAllowed: boolean;
      dbbMaxDays: number;
      dbbContractSigned: boolean;
    }
  ) => void;
  onRenewPrescription: (
    patientId: string,
    update: {
      newDoseMg: number;
      newSerial: string;
      newExpiryIso: string;
      newStatus: PatientStatus;
    }
  ) => void;
}

const COUNSELLING_WEEKS = [2, 3, 4, 5, 7, 9, 11, 13, 15, 18, 21, 24] as const;

function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function addMonthsIso(isoDate: string, months: number): string {
  const d = new Date(`${isoDate}T00:00:00`);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export const PatientsAppointmentsView: React.FC<PatientsAppointmentsViewProps> = ({
  db,
  activePatient,
  todayIso,
  activeTab,
  onChangeTab,
  onRegisterPatient,
  onSelectPatient,
  onAddAppointment,
  onUpdateAppointmentStatus,
  onUpdatePatientDbb,
  onRenewPrescription,
}) => {

  const daysInTreatment = daysBetween(activePatient.registrationDate, todayIso);
  const followUpCadence = getRecommendedFollowUpCadence(daysInTreatment);
  const rxExpired = isPrescriptionExpired(activePatient.prescriptionExpiryDate, todayIso);

  // Appointment scheduling state
  const [aptDate, setAptDate] = useState(() => addDaysIso(todayIso, 14));
  const [aptType, setAptType] = useState<AppointmentType>('Rawatan Susulan MO');
  const [aptNotes, setAptNotes] = useState('');
  const [tbScreen, setTbScreen] = useState<TbSymptomScreen>({
    coughOver2Weeks: false,
    fever: false,
    nightSweats: false,
    weightLoss: false,
    referredForWorkup: false,
  });

  // Prescription renewal inline editor
  const [showRenewPanel, setShowRenewPanel] = useState(false);
  const [renewDose, setRenewDose] = useState<number>(activePatient.currentDoseMg);
  const [renewStatus, setRenewStatus] = useState<PatientStatus>(activePatient.status);
  const [renewSerial, setRenewSerial] = useState(`${activePatient.prescriptionSerial}-R`);

  // SPUB / CP4 destination state
  const [spubTargetFacility, setSpubTargetFacility] = useState('Klinik Kesihatan Tampin, Negeri Sembilan');
  const [spubDays, setSpubDays] = useState('7');

  // Lampiran 12 DBB Stability Form State
  const [dbbInput, setDbbInput] = useState<DbbStabilityInput>({
    attendanceRisk: 'LOW',
    opioidUseRisk: 'LOW',
    benzoUseRisk: 'LOW',
    alcoholUseRisk: 'LOW',
    stimulantUseRisk: 'LOW',
    mentalStateRisk: 'LOW',
    comorbidityRisk: 'LOW',
    recentInjectionRisk: 'LOW',
    missedDosesRisk: 'LOW',
    intoxicationRisk: 'LOW',
    behaviourRisk: 'LOW',
    diversionRisk: 'LOW',
    udsProvided: true,
    stableAccommodation: true,
    stableOccupation: true,
    monthsStable: 4,
    remoteOrSeaWorkWithDoc: false,
  });

  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    const days = daysBetween(activePatient.registrationDate, todayIso);
    const cadence = getRecommendedFollowUpCadence(days);
    setAptDate(addDaysIso(todayIso, cadence.nextIntervalDays));
    setRenewDose(activePatient.currentDoseMg);
    setRenewStatus(activePatient.status);
    setRenewSerial(`${activePatient.prescriptionSerial}-R`);
    setShowRenewPanel(false);
    setDbbInput((prev) => ({
      ...prev,
      monthsStable: Math.max(1, Math.floor(days / 30)),
      remoteOrSeaWorkWithDoc: activePatient.specialCategory === 'Nelayan Laut Dalam',
    }));
    setStatusNotice(null);
  }, [activePatient.id, todayIso]);

  const patientAppointments = useMemo(
    () =>
      db.appointments
        .filter((a) => a.patientId === activePatient.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [db.appointments, activePatient.id]
  );

  const patientDispensingHistory = useMemo(
    () =>
      db.dispensingRecords
        .filter((d) => d.patientId === activePatient.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [db.dispensingRecords, activePatient.id]
  );

  const completedCounsellingWeeks = useMemo(() => {
    const set = new Set<number>();
    for (const apt of patientAppointments) {
      if (apt.counsellingWeek && apt.status === 'Selesai') {
        set.add(apt.counsellingWeek);
      }
    }
    return set;
  }, [patientAppointments]);

  const dbbEvaluation = useMemo(() => evaluateDbbStability(dbbInput), [dbbInput]);

  const hasTbSymptoms =
    tbScreen.coughOver2Weeks || tbScreen.fever || tbScreen.nightSweats || tbScreen.weightLoss;

  const handleScheduleAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aptDate) return;
    onAddAppointment({
      patientId: activePatient.id,
      date: aptDate,
      type: aptType,
      status: 'Dijadualkan',
      clinician: activePatient.prescriberName,
      tbScreen: {...tbScreen, referredForWorkup: hasTbSymptoms || tbScreen.referredForWorkup},
      notes:
        aptNotes.trim() ||
        (hasTbSymptoms
          ? 'Gejala TB dikesan semasa saringan — dirujuk untuk CXR/kahak AFB (Seksyen 8.3.6).'
          : `Temujanji dijadualkan mengikut fasa: ${followUpCadence.stage}.`),
    });
    setAptNotes('');
    setTbScreen({
      coughOver2Weeks: false,
      fever: false,
      nightSweats: false,
      weightLoss: false,
      referredForWorkup: false,
    });
    setStatusNotice(`Temujanji ${aptType} untuk ${activePatient.name} pada ${aptDate} disimpan.`);
  };

  const handleToggleCounsellingWeek = (week: number) => {
    const existing = patientAppointments.find((a) => a.counsellingWeek === week);
    if (existing) {
      onUpdateAppointmentStatus(
        existing.id,
        existing.status === 'Selesai' ? 'Dijadualkan' : 'Selesai'
      );
      setStatusNotice(`Status kaunseling Minggu ${week} (Lampiran 23) dikemaskini.`);
    } else {
      onAddAppointment({
        patientId: activePatient.id,
        date: todayIso,
        type: week % 3 === 0 ? 'Kaunseling Keluarga' : 'Kaunseling Individu',
        counsellingWeek: week,
        status: 'Selesai',
        clinician: db.clinic.activeWitness,
        notes: `Sesi kaunseling berstruktur Minggu ${week} lengkap direkodkan (Lampiran 23).`,
      });
      setStatusNotice(`Kaunseling Minggu ${week} (Lampiran 23) direkodkan selesai.`);
    }
  };

  const handleApplyDbbAssessment = () => {
    const isFisherman = activePatient.specialCategory === 'Nelayan Laut Dalam';
    const maxDays =
      dbbEvaluation.tier === 'Sangat Rendah' && isFisherman
        ? 14
        : dbbEvaluation.maxTakeAwayDaysPerWeek;
    onUpdatePatientDbb(activePatient.id, {
      supervisionTier: dbbEvaluation.tier,
      dbbAllowed: maxDays > 0,
      dbbMaxDays: maxDays,
      dbbContractSigned: maxDays > 0,
    });
    setStatusNotice(
      `Penilaian Lampiran 12 digunakan: Tahap Penyeliaan ${dbbEvaluation.tier} (Maks ${maxDays} hari DBB).`
    );
  };

  const handleSavePrescriptionRenewal = (e: React.FormEvent) => {
    e.preventDefault();
    const newExpiryIso = addMonthsIso(todayIso, 3);
    onRenewPrescription(activePatient.id, {
      newDoseMg: renewDose,
      newSerial: renewSerial.trim() || activePatient.prescriptionSerial,
      newExpiryIso,
      newStatus: renewStatus,
    });
    setShowRenewPanel(false);
    setStatusNotice(
      `Preskripsi ${activePatient.name} diperbaharui (${renewDose} mg, sah hingga ${newExpiryIso}).`
    );
  };

  return (
    <div className="space-y-5">
      {/* Sub-Section Tab Bar */}
      <div
        role="tablist"
        aria-label="Sub-modul Pesakit"
        className="flex flex-wrap gap-1.5 p-1 bg-slate-200/70 rounded-lg max-w-3xl no-print"
      >
        {(
          [
            {id: 'registration', label: 'Pendaftaran'},
            {id: 'appointments', label: 'Temujanji'},
            {id: 'counselling', label: 'Kaunseling'},
            {id: 'dbb', label: 'Kelayakan DBB'},
            {id: 'br1', label: 'BR1 & SPUB'},
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => onChangeTab(tab.id)}
            className={`flex-1 px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 0: Dedicated KKM Patient Registration Page */}
      {activeTab === 'registration' && (
        <PatientRegistrationPage
          existingPatients={db.patients}
          todayIso={todayIso}
          activeOfficer={db.clinic.activeOfficer}
          onRegister={onRegisterPatient}
          onSelectExistingPatient={(patientId) => {
            onSelectPatient(patientId);
            onChangeTab('appointments');
          }}
        />
      )}

      {/* Compact Clinical Strip (hidden during new patient registration) */}
      {activeTab !== 'registration' && (
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-3.5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              <span>
                <span className="text-slate-400">Rx:</span>{' '}
                <strong className={`font-mono ${rxExpired ? 'text-red-700' : 'text-slate-900'}`}>
                  {activePatient.prescriptionSerial} ({activePatient.prescriptionExpiryDate})
                </strong>
              </span>
              <span>
                <span className="text-slate-400">Daftar:</span>{' '}
                <span className="font-mono text-slate-800">{activePatient.registrationDate}</span>
              </span>
              <span>
                <span className="text-slate-400">Waris:</span> {activePatient.nextOfKinName} (
                {activePatient.nextOfKinPhone})
              </span>
              <span>
                <span className="text-slate-400">Alahan:</span> {activePatient.allergies || 'Tiada'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowRenewPanel((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 no-print"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Kemaskini Rx
            </button>
          </div>

          {showRenewPanel && (
            <form
              onSubmit={handleSavePrescriptionRenewal}
              className="rounded-lg border border-teal-200 bg-teal-50/50 p-4 space-y-3 no-print"
            >
              <p className="text-xs font-semibold text-teal-950">
                Pembaharuan Preskripsi 3 Bulan (Seksyen 11.1.6) &amp; Kemaskini Status
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="renew-dose" className="block text-xs font-medium text-slate-700 mb-1">
                    Dos Baharu (mg)
                  </label>
                  <input
                    id="renew-dose"
                    type="number"
                    min={5}
                    max={200}
                    step={2.5}
                    value={renewDose}
                    onChange={(e) => setRenewDose(Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="renew-serial"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    No. Siri Preskripsi
                  </label>
                  <input
                    id="renew-serial"
                    type="text"
                    value={renewSerial}
                    onChange={(e) => setRenewSerial(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-mono"
                  />
                </div>
                <div>
                  <label
                    htmlFor="renew-status"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Status Rawatan
                  </label>
                  <select
                    id="renew-status"
                    value={renewStatus}
                    onChange={(e) => setRenewStatus(e.target.value as PatientStatus)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Cicir">Cicir (&gt;3 Bulan)</option>
                    <option value="Berhenti">Berhenti</option>
                    <option value="Pindah Keluar">Pindah Keluar</option>
                    <option value="Diberhentikan">Diberhentikan</option>
                    <option value="Meninggal Dunia">Meninggal Dunia</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRenewPanel(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  Simpan Pembaharuan (+3 Bulan)
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {statusNotice && activeTab !== 'registration' && (
        <div
          role="status"
          className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-teal-900 no-print"
        >
          {statusNotice}
        </div>
      )}

      {/* TAB 1: Appointments + TB Symptom Screening */}
      {activeTab === 'appointments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleScheduleAppointment}
            className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <CalendarPlus className="h-4 w-4 text-teal-700" aria-hidden="true" />
                Jadual Temujanji
              </h2>
              <span className="text-xs text-teal-800 font-medium">{followUpCadence.frequency}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="apt-date" className="block text-xs font-medium text-slate-700 mb-1">
                  Tarikh
                </label>
                <input
                  id="apt-date"
                  type="date"
                  value={aptDate}
                  onChange={(e) => setAptDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="apt-type" className="block text-xs font-medium text-slate-700 mb-1">
                  Jenis
                </label>
                <select
                  id="apt-type"
                  value={aptType}
                  onChange={(e) => setAptType(e.target.value as AppointmentType)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Rawatan Susulan MO">Rawatan Susulan MO</option>
                  <option value="Penilaian Stabiliti DBB">Penilaian Stabiliti DBB</option>
                  <option value="Kaunseling Individu">Kaunseling Individu</option>
                  <option value="Kaunseling Keluarga">Kaunseling Keluarga</option>
                  <option value="Ujian Makmal / EKG">Ujian Makmal / EKG</option>
                </select>
              </div>
            </div>

            <fieldset className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
              <legend className="text-xs font-semibold text-slate-800 px-1 flex items-center gap-1.5">
                <Stethoscope className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                Saringan TB
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                {[
                  {key: 'coughOver2Weeks', label: 'Batuk ≥ 2 minggu'},
                  {key: 'fever', label: 'Demam berlarutan'},
                  {key: 'nightSweats', label: 'Berpeluh waktu malam'},
                  {key: 'weightLoss', label: 'Susut berat badan'},
                ].map((item) => (
                  <label key={item.key} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tbScreen[item.key as keyof TbSymptomScreen] as boolean}
                      onChange={(e) =>
                        setTbScreen((prev) => ({...prev, [item.key]: e.target.checked}))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-amber-700"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
              {hasTbSymptoms && (
                <p className="text-xs font-semibold text-red-700 pt-1">
                  Gejala TB dikesan — rujuk untuk ujian kahak AFB &amp; CXR segera.
                </p>
              )}
            </fieldset>

            <div>
              <label htmlFor="apt-notes" className="block text-xs font-medium text-slate-700 mb-1">
                Nota Klinikal Temujanji
              </label>
              <input
                id="apt-notes"
                type="text"
                value={aptNotes}
                onChange={(e) => setAptNotes(e.target.value)}
                placeholder="Cth: Semak keputusan LFT & pembaharuan preskripsi 3 bulan"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
              >
                <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Simpan Temujanji
              </button>
            </div>
          </form>

          <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Sejarah &amp; Jadual Temujanji ({patientAppointments.length})
              </h2>
            </div>
            <ul className="divide-y divide-slate-200">
              {patientAppointments.map((apt) => {
                const tbPos =
                  apt.tbScreen &&
                  (apt.tbScreen.coughOver2Weeks ||
                    apt.tbScreen.fever ||
                    apt.tbScreen.nightSweats ||
                    apt.tbScreen.weightLoss);
                return (
                  <li
                    key={apt.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <p className="text-xs font-mono text-slate-500">
                        {apt.date} · {apt.clinician}
                        {apt.counsellingWeek ? ` · Kaunseling M${apt.counsellingWeek}` : ''}
                        {tbPos ? ' · TB: Bergejala' : ' · TB: Negatif'}
                      </p>
                      <p className="text-sm font-semibold text-slate-900">{apt.type}</p>
                      {apt.notes && <p className="text-xs text-slate-600">{apt.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-xs font-semibold ${
                          apt.status === 'Selesai'
                            ? 'text-emerald-700'
                            : apt.status === 'Tidak Hadir (DNA)'
                              ? 'text-red-700'
                              : 'text-amber-800'
                        }`}
                      >
                        {apt.status}
                      </span>
                      {apt.status === 'Dijadualkan' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onUpdateAppointmentStatus(apt.id, 'Selesai')}
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                          >
                            Selesai
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateAppointmentStatus(apt.id, 'Tidak Hadir (DNA)')}
                            className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-800 hover:bg-red-100 whitespace-nowrap"
                          >
                            DNA
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
              {patientAppointments.length === 0 && (
                <li className="px-5 py-8 text-center text-xs text-slate-500">
                  Tiada rekod temujanji bagi pesakit ini.
                </li>
              )}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 2: Lampiran 23 Counselling Tracker */}
      {activeTab === 'counselling' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-teal-700" aria-hidden="true" />
                Jadual Kaunseling Berstruktur (Lampiran 23 · m/s 77)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Klik mana-mana minggu sasaran untuk menandakan sesi kaunseling individu / keluarga
                selesai.
              </p>
            </div>
            <span className="font-mono tabular-nums text-xs font-semibold text-teal-800">
              {completedCounsellingWeeks.size} / {COUNSELLING_WEEKS.length} minggu selesai
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {COUNSELLING_WEEKS.map((week) => {
              const done = completedCounsellingWeeks.has(week);
              return (
                <button
                  key={week}
                  type="button"
                  onClick={() => handleToggleCounsellingWeek(week)}
                  className={`flex items-center justify-between rounded-lg border px-3.5 py-3 text-left transition-colors ${
                    done
                      ? 'border-teal-600 bg-teal-50 text-teal-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <p className="text-xs font-mono font-bold">Minggu {week}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{done ? 'Selesai' : 'Belum'}</p>
                  </div>
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${done ? 'text-teal-700' : 'text-slate-300'}`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Lampiran 12 Interactive DBB Stability Assessment */}
      {activeTab === 'dbb' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-teal-700" aria-hidden="true" />
              Penilaian Stabiliti Dos Bawa Balik — Lampiran 12 (3 Penilai: MO, PF, PPP)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mengira Tahap Penyeliaan &amp; had hari DBB secara automatik mengikut matriks risiko
              KKM (CPG m/s 63–64 &amp; BPF Seksyen 15).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {[
              {key: 'attendanceRisk', label: 'A. Kehadiran Temujanji MO'},
              {key: 'opioidUseRisk', label: 'A. Penggunaan Opiat Tambahan'},
              {key: 'benzoUseRisk', label: 'A. Penggunaan Benzodiazepine'},
              {key: 'alcoholUseRisk', label: 'A. Penggunaan Alkohol'},
              {key: 'missedDosesRisk', label: 'B. Kekerapan Tertinggal Dos'},
              {key: 'intoxicationRisk', label: 'B. Episod Intoksikasi / Overdos'},
              {key: 'behaviourRisk', label: 'B. Tingkah Laku di Klinik'},
              {key: 'diversionRisk', label: 'B. Risiko Penyelewengan DBB'},
            ].map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={`dbb-${field.key}`}
                  className="block font-medium text-slate-700 mb-1"
                >
                  {field.label}
                </label>
                <select
                  id={`dbb-${field.key}`}
                  value={dbbInput[field.key as keyof DbbStabilityInput] as string}
                  onChange={(e) =>
                    setDbbInput((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                >
                  <option value="LOW">Risiko Rendah (Stabil)</option>
                  <option value="MEDIUM">Risiko Sederhana</option>
                  <option value="HIGH">Risiko Tinggi (Sekat DBB)</option>
                </select>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2 border-t border-slate-100">
            <div>
              <label htmlFor="dbb-months" className="block font-medium text-slate-700 mb-1">
                Tempoh Rawatan Stabil (Bulan)
              </label>
              <input
                id="dbb-months"
                type="number"
                min={0}
                max={120}
                value={dbbInput.monthsStable}
                onChange={(e) =>
                  setDbbInput((prev) => ({
                    ...prev,
                    monthsStable: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="w-40 rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-mono tabular-nums text-slate-900"
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={dbbInput.udsProvided}
                  onChange={(e) =>
                    setDbbInput((prev) => ({...prev, udsProvided: e.target.checked}))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                <span>C. Memberikan sampel urin (UDS) apabila diminta</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={dbbInput.stableAccommodation && dbbInput.stableOccupation}
                  onChange={(e) =>
                    setDbbInput((prev) => ({
                      ...prev,
                      stableAccommodation: e.target.checked,
                      stableOccupation: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                <span>C. Tempat tinggal &amp; pekerjaan stabil (PPP)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={dbbInput.remoteOrSeaWorkWithDoc}
                  onChange={(e) =>
                    setDbbInput((prev) => ({
                      ...prev,
                      remoteOrSeaWorkWithDoc: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                <span>Kerja luar kawasan / Nelayan Laut Dalam berdokumen</span>
              </label>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-slate-900">
                Keputusan Automatik: Tahap Penyeliaan{' '}
                <span className="text-teal-800">{dbbEvaluation.tier}</span>
              </p>
              <span className="font-mono tabular-nums text-xs font-semibold text-slate-800">
                Had DBB: {dbbEvaluation.maxTakeAwayDaysPerWeek} hari / minggu
              </span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{dbbEvaluation.summary}</p>
            {dbbEvaluation.highRiskFactors.length > 0 && (
              <ul className="list-disc pl-4 text-xs text-red-800 space-y-0.5 pt-1">
                {dbbEvaluation.highRiskFactors.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            )}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleApplyDbbAssessment}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
              >
                Lulus &amp; Kemaskini Profil DBB Pesakit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Carta Pengubatan BR1 & Borang SPUB_Methadone / CP4 (BPF KKM) */}
      {activeTab === 'br1' && (
        <div className="space-y-6">
          {/* BR1 Medication Chart */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  BR1 — Carta Pengubatan Methadone (Format II · BPF m/s 12–13)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tersinkron automatik melalui No. Daftar{' '}
                  <span className="font-mono font-semibold text-slate-800">
                    {activePatient.methadoneId}
                  </span>{' '}
                  &amp; No. KP{' '}
                  <span className="font-mono font-semibold text-slate-800">
                    {activePatient.icNumber}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap no-print"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Cetak Carta BR1 / SPUB
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
                <div>
                  <p className="text-slate-500">Nama / No. Daftar / No. KP</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{activePatient.name}</p>
                  <p className="font-mono text-slate-700">
                    {activePatient.methadoneId} · {activePatient.icNumber}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Preskripsi Aktif (Rx)</p>
                  <p className="font-mono font-semibold text-slate-900 mt-0.5">
                    Methadone Syrup {activePatient.currentDoseMg} mg OD ({activePatient.prescriptionSerial})
                  </p>
                  <p className="text-slate-600">
                    {activePatient.prescriberName} · Sah hingga {activePatient.prescriptionExpiryDate}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Alamat &amp; Alahan</p>
                  <p className="text-slate-800 mt-0.5">{activePatient.address}</p>
                  <p className="text-slate-600">Alahan: {activePatient.allergies || 'Tiada'}</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                      <th className="py-2 px-3 font-medium">Tarikh</th>
                      <th className="py-2 px-3 font-medium">Masa</th>
                      <th className="py-2 px-3 font-medium">Kehadiran (✓ / TH)</th>
                      <th className="py-2 px-3 font-medium">Kaedah &amp; Dos</th>
                      <th className="py-2 px-3 font-medium">Pegawai Farmasi (T/T)</th>
                      <th className="py-2 px-3 font-medium">Progress Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {patientDispensingHistory.map((rec) => (
                      <tr key={rec.id}>
                        <td className="py-2.5 px-3 font-mono tabular-nums">{rec.date}</td>
                        <td className="py-2.5 px-3 font-mono tabular-nums">{rec.time}</td>
                        <td className="py-2.5 px-3 font-semibold">
                          {rec.heldDueToIntoxication ? (
                            <span className="text-red-700">TH (Ditangguh)</span>
                          ) : (
                            <span className="text-emerald-700">✓ Hadir</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono">
                          {rec.mode} · {rec.doseMg} mg
                          {rec.dbbDays > 0 ? ` (${rec.dbbDays}h DBB)` : ''}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700">{rec.dispensedBy}</td>
                        <td className="py-2.5 px-3 text-slate-600">{rec.notes ?? '—'}</td>
                      </tr>
                    ))}
                    {patientDispensingHistory.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-500">
                          Tiada sejarah administrasi direkodkan setakat ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* SPUB_Methadone & CP4 Referral Continuity Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Rujukan SPUB_Methadone &amp; Nota Rujukan CP4/Methadone (BPF m/s 17–18, PR6–PR7)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Seksyen 18.2.2: Fasiliti penerima <strong>WAJIB mengekalkan No. Pendaftaran asal</strong>{' '}
                (<span className="font-mono font-semibold">{activePatient.methadoneId}</span>) &amp;
                salinan preskripsi bercop SPUB tanpa pindaan.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs no-print">
              <div className="sm:col-span-2">
                <label
                  htmlFor="spub-target"
                  className="block font-medium text-slate-700 mb-1"
                >
                  Fasiliti Yang Dirujuk (SPUB / Pindah Pusat Rawatan)
                </label>
                <input
                  id="spub-target"
                  type="text"
                  value={spubTargetFacility}
                  onChange={(e) => setSpubTargetFacility(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="spub-days" className="block font-medium text-slate-700 mb-1">
                  Tempoh Bekalan SPUB (Hari)
                </label>
                <input
                  id="spub-days"
                  type="number"
                  min={1}
                  max={30}
                  value={spubDays}
                  onChange={(e) => setSpubDays(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>

            <div className="rounded-lg border border-slate-300 bg-slate-50/60 p-4 text-xs space-y-2">
              <div className="flex flex-wrap justify-between gap-2 pb-2 border-b border-slate-200">
                <span className="font-bold text-slate-900">
                  BORANG SPUB_METHADONE / NOTA RUJUKAN CP4
                </span>
                <span className="font-mono text-slate-600">Tarikh: {todayIso}</span>
              </div>
              <p className="text-slate-700">
                <strong>Fasiliti Merujuk:</strong> {db.clinic.facilityName} (Tel: {db.clinic.phone})
                → <strong>Fasiliti Dirujuk:</strong> {spubTargetFacility}
              </p>
              <p className="text-slate-800 font-mono">
                Pesakit: {activePatient.name} · No. Daftar Asal: {activePatient.methadoneId} · No.
                KP: {activePatient.icNumber}
              </p>
              <p className="text-slate-700">
                <strong>Preskripsi:</strong> {activePatient.prescriptionSerial} · Dos:{' '}
                <strong className="font-mono">{activePatient.currentDoseMg} mg/hari</strong> ·
                Tempoh SPUB: <strong className="font-mono">{spubDays} hari</strong> · Status
                Kaunseling: {completedCounsellingWeeks.size > 0 ? 'Telah diberi' : 'Dalam jadual'} ·
                Pegawai Farmasi Merujuk: {db.clinic.activeOfficer}.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
