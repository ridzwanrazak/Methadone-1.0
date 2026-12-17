/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useEffect, useMemo, useState} from 'react';
import {Menu, UserPlus} from 'lucide-react';
import type {
  AppointmentRecord,
  BloodAndScreeningRecord,
  DispensingRecord,
  KeyMovementLog,
  MethaCareDatabase,
  Patient,
  PatientStatus,
  SupervisionTier,
  TbSymptomScreen,
  UrineDrugRecord,
} from './types/methadone';
import {createSeedDatabase, DEMO_TODAY_ISO} from './data/seedData';
import {loadDatabaseSync, saveDatabase} from './utils/offlineStorage';
import {daysBetween, evaluateQTCInterval, isPrescriptionExpired} from './utils/clinicalRules';
import {SidebarNav, type NavSection} from './components/SidebarNav';
import {PatientHubBar} from './components/PatientHubBar';
import {DashboardView} from './components/DashboardView';
import {DispensingView} from './components/DispensingView';
import {
  PatientsAppointmentsView,
  type PatientSubTab,
} from './components/PatientsAppointmentsView';
import {LabAndUrineView} from './components/LabAndUrineView';
import {RetenAndStockView} from './components/RetenAndStockView';
import {LaporanView} from './components/LaporanView';
import {CpgBlueprintView} from './components/CpgBlueprintView';
import {PatientRecordPrintModal} from './components/PatientRecordPrintModal';

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Utama',
  dispensing: 'Pendispensan',
  patients: 'Pesakit',
  labs: 'Makmal & Urin',
  reten: 'Reten & Stok',
  reports: 'Laporan',
  blueprint: 'Rujukan SOP',
};

const PATIENT_SYNCED_SECTIONS: NavSection[] = ['dispensing', 'patients', 'labs'];

