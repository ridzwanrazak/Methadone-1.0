import React, {useEffect, useMemo, useState} from 'react';
import {AlertTriangle, FlaskConical, HeartPulse, Info, PlusCircle, TestTube2} from 'lucide-react';
import type {
  BloodAndScreeningRecord,
  ConfirmatoryResult,
  DrugScreenResult,
  HepBResult,
  HepCResult,
  HivRtkResult,
  LftResult,
  MethaCareDatabase,
  Patient,
  UrineDrugRecord,
} from '../types/methadone';
import {
  daysBetween,
  evaluateQTCInterval,
  getRecommendedUrinePhase,
} from '../utils/clinicalRules';

interface LabAndUrineViewProps {
  db: MethaCareDatabase;
  activePatient: Patient;
  todayIso: string;
  onSelectPatient: (patientId: string) => void;
  onAddBloodRecord: (record: Omit<BloodAndScreeningRecord, 'id'>) => void;
  onAddUrineRecord: (record: Omit<UrineDrugRecord, 'id'>) => void;
}

export const LabAndUrineView: React.FC<LabAndUrineViewProps> = ({
  db,
  activePatient,
  todayIso,
  onSelectPatient,
  onAddBloodRecord,
  onAddUrineRecord,
}) => {
  const activePatients = useMemo(
    () => db.patients.filter((p) => p.status === 'Aktif'),
    [db.patients]
  );

  const [activeTab, setActiveTab] = useState<'blood' | 'urine'>('blood');
  const [tableScope, setTableScope] = useState<'patient' | 'all'>('patient');

  // Blood / RTK / LFT / EKG form state (always bound to synchronized activePatient)
  const [preTestCounsellingDone, setPreTestCounsellingDone] = useState(true);
  const [hivRtk, setHivRtk] = useState<HivRtkResult>('Tidak Reaktif');
  const [hivConfirmatory, setHivConfirmatory] = useState<ConfirmatoryResult>('Tidak Berkaitan');
  const [hivNotifiedPkd, setHivNotifiedPkd] = useState(false);
  const [hepB, setHepB] = useState<HepBResult>('Ab -ve');
  const [hepC, setHepC] = useState<HepCResult>('Ab -ve');
  const [lft, setLft] = useState<LftResult>('Normal');
  const [lftNotes, setLftNotes] = useState('');
  const [cxrTbResult, setCxrTbResult] = useState<'Normal' | 'Abnormal / Rujuk' | 'Belum Dibuat'>(
    'Normal'
  );
  const [ekgQtcInput, setEkgQtcInput] = useState<string>('');

  // Urine 4-panel UDS form state (Lampiran 11)
  const [udsScheduleLabel, setUdsScheduleLabel] = useState('');
  const [opiate, setOpiate] = useState<DrugScreenResult>('Negatif');
  const [cannabis, setCannabis] = useState<DrugScreenResult>('Negatif');
  const [ats, setAts] = useState<DrugScreenResult>('Negatif');
  const [benzo, setBenzo] = useState<DrugScreenResult>('Negatif');
  const [udsNotes, setUdsNotes] = useState('');

  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const days = daysBetween(activePatient.registrationDate, todayIso);
    setUdsScheduleLabel(getRecommendedUrinePhase(days));
    setNotice(null);
  }, [activePatient.id, todayIso]);

  useEffect(() => {
    if (hivRtk === 'Reaktif' && hivConfirmatory === 'Tidak Berkaitan') {
      setHivConfirmatory('Menunggu');
    } else if (hivRtk !== 'Reaktif') {
      setHivConfirmatory('Tidak Berkaitan');
      setHivNotifiedPkd(false);
    }
  }, [hivRtk, hivConfirmatory]);

  const handleSaveBloodRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const yearsInTreatment = Math.floor(
      daysBetween(activePatient.registrationDate, todayIso) / 365
    );
    const parsedQtc = ekgQtcInput.trim() ? Number(ekgQtcInput) : null;

    onAddBloodRecord({
      patientId: activePatient.id,
      date: todayIso,
      yearSchedule: yearsInTreatment,
      preTestCounsellingDone,
      hivRtk,
      hivConfirmatory,
      hivNotifiedPkd: hivConfirmatory === 'Positif' ? hivNotifiedPkd : false,
      hepB,
      hepC,
      lft,
      lftNotes: lftNotes.trim() || undefined,
      cxrTbResult,
      ekgQtcMs: parsedQtc && Number.isFinite(parsedQtc) ? parsedQtc : null,
      recordedBy: db.clinic.activeOfficer,
    });

    setLftNotes('');
    setEkgQtcInput('');
    setNotice(
      hivRtk === 'Reaktif'
        ? `Keputusan HIV RTK Reaktif untuk ${activePatient.name} (${activePatient.methadoneId}) direkodkan. Sila hantar sampel darah pengesahan makmal mengikut Lampiran 8.`
        : `Rekod ujian darah, LFT & EKG untuk ${activePatient.name} (${activePatient.methadoneId}) berjaya disimpan.`
    );
  };

  const handleSaveUrineRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const anyPositive =
      opiate === 'Positif' || cannabis === 'Positif' || ats === 'Positif' || benzo === 'Positif';

    onAddUrineRecord({
      patientId: activePatient.id,
      date: todayIso,
      scheduleLabel: udsScheduleLabel.trim() || 'Rawak Bulanan',
      doseAtTestMg: activePatient.currentDoseMg,
      opiate,
      cannabis,
      ats,
      benzo,
      accompaniedBy: db.clinic.activeWitness,
      verifiedBy: db.clinic.activeOfficer,
      notes:
        udsNotes.trim() ||
        (anyPositive
          ? 'Keputusan positif direkodkan — rawatan methadone DITERUSKAN (Polisi 5.3 & 6.13); semak dos & jadual kaunseling.'
          : 'Semua 4 panel ujian urin negatif.'),
    });

    setUdsNotes('');
    setNotice(
      anyPositive
        ? `Ujian urin untuk ${activePatient.name} disimpan (Positif dikesan). Peringatan SOP 5.3: Jangan hentikan rawatan methadone; nilai semula dos & kaunseling.`
        : `Keputusan ujian urin 4-panel untuk ${activePatient.name} berjaya disimpan.`
    );
  };

  const bloodRows = useMemo(() => {
    if (tableScope === 'patient') {
      return db.bloodRecords
        .filter((r) => r.patientId === activePatient.id)
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((record) => ({
          patient: activePatient,
          record,
          qtcEval: evaluateQTCInterval(activePatient.currentDoseMg, record.ekgQtcMs ?? null),
        }));
    }

    return activePatients.map((patient) => {
      const latest = db.bloodRecords
        .filter((r) => r.patientId === patient.id)
        .sort((a, b) => b.date.localeCompare(a.date))[0];
      return {
        patient,
        record: latest ?? null,
        qtcEval: evaluateQTCInterval(patient.currentDoseMg, latest?.ekgQtcMs ?? null),
      };
    });
  }, [tableScope, db.bloodRecords, activePatient, activePatients]);

  const sortedUrineRecords = useMemo(() => {
    return db.urineRecords
      .filter((r) => tableScope === 'all' || r.patientId === activePatient.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [db.urineRecords, tableScope, activePatient.id]);

  return (
    <div className="space-y-5">
      {/* Single Compact Toolbar: Tabs on Left, Scope on Right */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => {
              setActiveTab('blood');
              setNotice(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'blood'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <HeartPulse className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            Darah, RTK &amp; EKG
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('urine');
              setNotice(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'urine'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TestTube2 className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            Ujian Urin
          </button>
        </div>

        <div className="inline-flex rounded-lg bg-slate-200/70 p-1 text-xs self-start">
          <button
            type="button"
            onClick={() => setTableScope('patient')}
            className={`rounded-md px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
              tableScope === 'patient'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pesakit Ini
          </button>
          <button
            type="button"
            onClick={() => setTableScope('all')}
            className={`rounded-md px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
              tableScope === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semua
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-teal-900"
        >
          {notice}
        </div>
      )}

      {/* TAB 1: BLOOD, HIV RTK, HEP B/C, LFT & EKG QTc */}
      {activeTab === 'blood' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveBloodRecord}
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-teal-700" aria-hidden="true" />
                Rekod Darah, RTK &amp; EKG
              </h2>
              <span className="text-xs font-mono text-slate-500">{todayIso}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="blood-rtk" className="block text-xs font-medium text-slate-700 mb-1">
                  HIV RTK
                </label>
                <select
                  id="blood-rtk"
                  value={hivRtk}
                  onChange={(e) => setHivRtk(e.target.value as HivRtkResult)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Tidak Reaktif">Tidak Reaktif</option>
                  <option value="Reaktif">Reaktif (Hantar Pengesahan)</option>
                  <option value="Belum Diuji">Belum Diuji</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="blood-confirmatory"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Pengesahan Darah HIV
                </label>
                <select
                  id="blood-confirmatory"
                  value={hivConfirmatory}
                  disabled={hivRtk !== 'Reaktif'}
                  onChange={(e) => setHivConfirmatory(e.target.value as ConfirmatoryResult)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-400"
                >
                  <option value="Tidak Berkaitan">Tidak Berkaitan</option>
                  <option value="Menunggu">Menunggu Makmal</option>
                  <option value="Negatif">Negatif</option>
                  <option value="Positif">Positif (Notifikasi PKD)</option>
                </select>
              </div>

              <div>
                <label htmlFor="blood-hepb" className="block text-xs font-medium text-slate-700 mb-1">
                  Hepatitis B (HBsAg/Ab)
                </label>
                <select
                  id="blood-hepb"
                  value={hepB}
                  onChange={(e) => setHepB(e.target.value as HepBResult)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Ab -ve">Ab -ve (Negatif)</option>
                  <option value="Ab +ve">Ab +ve (Imun)</option>
                  <option value="Ag +ve">Ag +ve (Positif)</option>
                  <option value="Belum Diuji">Belum Diuji</option>
                </select>
              </div>

              <div>
                <label htmlFor="blood-hepc" className="block text-xs font-medium text-slate-700 mb-1">
                  Hepatitis C (Anti-HCV)
                </label>
                <select
                  id="blood-hepc"
                  value={hepC}
                  onChange={(e) => setHepC(e.target.value as HepCResult)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Ab -ve">Ab -ve (Negatif)</option>
                  <option value="Ab +ve">Ab +ve (Positif)</option>
                  <option value="Belum Diuji">Belum Diuji</option>
                </select>
              </div>

              <div>
                <label htmlFor="blood-lft" className="block text-xs font-medium text-slate-700 mb-1">
                  LFT
                </label>
                <select
                  id="blood-lft"
                  value={lft}
                  onChange={(e) => setLft(e.target.value as LftResult)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Normal">Normal</option>
                  <option value="Abnormal">Abnormal</option>
                  <option value="Belum Diuji">Belum Diuji</option>
                </select>
              </div>

              <div>
                <label htmlFor="blood-qtc" className="block text-xs font-medium text-slate-700 mb-1">
                  EKG QTc (ms) {activePatient.currentDoseMg > 100 ? '· WAJIB' : ''}
                </label>
                <input
                  id="blood-qtc"
                  type="number"
                  min={300}
                  max={650}
                  value={ekgQtcInput}
                  onChange={(e) => setEkgQtcInput(e.target.value)}
                  placeholder="Cth: 432"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="blood-cxr" className="block text-xs font-medium text-slate-700 mb-1">
                  X-Ray Dada (TB Awal)
                </label>
                <select
                  id="blood-cxr"
                  value={cxrTbResult}
                  onChange={(e) =>
                    setCxrTbResult(e.target.value as 'Normal' | 'Abnormal / Rujuk' | 'Belum Dibuat')
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Normal">Normal</option>
                  <option value="Abnormal / Rujuk">Abnormal / Rujuk</option>
                  <option value="Belum Dibuat">Belum Dibuat</option>
                </select>
              </div>

              <div>
                <label htmlFor="blood-notes" className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan LFT / Rujukan
                </label>
                <input
                  id="blood-notes"
                  type="text"
                  value={lftNotes}
                  onChange={(e) => setLftNotes(e.target.value)}
                  placeholder="Cth: ALT/AST normal"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preTestCounsellingDone}
                    onChange={(e) => setPreTestCounsellingDone(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-teal-700"
                  />
                  <span>Pra-kaunseling HIV dijalankan</span>
                </label>
                {hivConfirmatory === 'Positif' && (
                  <label className="flex items-center gap-2 cursor-pointer text-red-800 font-medium">
                    <input
                      type="checkbox"
                      checked={hivNotifiedPkd}
                      onChange={(e) => setHivNotifiedPkd(e.target.checked)}
                      className="h-4 w-4 rounded border-red-400 text-red-700"
                    />
                    <span>Notifikasi PKD dihantar (Lampiran 8)</span>
                  </label>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                Simpan Keputusan Makmal
              </button>
            </div>

            {hivRtk === 'Reaktif' && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong>Aliran Lampiran 8 (HIV RTK Reaktif):</strong> Ambil sampel darah vena
                  untuk ujian pengesahan makmal, beri kaunseling pasca-ujian, dan jika sah Positif
                  hantar notifikasi rasmi ke Pejabat Kesihatan Daerah (PKD).
                </span>
              </div>
            )}
          </form>

          {/* Blood / RTK / EKG Table */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                {tableScope === 'patient'
                  ? `Sejarah Makmal (${bloodRows.length})`
                  : `Saringan Terkini Semua Pesakit (${bloodRows.length})`}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-3 px-4 font-medium">Pesakit</th>
                    <th className="py-3 px-4 font-medium">Tarikh</th>
                    <th className="py-3 px-4 font-medium">HIV RTK</th>
                    <th className="py-3 px-4 font-medium">Hep B / C</th>
                    <th className="py-3 px-4 font-medium">LFT</th>
                    <th className="py-3 px-4 font-medium">EKG QTc</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {bloodRows.map(({patient, record, qtcEval}, i) => (
                    <tr
                      key={record?.id ?? `${patient.id}-${i}`}
                      onClick={() => onSelectPatient(patient.id)}
                      className="hover:bg-slate-50/60 cursor-pointer"
                    >
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900 text-sm">{patient.name}</p>
                        <p className="font-mono text-slate-500">
                          {patient.methadoneId} · {patient.currentDoseMg} mg
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                        {record?.date ?? 'Belum ada rekod'}
                      </td>
                      <td className="py-3 px-4">
                        {record ? (
                          <div className="space-y-0.5">
                            <p
                              className={`font-semibold ${
                                record.hivRtk === 'Reaktif' ? 'text-red-700' : 'text-slate-800'
                              }`}
                            >
                              RTK: {record.hivRtk}
                            </p>
                            {record.hivRtk === 'Reaktif' && (
                              <p
                                className={
                                  record.hivConfirmatory === 'Menunggu'
                                    ? 'text-amber-800 font-semibold'
                                    : record.hivConfirmatory === 'Positif'
                                      ? 'text-red-700 font-semibold'
                                      : 'text-slate-600'
                                }
                              >
                                Pengesahan: {record.hivConfirmatory}
                                {record.hivNotifiedPkd ? ' · PKD Dimaklum' : ''}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">Belum Diuji</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700">
                        {record ? (
                          <>
                            <span
                              className={record.hepB === 'Ag +ve' ? 'text-red-700 font-semibold' : ''}
                            >
                              B: {record.hepB}
                            </span>
                            <br />
                            <span
                              className={
                                record.hepC === 'Ab +ve' ? 'text-amber-800 font-semibold' : ''
                              }
                            >
                              C: {record.hepC}
                            </span>
                          </>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={
                            record?.lft === 'Abnormal'
                              ? 'text-amber-800 font-semibold'
                              : 'text-slate-700'
                          }
                        >
                          {record?.lft ?? 'Belum Diuji'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <p
                          className={`font-medium ${
                            qtcEval.status === 'kritikal'
                              ? 'text-red-700 font-semibold'
                              : qtcEval.status === 'amaran' || qtcEval.status === 'perlu_ekg'
                                ? 'text-amber-800 font-semibold'
                                : 'text-slate-700'
                          }`}
                        >
                          {qtcEval.label}
                        </p>
                      </td>
                    </tr>
                  ))}
                  {bloodRows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        Belum ada rekod ujian darah bagi pesakit ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PERIODIC URINE DRUG SCREENING (LAMPIRAN 11) */}
      {activeTab === 'urine' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-5 py-4 flex items-start gap-3">
            <Info className="h-5 w-5 text-teal-800 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs text-teal-950 leading-relaxed">
              <p className="font-semibold">
                Polisi Non-Punitif KKM (Seksyen 5.3 &amp; 6.13 · m/s 11–12):
              </p>
              <p className="mt-0.5">
                Keputusan ujian urin saringan dadah yang <strong>Positif</strong> (Opiate, Cannabis,
                ATS atau Benzodiazepine) <strong>BUKANLAH</strong> kriteria untuk memberhentikan
                atau menangguhkan rawatan methadone. Gunakan keputusan ini untuk menyemak kecukupan
                dos, intensifkan kaunseling dan menyemak kelayakan DBB (Lampiran 12).
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSaveUrineRecord}
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Rekod Ujian Urin 4-Panel (Lampiran 11) — {activePatient.name}
              </h2>
              <span className="text-xs font-mono text-slate-500">
                {activePatient.methadoneId} · Dos: {activePatient.currentDoseMg} mg
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="uds-schedule"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Fasa / Jadual Saringan (Cadangan Automatik)
                </label>
                <input
                  id="uds-schedule"
                  type="text"
                  value={udsScheduleLabel}
                  onChange={(e) => setUdsScheduleLabel(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="uds-notes"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Catatan Klinikal / Tindakan Susulan
                </label>
                <input
                  id="uds-notes"
                  type="text"
                  value={udsNotes}
                  onChange={(e) => setUdsNotes(e.target.value)}
                  placeholder="Cth: Sampel diiringi PPP, nasihat kurangkan benzo"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-200">
              {(
                [
                  {id: 'uds-opiate', label: 'Opiate (OPI)', val: opiate, set: setOpiate},
                  {id: 'uds-cannabis', label: 'Cannabis (THC)', val: cannabis, set: setCannabis},
                  {id: 'uds-ats', label: 'ATS / Meth (MET)', val: ats, set: setAts},
                  {id: 'uds-benzo', label: 'Benzodiazepine (BZO)', val: benzo, set: setBenzo},
                ] as const
              ).map((panel) => (
                <div key={panel.id}>
                  <label
                    htmlFor={panel.id}
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    {panel.label}
                  </label>
                  <select
                    id={panel.id}
                    value={panel.val}
                    onChange={(e) => panel.set(e.target.value as DrugScreenResult)}
                    className={`w-full rounded-lg border px-3 py-2 text-sm font-medium ${
                      panel.val === 'Positif'
                        ? 'border-red-300 bg-red-50 text-red-900'
                        : 'border-slate-300 bg-white text-slate-900'
                    }`}
                  >
                    <option value="Negatif">Negatif</option>
                    <option value="Positif">Positif</option>
                    <option value="Tidak Diuji">Tidak Diuji</option>
                  </select>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                Simpan Keputusan Ujian Urin
              </button>
            </div>
          </form>

          {/* Historical UDS Table */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                {tableScope === 'patient'
                  ? `Sejarah Ujian Urin — ${activePatient.name} (${sortedUrineRecords.length})`
                  : `Rekod Saringan Urin Semua Pesakit (${sortedUrineRecords.length})`}
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-2.5 px-4 font-medium">Tarikh &amp; Jadual</th>
                    <th className="py-2.5 px-4 font-medium">Pesakit &amp; Dos</th>
                    <th className="py-2.5 px-4 font-medium">Opiate</th>
                    <th className="py-2.5 px-4 font-medium">Cannabis</th>
                    <th className="py-2.5 px-4 font-medium">ATS</th>
                    <th className="py-2.5 px-4 font-medium">Benzo</th>
                    <th className="py-2.5 px-4 font-medium">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {sortedUrineRecords.map((rec) => {
                    const pt = db.patients.find((p) => p.id === rec.patientId);
                    const renderResult = (val: DrugScreenResult) => (
                      <span
                        className={
                          val === 'Positif'
                            ? 'font-bold text-red-700'
                            : val === 'Negatif'
                              ? 'text-emerald-700 font-medium'
                              : 'text-slate-400'
                        }
                      >
                        {val}
                      </span>
                    );
                    return (
                      <tr
                        key={rec.id}
                        onClick={() => pt && onSelectPatient(pt.id)}
                        className="hover:bg-slate-50/60 cursor-pointer"
                      >
                        <td className="py-3 px-4">
                          <p className="font-mono tabular-nums font-semibold text-slate-800">
                            {rec.date}
                          </p>
                          <p className="text-slate-500">{rec.scheduleLabel}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{pt?.name ?? rec.patientId}</p>
                          <p className="font-mono tabular-nums text-slate-500">
                            {pt?.methadoneId} · Dos: {rec.doseAtTestMg} mg
                          </p>
                        </td>
                        <td className="py-3 px-4">{renderResult(rec.opiate)}</td>
                        <td className="py-3 px-4">{renderResult(rec.cannabis)}</td>
                        <td className="py-3 px-4">{renderResult(rec.ats)}</td>
                        <td className="py-3 px-4">{renderResult(rec.benzo)}</td>
                        <td className="py-3 px-4 text-slate-600 max-w-xs">{rec.notes ?? '—'}</td>
                      </tr>
                    );
                  })}
                  {sortedUrineRecords.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        Tiada rekod ujian urin bagi pilihan ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
