import React, {useMemo, useState} from 'react';
import {
  FileDown,
  FileSpreadsheet,
  PenLine,
  Printer,
} from 'lucide-react';
import type {MethaCareDatabase, Patient} from '../types/methadone';
import {downloadCsvFile} from '../utils/offlineStorage';
import {exportMonthlyRetenPdf} from '../utils/monthlyRetenPdf';
import {
  buildIndividualAttendanceReport,
  buildMonthlySummaryReport,
  buildPsychotropicStockReport,
  buildReportCsvRows,
  buildRiskAndDefaulterReport,
  formatMonthLabelMalay,
  type OfficialReportType,
} from '../utils/reportGenerators';

interface LaporanViewProps {
  db: MethaCareDatabase;
  activePatient: Patient;
  todayIso: string;
  onSelectPatient: (patientId: string) => void;
}

const REPORT_TEMPLATES: Array<{
  id: OfficialReportType;
  label: string;
  formCode: string;
  officialTitle: string;
}> = [
  {
    id: 'monthly',
    label: 'Laporan Bulanan',
    formCode: 'KKM / RTG / LAMPIRAN 24A & 24B',
    officialTitle: 'LAPORAN BULANAN PROGRAM RAWATAN TERAPI GANTIAN METHADONE',
  },
  {
    id: 'individual_attendance',
    label: 'Kedatangan Individu',
    formCode: 'KKM / BPF / BORANG BR1',
    officialTitle: 'REKOD KEDATANGAN & PENDISPENSAN METHADONE INDIVIDU',
  },
  {
    id: 'lab_urine',
    label: 'Urin & Makmal',
    formCode: 'KKM / RTG / LAMPIRAN 11',
    officialTitle: 'DAFTAR UJIAN URIN SARINGAN DADAH & KEPUTUSAN MAKMAL',
  },
  {
    id: 'psychotropic',
    label: 'Buku Psikotropik',
    formCode: 'KKM / BPF / LAMPIRAN 22 (BR3)',
    officialTitle: 'PENYATA BUKU DAFTAR BAHAN PSIKOTROPIK (SIRAP METHADONE 5MG/ML)',
  },
  {
    id: 'audit_defaulters',
    label: 'Audit & Cicir',
    formCode: 'KKM / RTG / AUDIT KLINIKAL',
    officialTitle: 'LAPORAN AUDIT PEMATUHAN, KES BERISIKO & PESAKIT CICIR',
  },
];