export default function App() {
  const [db, setDb] = useState<MethaCareDatabase>(() => loadDatabaseSync());
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [activePatientId, setActivePatientId] = useState<string>(
    () => loadDatabaseSync().patients[0]?.id ?? ''
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [patientsSubTab, setPatientsSubTab] = useState<PatientSubTab>('appointments');
  const [showPatientPrintModal, setShowPatientPrintModal] = useState(false);

  const todayIso = DEMO_TODAY_ISO;

  // Persist every change automatically to LocalStorage + IndexedDB
  useEffect(() => {
    void saveDatabase(db);
  }, [db]);

  // Always resolve a valid synchronized individual patient across all modules
  const activePatient = useMemo<Patient>(() => {
    return (
      db.patients.find((p) => p.id === activePatientId) ||
      db.patients.find((p) => p.status === 'Aktif') ||
      db.patients[0]
    );
  }, [db.patients, activePatientId]);

  const alertCounts = useMemo(() => {
    let missedOrExpired = 0;
    let pendingLabs = 0;

    for (const pt of db.patients) {
      if (pt.status !== 'Aktif') continue;
      if (
        daysBetween(pt.lastDispensedDate, todayIso) >= 3 ||
        isPrescriptionExpired(pt.prescriptionExpiryDate, todayIso)
      ) {
        missedOrExpired += 1;
      }

      const latestBlood = db.bloodRecords
        .filter((r) => r.patientId === pt.id)
        .sort((a, b) => b.date.localeCompare(a.date))[0];

      const qtc = evaluateQTCInterval(pt.currentDoseMg, latestBlood?.ekgQtcMs ?? null);
      if (
        (latestBlood?.hivRtk === 'Reaktif' && latestBlood.hivConfirmatory === 'Menunggu') ||
        qtc.status === 'perlu_ekg' ||
        qtc.status === 'amaran' ||
        qtc.status === 'kritikal'
      ) {
        pendingLabs += 1;
      }
    }

    return {missedOrExpired, pendingLabs};
  }, [db.patients, db.bloodRecords, todayIso]);

  const handleNavigate = (section: NavSection, patientId?: string) => {
    setActiveSection(section);
    if (patientId) {
      setActivePatientId(patientId);
      if (section === 'patients') {
        setPatientsSubTab('appointments');
      }
    }
  };

  const handleRecordDispensing = (record: Omit<DispensingRecord, 'id'>) => {
    setDb((prev) => {
      const nextId = `disp-${Date.now()}`;
      const patient = prev.patients.find((p) => p.id === record.patientId);
      const nextDispensingRecords = [...prev.dispensingRecords, {...record, id: nextId}];

      const nextPatients = prev.patients.map((p) =>
        p.id === record.patientId && !record.heldDueToIntoxication
          ? {...p, lastDispensedDate: record.date}
          : p
      );

      let nextStockLedger = prev.stockLedger;
      if (!record.heldDueToIntoxication && record.syrupVolumeMl > 0) {
        const prevBalance =
          prev.stockLedger.length > 0
            ? prev.stockLedger[prev.stockLedger.length - 1].balanceMl
            : 0;
        const nextBalance = Number(Math.max(0, prevBalance - record.syrupVolumeMl).toFixed(2));
        const serialNum = String(prev.stockLedger.length + 1).padStart(4, '0');
        nextStockLedger = [
          ...prev.stockLedger,
          {
            id: `stk-${Date.now()}`,
            serialNo: `P-${todayIso.slice(0, 4)}-${serialNum}`,
            date: record.date,
            type: 'DISPEN',
            partyName: patient?.name ?? record.patientId,
            icOrInvoice: patient?.icNumber ?? '-',
            address: patient?.address ?? '-',
            receivedMl: 0,
            dispensedMl: record.syrupVolumeMl,
            balanceMl: nextBalance,
            officerName: record.dispensedBy,
          },
        ];
      }

      return {
        ...prev,
        patients: nextPatients,
        dispensingRecords: nextDispensingRecords,
        stockLedger: nextStockLedger,
      };
    });
  };

  const handleToggleRamadanMode = (enabled: boolean) => {
    setDb((prev) => ({
      ...prev,
      clinic: {...prev.clinic, ramadanMode: enabled},
    }));
  };

  const handleRegisterPatient = (patientData: Omit<Patient, 'id'>) => {
    const newId = `pt-${Date.now()}`;
    const newPatient: Patient = {...patientData, id: newId};
    setDb((prev) => ({
      ...prev,
      patients: [newPatient, ...prev.patients],
    }));
    setActivePatientId(newId);
    setActiveSection('patients');
    setPatientsSubTab('appointments');
  };

  const handleAddAppointment = (appointment: Omit<AppointmentRecord, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      appointments: [{...appointment, id: `apt-${Date.now()}`}, ...prev.appointments],
    }));
  };

  const handleUpdateAppointmentStatus = (
    appointmentId: string,
    status: AppointmentRecord['status'],
    tbScreen?: TbSymptomScreen
  ) => {
    setDb((prev) => ({
      ...prev,
      appointments: prev.appointments.map((apt) =>
        apt.id === appointmentId
          ? {...apt, status, ...(tbScreen ? {tbScreen} : {})}
          : apt
      ),
    }));
  };

  const handleUpdatePatientDbb = (
    patientId: string,
    update: {
      supervisionTier: SupervisionTier;
      dbbAllowed: boolean;
      dbbMaxDays: number;
      dbbContractSigned: boolean;
    }
  ) => {
    setDb((prev) => ({
      ...prev,
      patients: prev.patients.map((p) => (p.id === patientId ? {...p, ...update} : p)),
    }));
  };

  const handleRenewPrescription = (
    patientId: string,
    update: {
      newDoseMg: number;
      newSerial: string;
      newExpiryIso: string;
      newStatus: PatientStatus;
    }
  ) => {
    setDb((prev) => ({
      ...prev,
      patients: prev.patients.map((p) =>
        p.id === patientId
          ? {
              ...p,
              currentDoseMg: update.newDoseMg,
              prescriptionSerial: update.newSerial,
              prescriptionStartDate: todayIso,
              prescriptionExpiryDate: update.newExpiryIso,
              status: update.newStatus,
            }
          : p
      ),
    }));
  };

  const handleAddBloodRecord = (record: Omit<BloodAndScreeningRecord, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      bloodRecords: [{...record, id: `bld-${Date.now()}`}, ...prev.bloodRecords],
    }));
  };

  const handleAddUrineRecord = (record: Omit<UrineDrugRecord, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      urineRecords: [{...record, id: `uds-${Date.now()}`}, ...prev.urineRecords],
    }));
  };

  const handleAddStockReceipt = (entry: {
    partyName: string;
    icOrInvoice: string;
    address: string;
    receivedMl: number;
    footnote?: string;
  }) => {
    setDb((prev) => {
      const prevBalance =
        prev.stockLedger.length > 0 ? prev.stockLedger[prev.stockLedger.length - 1].balanceMl : 0;
      const nextBalance = Number((prevBalance + entry.receivedMl).toFixed(2));
      const serialNum = String(prev.stockLedger.length + 1).padStart(4, '0');
      return {
        ...prev,
        stockLedger: [
          ...prev.stockLedger,
          {
            id: `stk-${Date.now()}`,
            serialNo: `T-${todayIso.slice(0, 4)}-${serialNum}`,
            date: todayIso,
            type: 'TERIMA',
            partyName: entry.partyName,
            icOrInvoice: entry.icOrInvoice,
            address: entry.address,
            receivedMl: entry.receivedMl,
            dispensedMl: 0,
            balanceMl: nextBalance,
            officerName: prev.clinic.activeOfficer,
            footnote: entry.footnote,
          },
        ],
      };
    });
  };

  const handleVerifyCheckAndFound = (physicalBalanceMl: number) => {
    setDb((prev) => ({
      ...prev,
      clinic: {
        ...prev.clinic,
        lastCheckAndFoundDate: todayIso,
        lastCheckAndFoundPhysicalMl: physicalBalanceMl,
      },
    }));
  };

  const handleAddKeyMovement = (entry: Omit<KeyMovementLog, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      keyMovementLogs: [...(prev.keyMovementLogs ?? []), {...entry, id: `key-${Date.now()}`}],
    }));
  };

  const handleUpdateNaloxoneStock = (ampoules: number) => {
    setDb((prev) => ({
      ...prev,
      clinic: {...prev.clinic, naloxoneAmpoulesInStock: ampoules},
    }));
  };

  const handleImportDatabase = (nextDb: MethaCareDatabase) => {
    setDb(nextDb);
    if (nextDb.patients[0]) {
      setActivePatientId(nextDb.patients[0].id);
    }
  };

  const handleResetDemoData = () => {
    const fresh = createSeedDatabase();
    setDb(fresh);
    if (fresh.patients[0]) {
      setActivePatientId(fresh.patients[0].id);
    }
  };

  const isOnRegistrationPage = activeSection === 'patients' && patientsSubTab === 'registration';
  const showPatientHub =
    PATIENT_SYNCED_SECTIONS.includes(activeSection) &&
    Boolean(activePatient) &&
    !isOnRegistrationPage;

  return (
    <>
      <div
        className={`min-h-screen flex bg-slate-50 text-slate-900 ${
          showPatientPrintModal ? 'no-print' : ''
        }`}
      >
        <SidebarNav
          activeSection={activeSection}
          onSelectSection={(sec) => handleNavigate(sec)}
          facilityName={db.clinic.facilityName}
          alertCounts={alertCounts}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        <div className="flex-1 flex flex-col min-w-0">
          {/* Clean Contextual Top Bar */}
          <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Buka menu navigasi"
                className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="flex items-baseline gap-2.5 min-w-0">
                <h1 className="text-base font-semibold text-slate-900 truncate whitespace-nowrap">
                  {SECTION_TITLES[activeSection]}
                </h1>
                <span className="hidden md:inline text-xs text-slate-400 truncate">
                  {db.clinic.facilityName}
                </span>
              </div>
            </div>

            {!isOnRegistrationPage && (
              <button
                type="button"
                onClick={() => {
                  setActiveSection('patients');
                  setPatientsSubTab('registration');
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 sm:gap-2 rounded-lg bg-teal-700 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span className="sm:hidden">Daftar</span>
                <span className="hidden sm:inline">Daftar Pesakit</span>
              </button>
            )}
          </header>

          <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto space-y-5">
            {showPatientHub && activePatient && (
              <PatientHubBar
                db={db}
                activePatient={activePatient}
                todayIso={todayIso}
                onSelectPatient={(id) => setActivePatientId(id)}
                onPrintRecord={() => setShowPatientPrintModal(true)}
              />
            )}

          {activeSection === 'dashboard' && (
            <DashboardView db={db} todayIso={todayIso} onNavigate={handleNavigate} />
          )}

          {activeSection === 'dispensing' && activePatient && (
            <DispensingView
              db={db}
              activePatient={activePatient}
              todayIso={todayIso}
              onSelectPatient={(id) => setActivePatientId(id)}
              onRecordDispensing={handleRecordDispensing}
              onToggleRamadanMode={handleToggleRamadanMode}
            />
          )}

          {activeSection === 'patients' && activePatient && (
            <PatientsAppointmentsView
              db={db}
              activePatient={activePatient}
              todayIso={todayIso}
              activeTab={patientsSubTab}
              onChangeTab={setPatientsSubTab}
              onRegisterPatient={handleRegisterPatient}
              onSelectPatient={(id) => setActivePatientId(id)}
              onAddAppointment={handleAddAppointment}
              onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
              onUpdatePatientDbb={handleUpdatePatientDbb}
              onRenewPrescription={handleRenewPrescription}
            />
          )}

          {activeSection === 'labs' && activePatient && (
            <LabAndUrineView
              db={db}
              activePatient={activePatient}
              todayIso={todayIso}
              onSelectPatient={(id) => setActivePatientId(id)}
              onAddBloodRecord={handleAddBloodRecord}
              onAddUrineRecord={handleAddUrineRecord}
            />
          )}

          {activeSection === 'reten' && (
            <RetenAndStockView
              db={db}
              todayIso={todayIso}
              onAddStockReceipt={handleAddStockReceipt}
              onVerifyCheckAndFound={handleVerifyCheckAndFound}
              onAddKeyMovement={handleAddKeyMovement}
              onUpdateNaloxoneStock={handleUpdateNaloxoneStock}
              onImportDatabase={handleImportDatabase}
              onResetDemoData={handleResetDemoData}
            />
          )}

          {activeSection === 'reports' && activePatient && (
            <LaporanView
              db={db}
              activePatient={activePatient}
              todayIso={todayIso}
              onSelectPatient={(id) => setActivePatientId(id)}
            />
          )}

          {activeSection === 'blueprint' && (
            <CpgBlueprintView onNavigate={(sec) => handleNavigate(sec)} />
          )}
          </main>
        </div>
      </div>

      {showPatientPrintModal && activePatient && (
        <PatientRecordPrintModal
          db={db}
          patient={activePatient}
          todayIso={todayIso}
          onClose={() => setShowPatientPrintModal(false)}
        />
      )}
    </>
  );
}
