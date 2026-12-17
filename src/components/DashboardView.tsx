import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  FileBarChart2,
  FlaskConical,
  Printer,
  Search,
  Syringe,
  UserPlus,
  X,
} from 'lucide-react';
import type {MethaCareDatabase, Patient} from '../types/methadone';
import {
  calculateMissedDoseProtocol,
  computeReten24A,
  daysBetween,
  evaluateQTCInterval,
  isPrescriptionExpired,
  matchPatientByHubQuery,
} from '../utils/clinicalRules';
import type {NavSection} from './SidebarNav';

interface DashboardViewProps {
  db: MethaCareDatabase;
  todayIso: string;
  onNavigate: (section: NavSection, patientId?: string) => void;
}

type QueueTab = 'pending' | 'alerts' | 'appointments' | 'completed';

export const DashboardView: React.FC<DashboardViewProps> = ({db, todayIso, onNavigate}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<QueueTab>('pending');

  const activePatients = useMemo(
    () => db.patients.filter((p) => p.status === 'Aktif'),
    [db.patients]
  );

  const todayCompletedRecords = useMemo(
    () =>
      db.dispensingRecords
        .filter((r) => r.date === todayIso && !r.heldDueToIntoxication)
        .sort((a, b) => b.time.localeCompare(a.time)),
    [db.dispensingRecords, todayIso]
  );

  const todayDispensedIds = useMemo(
    () => new Set(todayCompletedRecords.map((r) => r.patientId)),
    [todayCompletedRecords]
  );

  const reten24A = useMemo(() => computeReten24A(db.patients), [db.patients]);
  const latestStockBalanceMl =
    db.stockLedger.length > 0 ? db.stockLedger[db.stockLedger.length - 1].balanceMl : 0;

  const priorityAlerts = useMemo(() => {
    const alerts: Array<{
      id: string;
      patient: Patient;
      severity: 'critical' | 'warning';
      category: string;
      detail: string;
      actionLabel: string;
      targetSection: NavSection;
    }> = [];

    for (const patient of activePatients) {
      const missedDays = daysBetween(patient.lastDispensedDate, todayIso);
      const missedProtocol = calculateMissedDoseProtocol(patient.currentDoseMg, missedDays);

      if (missedDays >= 3 && !todayDispensedIds.has(patient.id)) {
        alerts.push({
          id: `missed-${patient.id}`,
          patient,
          severity: missedDays >= 4 ? 'critical' : 'warning',
          category: `Luput ${missedDays} Hari`,
          detail: missedProtocol.recommendedDoseMg
            ? `Cadangan dos selamat: ${missedProtocol.recommendedDoseMg} mg (semak MO).`
            : 'Wajib penilaian semula MO untuk induksi semula.',
          actionLabel: 'Dispen',
          targetSection: 'dispensing',
        });
      }

      if (isPrescriptionExpired(patient.prescriptionExpiryDate, todayIso)) {
        alerts.push({
          id: `rx-${patient.id}`,
          patient,
          severity: 'critical',
          category: 'Preskripsi Tamat',
          detail: `Tamat ${patient.prescriptionExpiryDate} · DBB terbatal.`,
          actionLabel: 'Profil',
          targetSection: 'patients',
        });
      }

      const latestBlood = db.bloodRecords
        .filter((b) => b.patientId === patient.id)
        .sort((a, b) => b.date.localeCompare(a.date))[0];

      if (latestBlood?.hivRtk === 'Reaktif' && latestBlood.hivConfirmatory === 'Menunggu') {
        alerts.push({
          id: `hiv-${patient.id}`,
          patient,
          severity: 'critical',
          category: 'HIV RTK Reaktif',
          detail: 'Menunggu keputusan pengesahan makmal.',
          actionLabel: 'Makmal',
          targetSection: 'labs',
        });
      }

      const qtcEval = evaluateQTCInterval(patient.currentDoseMg, latestBlood?.ekgQtcMs ?? null);
      if (
        qtcEval.status === 'perlu_ekg' ||
        qtcEval.status === 'amaran' ||
        qtcEval.status === 'kritikal'
      ) {
        alerts.push({
          id: `qtc-${patient.id}`,
          patient,
          severity: qtcEval.status === 'kritikal' ? 'critical' : 'warning',
          category: `EKG QTc (${patient.currentDoseMg} mg)`,
          detail: qtcEval.label,
          actionLabel: 'Makmal',
          targetSection: 'labs',
        });
      }
    }

    return alerts;
  }, [activePatients, db.bloodRecords, todayDispensedIds, todayIso]);

  const todayAppointments = useMemo(
    () => db.appointments.filter((a) => a.date === todayIso),
    [db.appointments, todayIso]
  );

  const pendingTodayPatients = useMemo(
    () => activePatients.filter((p) => !todayDispensedIds.has(p.id)),
    [activePatients, todayDispensedIds]
  );

  const searchResults = useMemo(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return [];
    return db.patients.filter((p) => matchPatientByHubQuery(p, trimmed)).slice(0, 6);
  }, [db.patients, searchQuery]);

  const completionPercent =
    activePatients.length > 0
      ? Math.round((todayDispensedIds.size / activePatients.length) * 100)
      : 0;

  const nextDispensePatientId = pendingTodayPatients[0]?.id ?? activePatients[0]?.id;

  const quickShortcuts: Array<{
    section: NavSection;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{className?: string}>;
  }> = [
    {
      section: 'dispensing',
      title: 'Pendispensan Harian',
      subtitle: 'Rekod DOT, DBB & semakan dos tertinggal',
      icon: Syringe,
    },
    {
      section: 'labs',
      title: 'Ujian Urin & Makmal',
      subtitle: 'Saringan dadah 4-panel, RTK HIV & EKG QTc',
      icon: FlaskConical,
    },
    {
      section: 'reports',
      title: 'Laporan & Eksport PDF',
      subtitle: 'Jana ringkasan reten bulanan & kedatangan A4',
      icon: Printer,
    },
    {
      section: 'reten',
      title: 'Stok Psikotropik & Reten',
      subtitle: 'Check & Found harian, kunci kabinet & sandaran',
      icon: FileBarChart2,
    },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Primary Focal Anchor: Friendly Clinic Header + Instant Patient Search */}
      <section
        aria-label="Carian pantas dan tindakan utama"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              Ringkasan Operasi Klinik
            </h2>
            <p className="text-xs text-slate-500">
              <span>{db.clinic.facilityName}</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-300">
                ·
              </span>
              <span className="font-mono tabular-nums">{todayIso}</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-300">
                ·
              </span>
              <span>{db.clinic.activeOfficer}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('dispensing', nextDispensePatientId)}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <Syringe className="h-4 w-4" aria-hidden="true" />
            Mula Pendispensan
          </button>
        </div>

        <div className="relative">
          <label htmlFor="dashboard-patient-search" className="sr-only">
            Cari pesakit melalui nama, No. KP atau No. Daftar Methadone
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="dashboard-patient-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari pesakit pantas — taip Nama, No. KP atau No. Daftar (cth: MTH-2025-014)..."
            className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-slate-50/70 pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-teal-700 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Kosongkan carian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {searchQuery.trim() !== '' && (
          <div className="border-t border-slate-200 pt-3">
            {searchResults.length > 0 ? (
              <ul className="divide-y divide-slate-100" aria-label="Hasil carian pesakit">
                {searchResults.map((pt) => {
                  const doneToday = todayDispensedIds.has(pt.id);
                  return (
                    <li
                      key={pt.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{pt.name}</p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          {pt.methadoneId} · {pt.icNumber} · {pt.currentDoseMg} mg ·{' '}
                          <span className={doneToday ? 'text-emerald-700 font-sans font-medium' : ''}>
                            {doneToday ? 'Selesai hari ini' : pt.status}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onNavigate('patients', pt.id)}
                          className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                        >
                          Profil
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate('dispensing', pt.id)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                        >
                          <Syringe className="h-3.5 w-3.5" aria-hidden="true" />
                          Dispen
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2 text-xs text-slate-500">
                <span>Tiada pesakit sepadan ditemui untuk &ldquo;{searchQuery.trim()}&rdquo;.</span>
                <button
                  type="button"
                  onClick={() => onNavigate('patients')}
                  className="inline-flex items-center gap-1.5 font-semibold text-teal-800 hover:underline whitespace-nowrap self-start sm:self-auto"
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Buka Senarai &amp; Daftar Pesakit
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. Unified 4-Metric Summary Strip */}
      <section
        aria-label="Ringkasan harian"
        className="rounded-xl border border-slate-200 bg-white grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 overflow-hidden"
      >
        <button
          type="button"
          onClick={() => setActiveTab('pending')}
          className="p-5 text-left hover:bg-slate-50/80 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500">Dispen Hari Ini</p>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
              {todayDispensedIds.size}
            </span>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              / {activePatients.length}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {pendingTodayPatients.length} belum hadir
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('alerts')}
          className="p-5 text-left hover:bg-slate-50/80 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500">Perlu Perhatian</p>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span
              className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums ${
                priorityAlerts.length > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {priorityAlerts.length}
            </span>
            <span className="text-xs text-slate-500">kes</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Dos tertinggal, Rx &amp; makmal</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('patients')}
          className="p-5 text-left hover:bg-slate-50/80 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500">Pesakit Aktif</p>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
              {activePatients.length}
            </span>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              / {db.patients.length}
            </span>
          </div>
          <p className="mt-1 text-xs text-teal-800 font-mono tabular-nums">
            Retensi {reten24A.retentionRatePercent}%
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reten')}
          className="p-5 text-left hover:bg-slate-50/80 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500">Baki Sirap</p>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
              {latestStockBalanceMl}
            </span>
            <span className="text-xs text-slate-500 font-mono">ml</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            Semak: {db.clinic.lastCheckAndFoundDate ?? '—'}
          </p>
        </button>
      </section>

      {/* 3. Simple 2-Column Workspace: Tabbed Daily Queue + Clinic Progress & Shortcuts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section
          aria-labelledby="queue-heading"
          className="xl:col-span-7 rounded-xl border border-slate-200 bg-white flex flex-col overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 id="queue-heading" className="text-sm font-semibold text-slate-900">
              Giliran &amp; Tindakan Hari Ini
            </h3>

            <div
              role="tablist"
              aria-label="Penapis giliran harian"
              className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 self-start sm:self-auto"
            >
              {(
                [
                  {id: 'pending', label: `Belum Dispen (${pendingTodayPatients.length})`},
                  {id: 'alerts', label: `Perhatian (${priorityAlerts.length})`},
                  {id: 'appointments', label: `Temujanji (${todayAppointments.length})`},
                  {id: 'completed', label: `Selesai (${todayCompletedRecords.length})`},
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums ${
                    activeTab === tab.id
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1">
            {activeTab === 'pending' && (
              <ul className="divide-y divide-slate-200">
                {pendingTodayPatients.map((patient) => {
                  const missed = daysBetween(patient.lastDispensedDate, todayIso);
                  const rxExpired = isPrescriptionExpired(patient.prescriptionExpiryDate, todayIso);
                  return (
                    <li
                      key={patient.id}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {patient.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                          <span className="font-mono tabular-nums">
                            {patient.methadoneId} · {patient.currentDoseMg} mg
                          </span>
                          <span>·</span>
                          <span>
                            {patient.dbbAllowed ? `DBB ≤${patient.dbbMaxDays}h` : 'DOT'}
                          </span>
                          {missed >= 3 && (
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                              · <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                              Luput {missed}h
                            </span>
                          )}
                          {rxExpired && (
                            <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                              · Rx tamat
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onNavigate('dispensing', patient.id)}
                        className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Syringe className="h-3.5 w-3.5" aria-hidden="true" />
                        Dispen
                      </button>
                    </li>
                  );
                })}
                {pendingTodayPatients.length === 0 && (
                  <li className="px-5 py-10 text-center space-y-2">
                    <CheckCircle2 className="h-7 w-7 text-emerald-600 mx-auto" aria-hidden="true" />
                    <p className="text-sm font-medium text-slate-900">
                      Semua pesakit aktif telah didispen hari ini
                    </p>
                  </li>
                )}
              </ul>
            )}

            {activeTab === 'alerts' && (
              <ul className="divide-y divide-slate-200">
                {priorityAlerts.map((alert) => (
                  <li
                    key={alert.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            alert.severity === 'critical' ? 'text-red-700' : 'text-amber-800'
                          }`}
                        >
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {alert.category}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-mono text-slate-500">{alert.patient.methadoneId}</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {alert.patient.name}
                      </p>
                      <p className="text-xs text-slate-600">{alert.detail}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(alert.targetSection, alert.patient.id)}
                      className="min-h-[38px] self-start sm:self-center shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
                    >
                      {alert.actionLabel}
                    </button>
                  </li>
                ))}
                {priorityAlerts.length === 0 && (
                  <li className="px-5 py-10 text-center space-y-2">
                    <CheckCircle2 className="h-7 w-7 text-emerald-600 mx-auto" aria-hidden="true" />
                    <p className="text-sm font-medium text-slate-900">
                      Tiada amaran klinikal yang memerlukan tindakan segera
                    </p>
                  </li>
                )}
              </ul>
            )}

            {activeTab === 'appointments' && (
              <ul className="divide-y divide-slate-200">
                {todayAppointments.map((apt) => {
                  const pt = db.patients.find((p) => p.id === apt.patientId);
                  return (
                    <li
                      key={apt.id}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                            {apt.type.includes('Makmal') ? (
                              <FlaskConical className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                            ) : (
                              <CalendarClock className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                            )}
                            {apt.type}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span>{apt.status}</span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {pt?.name ?? 'Pesakit'}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{apt.clinician}</p>
                      </div>

                      {pt && (
                        <button
                          type="button"
                          onClick={() => onNavigate('patients', pt.id)}
                          className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                        >
                          Buka Profil
                        </button>
                      )}
                    </li>
                  );
                })}
                {todayAppointments.length === 0 && (
                  <li className="px-5 py-10 text-center space-y-2">
                    <CalendarClock className="h-7 w-7 text-slate-300 mx-auto" aria-hidden="true" />
                    <p className="text-sm font-medium text-slate-700">
                      Tiada temujanji dijadualkan hari ini
                    </p>
                  </li>
                )}
              </ul>
            )}

            {activeTab === 'completed' && (
              <ul className="divide-y divide-slate-200">
                {todayCompletedRecords.map((rec) => {
                  const pt = db.patients.find((p) => p.id === rec.patientId);
                  return (
                    <li
                      key={rec.id}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {pt?.name ?? rec.patientId}
                        </p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          {pt?.methadoneId ?? ''} · {rec.mode} · {rec.doseMg} mg ({rec.syrupVolumeMl}{' '}
                          ml) · {rec.time}
                        </p>
                      </div>
                      {pt && (
                        <button
                          type="button"
                          onClick={() => onNavigate('dispensing', pt.id)}
                          className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                        >
                          Lihat
                        </button>
                      )}
                    </li>
                  );
                })}
                {todayCompletedRecords.length === 0 && (
                  <li className="px-5 py-10 text-center text-sm text-slate-500">
                    Belum ada rekod pendispensan selesai hari ini.
                  </li>
                )}
              </ul>
            )}
          </div>
        </section>

        {/* Right Column: Daily Progress + Clean Clinic Shortcuts */}
        <section
          aria-label="Kemajuan harian dan pintasan modul"
          className="xl:col-span-5 rounded-xl border border-slate-200 bg-white flex flex-col justify-between overflow-hidden"
        >
          <div className="p-5 space-y-3 border-b border-slate-200">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">Kemajuan Sesi Hari Ini</h3>
              <span className="text-xs font-mono tabular-nums font-semibold text-teal-800">
                {completionPercent}% selesai
              </span>
            </div>
            <div
              className="h-2 w-full rounded-full bg-slate-100 overflow-hidden"
              role="progressbar"
              aria-valuenow={completionPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Peratusan pendispensan harian"
            >
              <div
                className="h-full rounded-full bg-teal-700 transition-all duration-200"
                style={{width: `${completionPercent}%`}}
              />
            </div>
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              {todayDispensedIds.size} daripada {activePatients.length} pesakit aktif telah menerima
              dos hari ini
            </p>
          </div>

          <div className="flex-1 divide-y divide-slate-200">
            {quickShortcuts.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.section}
                  type="button"
                  onClick={() => onNavigate(item.section)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-teal-700">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{item.title}</p>
                      <p className="text-xs text-slate-500 truncate">{item.subtitle}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