export const LaporanView: React.FC<LaporanViewProps> = ({
  db,
  activePatient,
  todayIso,
  onSelectPatient,
}) => {
  const [reportType, setReportType] = useState<OfficialReportType>('monthly');
  const [selectedMonth, setSelectedMonth] = useState<string>(todayIso.slice(0, 7));
  const [labScope, setLabScope] = useState<'month' | 'all'>('all');
  const [showSignatories, setShowSignatories] = useState(false);

  // Official wet-ink signature block fields
  const [preparedBy, setPreparedBy] = useState(db.clinic.activeOfficer);
  const [checkedBy, setCheckedBy] = useState(db.clinic.activeWitness);
  const [approvedBy, setApprovedBy] = useState(
    activePatient?.prescriberName || 'Dr. Norazlin binti Hamid (Pegawai Perubatan)'
  );
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const activeTemplate = useMemo(
    () => REPORT_TEMPLATES.find((t) => t.id === reportType) ?? REPORT_TEMPLATES[0],
    [reportType]
  );

  const monthlyReport = useMemo(
    () => buildMonthlySummaryReport(db, selectedMonth),
    [db, selectedMonth]
  );

  const individualReport = useMemo(
    () => buildIndividualAttendanceReport(db, activePatient.id, selectedMonth),
    [db, activePatient.id, selectedMonth]
  );

  const stockReport = useMemo(
    () => buildPsychotropicStockReport(db, selectedMonth),
    [db, selectedMonth]
  );

  const auditReport = useMemo(
    () => buildRiskAndDefaulterReport(db, todayIso),
    [db, todayIso]
  );

  const filteredUrineRecords = useMemo(() => {
    const base =
      labScope === 'month'
        ? db.urineRecords.filter((u) => u.date.startsWith(selectedMonth))
        : db.urineRecords;
    return [...base].sort((a, b) => b.date.localeCompare(a.date));
  }, [db.urineRecords, labScope, selectedMonth]);

  const filteredBloodRecords = useMemo(() => {
    const base =
      labScope === 'month'
        ? db.bloodRecords.filter((b) => b.date.startsWith(selectedMonth))
        : db.bloodRecords;
    return [...base].sort((a, b) => b.date.localeCompare(a.date));
  }, [db.bloodRecords, labScope, selectedMonth]);

  const patientLookup = useMemo(() => {
    const map = new Map<string, Patient>();
    for (const p of db.patients) map.set(p.id, p);
    return map;
  }, [db.patients]);

  const docRefNumber = useMemo(() => {
    const codeMap: Record<OfficialReportType, string> = {
      monthly: '24AB',
      individual_attendance: activePatient.methadoneId,
      lab_urine: 'L11',
      psychotropic: 'BR3',
      audit_defaulters: 'AUD',
    };
    return `RTG/${codeMap[reportType]}/${selectedMonth.replace('-', '')}`;
  }, [reportType, activePatient.methadoneId, selectedMonth]);

  const handleExportCsv = () => {
    const {filename, rows} = buildReportCsvRows(
      reportType,
      db,
      selectedMonth,
      activePatient.id,
      todayIso
    );
    downloadCsvFile(filename, rows);
    setExportNotice(`Fail ${filename} telah dimuat turun.`);
  };

  const handleExportMonthlyPdf = () => {
    const {filename} = exportMonthlyRetenPdf(db, {
      yearMonth: selectedMonth,
      generatedDateIso: todayIso,
      preparedBy,
      checkedBy,
      approvedBy,
    });
    setExportNotice(`Fail PDF ${filename} telah dimuat turun untuk cetakan A4.`);
  };

  const handlePrint = () => {
    setExportNotice(null);
    window.print();
  };

  const firstHalfDays = individualReport ? individualReport.calendarCells.slice(0, 15) : [];
  const secondHalfDays = individualReport ? individualReport.calendarCells.slice(15) : [];

  return (
    <div className="space-y-5">
      {/* Report Template Switcher (hidden on print) */}
      <div
        role="tablist"
        aria-label="Templat Laporan Rasmi"
        className="flex flex-wrap gap-1.5 p-1 bg-slate-200/70 rounded-lg max-w-4xl no-print"
      >
        {REPORT_TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            role="tab"
            aria-selected={reportType === tpl.id}
            onClick={() => {
              setReportType(tpl.id);
              setExportNotice(null);
            }}
            className={`flex-1 px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              reportType === tpl.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tpl.label}
          </button>
        ))}
      </div>

      {/* Compact Parameter & Action Toolbar (hidden on print) */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 space-y-3 no-print">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-3">
            {reportType !== 'audit_defaulters' && (
              <div>
                <label
                  htmlFor="report-month"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Bulan &amp; Tahun
                </label>
                <input
                  id="report-month"
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono text-slate-900"
                />
              </div>
            )}

            {reportType === 'individual_attendance' && (
              <div className="min-w-[240px] max-w-sm">
                <label
                  htmlFor="report-patient"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Pesakit (No. Daftar · Nama)
                </label>
                <select
                  id="report-patient"
                  value={activePatient.id}
                  onChange={(e) => onSelectPatient(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                >
                  {db.patients.map((pt) => (
                    <option key={pt.id} value={pt.id}>
                      {pt.methadoneId} — {pt.name} ({pt.icNumber})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {reportType === 'lab_urine' && (
              <div>
                <span className="block text-xs font-medium text-slate-600 mb-1">Skop Rekod</span>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setLabScope('all')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      labScope === 'all'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Semua Rekod
                  </button>
                  <button
                    type="button"
                    onClick={() => setLabScope('month')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      labScope === 'month'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Bulan Dipilih
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowSignatories((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
              Penandatangan
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              Eksport CSV
            </button>
            {reportType === 'monthly' && (
              <button
                type="button"
                onClick={handleExportMonthlyPdf}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100 whitespace-nowrap"
              >
                <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                Eksport PDF
              </button>
            )}
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Cetak Dokumen (A4)
            </button>
          </div>
        </div>

        {showSignatories && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
            <div>
              <label htmlFor="sig-prepared" className="block text-xs font-medium text-slate-600 mb-1">
                Disediakan oleh
              </label>
              <input
                id="sig-prepared"
                type="text"
                value={preparedBy}
                onChange={(e) => setPreparedBy(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="sig-checked" className="block text-xs font-medium text-slate-600 mb-1">
                Disemak oleh
              </label>
              <input
                id="sig-checked"
                type="text"
                value={checkedBy}
                onChange={(e) => setCheckedBy(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="sig-approved" className="block text-xs font-medium text-slate-600 mb-1">
                Disahkan oleh (MO / FMS)
              </label>
              <input
                id="sig-approved"
                type="text"
                value={approvedBy}
                onChange={(e) => setApprovedBy(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
          </div>
        )}
      </div>

      {exportNotice && (
        <div
          role="status"
          className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-medium text-teal-900 no-print"
        >
          {exportNotice}
        </div>
      )}

      {/* OFFICIAL A4 HARD-COPY DOCUMENT SHEET */}
      <article
        aria-label={activeTemplate.officialTitle}
        className="print-sheet mx-auto max-w-[960px] rounded-xl border border-slate-300 bg-white p-6 sm:p-9 text-slate-900 space-y-6"
      >
        {/* Official KKM Letterhead */}
        <header className="border-b-2 border-slate-900 pb-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold tracking-wide text-slate-700">
                KEMENTERIAN KESIHATAN MALAYSIA
              </p>
              <p className="text-xs font-medium text-slate-600">
                Program Rawatan Terapi Gantian (RTG) Methadone · Bahagian Kawalan Penyakit &amp; Farmasi
              </p>
            </div>
            <div className="sm:text-right font-mono text-[11px] text-slate-700 leading-snug shrink-0">
              <p className="font-semibold">{activeTemplate.formCode}</p>
              <p>No. Ruj: {docRefNumber}</p>
            </div>
          </div>

          <h2 className="text-base sm:text-lg font-bold text-slate-950 tracking-normal">
            {activeTemplate.officialTitle}
          </h2>

          {/* Facility Metadata Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-1.5 rounded border border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-xs">
            <div>
              <span className="text-slate-500">Fasiliti: </span>
              <span className="font-semibold text-slate-900">{db.clinic.facilityName}</span>
            </div>
            <div>
              <span className="text-slate-500">Daerah / Negeri: </span>
              <span className="font-semibold text-slate-900">
                {db.clinic.district}, {db.clinic.state}
              </span>
            </div>
            <div>
              <span className="text-slate-500">
                {reportType === 'audit_defaulters' ? 'Tarikh Audit: ' : 'Tempoh Laporan: '}
              </span>
              <span className="font-mono font-semibold text-slate-900">
                {reportType === 'audit_defaulters'
                  ? todayIso
                  : reportType === 'lab_urine' && labScope === 'all'
                    ? `Kumulatif hingga ${todayIso}`
                    : formatMonthLabelMalay(selectedMonth)}
              </span>
            </div>
          </div>
        </header>

        {/* ================================================================
            TEMPLATE 1: LAPORAN BULANAN (LAMPIRAN 24A & 24B)
           ================================================================ */}
        {reportType === 'monthly' && (
          <div className="space-y-6">
            {/* Part A: Lampiran 24A */}
            <section className="space-y-3">
              <h3 className="text-xs font-bold text-slate-900 border-b border-slate-300 pb-1">
                A. Ringkasan Bilangan Pesakit &amp; Kadar Retensi (Lampiran 24A)
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-300 divide-y sm:divide-y-0 sm:divide-x divide-slate-300 text-xs">
                <div className="p-3">
                  <p className="text-slate-500">Kumulatif Berdaftar</p>
                  <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-950">
                    {monthlyReport.reten24A.totalRegistered}
                  </p>
                  <p className="text-[11px] text-slate-600 font-mono tabular-nums">
                    L: {monthlyReport.reten24A.maleCount} · P: {monthlyReport.reten24A.femaleCount}
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-slate-500">Pesakit Aktif</p>
                  <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-950">
                    {monthlyReport.reten24A.aktif}
                  </p>
                  <p className="text-[11px] text-slate-600 font-mono tabular-nums">
                    Baharu bulan ini: {monthlyReport.newRegistrationsInMonth.length}
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-slate-500">Cicir (&gt; 3 Bulan)</p>
                  <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-950">
                    {monthlyReport.reten24A.cicir}
                  </p>
                  <p className="text-[11px] text-slate-600">Tiada kehadiran ≥ 90 hari</p>
                </div>
                <div className="p-3 bg-slate-50">
                  <p className="text-slate-600 font-semibold">Kadar Retensi Rasmi</p>
                  <p className="mt-1 text-xl font-bold font-mono tabular-nums text-teal-900">
                    {monthlyReport.reten24A.retentionRatePercent}%
                  </p>
                  <p className="text-[11px] text-slate-600 font-mono tabular-nums">
                    {monthlyReport.reten24A.aktif} ÷ {monthlyReport.reten24A.denominator} × 100
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="border border-slate-300 px-3 py-1.5 text-left font-semibold">
                        Sumber Rujukan
                      </th>
                      <th className="border border-slate-300 px-3 py-1.5 text-right font-semibold w-24">
                        Bilangan
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(monthlyReport.reten24A.byReferral).map(([src, count]) => (
                      <tr key={src}>
                        <td className="border border-slate-300 px-3 py-1.5">{src}</td>
                        <td className="border border-slate-300 px-3 py-1.5 text-right font-mono tabular-nums font-semibold">
                          {count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="border border-slate-300 px-3 py-1.5 text-left font-semibold">
                        Status &amp; Mobiliti Pesakit
                      </th>
                      <th className="border border-slate-300 px-3 py-1.5 text-right font-semibold w-24">
                        Bilangan
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ['Aktif Dalam Rawatan', monthlyReport.reten24A.aktif],
                      ['Cicir (≥ 3 Bulan Berturut)', monthlyReport.reten24A.cicir],
                      [
                        'Berhenti / Diberhentikan',
                        monthlyReport.reten24A.berhenti + monthlyReport.reten24A.diberhentikan,
                      ],
                      ['Meninggal Dunia', monthlyReport.reten24A.mati],
                      [
                        'Pindah Masuk (TI) / Pindah Keluar (TO)',
                        `${monthlyReport.reten24A.transferIn} / ${monthlyReport.reten24A.transferOut}`,
                      ],
                    ].map(([label, val]) => (
                      <tr key={String(label)}>
                        <td className="border border-slate-300 px-3 py-1.5">{label}</td>
                        <td className="border border-slate-300 px-3 py-1.5 text-right font-mono tabular-nums font-semibold">
                          {val}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-slate-600">
                Formula Retensi KKM: Aktif ÷ (Kumulatif − Berhenti − Diberhentikan − Mati − TO + TI
                + Daftar Semula) × 100.
              </p>
            </section>

            {/* Part B: Monthly Dispensing & Clinical Operations */}
            <section className="space-y-3">
              <h3 className="text-xs font-bold text-slate-900 border-b border-slate-300 pb-1">
                B. Ringkasan Aktiviti Pendispensan &amp; Ujian Klinikal ({monthlyReport.monthLabel})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="border border-slate-300 px-3 py-1.5 text-left font-semibold">
                        Sesi Pendispensan
                      </th>
                      <th className="border border-slate-300 px-3 py-1.5 text-right font-semibold">
                        Pesakit Unik
                      </th>
                      <th className="border border-slate-300 px-3 py-1.5 text-right font-semibold">
                        DOT / DBB / Split
                      </th>
                      <th className="border border-slate-300 px-3 py-1.5 text-right font-semibold">
                        Jumlah Dos (mg)
                      </th>
                      <th className="border border-slate-300 px-3 py-1.5 text-right font-semibold">
                        Isipadu Sirap (ml)
                      </th>
                      <th className="border border-slate-300 px-3 py-1.5 text-right font-semibold">
                        Ujian Urin (+ve)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-slate-300 px-3 py-2 font-mono tabular-nums font-semibold">
                        {monthlyReport.dispensingCount} sesi
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-mono tabular-nums">
                        {monthlyReport.uniquePatientsDispensed}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-mono tabular-nums">
                        {monthlyReport.dotCount} / {monthlyReport.dbbCount} /{' '}
                        {monthlyReport.splitDoseCount}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-mono tabular-nums font-semibold">
                        {monthlyReport.totalDispensedMg} mg
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-mono tabular-nums font-semibold">
                        {monthlyReport.totalSyrupMl} ml
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-mono tabular-nums">
                        {monthlyReport.urineTestsInMonth} ({monthlyReport.urinePositiveInMonth})
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {monthlyReport.newRegistrationsInMonth.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-800">
                    Pendaftaran Pesakit Baharu Dalam Bulan {monthlyReport.monthLabel}:
                  </p>
                  <table className="w-full border-collapse border border-slate-300 text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-700">
                        <th className="border border-slate-300 px-2.5 py-1 text-left font-semibold">
                          No. Daftar
                        </th>
                        <th className="border border-slate-300 px-2.5 py-1 text-left font-semibold">
                          Nama Pesakit &amp; No. KP
                        </th>
                        <th className="border border-slate-300 px-2.5 py-1 text-left font-semibold">
                          Tarikh Daftar
                        </th>
                        <th className="border border-slate-300 px-2.5 py-1 text-left font-semibold">
                          Rujukan
                        </th>
                        <th className="border border-slate-300 px-2.5 py-1 text-right font-semibold">
                          Dos Awal
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {monthlyReport.newRegistrationsInMonth.map((pt) => (
                        <tr key={pt.id}>
                          <td className="border border-slate-300 px-2.5 py-1 font-mono">
                            {pt.methadoneId}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1">
                            {pt.name} <span className="font-mono text-slate-600">({pt.icNumber})</span>
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1 font-mono">
                            {pt.registrationDate}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1">
                            {pt.referralSource}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1 text-right font-mono tabular-nums">
                            {pt.currentDoseMg} mg
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Part C: Lampiran 24B Infectious Disease Matrix */}
            <section className="space-y-3">
              <h3 className="text-xs font-bold text-slate-900 border-b border-slate-300 pb-1">
                C. Status Penyakit Berjangkit Pesakit Berdaftar (Lampiran 24B)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="border border-slate-300 px-3 py-1.5 text-center font-semibold">
                        HIV Sahaja
                      </th>
                      <th className="border border-slate-300 px-3 py-1.5 text-center font-semibold">
                        Hepatitis B (Ag +ve)
                      </th>
                      <th className="border border-slate-300 px-3 py-1.5 text-center font-semibold">
                        Hepatitis C (Ab +ve)
                      </th>
                      <th className="border border-slate-300 px-3 py-1.5 text-center font-semibold">
                        Ko-Infeksi HIV + Hep B
                      </th>
                      <th className="border border-slate-300 px-3 py-1.5 text-center font-semibold">
                        Ko-Infeksi HIV + Hep C
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="font-mono tabular-nums text-sm font-bold text-slate-950">
                      <td className="border border-slate-300 px-3 py-2.5 text-center">
                        {monthlyReport.reten24B.hivOnly}
                      </td>
                      <td className="border border-slate-300 px-3 py-2.5 text-center">
                        {monthlyReport.reten24B.hepBOnly}
                      </td>
                      <td className="border border-slate-300 px-3 py-2.5 text-center">
                        {monthlyReport.reten24B.hepCOnly}
                      </td>
                      <td className="border border-slate-300 px-3 py-2.5 text-center">
                        {monthlyReport.reten24B.coInfectionHivHepB}
                      </td>
                      <td className="border border-slate-300 px-3 py-2.5 text-center">
                        {monthlyReport.reten24B.coInfectionHivHepC}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ================================================================
            TEMPLATE 2: REKOD KEDATANGAN INDIVIDU (BORANG BR1 · GRID 1–31)
           ================================================================ */}
        {reportType === 'individual_attendance' && individualReport && (
          <div className="space-y-6">
            {/* Part A: Individual Patient Demographics & Active Prescription */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900 border-b border-slate-300 pb-1">
                A. Maklumat Pesakit &amp; Preskripsi Aktif
              </h3>
              <table className="w-full border-collapse border border-slate-300 text-xs">
                <tbody>
                  <tr>
                    <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600 w-36">
                      Nama Penuh
                    </td>
                    <td className="border border-slate-300 px-3 py-1.5 font-semibold text-slate-950">
                      {individualReport.patient.name}
                    </td>
                    <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600 w-36">
                      No. Daftar Methadone
                    </td>
                    <td className="border border-slate-300 px-3 py-1.5 font-mono font-bold text-slate-950">
                      {individualReport.patient.methadoneId}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                      No. KP / Pasport
                    </td>
                    <td className="border border-slate-300 px-3 py-1.5 font-mono">
                      {individualReport.patient.icNumber}
                    </td>
                    <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                      Jantina / Umur / Status
                    </td>
                    <td className="border border-slate-300 px-3 py-1.5">
                      {individualReport.patient.gender === 'L' ? 'Lelaki' : 'Perempuan'} ·{' '}
                      {individualReport.patient.age} tahun · {individualReport.patient.status}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                      Dos &amp; Preskripsi
                    </td>
                    <td className="border border-slate-300 px-3 py-1.5 font-mono font-semibold">
                      {individualReport.patient.currentDoseMg} mg OD (
                      {individualReport.patient.prescriptionSerial})
                    </td>
                    <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                      Tempoh Sah Rx
                    </td>
                    <td className="border border-slate-300 px-3 py-1.5 font-mono">
                      {individualReport.patient.prescriptionStartDate} hingga{' '}
                      {individualReport.patient.prescriptionExpiryDate}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                      Kelayakan DBB
                    </td>
                    <td className="border border-slate-300 px-3 py-1.5">
                      {individualReport.patient.dbbAllowed
                        ? `Layak (Maks ${individualReport.patient.dbbMaxDays} hari)`
                        : 'DOT Harian Sahaja'}{' '}
                      · Penyeliaan {individualReport.patient.supervisionTier}
                    </td>
                    <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-slate-600">
                      Preskriber
                    </td>
                    <td className="border border-slate-300 px-3 py-1.5">
                      {individualReport.patient.prescriberName}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            {/* Part B: 1–31 Calendar-Day Attendance Grid */}
            <section className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-1">
                <h3 className="text-xs font-bold text-slate-900">
                  B. Rekod Kedatangan Harian ({individualReport.monthLabel})
                </h3>
                <span className="text-[11px] font-mono tabular-nums text-slate-700">
                  Lawatan: {individualReport.attendedVisits} · Liputan Dos:{' '}
                  {individualReport.coveredDays}/{individualReport.daysInMonth} hari · Jumlah:{' '}
                  {individualReport.totalDispensedMg} mg ({individualReport.totalSyrupMl} ml)
                </span>
              </div>

              <div className="space-y-2 overflow-x-auto">
                {[firstHalfDays, secondHalfDays].map((rowCells, rowIdx) => (
                  <table
                    key={rowIdx}
                    className="w-full min-w-[600px] border-collapse border border-slate-300 text-center text-[11px] font-mono tabular-nums"
                  >
                    <thead>
                      <tr className="bg-slate-100 text-slate-700">
                        {rowCells.map((cell) => (
                          <th
                            key={cell.day}
                            className="border border-slate-300 py-1 px-1 font-semibold w-10"
                          >
                            {cell.day}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        {rowCells.map((cell) => (
                          <td
                            key={cell.day}
                            className={`border border-slate-300 py-2 px-1 font-bold ${
                              cell.code === 'TH'
                                ? 'bg-red-50 text-red-700'
                                : cell.code === 'DOT' || cell.code === 'SD'
                                  ? 'bg-teal-50/70 text-teal-900'
                                  : cell.code === 'DBB' || cell.code === 'DBB*'
                                    ? 'bg-slate-100 text-slate-900'
                                    : 'text-slate-300 font-normal'
                            }`}
                          >
                            {cell.code || '—'}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                ))}
              </div>
              <p className="text-[11px] text-slate-600">
                Petunjuk: <strong>DOT</strong> = Hadir Pengawasan Langsung · <strong>DBB</strong> =
                Hadir &amp; Terima Dos Bawa Balik · <strong>DBB*</strong> = Hari Liputan DBB ·{' '}
                <strong>SD</strong> = Split-Dose · <strong>TH</strong> = Ditangguh / Tidak Layak.
              </p>
            </section>

            {/* Part C: Itemized Monthly Dispensing Log */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900 border-b border-slate-300 pb-1">
                C. Log Terperinci Administrasi Methadone ({individualReport.records.length} rekod)
              </h3>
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
                        Pegawai Farmasi
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Catatan
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {individualReport.records.map((rec) => (
                      <tr key={rec.id}>
                        <td className="border border-slate-300 px-2.5 py-1.5 font-mono tabular-nums whitespace-nowrap">
                          {rec.date} · {rec.time}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                          {rec.heldDueToIntoxication ? 'Ditangguh (TH)' : rec.mode}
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
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5 text-slate-600">
                          {rec.notes || '—'}
                        </td>
                      </tr>
                    ))}
                    {individualReport.records.length === 0 && (
                      <tr>
                        <td
                          colSpan={7}
                          className="border border-slate-300 px-3 py-5 text-center text-slate-500"
                        >
                          Tiada rekod pendispensan bagi {individualReport.patient.name} dalam bulan{' '}
                          {individualReport.monthLabel}.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ================================================================
            TEMPLATE 3: DAFTAR UJIAN URIN & MAKMAL (LAMPIRAN 11)
           ================================================================ */}
        {reportType === 'lab_urine' && (
          <div className="space-y-6">
            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900 border-b border-slate-300 pb-1">
                A. Daftar Ujian Urin Saringan Dadah — 4 Panel ({filteredUrineRecords.length} ujian)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Tarikh
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Pesakit &amp; No. Daftar
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Fasa
                      </th>
                      <th className="border border-slate-300 px-2 py-1.5 text-center font-semibold">
                        Opiat
                      </th>
                      <th className="border border-slate-300 px-2 py-1.5 text-center font-semibold">
                        Kanabis
                      </th>
                      <th className="border border-slate-300 px-2 py-1.5 text-center font-semibold">
                        ATS
                      </th>
                      <th className="border border-slate-300 px-2 py-1.5 text-center font-semibold">
                        Benzo
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Disahkan Oleh
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUrineRecords.map((u) => {
                      const pt = patientLookup.get(u.patientId);
                      return (
                        <tr key={u.id}>
                          <td className="border border-slate-300 px-2.5 py-1.5 font-mono whitespace-nowrap">
                            {u.date}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5">
                            <span className="font-semibold">{pt?.name ?? u.patientId}</span>
                            <br />
                            <span className="font-mono text-[11px] text-slate-600">
                              {pt?.methadoneId}
                            </span>
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5">
                            {u.scheduleLabel}
                          </td>
                          {[u.opiate, u.cannabis, u.ats, u.benzo].map((res, idx) => (
                            <td
                              key={idx}
                              className={`border border-slate-300 px-2 py-1.5 text-center font-mono ${
                                res === 'Positif'
                                  ? 'font-bold text-red-700 bg-red-50/60'
                                  : 'text-slate-700'
                              }`}
                            >
                              {res === 'Positif' ? '+VE' : '−VE'}
                            </td>
                          ))}
                          <td className="border border-slate-300 px-2.5 py-1.5">{u.verifiedBy}</td>
                        </tr>
                      );
                    })}
                    {filteredUrineRecords.length === 0 && (
                      <tr>
                        <td
                          colSpan={8}
                          className="border border-slate-300 px-3 py-5 text-center text-slate-500"
                        >
                          Tiada rekod ujian urin dalam tempoh dipilih.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900 border-b border-slate-300 pb-1">
                B. Daftar Ujian Darah, Saringan RTK HIV, Hepatitis &amp; EKG QTc (
                {filteredBloodRecords.length} rekod)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Tarikh
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Pesakit &amp; No. Daftar
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        HIV (RTK / Sah)
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Hep B / C
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        LFT / CXR TB
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-right font-semibold">
                        EKG QTc
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBloodRecords.map((b) => {
                      const pt = patientLookup.get(b.patientId);
                      return (
                        <tr key={b.id}>
                          <td className="border border-slate-300 px-2.5 py-1.5 font-mono whitespace-nowrap">
                            {b.date}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5">
                            <span className="font-semibold">{pt?.name ?? b.patientId}</span>
                            <br />
                            <span className="font-mono text-[11px] text-slate-600">
                              {pt?.methadoneId}
                            </span>
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5">
                            <span
                              className={
                                b.hivRtk === 'Reaktif' ? 'font-bold text-red-700' : 'text-slate-800'
                              }
                            >
                              {b.hivRtk}
                            </span>
                            {b.hivConfirmatory !== 'Tidak Berkaitan'
                              ? ` (${b.hivConfirmatory})`
                              : ''}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 font-mono">
                            B: {b.hepB} · C: {b.hepC}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5">
                            {b.lft} · {b.cxrTbResult}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono tabular-nums">
                            {b.ekgQtcMs ? `${b.ekgQtcMs} ms` : '—'}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredBloodRecords.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="border border-slate-300 px-3 py-5 text-center text-slate-500"
                        >
                          Tiada rekod ujian darah atau RTK dalam tempoh dipilih.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ================================================================
            TEMPLATE 4: BUKU DAFTAR BAHAN PSIKOTROPIK (LAMPIRAN 22 / BR3)
           ================================================================ */}
        {reportType === 'psychotropic' && (
          <div className="space-y-6">
            <section className="space-y-3">
              <h3 className="text-xs font-bold text-slate-900 border-b border-slate-300 pb-1">
                A. Ringkasan Baki Stok Sirap Methadone (5 mg/ml) — {stockReport.monthLabel}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-300 divide-y sm:divide-y-0 sm:divide-x divide-slate-300 text-xs">
                <div className="p-3">
                  <p className="text-slate-500">Baki Awal Bulan</p>
                  <p className="mt-1 text-lg font-bold font-mono tabular-nums">
                    {stockReport.openingBalanceMl} ml
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-red-700 font-medium">Terimaan (Dakwat Merah)</p>
                  <p className="mt-1 text-lg font-bold font-mono tabular-nums text-red-700">
                    +{stockReport.totalReceivedMl} ml
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-slate-500">Jumlah Didispen</p>
                  <p className="mt-1 text-lg font-bold font-mono tabular-nums">
                    −{stockReport.totalDispensedMl} ml
                  </p>
                </div>
                <div className="p-3 bg-slate-50">
                  <p className="text-slate-700 font-semibold">Baki Akhir Buku</p>
                  <p className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-950">
                    {stockReport.closingBalanceMl} ml
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-700">
                Semakan Fizikal Terakhir (Check &amp; Found):{' '}
                <strong className="font-mono">
                  {stockReport.lastCheckDate ?? 'Belum direkod'} (
                  {stockReport.lastCheckPhysicalMl ?? '—'} ml)
                </strong>{' '}
                · Stok Antidot Inj. Naloxone:{' '}
                <strong className="font-mono">{stockReport.naloxoneAmpoules} ampul</strong>.
              </p>
            </section>

            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900 border-b border-slate-300 pb-1">
                B. Lejar Pergerakan Bahan Psikotropik (Peraturan 22 Akta Racun 1952)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        No. Siri / Tarikh
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Pembekal / Nama Pesakit
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        No. Invois / KP
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-right font-semibold">
                        Terima (ml)
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-right font-semibold">
                        Dispen (ml)
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-right font-semibold">
                        Baki (ml)
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Pegawai
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockReport.entries.map((row) => {
                      const isReceipt = row.type === 'TERIMA';
                      return (
                        <tr
                          key={row.id}
                          className={isReceipt ? 'text-red-700 font-semibold bg-red-50/40' : ''}
                        >
                          <td className="border border-slate-300 px-2.5 py-1.5 font-mono whitespace-nowrap">
                            {row.serialNo}
                            <br />
                            <span className="text-[11px] opacity-80">{row.date}</span>
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5">
                            {row.partyName}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 font-mono">
                            {row.icOrInvoice}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono tabular-nums">
                            {row.receivedMl > 0 ? `+${row.receivedMl}` : '—'}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono tabular-nums">
                            {row.dispensedMl > 0 ? `−${row.dispensedMl}` : '—'}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono tabular-nums font-bold">
                            {row.balanceMl}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5">
                            {row.officerName}
                          </td>
                        </tr>
                      );
                    })}
                    {stockReport.entries.length === 0 && (
                      <tr>
                        <td
                          colSpan={7}
                          className="border border-slate-300 px-3 py-5 text-center text-slate-500"
                        >
                          Tiada transaksi stok direkodkan dalam bulan {stockReport.monthLabel}.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {stockReport.keyLogs.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-xs font-bold text-slate-900 border-b border-slate-300 pb-1">
                  C. Rekod Pergerakan Kunci Kabinet Dadah Berbahaya
                </h3>
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Tarikh &amp; Masa
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Pegawai Bertanggungjawab
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Tujuan Pergerakan Kunci
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockReport.keyLogs.map((k) => (
                      <tr key={k.id}>
                        <td className="border border-slate-300 px-2.5 py-1.5 font-mono whitespace-nowrap">
                          {k.date} · {k.timeOut}
                          {k.timeIn ? `–${k.timeIn}` : ''}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5">{k.officerName}</td>
                        <td className="border border-slate-300 px-2.5 py-1.5">{k.purpose}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
          </div>
        )}

        {/* ================================================================
            TEMPLATE 5: AUDIT PEMATUHAN, RISIKO & PESAKIT CICIR
           ================================================================ */}
        {reportType === 'audit_defaulters' && (
          <div className="space-y-6">
            <section className="space-y-3">
              <h3 className="text-xs font-bold text-slate-900 border-b border-slate-300 pb-1">
                A. Ringkasan Audit Pematuhan Klinik ({auditReport.generatedDateIso})
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-300 divide-y sm:divide-y-0 sm:divide-x divide-slate-300 text-xs">
                <div className="p-3">
                  <p className="text-slate-500">Pesakit Aktif</p>
                  <p className="mt-1 text-xl font-bold font-mono tabular-nums">
                    {auditReport.totalActive}
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-slate-500">Pesakit Cicir</p>
                  <p className="mt-1 text-xl font-bold font-mono tabular-nums">
                    {auditReport.totalCicir}
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-red-700 font-medium">Kes Kritikal</p>
                  <p className="mt-1 text-xl font-bold font-mono tabular-nums text-red-700">
                    {auditReport.criticalCount}
                  </p>
                </div>
                <div className="p-3 bg-slate-50">
                  <p className="text-slate-700 font-semibold">Jumlah Tindakan</p>
                  <p className="mt-1 text-xl font-bold font-mono tabular-nums">
                    {auditReport.rows.length}
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900 border-b border-slate-300 pb-1">
                B. Daftar Kes Memerlukan Susulan Klinikal &amp; Penjejakan
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Kategori
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Pesakit &amp; Hubungan
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Penemuan Klinikal
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold">
                        Tindakan Disyorkan (CPG KKM)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditReport.rows.map((row, idx) => (
                      <tr key={`${row.patient.id}-${row.category}-${idx}`}>
                        <td className="border border-slate-300 px-2.5 py-1.5 whitespace-nowrap">
                          <span
                            className={`font-bold ${
                              row.severity === 'kritikal' ? 'text-red-700' : 'text-amber-800'
                            }`}
                          >
                            {row.category}
                          </span>
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5">
                          <span className="font-semibold">{row.patient.name}</span>
                          <br />
                          <span className="font-mono text-[11px] text-slate-600">
                            {row.patient.methadoneId} · {row.patient.phone}
                          </span>
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5">{row.finding}</td>
                        <td className="border border-slate-300 px-2.5 py-1.5">
                          {row.recommendedAction}
                        </td>
                      </tr>
                    ))}
                    {auditReport.rows.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="border border-slate-300 px-3 py-5 text-center text-slate-500"
                        >
                          Tiada kes berisiko atau pesakit cicir yang memerlukan tindakan segera.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* Official 3-Column Wet-Ink Signature & Rubber Stamp Footer */}
        <footer className="pt-6 border-t border-slate-300 break-inside-avoid">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
            {[
              {role: 'Disediakan oleh:', name: preparedBy},
              {role: 'Disemak oleh:', name: checkedBy},
              {role: 'Disahkan oleh / Cop Rasmi:', name: approvedBy},
            ].map((sig) => (
              <div key={sig.role} className="space-y-8">
                <p className="font-semibold text-slate-700">{sig.role}</p>
                <div className="space-y-1">
                  <div className="border-b border-slate-800 w-full h-4" />
                  <p className="font-semibold text-slate-900">{sig.name}</p>
                  <p className="text-[11px] text-slate-500 font-mono">Tarikh: _______________</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 pt-2 border-t border-slate-200 flex flex-wrap justify-between gap-2 text-[10px] font-mono text-slate-500">
            <span>Dokumen Rasmi Rekod Klinikal — Simpan dalam Fail Keras Klinik</span>
            <span>
              Tarikh Cetakan: {todayIso} · {docRefNumber}
            </span>
          </div>
        </footer>
      </article>
    </div>
  );
};
