import React, {useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileDown,
  FileSpreadsheet,
  HardDriveDownload,
  KeyRound,
  Printer,
  RotateCcw,
  ShieldPlus,
  Upload,
} from 'lucide-react';
import type {KeyMovementLog, MethaCareDatabase, StockLedgerEntry} from '../types/methadone';
import {computeReten24A, computeReten24B} from '../utils/clinicalRules';
import {exportMonthlyRetenPdf} from '../utils/monthlyRetenPdf';
import {
  downloadCsvFile,
  downloadJsonBackup,
  validateImportedDatabase,
} from '../utils/offlineStorage';

interface RetenAndStockViewProps {
  db: MethaCareDatabase;
  todayIso: string;
  onAddStockReceipt: (entry: {
    partyName: string;
    icOrInvoice: string;
    address: string;
    receivedMl: number;
    footnote?: string;
  }) => void;
  onVerifyCheckAndFound: (physicalBalanceMl: number) => void;
  onAddKeyMovement: (entry: Omit<KeyMovementLog, 'id'>) => void;
  onUpdateNaloxoneStock: (ampoules: number) => void;
  onImportDatabase: (nextDb: MethaCareDatabase) => void;
  onResetDemoData: () => void;
}

export const RetenAndStockView: React.FC<RetenAndStockViewProps> = ({
  db,
  todayIso,
  onAddStockReceipt,
  onVerifyCheckAndFound,
  onAddKeyMovement,
  onUpdateNaloxoneStock,
  onImportDatabase,
  onResetDemoData,
}) => {
  const [activeTab, setActiveTab] = useState<'reten' | 'stock' | 'backup'>('reten');
  const [retenMonth, setRetenMonth] = useState<string>(todayIso.slice(0, 7));

  const reten24A = useMemo(() => computeReten24A(db.patients), [db.patients]);
  const reten24B = useMemo(
    () => computeReten24B(db.patients, db.bloodRecords),
    [db.patients, db.bloodRecords]
  );

  const currentBalanceMl =
    db.stockLedger.length > 0 ? db.stockLedger[db.stockLedger.length - 1].balanceMl : 0;

  // Stock Receipt form state (Red Ink entry per Peraturan 22 / BPF PR3)
  const [supplierName, setSupplierName] = useState('Stor Farmasi Logistik Negeri (KEW.PS-10)');
  const [invoiceNo, setInvoiceNo] = useState('KEWPS10-2026-8891');
  const [supplierAddress, setSupplierAddress] = useState('Stor Perubatan Negeri Melaka');
  const [receivedMl, setReceivedMl] = useState<string>('1000');

  // Check & Found state
  const [physicalMl, setPhysicalMl] = useState<string>(String(currentBalanceMl));

  // Key movement & Naloxone (BPF Polisi 1 & Seksyen 7.9)
  const [keyPurpose, setKeyPurpose] = useState('Kunci semula kabinet selepas tamat sesi');
  const [naloxoneInput, setNaloxoneInput] = useState<string>(
    String(db.clinic.naloxoneAmpoulesInStock ?? 12)
  );

  // Backup / Reset state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState<{type: 'success' | 'error'; text: string} | null>(null);

  const handleExportRetenCsv = () => {
    const rows: string[][] = [
      ['RETEN BULANAN PROGRAM RAWATAN METHADONE (LAMPIRAN 24A & 24B)'],
      ['Fasiliti', db.clinic.facilityName, 'Tarikh Jana', todayIso],
      ['Daerah', db.clinic.district, 'Negeri', db.clinic.state],
      [],
      ['LAMPIRAN 24A — BILANGAN & RETENSI'],
      ['Kategori', 'Bilangan'],
      ['Jumlah Kumulatif Berdaftar', String(reten24A.totalRegistered)],
      ['Lelaki (L)', String(reten24A.maleCount)],
      ['Perempuan (P)', String(reten24A.femaleCount)],
      ['Rujukan NGO', String(reten24A.byReferral.NGO ?? 0)],
      ['Rujukan AADK', String(reten24A.byReferral.AADK ?? 0)],
      ['Rujukan NSEP', String(reten24A.byReferral.NSEP ?? 0)],
      ['Rujukan Walk-In', String(reten24A.byReferral['Walk-In'] ?? 0)],
      ['Rujukan Lain-Lain', String(reten24A.byReferral['Lain-Lain'] ?? 0)],
      ['Aktif', String(reten24A.aktif)],
      ['Cicir (> 3 Bulan)', String(reten24A.cicir)],
      ['Meninggal Dunia', String(reten24A.mati)],
      ['Berhenti', String(reten24A.berhenti)],
      ['Diberhentikan', String(reten24A.diberhentikan)],
      ['Pindah Masuk (TI)', String(reten24A.transferIn)],
      ['Pindah Keluar (TO)', String(reten24A.transferOut)],
      ['Daftar Semula', String(reten24A.semula)],
      ['Penyebut Formula Retensi', String(reten24A.denominator)],
      ['Kadar Retensi (%)', `${reten24A.retentionRatePercent}%`],
      [],
      ['LAMPIRAN 24B — STATUS PENYAKIT BERJANGKIT'],
      ['HIV Sahaja', String(reten24B.hivOnly)],
      ['Hepatitis B Sahaja (Ag +ve)', String(reten24B.hepBOnly)],
      ['Hepatitis C Sahaja (Ab +ve)', String(reten24B.hepCOnly)],
      ['Ko-Infeksi HIV + Hep B', String(reten24B.coInfectionHivHepB)],
      ['Ko-Infeksi HIV + Hep C', String(reten24B.coInfectionHivHepC)],
    ];
    downloadCsvFile(`Reten_KKM_24A_24B_${todayIso}.csv`, rows);
    setNotice({type: 'success', text: 'Fail CSV Reten KKM Lampiran 24A & 24B telah dimuat turun.'});
  };

  const handleExportRetenPdf = () => {
    const {filename} = exportMonthlyRetenPdf(db, {
      yearMonth: retenMonth,
      generatedDateIso: todayIso,
    });
    setNotice({
      type: 'success',
      text: `Fail PDF ${filename} telah dimuat turun untuk cetakan A4.`,
    });
  };

  const handleStockReceiptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(receivedMl);
    if (!supplierName.trim() || !invoiceNo.trim() || !Number.isFinite(qty) || qty <= 0) {
      setNotice({
        type: 'error',
        text: 'Sila lengkapkan nama pembekal, no. invois/KEW.PS dan isipadu terimaan (ml) yang sah.',
      });
      return;
    }
    onAddStockReceipt({
      partyName: supplierName.trim(),
      icOrInvoice: invoiceNo.trim(),
      address: supplierAddress.trim() || '-',
      receivedMl: qty,
    });
    setPhysicalMl(String(currentBalanceMl + qty));
    setNotice({
      type: 'success',
      text: `Terimaan stok +${qty} ml (dakwat merah) berjaya direkodkan dalam Lejar Lampiran 22 / BR3.`,
    });
  };

  const handleCheckAndFoundSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const phys = Number(physicalMl);
    if (!Number.isFinite(phys) || phys < 0) {
      setNotice({type: 'error', text: 'Masukkan isipadu baki fizikal (ml) yang sah.'});
      return;
    }
    onVerifyCheckAndFound(phys);
    const diff = Number((phys - currentBalanceMl).toFixed(2));
    setNotice({
      type: diff === 0 ? 'success' : 'error',
      text:
        diff === 0
          ? `Check & Found Harian disahkan SEPADAN (${phys} ml) pada ${todayIso}.`
          : `Check & Found direkodkan dengan perbezaan ${diff > 0 ? `+${diff}` : diff} ml (Fizikal ${phys} ml vs Buku ${currentBalanceMl} ml). Sila siasat & buat catatan kaki bertarikh (Peraturan 22).`,
    });
  };

  const handleKeyLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyPurpose.trim()) return;
    const nowTime = new Date().toTimeString().slice(0, 5);
    onAddKeyMovement({
      date: todayIso,
      timeOut: nowTime,
      officerName: db.clinic.activeOfficer,
      purpose: keyPurpose.trim(),
    });
    setKeyPurpose('');
    setNotice({
      type: 'success',
      text: `Pergerakan kunci kabinet dadah berbahaya direkodkan pada ${nowTime} (BPF Polisi 1).`,
    });
  };

  const handleNaloxoneSave = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Math.max(0, Math.floor(Number(naloxoneInput) || 0));
    onUpdateNaloxoneStock(qty);
    setNotice({
      type: qty < 5 ? 'error' : 'success',
      text:
        qty < 5
          ? `Amaran BPF Seksyen 7.9: Stok Inj. Naloxone rendah (${qty} ampul). Sila pesan segera.`
          : `Baki stok antidot Inj. Naloxone dikemaskini (${qty} ampul).`,
    });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const validated = validateImportedDatabase(String(reader.result ?? ''));
      if (!validated) {
        setNotice({
          type: 'error',
          text: 'Fail JSON tidak sah atau rosak. Sila pilih fail sandaran MethaCare KKM yang sah.',
        });
        return;
      }
      onImportDatabase(validated);
      setNotice({
        type: 'success',
        text: `Pangkalan data offline berjaya dipulihkan (${validated.patients.length} pesakit).`,
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const keyLogs = db.keyMovementLogs ?? [];

  return (
    <div className="space-y-5">
      {/* Crisp 3-Tab Switcher */}
      <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-200/70 rounded-lg no-print">
        {(
          [
            {id: 'reten', label: 'Reten 24A/B'},
            {id: 'stock', label: 'Stok & Kunci'},
            {id: 'backup', label: 'Sandaran'},
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              setNotice(null);
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {notice && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-xs font-medium ${
            notice.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-900'
              : 'border-teal-200 bg-teal-50 text-teal-900'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* TAB 1: LAMPIRAN 24A & 24B */}
      {activeTab === 'reten' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Reten 24A — Retensi &amp; Pesakit</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {db.clinic.facilityName} · <span className="font-mono">{todayIso}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 no-print">
                <input
                  type="month"
                  aria-label="Bulan ringkasan reten PDF"
                  value={retenMonth}
                  onChange={(e) => setRetenMonth(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900"
                />
                <button
                  type="button"
                  onClick={handleExportRetenCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                  Eksport CSV
                </button>
                <button
                  type="button"
                  onClick={handleExportRetenPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100 whitespace-nowrap"
                >
                  <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                  Eksport PDF
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  Cetak Reten
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-lg border border-teal-200 bg-teal-50/60 p-4">
                  <p className="text-xs font-medium text-teal-900">Kadar Retensi Rasmi KKM</p>
                  <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-teal-900">
                    {reten24A.retentionRatePercent}%
                  </p>
                  <p className="mt-1 text-xs text-teal-800 font-mono tabular-nums">
                    Aktif ({reten24A.aktif}) ÷ Penyebut ({reten24A.denominator}) × 100
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs font-medium text-slate-600">Kumulatif Berdaftar (L / P)</p>
                  <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-slate-900">
                    {reten24A.totalRegistered}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
                    Lelaki: {reten24A.maleCount} · Perempuan: {reten24A.femaleCount}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs font-medium text-slate-600">Cicir (&gt; 3 Bulan Berturut)</p>
                  <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-amber-800">
                    {reten24A.cicir}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Definisi rasmi Lampiran 24A (m/s 78)
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Pecahan Sumber Rujukan
                  </h3>
                  <table className="w-full text-sm border border-slate-200 rounded-lg overflow-hidden">
                    <tbody className="divide-y divide-slate-200">
                      {Object.entries(reten24A.byReferral).map(([src, count]) => (
                        <tr key={src}>
                          <td className="py-2 px-4 text-slate-700">{src}</td>
                          <td className="py-2 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {count}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Status Pesakit &amp; Mobiliti
                  </h3>
                  <table className="w-full text-sm border border-slate-200 rounded-lg overflow-hidden">
                    <tbody className="divide-y divide-slate-200">
                      {[
                        ['Aktif', reten24A.aktif],
                        ['Cicir (≥ 3 bulan)', reten24A.cicir],
                        ['Berhenti / Diberhentikan', reten24A.berhenti + reten24A.diberhentikan],
                        ['Meninggal Dunia', reten24A.mati],
                        [
                          'Pindah Masuk (TI) / Pindah Keluar (TO)',
                          `${reten24A.transferIn} / ${reten24A.transferOut}`,
                        ],
                      ].map(([label, val]) => (
                        <tr key={String(label)}>
                          <td className="py-2 px-4 text-slate-700">{label}</td>
                          <td className="py-2 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {val}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Lampiran 24B Disease Matrix */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">
                Reten 24B — Penyakit Berjangkit
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
              {[
                {label: 'HIV Sahaja', value: reten24B.hivOnly},
                {label: 'Hep B (Ag +ve)', value: reten24B.hepBOnly},
                {label: 'Hep C (Ab +ve)', value: reten24B.hepCOnly},
                {label: 'Ko-Infeksi HIV + B', value: reten24B.coInfectionHivHepB},
                {label: 'Ko-Infeksi HIV + C', value: reten24B.coInfectionHivHepC},
              ].map((cell) => (
                <div key={cell.label} className="p-5">
                  <p className="text-xs text-slate-500">{cell.label}</p>
                  <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
                    {cell.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PSYCHOTROPIC LEDGER + KEY LOG & NALOXONE */}
      {activeTab === 'stock' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Stock Receipt Form (Red Ink) */}
            <form
              onSubmit={handleStockReceiptSubmit}
              className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <h2 className="text-sm font-semibold text-slate-900">
                Terimaan Stok (+ml · Dakwat Merah)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="stock-supplier"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Pembekal / Stor
                  </label>
                  <input
                    id="stock-supplier"
                    type="text"
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="stock-invoice"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    No. Invois / KEW.PS
                  </label>
                  <input
                    id="stock-invoice"
                    type="text"
                    value={invoiceNo}
                    onChange={(e) => setInvoiceNo(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="stock-address"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Alamat Pembekal
                  </label>
                  <input
                    id="stock-address"
                    type="text"
                    value={supplierAddress}
                    onChange={(e) => setSupplierAddress(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="stock-qty"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Kuantiti Diterima (ml)
                  </label>
                  <input
                    id="stock-qty"
                    type="number"
                    min={1}
                    value={receivedMl}
                    onChange={(e) => setReceivedMl(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono tabular-nums text-red-700 font-semibold"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap"
                >
                  Rekod Terimaan Stok (+ml)
                </button>
              </div>
            </form>

            {/* Daily Check & Found Verification */}
            <form
              onSubmit={handleCheckAndFoundSubmit}
              className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <h2 className="text-sm font-semibold text-slate-900">
                Semakan Fizikal Harian (Check &amp; Found)
              </h2>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1">
                <p className="text-slate-500">Baki Buku Lejar Semasa</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {currentBalanceMl} ml
                </p>
                <p className="text-slate-500 font-mono">
                  Semakan terakhir: {db.clinic.lastCheckAndFoundDate ?? 'Belum direkod'} (
                  {db.clinic.lastCheckAndFoundPhysicalMl ?? '—'} ml)
                </p>
              </div>
              <div>
                <label
                  htmlFor="check-physical"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Baki Fizikal Sebenar Dalam Kabinet (ml)
                </label>
                <input
                  id="check-physical"
                  type="number"
                  step="0.5"
                  value={physicalMl}
                  onChange={(e) => setPhysicalMl(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Sahkan Check &amp; Found Hari Ini
              </button>
            </form>
          </div>

          {/* BPF Security Controls: Key Movement Log & Naloxone Antidote Stock */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  Log Kunci Kabinet
                </h2>
                <span className="text-xs font-mono text-slate-500">{keyLogs.length}</span>
              </div>

              <form onSubmit={handleKeyLogSubmit} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  aria-label="Tujuan pergerakan kunci kabinet"
                  value={keyPurpose}
                  onChange={(e) => setKeyPurpose(e.target.value)}
                  placeholder="Tujuan ambil / pulang kunci..."
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
                <button
                  type="submit"
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  Catat Kunci
                </button>
              </form>

              <ul className="divide-y divide-slate-100 text-xs max-h-40 overflow-y-auto">
                {[...keyLogs].reverse().map((k) => (
                  <li key={k.id} className="py-2 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 truncate">{k.purpose}</p>
                      <p className="text-slate-500">{k.officerName}</p>
                    </div>
                    <span className="font-mono tabular-nums text-slate-600 shrink-0">
                      {k.date} · {k.timeOut}
                      {k.timeIn ? `–${k.timeIn}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <form
              onSubmit={handleNaloxoneSave}
              className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <ShieldPlus className="h-4 w-4 text-teal-700" aria-hidden="true" />
                Stok Antidot Inj. Naloxone
              </h2>
              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <label
                    htmlFor="naloxone-qty"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Bilangan Ampul
                  </label>
                  <input
                    id="naloxone-qty"
                    type="number"
                    min={0}
                    max={200}
                    value={naloxoneInput}
                    onChange={(e) => setNaloxoneInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>

          {/* Chronological Psychotropic Ledger Table */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Lejar Psikotropik — Methadone 5mg/ml ({db.stockLedger.length})
              </h2>
              <span className="text-xs text-slate-500">
                Simpan suhu bilik · buku fizikal wajib disenggara
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-2.5 px-4 font-medium">No. Siri / Tarikh</th>
                    <th className="py-2.5 px-4 font-medium">Pembekal / Pesakit</th>
                    <th className="py-2.5 px-4 font-medium">No. Invois / KP</th>
                    <th className="py-2.5 px-4 font-medium text-right">Terima (ml)</th>
                    <th className="py-2.5 px-4 font-medium text-right">Dispen (ml)</th>
                    <th className="py-2.5 px-4 font-medium text-right">Baki (ml)</th>
                    <th className="py-2.5 px-4 font-medium">Pegawai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {[...db.stockLedger].reverse().map((row: StockLedgerEntry) => {
                    const isReceipt = row.type === 'TERIMA';
                    return (
                      <tr
                        key={row.id}
                        className={isReceipt ? 'bg-red-50/40 text-red-800' : 'text-slate-800'}
                      >
                        <td className="py-3 px-4 font-mono tabular-nums">
                          <span className="font-semibold">{row.serialNo}</span>
                          <br />
                          <span className="opacity-80">{row.date}</span>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold">{row.partyName}</p>
                          <p className="opacity-75 truncate max-w-xs">{row.address}</p>
                        </td>
                        <td className="py-3 px-4 font-mono">{row.icOrInvoice}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">
                          {row.receivedMl > 0 ? `+${row.receivedMl}` : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                          {row.dispensedMl > 0 ? `−${row.dispensedMl}` : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">
                          {row.balanceMl}
                        </td>
                        <td className="py-3 px-4">{row.officerName}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: OFFLINE BACKUP & RESTORE */}
      {activeTab === 'backup' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <HardDriveDownload className="h-5 w-5 text-teal-700" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900">
                Eksport Sandaran Pangkalan Data Lokal (JSON)
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Muat turun salinan penuh semua rekod pesakit, pendispensan, temujanji, makmal, ujian
              urin, log kunci kabinet dan lejar psikotropik untuk simpanan pemacu USB disulitkan
              atau pemindahan komputer klinik tanpa internet.
            </p>
            <button
              type="button"
              onClick={() => {
                downloadJsonBackup(db);
                setNotice({
                  type: 'success',
                  text: 'Fail sandaran offline JSON berjaya dimuat turun.',
                });
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Muat Turun Sandaran Penuh (.json)
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Upload className="h-5 w-5 text-slate-700" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900">
                Pulihkan Data Offline &amp; Tetapan Semula
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Import semula fail sandaran JSON yang dijana oleh MethaCare KKM untuk memulihkan
              keseluruhan pangkalan data klinik.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Import Fail Sandaran (.json)
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-100 whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Set Semula Data Demo
                </button>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs">
                  <AlertTriangle className="h-4 w-4 text-red-700 shrink-0" aria-hidden="true" />
                  <span className="text-red-900 font-medium">Pasti set semula?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemoData();
                      setConfirmReset(false);
                      setNotice({
                        type: 'success',
                        text: 'Data demo asal telah dipulihkan.',
                      });
                    }}
                    className="rounded bg-red-700 px-2.5 py-1 font-semibold text-white hover:bg-red-800"
                  >
                    Ya
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700"
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
