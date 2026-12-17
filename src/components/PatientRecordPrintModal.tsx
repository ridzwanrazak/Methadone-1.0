import React, {useEffect, useMemo} from 'react';
import {Printer, X} from 'lucide-react';
import type {MethaCareDatabase, Patient} from '../types/methadone';
import {buildPatientRecordPrintSummary} from '../utils/reportGenerators';

interface PatientRecordPrintModalProps {
  db: MethaCareDatabase;
  patient: Patient;
  todayIso: string;
  onClose: () => void;
}

export const PatientRecordPrintModal: React.FC<PatientRecordPrintModalProps> = ({
  db,
  patient,
  todayIso,
  onClose,
}) => {
  const summary = useMemo(
    () => buildPatientRecordPrintSummary(db, patient.id, todayIso),
    [db, patient.id, todayIso]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!summary) return null;

  const {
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
    totalDispensedMg,
    totalSyrupMl,
    latestBlood,
    latestUrine,
    upcomingAppointments,
  } = summary;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pratonton Cetakan Rekod ${patient.name}`}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/55 p-3 sm:p-6 print:static print:inset-auto print:overflow-visible print:bg-white print:p-0"
    >
      {/* Modal Action Bar (hidden on print) */}
      <div className="mx-auto mb-3 max-w-[900px] flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm no-print">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-900 truncate">
            Pratonton Rekod A4 — {patient.name} ({patient.methadoneId})
          </p>
          <p className="text-[11px] text-slate-500">
            Ringkasan profil pesakit, status rawatan &amp; sejarah dos untuk fail klinikal
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Cetak A4
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Tutup
          </button>
        </div>
      </div>

      {/* A4 Print-Optimized Patient Record Sheet */}
      <article
        aria-label={`Rekod Profil dan Sejarah Dos ${patient.name}`}
        className="print-sheet mx-auto max-w-[900px] rounded-xl border border-slate-300 bg-white p-6 sm:p-9 text-slate-900 space-y-5 shadow-lg print:shadow-none"
      >
        {/* Official KKM Letterhead */}
        <header className="border-b-2 border-slate-900 pb-3.5 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold tracking-wide text-slate-700">
                KEMENTERIAN KESIHATAN MALAYSIA
              </p>
              <p className="text-xs font-medium text-slate-600">
                {db.clinic.facilityName} · Daerah {db.clinic.district}, {db.clinic.state}
              </p>
            </div>
            <div className="sm:text-right font-mono text-[11px] text-slate-700 leading-snug shrink-0">
              <p className="font-semibold">KKM / RTG / REKOD PROFIL INDIVIDU</p>
              <p>
                No. Daftar: {patient.methadoneId} · Tarikh: {todayIso}
              </p>
            </div>
          </div>

          <h2 className="text-base sm:text-lg font-bold text-slate-950 tracking-normal">
            RINGKASAN PROFIL PESAKIT, STATUS RAWATAN &amp; SEJARAH DOS METHADONE
          </h2>
        </header>

        {/* SECTION 1: RINGKASAN PROFIL PESAKIT */}
        <section className="space-y-2 break-inside-avoid">
          <h3 className="text-xs font-bold text-slate-900 border-b border-slate-300 pb-1">
            1. Ringkasan Profil Pesakit
          </h3>
          <table className="w-full border-collapse border border-slate-300 text-xs">
            <tbody>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600 w-36">
                  Nama Penuh
                </td>
                <td className="border border-slate-300 px-3 py-1.5 font-semibold text-slate-950">
                  {patient.name}
                </td>
                <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600 w-36">
                  No. Daftar Methadone
                </td>
                <td className="border border-slate-300 px-3 py-1.5 font-mono font-bold text-slate-950">
                  {patient.methadoneId}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                  No. KP / Pasport
                </td>
                <td className="border border-slate-300 px-3 py-1.5 font-mono">
                  {patient.icNumber}
                </td>
                <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                  Jantina / Umur
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  {patient.gender === 'L' ? 'Lelaki' : 'Perempuan'} · {patient.age} tahun
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                  No. Telefon
                </td>
                <td className="border border-slate-300 px-3 py-1.5 font-mono">{patient.phone}</td>
                <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                  Tarikh &amp; Rujukan Daftar
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  <span className="font-mono">{patient.registrationDate}</span> ·{' '}
                  {patient.referralSource}
                  {patient.isTransferIn ? ' (Pindah Masuk)' : ''}
                  {patient.isReRegistered ? ' (Daftar Semula)' : ''}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                  Alamat Kediaman
                </td>
                <td colSpan={3} className="border border-slate-300 px-3 py-1.5">
                  {patient.address}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                  Waris Terdekat
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  {patient.nextOfKinName}
                  {patient.nextOfKinRelation ? ` (${patient.nextOfKinRelation})` : ''} ·{' '}
                  <span className="font-mono">{patient.nextOfKinPhone}</span>
                </td>
                <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                  Alahan &amp; Komorbiditi
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  Alahan: <strong>{patient.allergies || 'Tiada'}</strong> ·{' '}
                  {patient.comorbidities || 'Tiada komorbiditi direkodkan'}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* SECTION 2: STATUS RAWATAN & PRESKRIPSI AKTIF */}
        <section className="space-y-2.5 break-inside-avoid">
          <h3 className="text-xs font-bold text-slate-900 border-b border-slate-300 pb-1">
            2. Status Rawatan Semasa &amp; Pemantauan Klinikal
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-300 divide-y sm:divide-y-0 sm:divide-x divide-slate-300 text-xs">
            <div className="p-3">
              <p className="text-slate-500">Status &amp; Fasa</p>
              <p className="mt-1 text-sm font-bold text-slate-950">
                {patient.status} · {patient.phase}
              </p>
              <p className="text-[11px] text-slate-600 font-mono tabular-nums">
                Tempoh: {daysInTreatment} hari
              </p>
            </div>
            <div className="p-3">
              <p className="text-slate-500">Dos Semasa</p>
              <p className="mt-1 text-sm font-bold font-mono tabular-nums text-teal-900">
                {patient.currentDoseMg} mg OD
              </p>
              <p className="text-[11px] text-slate-600">
                Kategori: {patient.specialCategory}
                {patient.splitDoseEveningMg ? ` (Malam ${patient.splitDoseEveningMg} mg)` : ''}
              </p>
            </div>
            <div className="p-3">
              <p className="text-slate-500">Kaedah &amp; Penyeliaan</p>
              <p className="mt-1 text-sm font-bold text-slate-950">
                {patient.dbbAllowed ? `DBB ≤ ${patient.dbbMaxDays} hari` : 'DOT Harian'}
              </p>
              <p className="text-[11px] text-slate-600">
                Tahap Penyeliaan: {patient.supervisionTier}
              </p>
            </div>
            <div className="p-3">
              <p className="text-slate-500">Kehadiran Terakhir</p>
              <p className="mt-1 text-sm font-bold font-mono tabular-nums text-slate-950">
                {dispensedToday ? `${todayIso} (Hari Ini)` : patient.lastDispensedDate}
              </p>
              <p
                className={`text-[11px] font-medium ${
                  missedDays >= 3 && !dispensedToday ? 'text-red-700 font-semibold' : 'text-slate-600'
                }`}
              >
                {dispensedToday
                  ? 'Dispen hari ini selesai'
                  : missedDays === 0
                    ? 'Hadir teratur'
                    : `Tertinggal ${missedDays} hari · ${missedDoseGuidance.cpgReference}`}
              </p>
            </div>
          </div>

          <table className="w-full border-collapse border border-slate-300 text-xs">
            <tbody>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600 w-40">
                  Preskripsi &amp; Preskriber
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  <span className="font-mono font-semibold">{patient.prescriptionSerial}</span> ·{' '}
                  {patient.prescriberName}
                </td>
                <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600 w-36">
                  Tempoh Sah Rx
                </td>
                <td className="border border-slate-300 px-3 py-1.5 font-mono">
                  {patient.prescriptionStartDate} hingga {patient.prescriptionExpiryDate}{' '}
                  <strong className={rxExpired ? 'text-red-700' : 'text-emerald-800'}>
                    ({rxExpired ? 'TAMAT' : 'SAH'})
                  </strong>
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                  Jadual Susulan &amp; Urin
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  {followUpCadence.stage} ({followUpCadence.frequency}) · Urin:{' '}
                  {recommendedUrinePhase}
                </td>
                <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                  Kontrak &amp; Persetujuan
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  Persetujuan Rawatan: {patient.consentSigned ? 'Ditandatangani' : 'Belum'} ·
                  Kontrak DBB: {patient.dbbContractSigned ? 'Ditandatangani' : 'Tiada / Belum'}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                  Makmal / EKG Terkini
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  {latestBlood
                    ? `${latestBlood.date}: HIV ${latestBlood.hivRtk} (${latestBlood.hivConfirmatory}), Hep B ${latestBlood.hepB}, Hep C ${latestBlood.hepC}, LFT ${latestBlood.lft}, QTc ${latestBlood.ekgQtcMs ? `${latestBlood.ekgQtcMs} ms` : '—'}`
                    : `Tiada rekod makmal (${qtcEvaluation.label})`}
                </td>
                <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                  Ujian Urin Terkini
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  {latestUrine
                    ? `${latestUrine.date} (${latestUrine.scheduleLabel}): Opiat ${latestUrine.opiate}, Kanabis ${latestUrine.cannabis}, ATS ${latestUrine.ats}, Benzo ${latestUrine.benzo}`
                    : 'Tiada rekod ujian urin'}
                </td>
              </tr>
              {upcomingAppointments.length > 0 && (
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                    Temujanji Dijadualkan
                  </td>
                  <td colSpan={3} className="border border-slate-300 px-3 py-1.5">
                    {upcomingAppointments
                      .map((a) => `${a.date} — ${a.type} (${a.clinician})`)
                      .join(' · ')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {clinicalWarnings.length > 0 && (
            <div className="rounded border border-red-300 bg-red-50/70 px-3.5 py-2.5 text-xs text-red-900 space-y-1">
              <p className="font-bold">Perhatian Klinikal Semasa:</p>
              <ul className="list-disc pl-4 space-y-0.5">
                {clinicalWarnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* SECTION 3: SEJARAH DOS & PENDISPENSAN */}
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-1">
            <h3 className="text-xs font-bold text-slate-900">
              3. Sejarah Dos &amp; Rekod Pendispensan ({doseRecords.length} rekod)
            </h3>
            <span className="text-[11px] font-mono tabular-nums text-slate-700">
              Lawatan: {totalVisits} (DOT: {dotVisits} · DBB: {dbbVisits} · Ditangguh: {heldVisits})
              · Jumlah: {totalDispensedMg} mg ({totalSyrupMl} ml)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                    Tarikh &amp; Masa
                  </th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                    Kaedah
                  </th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-right font-semibold">
                    Dos (mg)
                  </th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-right font-semibold">
                    DBB (Hari)
                  </th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-right font-semibold">
                    Sirap (ml)
                  </th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                    Pegawai / Saksi
                  </th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                    Catatan Klinikal
                  </th>
                </tr>
              </thead>
              <tbody>
                {doseRecords.map((rec) => (
                  <tr key={rec.id}>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-mono tabular-nums whitespace-nowrap">
                      {rec.date} · {rec.time}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                      {rec.heldDueToIntoxication ? (
                        <span className="text-red-700">Ditangguh (TH)</span>
                      ) : (
                        rec.mode
                      )}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono tabular-nums">
                      {rec.totalDispensedMg}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono tabular-nums">
                      {rec.dbbDays}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono tabular-nums">
                      {rec.syrupVolumeMl}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5">
                      {rec.dispensedBy}
                      <br />
                      <span className="text-[11px] text-slate-600">Saksi: {rec.witnessedBy}</span>
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-slate-700">
                      {rec.notes || '—'}
                    </td>
                  </tr>
                ))}
                {doseRecords.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="border border-slate-300 px-3 py-5 text-center text-slate-500"
                    >
                      Tiada sejarah pendispensan direkodkan bagi pesakit ini setakat {todayIso}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* OFFICIAL SIGNATURE FOOTER */}
        <footer className="pt-5 border-t border-slate-300 break-inside-avoid">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs">
            <div className="space-y-7">
              <p className="font-semibold text-slate-700">Disediakan oleh (Pegawai Farmasi / PPP):</p>
              <div className="space-y-1">
                <div className="border-b border-slate-800 w-full h-4" />
                <p className="font-semibold text-slate-900">{db.clinic.activeOfficer}</p>
                <p className="text-[11px] text-slate-500 font-mono">Tarikh: _______________</p>
              </div>
            </div>
            <div className="space-y-7">
              <p className="font-semibold text-slate-700">Disahkan oleh (Pegawai Perubatan / Cop):</p>
              <div className="space-y-1">
                <div className="border-b border-slate-800 w-full h-4" />
                <p className="font-semibold text-slate-900">{patient.prescriberName}</p>
                <p className="text-[11px] text-slate-500 font-mono">Tarikh: _______________</p>
              </div>
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-slate-200 flex flex-wrap justify-between gap-2 text-[10px] font-mono text-slate-500">
            <span>Dokumen Sulit Rekod Pesakit — Program Methadone KKM</span>
            <span>
              Tarikh Cetakan: {todayIso} · {patient.methadoneId}
            </span>
          </div>
        </footer>
      </article>
    </div>
  );
};
