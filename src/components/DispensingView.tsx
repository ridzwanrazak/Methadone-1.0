import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Moon,
  Printer,
  RotateCw,
  ShieldAlert,
  Syringe,
  X,
} from 'lucide-react';
import type {DispensingMode, DispensingRecord, MethaCareDatabase, Patient} from '../types/methadone';
import {
  calculateDilutionVolume,
  calculateMissedDoseProtocol,
  daysBetween,
  evaluateVomitedDoseProtocol,
  isPrescriptionExpired,
} from '../utils/clinicalRules';

interface DispensingViewProps {
  db: MethaCareDatabase;
  activePatient: Patient;
  todayIso: string;
  onSelectPatient: (patientId: string) => void;
  onRecordDispensing: (record: Omit<DispensingRecord, 'id'>) => void;
  onToggleRamadanMode: (enabled: boolean) => void;
}

export const DispensingView: React.FC<DispensingViewProps> = ({
  db,
  activePatient,
  todayIso,
  onSelectPatient,
  onRecordDispensing,
  onToggleRamadanMode,
}) => {
  const [mode, setMode] = useState<DispensingMode>('DOT');
  const [dbbDays, setDbbDays] = useState<number>(0);
  const [customDoseMg, setCustomDoseMg] = useState<number>(activePatient.currentDoseMg);
  const [witnessedBy, setWitnessedBy] = useState<string>(db.clinic.activeWitness);
  const [notes, setNotes] = useState<string>('');
  const [intoxicationSigns, setIntoxicationSigns] = useState({
    pinpointPupils: false,
    sedationNodding: false,
    slurredSpeech: false,
    alcoholSmell: false,
  });
  const [doctorApprovedOverride, setDoctorApprovedOverride] = useState(false);
  const [showLabelModal, setShowLabelModal] = useState(false);
  const [showOverdoseProtocol, setShowOverdoseProtocol] = useState(false);
  const [showVomitHelper, setShowVomitHelper] = useState(false);
  const [vomitMinutes, setVomitMinutes] = useState<number>(10);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const missedDays = daysBetween(activePatient.lastDispensedDate, todayIso);
  const rxExpired = isPrescriptionExpired(activePatient.prescriptionExpiryDate, todayIso);
  const missedProtocol = calculateMissedDoseProtocol(activePatient.currentDoseMg, missedDays);
  const vomitGuidance = evaluateVomitedDoseProtocol(activePatient.currentDoseMg, vomitMinutes);

  // Sync defaults smoothly whenever the active Hub patient changes
  useEffect(() => {
    const protocol = calculateMissedDoseProtocol(
      activePatient.currentDoseMg,
      daysBetween(activePatient.lastDispensedDate, todayIso)
    );
    setCustomDoseMg(protocol.recommendedDoseMg ?? activePatient.currentDoseMg);
    if (activePatient.specialCategory === 'Tahanan Lokap (OKT)') {
      setMode('Lokap-DOT');
      setDbbDays(0);
    } else if (activePatient.specialCategory === 'Split-Dose') {
      setMode('Split-Dose');
      setDbbDays(0);
    } else if (db.clinic.ramadanMode && activePatient.dbbAllowed) {
      setMode('Ramadan-DBB');
      setDbbDays(1);
    } else {
      setMode('DOT');
      setDbbDays(0);
    }
    setIntoxicationSigns({
      pinpointPupils: false,
      sedationNodding: false,
      slurredSpeech: false,
      alcoholSmell: false,
    });
    setDoctorApprovedOverride(false);
    setShowVomitHelper(false);
    setNotes('');
    setFeedbackMsg(null);
  }, [activePatient.id, db.clinic.ramadanMode, todayIso]);

  const hasIntoxication = Object.values(intoxicationSigns).some(Boolean);
  const effectiveDbbDays = mode === 'DBB' || mode === 'Ramadan-DBB' ? Math.max(1, dbbDays) : 0;
  const dilution = calculateDilutionVolume(customDoseMg, mode, effectiveDbbDays);

  const bottlesSupplied =
    mode === 'DOT' || mode === 'Lokap-DOT' || mode === 'Split-Dose'
      ? 1
      : mode === 'Ramadan-DBB'
        ? 1 + effectiveDbbDays
        : effectiveDbbDays;
  const totalDispensedMg = customDoseMg * bottlesSupplied;
  const totalSyrupMl = Number((dilution.syrupVolumeMl * bottlesSupplied).toFixed(2));

  const dbbBlockedReason =
    activePatient.specialCategory === 'Tahanan Lokap (OKT)'
      ? 'OKT di lokap wajib DOT sahaja (Bab 2, Seksyen 6.2).'
      : rxExpired
        ? 'Preskripsi telah tamat tempoh — DBB terbatal automatik (Seksyen 9.6.11).'
        : !activePatient.dbbAllowed
          ? 'Pesakit belum diluluskan DBB dalam penilaian Lampiran 12.'
          : missedDays >= 3
            ? 'Pesakit tertinggal ≥ 3 hari — wajib penyeliaan DOT & semakan MO.'
            : null;

  const todayLogs = useMemo(
    () =>
      db.dispensingRecords
        .filter((r) => r.date === todayIso)
        .sort((a, b) => b.time.localeCompare(a.time)),
    [db.dispensingRecords, todayIso]
  );

  const handleSubmitDispensing = (e: React.FormEvent) => {
    e.preventDefault();

    if (!witnessedBy.trim()) {
      setFeedbackMsg('Sila masukkan nama Anggota Saksi (wajib kehadiran ≥ 2 anggota, Seksyen 11.4.6).');
      return;
    }

    if (hasIntoxication) {
      const nowTime = new Date().toTimeString().slice(0, 5);
      onRecordDispensing({
        patientId: activePatient.id,
        date: todayIso,
        time: nowTime,
        mode: 'DOT',
        doseMg: 0,
        dbbDays: 0,
        totalDispensedMg: 0,
        syrupVolumeMl: 0,
        dilutedToMl: null,
        missedDaysBeforeVisit: missedDays,
        intoxicationScreened: true,
        heldDueToIntoxication: true,
        dispensedBy: db.clinic.activeOfficer,
        witnessedBy: witnessedBy.trim(),
        notes: `DITANGGUH — tanda intoksikasi dikesan. Dirujuk kepada Pengamal Perubatan (Seksyen 10.7.1). ${notes}`.trim(),
      });
      setFeedbackMsg(
        `Pendispensan untuk ${activePatient.name} DITANGGUH & direkodkan untuk rujukan MO (Seksyen 10.7.1).`
      );
      return;
    }

    if (missedProtocol.requiresReInduction && !doctorApprovedOverride) {
      setFeedbackMsg(
        'Pesakit tertinggal ≥ 5 hari. Tandakan pengesahan pemeriksaan semula Pengamal Perubatan (induksi semula) sebelum merekod.'
      );
      return;
    }

    if (rxExpired && !doctorApprovedOverride) {
      setFeedbackMsg(
        'Preskripsi telah tamat tempoh. Dapatkan preskripsi baharu atau pengesahan Pengamal Perubatan dahulu.'
      );
      return;
    }

    const nowTime = new Date().toTimeString().slice(0, 5);
    onRecordDispensing({
      patientId: activePatient.id,
      date: todayIso,
      time: nowTime,
      mode,
      doseMg: customDoseMg,
      dbbDays: effectiveDbbDays,
      totalDispensedMg,
      syrupVolumeMl: totalSyrupMl,
      dilutedToMl: dilution.dilutedToMl,
      missedDaysBeforeVisit: missedDays,
      intoxicationScreened: true,
      heldDueToIntoxication: false,
      dispensedBy: db.clinic.activeOfficer,
      witnessedBy: witnessedBy.trim(),
      notes:
        notes.trim() ||
        (mode === 'DOT'
          ? 'DOT disahkan — ubat ditelan sempurna & pesakit digalakkan bercakap (BPF 7.3.6).'
          : `${mode} dibekalkan (${effectiveDbbDays} hari DBB) beserta penerangan penyimpanan selamat.`),
    });

    setFeedbackMsg(
      `Berjaya direkodkan: ${activePatient.name} (${activePatient.methadoneId}) — ${customDoseMg} mg (${mode}${effectiveDbbDays > 0 ? `, ${effectiveDbbDays} hari DBB` : ''}). Baki stok ditolak ${totalSyrupMl} ml.`
    );
    setNotes('');
  };

  return (
    <div className="space-y-5">
      {/* Compact Utility Bar (no duplicate page title) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-mono text-slate-500">
          Rx {activePatient.prescriptionSerial} · Sah hingga{' '}
          <strong className={rxExpired ? 'text-red-700' : 'text-slate-800'}>
            {activePatient.prescriptionExpiryDate}
          </strong>
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleRamadanMode(!db.clinic.ramadanMode)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              db.clinic.ramadanMode
                ? 'border-teal-700 bg-teal-50 text-teal-900'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            Ramadan: {db.clinic.ramadanMode ? 'Aktif' : 'Tutup'}
          </button>

          <button
            type="button"
            onClick={() => setShowVomitHelper((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              showVomitHelper
                ? 'border-amber-600 bg-amber-50 text-amber-950'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            Kes Muntah
          </button>

          <button
            type="button"
            onClick={() => setShowOverdoseProtocol(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100 transition-colors whitespace-nowrap"
          >
            <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
            Overdos
          </button>
        </div>
      </div>

      {/* Optional Vomited Dose Calculator */}
      {showVomitHelper && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-amber-950">Dos Gantian Kes Muntah</h2>
              <p className="text-xs text-amber-900">
                &lt;15 min: 100% · 15–30 min: 50% · &gt;30 min: tiada gantian
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="vomit-min-input" className="text-xs font-medium text-amber-950">
                Minit selepas telan:
              </label>
              <input
                id="vomit-min-input"
                type="number"
                min={1}
                max={120}
                value={vomitMinutes}
                onChange={(e) => setVomitMinutes(Math.max(0, Number(e.target.value) || 0))}
                className="w-20 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900"
              />
            </div>
          </div>

          <div className="rounded-lg border border-amber-200 bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 text-xs">
              <p className="font-semibold text-slate-900">{vomitGuidance.title}</p>
              <p className="text-slate-600">{vomitGuidance.guidance}</p>
            </div>
            {vomitGuidance.replacementDoseMg > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCustomDoseMg(vomitGuidance.replacementDoseMg);
                  setMode('DOT');
                  setDbbDays(0);
                  setNotes(
                    `Dos gantian kes termuntah (${vomitMinutes} minit selepas minum — ${vomitGuidance.replacementPercent}%, dengan kelulusan preskriber).`
                  );
                }}
                className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap shrink-0"
              >
                Guna {vomitGuidance.replacementDoseMg} mg
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Clean Full-Width Dispensing Workstation (Zero Clutter) */}
      <form
        onSubmit={handleSubmitDispensing}
        className="rounded-xl border border-slate-200 bg-white overflow-hidden"
      >
        <div className="p-6 space-y-6">
          {/* Missed-Dose Safety Alert (only when missed >= 3 or Rx expired) */}
          {(missedProtocol.severity !== 'normal' || rxExpired) && (
            <div
              className={`rounded-lg border p-3.5 ${
                missedProtocol.severity === 'critical' || rxExpired
                  ? 'border-red-200 bg-red-50/70 text-red-950'
                  : 'border-amber-200 bg-amber-50/70 text-amber-950'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                    missedProtocol.severity === 'critical' || rxExpired
                      ? 'text-red-700'
                      : 'text-amber-700'
                  }`}
                  aria-hidden="true"
                />
                <div className="space-y-0.5 text-xs">
                  <p className="font-semibold text-sm">{missedProtocol.title}</p>
                  <p className="leading-relaxed opacity-90">{missedProtocol.actionSummary}</p>
                  {missedProtocol.recommendedDoseMg !== null &&
                    missedProtocol.recommendedDoseMg !== activePatient.currentDoseMg && (
                      <p className="font-semibold font-mono pt-0.5">
                        Cadangan Dos: {missedProtocol.recommendedDoseMg} mg (diisi automatik)
                      </p>
                    )}
                </div>
              </div>
            </div>
          )}

          {/* Step 1: Intoxication Pre-Screening */}
          <fieldset className="space-y-2.5">
            <legend className="text-sm font-semibold text-slate-900">
              1. Saringan Intoksikasi
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {[
                {key: 'pinpointPupils', label: 'Pinpoint pupils'},
                {key: 'sedationNodding', label: 'Mengantuk / mengangguk'},
                {key: 'slurredSpeech', label: 'Pertuturan / jalan tak mantap'},
                {key: 'alcoholSmell', label: 'Bau alkohol / benzo'},
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2.5 cursor-pointer hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={intoxicationSigns[item.key as keyof typeof intoxicationSigns]}
                    onChange={(e) =>
                      setIntoxicationSigns((prev) => ({
                        ...prev,
                        [item.key]: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-red-700 focus:ring-red-600"
                  />
                  <span className="text-xs text-slate-700">{item.label}</span>
                </label>
              ))}
            </div>
            {hasIntoxication && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                <span>
                  <strong>Amaran Intoksikasi:</strong> Pendispensan akan ditangguhkan secara
                  automatik dan pesakit dirujuk kepada Pengamal Perubatan (Seksyen 10.7.1).
                </span>
              </div>
            )}
          </fieldset>

          {/* Step 3: 2-Column Mode/Dose Inputs + Auto Dilution & Stability Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-slate-200">
            <div className="lg:col-span-7 space-y-4">
              <div>
                <span className="block text-sm font-semibold text-slate-900 mb-2">
                  2. Kaedah &amp; Dos
                </span>
                <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg">
                  {(
                    [
                      {id: 'DOT', label: 'DOT'},
                      {id: 'DBB', label: 'DBB'},
                      {id: 'Ramadan-DBB', label: 'Ramadan'},
                      {id: 'Split-Dose', label: 'Split-Dose'},
                    ] as Array<{id: DispensingMode; label: string}>
                  ).map((opt) => {
                    const disabled =
                      (opt.id === 'DBB' || opt.id === 'Ramadan-DBB') && Boolean(dbbBlockedReason);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          setMode(opt.id);
                          if (opt.id === 'DBB') {
                            setDbbDays(Math.min(3, Math.max(1, activePatient.dbbMaxDays)));
                          } else if (opt.id === 'Ramadan-DBB') {
                            setDbbDays(1);
                          } else {
                            setDbbDays(0);
                          }
                        }}
                        className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          mode === opt.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : disabled
                              ? 'text-slate-400 cursor-not-allowed'
                              : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {dbbBlockedReason && (
                  <p className="mt-1.5 text-xs text-amber-800">{dbbBlockedReason}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="dispense-dose-input"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Dos Harian (mg)
                  </label>
                  <input
                    id="dispense-dose-input"
                    type="number"
                    min={5}
                    max={200}
                    step={2.5}
                    value={customDoseMg}
                    onChange={(e) => setCustomDoseMg(Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>

                {(mode === 'DBB' || mode === 'Ramadan-DBB') && (
                  <div>
                    <label
                      htmlFor="dbb-days-input"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Bil. Hari DBB (Maks {activePatient.dbbMaxDays})
                    </label>
                    <input
                      id="dbb-days-input"
                      type="number"
                      min={1}
                      max={Math.max(1, activePatient.dbbMaxDays)}
                      value={dbbDays}
                      onChange={(e) =>
                        setDbbDays(
                          Math.min(
                            Math.max(1, activePatient.dbbMaxDays),
                            Math.max(1, Number(e.target.value) || 1)
                          )
                        )
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    />
                  </div>
                )}

                <div className={mode === 'DBB' || mode === 'Ramadan-DBB' ? '' : 'sm:col-span-2'}>
                  <label
                    htmlFor="witness-officer-input"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Saksi
                  </label>
                  <input
                    id="witness-officer-input"
                    type="text"
                    value={witnessedBy}
                    onChange={(e) => setWitnessedBy(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="dispense-notes"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Catatan (Pilihan)
                </label>
                <input
                  id="dispense-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Catatan ringkas BR1..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>
            </div>

            {/* Right 5 cols: Auto Dilution Summary */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-slate-50/80 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">3. Sukatan (5mg/ml)</h3>
                {(mode === 'DBB' || mode === 'Ramadan-DBB') && (
                  <button
                    type="button"
                    onClick={() => setShowLabelModal(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900 whitespace-nowrap"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    Cetak Label
                  </button>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs pt-1">
                <div>
                  <dt className="text-slate-500">Sirap / Dos</dt>
                  <dd className="mt-0.5 text-lg font-bold font-mono tabular-nums text-slate-900">
                    {dilution.syrupVolumeMl} ml
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Paras Cairan</dt>
                  <dd className="mt-0.5 text-lg font-bold font-mono tabular-nums text-teal-800">
                    {dilution.isUndilutedException
                      ? 'Asal'
                      : `≥ ${dilution.dilutedToMl} ml`}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Jumlah Bekalan</dt>
                  <dd className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900">
                    {bottlesSupplied} unit ({totalDispensedMg} mg)
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Tolakan Stok</dt>
                  <dd className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900">
                    −{totalSyrupMl} ml
                  </dd>
                </div>
              </dl>

              <p className="text-xs text-slate-600 leading-relaxed pt-2 border-t border-slate-200">
                Stabil 7 hari pada suhu bilik · jangan simpan dalam peti sejuk.
              </p>
            </div>
          </div>

          {/* MO Override Confirmation when missed >= 5 days or Rx expired */}
          {(missedProtocol.requiresReInduction || rxExpired) && !hasIntoxication && (
            <label className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={doctorApprovedOverride}
                onChange={(e) => setDoctorApprovedOverride(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-amber-400 text-teal-700 focus:ring-teal-700"
              />
              <span className="text-xs text-amber-950 leading-relaxed">
                Saya mengesahkan Pengamal Perubatan ({activePatient.prescriberName}) telah memeriksa
                semula pesakit dan meluluskan dos induksi semula / preskripsi sah baharu hari ini.
              </span>
            </label>
          )}

          {feedbackMsg && (
            <div
              role="status"
              className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-teal-900"
            >
              {feedbackMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-slate-200">
            {(mode === 'DBB' || mode === 'Ramadan-DBB') && (
              <button
                type="button"
                onClick={() => setShowLabelModal(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                Pratonton Label DBB
              </button>
            )}

            <button
              type="submit"
              className={`inline-flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold text-white transition-colors whitespace-nowrap ${
                hasIntoxication
                  ? 'bg-red-700 hover:bg-red-800'
                  : 'bg-teal-700 hover:bg-teal-800'
              }`}
            >
              <Syringe className="h-4 w-4" aria-hidden="true" />
              {hasIntoxication ? 'Tangguh Dos & Rekod Rujukan MO' : 'Sahkan & Dispen Dos'}
            </button>
          </div>
        </div>
      </form>

      {/* Today's Attendance & Dispensing Register (Click any row to sync Hub) */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Rekod Kedatangan &amp; Pendispensan Hari Ini ({todayIso})
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {todayLogs.length} transaksi
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="py-2.5 px-4 font-medium">Masa</th>
                <th className="py-2.5 px-4 font-medium">Pesakit (No. Daftar / KP)</th>
                <th className="py-2.5 px-4 font-medium">Kaedah</th>
                <th className="py-2.5 px-4 font-medium text-right">Dos / Jumlah</th>
                <th className="py-2.5 px-4 font-medium text-right">Sirap (ml)</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {todayLogs.map((log) => {
                const pt = db.patients.find((p) => p.id === log.patientId);
                return (
                  <tr
                    key={log.id}
                    onClick={() => pt && onSelectPatient(pt.id)}
                    className={`cursor-pointer transition-colors ${
                      pt?.id === activePatient.id ? 'bg-teal-50/60' : 'hover:bg-slate-50/60'
                    }`}
                  >
                    <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-slate-600">
                      {log.time}
                    </td>
                    <td className="py-2.5 px-4">
                      <p className="font-medium text-slate-900">{pt?.name ?? log.patientId}</p>
                      <p className="text-xs font-mono text-slate-500">
                        {pt ? `${pt.methadoneId} · ${pt.icNumber}` : log.notes}
                      </p>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-700">
                      {log.mode}
                      {log.dbbDays > 0 ? ` (${log.dbbDays}h)` : ''}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-slate-900">
                      {log.doseMg} mg / {log.totalDispensedMg} mg
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-slate-900">
                      {log.syrupVolumeMl} ml
                    </td>
                    <td className="py-2.5 px-4 text-xs font-medium">
                      {log.heldDueToIntoxication ? (
                        <span className="text-red-700">Ditangguh (Intoksikasi)</span>
                      ) : (
                        <span className="text-emerald-700">✓ Didispen</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {todayLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                    Belum ada transaksi pendispensan direkodkan hari ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Printable Lampiran 21 / BPF m/s 34 DBB Label Modal */}
      {showLabelModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="label-modal-title"
        >
          <div className="w-full max-w-lg rounded-xl bg-white border border-slate-200 p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 no-print">
              <h3 id="label-modal-title" className="text-base font-bold text-slate-900">
                Pratonton Label DBB (Lampiran 21 &amp; BPF m/s 34)
              </h3>
              <button
                type="button"
                onClick={() => setShowLabelModal(false)}
                aria-label="Tutup pratonton label"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="my-5 rounded-lg border-2 border-slate-900 p-5 bg-white">
              <div className="grid grid-cols-2 gap-4 items-start">
                <div className="space-y-2 text-xs">
                  <p className="text-center font-medium text-slate-700">
                    Ubat Minum · Goncang Botol Dahulu
                  </p>
                  <div className="border-2 border-red-700 rounded px-2 py-1 text-center font-bold text-red-700 text-sm">
                    METHADONE SYRUP 5mg/ml
                  </div>
                  <p className="font-semibold text-slate-900">Minum ubat ini sekaligus</p>
                  <p className="font-mono text-slate-800">
                    Dos Dibekal: <strong>{customDoseMg} mg</strong> ({dilution.syrupVolumeMl} ml)
                  </p>
                  <p className="text-slate-700">
                    Pencairan:{' '}
                    {dilution.isUndilutedException
                      ? 'Kepekatan asal (cairkan sebelum minum)'
                      : `Dicairkan ke ≥ ${dilution.dilutedToMl} ml`}
                  </p>
                  <div className="border border-slate-400 rounded p-2 space-y-0.5">
                    <p className="font-semibold text-slate-900">Nama: {activePatient.name}</p>
                    <p className="font-mono text-slate-700">
                      ID: {activePatient.methadoneId} · KP: {activePatient.icNumber}
                    </p>
                    <p className="font-mono text-slate-700">Tarikh Dibekal: {todayIso}</p>
                    <p className="font-mono text-slate-700">
                      Unit DBB: 1 hingga {effectiveDbbDays} hari
                    </p>
                  </div>
                </div>

                <div className="space-y-3 text-xs text-center flex flex-col justify-between h-full">
                  <p className="font-semibold text-slate-900">
                    Perlu diambil / ditelan oleh Penama pada hari yang dinyatakan
                  </p>
                  <div className="border-2 border-red-700 rounded p-2 font-bold text-red-700">
                    AMARAN: JAUHI DARIPADA KANAK-KANAK
                  </div>
                  <p className="italic text-slate-700">
                    Boleh menyebabkan kemudaratan / kematian jika diambil oleh orang lain. Simpan
                    pada suhu bilik di tempat berkunci (JANGAN simpan dalam peti sejuk).
                  </p>
                  <div className="pt-2 border-t border-slate-200 text-left">
                    <p className="font-semibold text-slate-900">{db.clinic.facilityName}</p>
                    <p className="text-slate-600 font-mono">Tel: {db.clinic.phone}</p>
                    <p className="mt-1 font-bold text-red-700 text-center">UBAT TERKAWAL</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 no-print">
              <button
                type="button"
                onClick={() => setShowLabelModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                Cetak Label
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Emergency Overdose & Naloxone Reference Modal */}
      {showOverdoseProtocol && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="overdose-modal-title"
        >
          <div className="w-full max-w-2xl rounded-xl bg-white border border-slate-200 p-6 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h3 id="overdose-modal-title" className="text-base font-bold text-red-800">
                Protokol Kecemasan Overdos Methadone &amp; Naloxone (CPG 10.8 &amp; BPF 7.9)
              </h3>
              <button
                type="button"
                onClick={() => setShowOverdoseProtocol(false)}
                aria-label="Tutup protokol overdos"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs text-slate-700">
              <div className="rounded-lg border border-red-200 bg-red-50/70 p-4 text-red-950 space-y-1">
                <p className="font-semibold">
                  Stok Antidot Klinik: {db.clinic.naloxoneAmpoulesInStock ?? 12} ampul Inj. Naloxone
                </p>
                <p>
                  Tanda kritikal: Pinpoint pupils · Sedasi teruk · Berdengkur · Hipotensi ·
                  Bradikardia · Pernafasan cetek (RR &lt; 12) · Koma.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-lg border border-slate-200 p-4 space-y-2">
                  <p className="font-semibold text-slate-900">Dos Naloxone (Jabatan Kecemasan)</p>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Depresi pernafasan: <strong>2.0 mg Naloxone IV</strong>.</li>
                    <li>Tiada depresi pernafasan: <strong>0.01 mg/kg</strong>.</li>
                    <li>Ulang <strong>2–4 mg setiap 2–3 minit</strong> jika tiada respons.</li>
                  </ul>
                </div>

                <div className="rounded-lg border border-slate-200 p-4 space-y-2">
                  <p className="font-semibold text-slate-900">Pemantauan &amp; Rujukan Hospital</p>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Tempoh tindakan Naloxone (30–60m) jauh lebih pendek daripada methadone.</li>
                    <li>Pantau pesakit sekurang-kurangnya <strong>10–24 jam</strong> di wad.</li>
                    <li>Jangan tinggalkan pesakit bersendirian &amp; aktifkan ambulans segera.</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowOverdoseProtocol(false)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Tutup Rujukan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
