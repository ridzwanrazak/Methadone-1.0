import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AlertTriangle, CheckCircle2, ChevronDown, Printer, Search} from 'lucide-react';
import type {MethaCareDatabase, Patient} from '../types/methadone';
import {
  daysBetween,
  evaluateQTCInterval,
  isPrescriptionExpired,
  matchPatientByHubQuery,
} from '../utils/clinicalRules';

interface PatientHubBarProps {
  db: MethaCareDatabase;
  activePatient: Patient;
  todayIso: string;
  onSelectPatient: (patientId: string) => void;
  onPrintRecord: () => void;
}

export const PatientHubBar: React.FC<PatientHubBarProps> = ({
  db,
  activePatient,
  todayIso,
  onSelectPatient,
  onPrintRecord,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (pickerOpen) {
      searchInputRef.current?.focus();
    }
  }, [pickerOpen]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const filteredPatients = useMemo(
    () => db.patients.filter((p) => matchPatientByHubQuery(p, query)),
    [db.patients, query]
  );

  const dispensedToday = useMemo(
    () =>
      db.dispensingRecords.some(
        (r) => r.patientId === activePatient.id && r.date === todayIso && !r.heldDueToIntoxication
      ),
    [db.dispensingRecords, activePatient.id, todayIso]
  );

  const missedDays = daysBetween(activePatient.lastDispensedDate, todayIso);
  const rxExpired = isPrescriptionExpired(activePatient.prescriptionExpiryDate, todayIso);

  const latestBlood = useMemo(
    () =>
      db.bloodRecords
        .filter((b) => b.patientId === activePatient.id)
        .sort((a, b) => b.date.localeCompare(a.date))[0],
    [db.bloodRecords, activePatient.id]
  );

  const qtcEval = evaluateQTCInterval(activePatient.currentDoseMg, latestBlood?.ekgQtcMs ?? null);
  const hasHivPending =
    latestBlood?.hivRtk === 'Reaktif' && latestBlood.hivConfirmatory === 'Menunggu';

  const alerts: string[] = [];
  if (missedDays >= 3 && !dispensedToday) alerts.push(`Luput ${missedDays} hari`);
  if (rxExpired) alerts.push('Rx tamat');
  if (hasHivPending) alerts.push('HIV RTK Reaktif');
  if (qtcEval.status === 'perlu_ekg' || qtcEval.status === 'amaran' || qtcEval.status === 'kritikal') {
    alerts.push('Semak QTc');
  }

  return (
    <section
      ref={containerRef}
      aria-label="Pesakit aktif"
      className="rounded-xl border border-slate-200 bg-white px-5 py-3.5 no-print"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2 className="text-base font-bold text-slate-900 truncate">{activePatient.name}</h2>
            <span className="font-mono tabular-nums text-xs font-semibold text-teal-800">
              {activePatient.currentDoseMg} mg
            </span>
            {dispensedToday ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Selesai hari ini
              </span>
            ) : (
              alerts.length > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {alerts.join(' · ')}
                </span>
              )
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-500">
            <span className="font-mono font-semibold text-slate-800">
              {activePatient.methadoneId}
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300">
              ·
            </span>
            <span className="font-mono text-slate-700">{activePatient.icNumber}</span>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300">
              ·
            </span>
            <span>
              {activePatient.dbbAllowed ? `DBB ≤${activePatient.dbbMaxDays}h` : 'DOT'} ·{' '}
              {activePatient.status}
            </span>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onPrintRecord}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            <span>Cetak Rekod</span>
          </button>

          <button
            type="button"
            onClick={() => setPickerOpen((v) => !v)}
            aria-expanded={pickerOpen}
            aria-haspopup="listbox"
            className="min-h-[40px] inline-flex items-center justify-between gap-2.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="inline-flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              Tukar Pesakit
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          </button>

          {pickerOpen && (
            <div className="absolute right-0 mt-2 w-full sm:w-88 z-40 rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
              <div className="p-2.5 border-b border-slate-200 bg-slate-50/70">
                <label htmlFor="hub-patient-search" className="sr-only">
                  Cari No. KP, No. Daftar atau Nama
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    id="hub-patient-search"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="No. KP, No. Daftar atau Nama..."
                    className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
              </div>

              <ul
                role="listbox"
                aria-label="Senarai pesakit"
                className="max-h-72 overflow-y-auto divide-y divide-slate-100"
              >
                {filteredPatients.map((p) => {
                  const isCurrent = p.id === activePatient.id;
                  const pMissed = daysBetween(p.lastDispensedDate, todayIso);
                  const pDoneToday = db.dispensingRecords.some(
                    (r) => r.patientId === p.id && r.date === todayIso && !r.heldDueToIntoxication
                  );
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={isCurrent}
                        onClick={() => {
                          onSelectPatient(p.id);
                          setPickerOpen(false);
                          setQuery('');
                        }}
                        className={`w-full px-3.5 py-2.5 text-left transition-colors ${
                          isCurrent ? 'bg-teal-50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900 truncate">
                            {p.name}
                          </span>
                          <span className="font-mono tabular-nums text-xs font-semibold text-teal-800 shrink-0">
                            {p.currentDoseMg} mg
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] font-mono text-slate-500">
                          <span>{p.methadoneId}</span>
                          <span>·</span>
                          <span>{p.icNumber}</span>
                          {pDoneToday && (
                            <span className="text-emerald-700 font-sans font-medium">· ✓</span>
                          )}
                          {!pDoneToday && p.status === 'Aktif' && pMissed >= 3 && (
                            <span className="text-red-700 font-sans font-semibold">
                              · Luput {pMissed}h
                            </span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
                {filteredPatients.length === 0 && (
                  <li className="px-4 py-5 text-center text-xs text-slate-500">Tiada rekod.</li>
                )}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
