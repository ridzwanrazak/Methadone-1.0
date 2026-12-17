import React, {useMemo, useState} from 'react';
import {AlertCircle, CheckCircle2, RotateCcw, UserPlus} from 'lucide-react';
import type {Patient, ReferralSource, SpecialCategory} from '../types/methadone';
import {validatePatientRegistration} from '../utils/clinicalRules';

interface PatientRegistrationPageProps {
  existingPatients: Patient[];
  todayIso: string;
  defaultPrescriber?: string;
  activeOfficer: string;
  onRegister: (patient: Omit<Patient, 'id'>) => void;
  onSelectExistingPatient: (patientId: string) => void;
}

function addMonthsIso(isoDate: string, months: number): string {
  const date = new Date(`${isoDate}T00:00:00`);
  date.setMonth(date.getMonth() + months);
  return date.toISOString().slice(0, 10);
}

export const PatientRegistrationPage: React.FC<PatientRegistrationPageProps> = ({
  existingPatients,
  todayIso,
  defaultPrescriber = 'Dr. Norazlin binti Hamid',
  activeOfficer,
  onRegister,
  onSelectExistingPatient,
}) => {
  const year = todayIso.slice(0, 4);
  const nextSeq = existingPatients.length + 1;
  const defaultMthId = `MTH-${year}-${String(nextSeq).padStart(3, '0')}`;
  const defaultRxSerial = `RX-${year}-${String(450 + nextSeq).padStart(4, '0')}`;

  // 1. Jenis Pendaftaran & Identiti
  const [enrollmentType, setEnrollmentType] = useState<'Baharu' | 'Pindah Masuk' | 'Daftar Semula'>(
    'Baharu'
  );
  const [methadoneId, setMethadoneId] = useState(defaultMthId);
  const [previousFacility, setPreviousFacility] = useState('');
  const [citizenship, setCitizenship] = useState<'Warganegara' | 'Bukan Warganegara'>('Warganegara');
  const [name, setName] = useState('');
  const [icNumber, setIcNumber] = useState('');
  const [gender, setGender] = useState<'L' | 'P'>('L');
  const [age, setAge] = useState('32');
  const [specialistUnder18Override, setSpecialistUnder18Override] = useState(false);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [employmentStatus, setEmploymentStatus] = useState<
    'Bekerja' | 'Bekerja Sendiri' | 'Tidak Bekerja'
  >('Bekerja');
  const [housingStatus, setHousingStatus] = useState<'Tetap' | 'Tidak Tetap'>('Tetap');
  const [nextOfKinName, setNextOfKinName] = useState('');
  const [nextOfKinRelation, setNextOfKinRelation] = useState('Ibu / Bapa');
  const [nextOfKinPhone, setNextOfKinPhone] = useState('');
  const [referralSource, setReferralSource] = useState<ReferralSource>('Walk-In');
  const [specialCategory, setSpecialCategory] = useState<SpecialCategory>('Biasa');

  // 2. Kriteria Kelayakan (Inklusi & Eksklusi)
  const [dsm5Confirmed, setDsm5Confirmed] = useState(true);
  const [voluntaryConfirmed, setVoluntaryConfirmed] = useState(true);
  const [noSevereHepaticFailure, setNoSevereHepaticFailure] = useState(true);
  const [noHypersensitivity, setNoHypersensitivity] = useState(true);
  const [noRecentMaoi, setNoRecentMaoi] = useState(true);
  const [noUncontrolledPsychiatric, setNoUncontrolledPsychiatric] = useState(true);

  // 3. Sejarah Dadah & Pemeriksaan Klinikal Awal
  const [primaryDrug, setPrimaryDrug] = useState('Heroin / Morfin');
  const [routeOfUse, setRouteOfUse] = useState<'Suntikan (PWID)' | 'Hidu / Chasing' | 'Oral / Lain'>(
    'Hidu / Chasing'
  );
  const [yearsOfOpioidUse, setYearsOfOpioidUse] = useState('3');
  const [priorTreatmentHistory, setPriorTreatmentHistory] = useState('Tiada');
  const [allergies, setAllergies] = useState('Tiada');
  const [comorbidities, setComorbidities] = useState('');
  const [bp, setBp] = useState('120/80');
  const [pulse, setPulse] = useState('76');
  const [weightKg, setWeightKg] = useState('64');
  const [physicalExamDone, setPhysicalExamDone] = useState(true);

  // 4. Senarai Semak Saringan Asas
  const [checklist, setChecklist] = useState({
    preInductionUrine: true,
    hivRtk: true,
    hepBC: true,
    lft: false,
    cxrTb: false,
    otiWhoqol: true,
    idCardIssued: true,
  });

  // 5. Preskripsi Induksi & Kontrak Persetujuan
  const [initialDoseMg, setInitialDoseMg] = useState('25');
  const [prescriptionSerial, setPrescriptionSerial] = useState(defaultRxSerial);
  const [prescriberName, setPrescriberName] = useState(defaultPrescriber);
  const [consentSigned, setConsentSigned] = useState(true);

  const [validationError, setValidationError] = useState<string | null>(null);

  const duplicateIcMatch = useMemo(() => {
    const norm = icNumber.trim().toLowerCase().replace(/[-\s]/g, '');
    if (norm.length < 6) return null;
    return (
      existingPatients.find(
        (p) => p.icNumber.toLowerCase().replace(/[-\s]/g, '') === norm
      ) ?? null
    );
  }, [icNumber, existingPatients]);

  const checklistCompletedCount = Object.values(checklist).filter(Boolean).length;
  const expiryIso = addMonthsIso(todayIso, 3);

  const handleReset = () => {
    setEnrollmentType('Baharu');
    setMethadoneId(defaultMthId);
    setPreviousFacility('');
    setCitizenship('Warganegara');
    setName('');
    setIcNumber('');
    setGender('L');
    setAge('32');
    setSpecialistUnder18Override(false);
    setPhone('');
    setAddress('');
    setNextOfKinName('');
    setNextOfKinPhone('');
    setReferralSource('Walk-In');
    setSpecialCategory('Biasa');
    setAllergies('Tiada');
    setComorbidities('');
    setInitialDoseMg('25');
    setPrescriptionSerial(defaultRxSerial);
    setValidationError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAge = Number(age);
    const parsedDose = Number(initialDoseMg);

    const err = validatePatientRegistration(
      {
        enrollmentType,
        methadoneId,
        name,
        icNumber,
        age: parsedAge,
        specialistUnder18Override,
        phone,
        address,
        nextOfKinName,
        nextOfKinPhone,
        initialDoseMg: parsedDose,
        dsm5Confirmed,
        voluntaryConfirmed,
        noSevereHepaticFailure,
        noHypersensitivity,
        noRecentMaoi,
        noUncontrolledPsychiatric,
        consentSigned,
      },
      existingPatients
    );

    if (err) {
      setValidationError(err);
      return;
    }

    setValidationError(null);
    onRegister({
      methadoneId: methadoneId.trim(),
      name: name.trim(),
      icNumber: icNumber.trim(),
      gender,
      age: parsedAge,
      phone: phone.trim(),
      address: address.trim(),
      nextOfKinName: `${nextOfKinName.trim()}${nextOfKinRelation ? ` (${nextOfKinRelation})` : ''}`,
      nextOfKinRelation,
      nextOfKinPhone: nextOfKinPhone.trim(),
      registrationDate: todayIso,
      referralSource,
      status: 'Aktif',
      phase: enrollmentType === 'Pindah Masuk' ? 'Pengekalan' : 'Induksi',
      specialCategory,
      currentDoseMg: parsedDose,
      prescriptionSerial: prescriptionSerial.trim() || defaultRxSerial,
      prescriptionStartDate: todayIso,
      prescriptionExpiryDate: expiryIso,
      prescriberName: prescriberName.trim() || defaultPrescriber,
      dbbAllowed: false,
      dbbMaxDays: 0,
      supervisionTier: 'Tinggi',
      dbbContractSigned: false,
      consentSigned: true,
      isTransferIn: enrollmentType === 'Pindah Masuk',
      isReRegistered: enrollmentType === 'Daftar Semula',
      lastDispensedDate: todayIso,
      allergies: allergies.trim() || 'Tiada',
      comorbidities: comorbidities.trim() || 'Tiada',
      citizenship,
      employmentStatus,
      housingStatus,
      previousFacility: previousFacility.trim() || undefined,
      primaryDrug,
      routeOfUse,
      yearsOfOpioidUse: Number(yearsOfOpioidUse) || 1,
      priorTreatmentHistory,
      baselineVitals: {
        bp: bp.trim() || undefined,
        pulse: pulse.trim() || undefined,
        weightKg: weightKg.trim() || undefined,
        physicalExamDone,
      },
      baselineChecklist: checklist,
    });
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-5">
        {validationError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-red-700 mt-0.5" aria-hidden="true" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Section 1: Jenis Pendaftaran & Identiti */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">
              1. Jenis Pendaftaran &amp; Maklumat Peribadi
            </h2>

            <div className="inline-flex gap-1 p-1 bg-slate-100 rounded-lg self-start">
              {(['Baharu', 'Pindah Masuk', 'Daftar Semula'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    setEnrollmentType(type);
                    if (type === 'Baharu' && !methadoneId) setMethadoneId(defaultMthId);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    enrollmentType === type
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="reg-mth-id" className="block text-xs font-medium text-slate-700 mb-1">
                {enrollmentType === 'Pindah Masuk'
                  ? 'No. Daftar Asal (Wajib Kekal)'
                  : 'No. Daftar Methadone'}{' '}
                <span className="text-red-700">*</span>
              </label>
              <input
                id="reg-mth-id"
                type="text"
                value={methadoneId}
                onChange={(e) => setMethadoneId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label
                htmlFor="reg-citizenship"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Kewarganegaraan
              </label>
              <select
                id="reg-citizenship"
                value={citizenship}
                onChange={(e) =>
                  setCitizenship(e.target.value as 'Warganegara' | 'Bukan Warganegara')
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="Warganegara">Warganegara (Percuma)</option>
                <option value="Bukan Warganegara">Bukan Warganegara</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="reg-referral"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Sumber Rujukan
              </label>
              <select
                id="reg-referral"
                value={referralSource}
                onChange={(e) => setReferralSource(e.target.value as ReferralSource)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="Walk-In">Walk-In</option>
                <option value="AADK">AADK</option>
                <option value="NGO">NGO</option>
                <option value="NSEP">NSEP</option>
                <option value="Lain-Lain">Lain-Lain</option>
              </select>
            </div>

            {enrollmentType === 'Pindah Masuk' && (
              <div className="sm:col-span-2 lg:col-span-3">
                <label
                  htmlFor="reg-prev-facility"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Fasiliti Asal (Nota Rujukan CP4 / Surat Pindah)
                </label>
                <input
                  id="reg-prev-facility"
                  type="text"
                  value={previousFacility}
                  onChange={(e) => setPreviousFacility(e.target.value)}
                  placeholder="Cth: Klinik Kesihatan Alor Gajah, Melaka"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <label htmlFor="reg-name" className="block text-xs font-medium text-slate-700 mb-1">
                Nama Penuh (seperti KP) <span className="text-red-700">*</span>
              </label>
              <input
                id="reg-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Cth: Mohamad Amirul bin Roslan"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label htmlFor="reg-ic" className="block text-xs font-medium text-slate-700 mb-1">
                No. Kad Pengenalan / Pasport <span className="text-red-700">*</span>
              </label>
              <input
                id="reg-ic"
                type="text"
                value={icNumber}
                onChange={(e) => setIcNumber(e.target.value)}
                placeholder="Cth: 910415-04-5119"
                className={`w-full rounded-lg border px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 ${
                  duplicateIcMatch
                    ? 'border-red-400 bg-red-50/40 focus:ring-red-500/20'
                    : 'border-slate-300 focus:border-teal-700 focus:ring-teal-700/20'
                }`}
              />
              {duplicateIcMatch && (
                <p className="mt-1 text-xs text-red-700 font-medium">
                  No. KP sudah berdaftar: {duplicateIcMatch.name} ({duplicateIcMatch.methadoneId}).{' '}
                  <button
                    type="button"
                    onClick={() => onSelectExistingPatient(duplicateIcMatch.id)}
                    className="underline font-semibold"
                  >
                    Buka profil
                  </button>
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-gender" className="block text-xs font-medium text-slate-700 mb-1">
                  Jantina
                </label>
                <select
                  id="reg-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'L' | 'P')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="L">Lelaki</option>
                  <option value="P">Perempuan</option>
                </select>
              </div>
              <div>
                <label htmlFor="reg-age" className="block text-xs font-medium text-slate-700 mb-1">
                  Umur <span className="text-red-700">*</span>
                </label>
                <input
                  id="reg-age"
                  type="number"
                  min={12}
                  max={95}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-xs font-medium text-slate-700 mb-1">
                No. Telefon <span className="text-red-700">*</span>
              </label>
              <input
                id="reg-phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Cth: 019-412 8820"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="reg-category" className="block text-xs font-medium text-slate-700 mb-1">
                Kategori Pesakit
              </label>
              <select
                id="reg-category"
                value={specialCategory}
                onChange={(e) => setSpecialCategory(e.target.value as SpecialCategory)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="Biasa">Biasa</option>
                <option value="Nelayan Laut Dalam">Nelayan Laut Dalam</option>
                <option value="Tahanan Lokap (OKT)">Tahanan Lokap (OKT)</option>
                <option value="Split-Dose">Split-Dose</option>
                <option value="Perjalanan Luar Negara / Haji">Perjalanan / Haji</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="reg-address" className="block text-xs font-medium text-slate-700 mb-1">
                Alamat Tempat Tinggal <span className="text-red-700">*</span>
              </label>
              <input
                id="reg-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="No. rumah, jalan, poskod, bandar"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-work" className="block text-xs font-medium text-slate-700 mb-1">
                  Pekerjaan
                </label>
                <select
                  id="reg-work"
                  value={employmentStatus}
                  onChange={(e) =>
                    setEmploymentStatus(
                      e.target.value as 'Bekerja' | 'Bekerja Sendiri' | 'Tidak Bekerja'
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                >
                  <option value="Bekerja">Bekerja</option>
                  <option value="Bekerja Sendiri">Sendiri</option>
                  <option value="Tidak Bekerja">Tiada</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="reg-housing"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Kediaman
                </label>
                <select
                  id="reg-housing"
                  value={housingStatus}
                  onChange={(e) => setHousingStatus(e.target.value as 'Tetap' | 'Tidak Tetap')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                >
                  <option value="Tetap">Tetap</option>
                  <option value="Tidak Tetap">Tidak Tetap</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="reg-nok-name" className="block text-xs font-medium text-slate-700 mb-1">
                Nama Waris Terdekat <span className="text-red-700">*</span>
              </label>
              <input
                id="reg-nok-name"
                type="text"
                value={nextOfKinName}
                onChange={(e) => setNextOfKinName(e.target.value)}
                placeholder="Nama waris"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="reg-nok-relation"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Hubungan Waris
              </label>
              <input
                id="reg-nok-relation"
                type="text"
                value={nextOfKinRelation}
                onChange={(e) => setNextOfKinRelation(e.target.value)}
                placeholder="Cth: Ibu / Isteri / Abang"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="reg-nok-phone"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                No. Telefon Waris <span className="text-red-700">*</span>
              </label>
              <input
                id="reg-nok-phone"
                type="text"
                value={nextOfKinPhone}
                onChange={(e) => setNextOfKinPhone(e.target.value)}
                placeholder="Cth: 012-345 6789"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900"
              />
            </div>
          </div>

          {Number(age) > 0 && Number(age) < 18 && (
            <label className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 cursor-pointer">
              <input
                type="checkbox"
                checked={specialistUnder18Override}
                onChange={(e) => setSpecialistUnder18Override(e.target.checked)}
                className="h-4 w-4 rounded border-amber-400 text-teal-700"
              />
              <span>Disahkan menerima kelulusan bertulis Pakar bagi pesakit di bawah 18 tahun.</span>
            </label>
          )}
        </section>

        {/* Section 2 & 3 side-by-side on desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Section 2: Kriteria Kelayakan */}
          <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-3.5">
            <h2 className="text-sm font-semibold text-slate-900 pb-2.5 border-b border-slate-100">
              2. Kriteria Kelayakan (Inklusi &amp; Eksklusi)
            </h2>

            <div className="space-y-2 text-xs text-slate-700">
              <p className="font-semibold text-slate-500">Inklusi Wajib</p>
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dsm5Confirmed}
                  onChange={(e) => setDsm5Confirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                <span>Memenuhi kriteria DSM-5 kebergantungan opiat utama</span>
              </label>
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={voluntaryConfirmed}
                  onChange={(e) => setVoluntaryConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                <span>Hadir secara sukarela &amp; bersetuju mematuhi jadual rawatan</span>
              </label>
            </div>

            <div className="space-y-2 pt-2.5 border-t border-slate-100 text-xs text-slate-700">
              <p className="font-semibold text-slate-500">Tiada Kriteria Eksklusi</p>
              {[
                {
                  checked: noSevereHepaticFailure,
                  setter: setNoSevereHepaticFailure,
                  label: 'Tiada kegagalan hepatik teruk',
                },
                {
                  checked: noHypersensitivity,
                  setter: setNoHypersensitivity,
                  label: 'Tiada hipersensitiviti terhadap Methadone',
                },
                {
                  checked: noRecentMaoi,
                  setter: setNoRecentMaoi,
                  label: 'Tiada pengambilan MAOI dalam 14 hari lepas',
                },
                {
                  checked: noUncontrolledPsychiatric,
                  setter: setNoUncontrolledPsychiatric,
                  label: 'Tiada penyakit psikiatri akut tidak terkawal',
                },
              ].map((item) => (
                <label key={item.label} className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => item.setter(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </section>

          {/* Section 3: Sejarah Dadah & Pemeriksaan Klinikal Awal */}
          <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 pb-2.5 border-b border-slate-100">
              3. Sejarah Dadah &amp; Pemeriksaan Fizikal Awal
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="reg-drug" className="block text-xs font-medium text-slate-700 mb-1">
                  Dadah Utama
                </label>
                <select
                  id="reg-drug"
                  value={primaryDrug}
                  onChange={(e) => setPrimaryDrug(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Heroin / Morfin">Heroin / Morfin</option>
                  <option value="Opiat Lain">Opiat Lain</option>
                  <option value="Polisubstan (Opiat Utama)">Polisubstan (Opiat Utama)</option>
                </select>
              </div>

              <div>
                <label htmlFor="reg-route" className="block text-xs font-medium text-slate-700 mb-1">
                  Cara Pengambilan
                </label>
                <select
                  id="reg-route"
                  value={routeOfUse}
                  onChange={(e) =>
                    setRouteOfUse(
                      e.target.value as 'Suntikan (PWID)' | 'Hidu / Chasing' | 'Oral / Lain'
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Hidu / Chasing">Hidu / Chasing</option>
                  <option value="Suntikan (PWID)">Suntikan (PWID)</option>
                  <option value="Oral / Lain">Oral / Lain</option>
                </select>
              </div>

              <div>
                <label htmlFor="reg-years" className="block text-xs font-medium text-slate-700 mb-1">
                  Tempoh Ketagihan (Tahun)
                </label>
                <input
                  id="reg-years"
                  type="number"
                  min={1}
                  max={50}
                  value={yearsOfOpioidUse}
                  onChange={(e) => setYearsOfOpioidUse(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="reg-prior" className="block text-xs font-medium text-slate-700 mb-1">
                  Sejarah Rawatan Lalu
                </label>
                <select
                  id="reg-prior"
                  value={priorTreatmentHistory}
                  onChange={(e) => setPriorTreatmentHistory(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Tiada">Tiada</option>
                  <option value="CCRC / Puspen">CCRC / Puspen</option>
                  <option value="Penjara">Penjara</option>
                  <option value="Methadone KKM / Swasta">Methadone KKM / Swasta</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="reg-allergies"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Alahan Ubat
                </label>
                <input
                  id="reg-allergies"
                  type="text"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="reg-comorb" className="block text-xs font-medium text-slate-700 mb-1">
                  Komorbiditi / Ubat Serentak
                </label>
                <input
                  id="reg-comorb"
                  type="text"
                  value={comorbidities}
                  onChange={(e) => setComorbidities(e.target.value)}
                  placeholder="Cth: ARV, Anti-TB, Psikotropik"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label htmlFor="reg-bp" className="block text-xs font-medium text-slate-700 mb-1">
                  BP (mmHg)
                </label>
                <input
                  id="reg-bp"
                  type="text"
                  value={bp}
                  onChange={(e) => setBp(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="reg-pulse" className="block text-xs font-medium text-slate-700 mb-1">
                  Nadi (/min)
                </label>
                <input
                  id="reg-pulse"
                  type="text"
                  value={pulse}
                  onChange={(e) => setPulse(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                />
              </div>
              <div>
                <label
                  htmlFor="reg-weight"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Berat (kg)
                </label>
                <input
                  id="reg-weight"
                  type="text"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={physicalExamDone}
                onChange={(e) => setPhysicalExamDone(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-700"
              />
              <span>Pemeriksaan fizikal awal oleh Pengamal Perubatan selesai dijalankan</span>
            </label>
          </section>
        </div>

        {/* Section 4 & 5: Saringan Asas + Preskripsi Induksi & Kontrak */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Section 4: Senarai Semak Saringan Asas */}
          <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-900">4. Saringan Asas Kemasukan</h2>
              <span className="font-mono tabular-nums text-xs font-semibold text-teal-800">
                {checklistCompletedCount} / 7
              </span>
            </div>

            <div className="space-y-2 text-xs text-slate-700">
              {(
                [
                  {key: 'preInductionUrine', label: 'Ujian Urin Pra-Induksi (4-Panel)'},
                  {key: 'hivRtk', label: 'Saringan HIV RTK & Pra-Kaunseling'},
                  {key: 'hepBC', label: 'Saringan Darah Hepatitis B & C'},
                  {key: 'lft', label: 'Ujian Fungsi Hati (LFT awal)'},
                  {key: 'cxrTb', label: 'X-Ray Dada (Saringan TB awal)'},
                  {key: 'otiWhoqol', label: 'Penilaian OTI & WHOQOL-BRIEF'},
                  {key: 'idCardIssued', label: 'Kad ID Pesakit Methadone dikeluarkan'},
                ] as const
              ).map((item) => (
                <label key={item.key} className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checklist[item.key]}
                    onChange={(e) =>
                      setChecklist((prev) => ({...prev, [item.key]: e.target.checked}))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-teal-700"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
            <p className="text-[11px] text-slate-500 pt-1">
              Induksi boleh dimulakan tanpa perlu menunggu keputusan makmal darah selesai.
            </p>
          </section>

          {/* Section 5: Preskripsi Induksi & Kontrak Persetujuan */}
          <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 pb-2.5 border-b border-slate-100">
                5. Preskripsi Induksi &amp; Kontrak Persetujuan
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="reg-dose" className="block text-xs font-medium text-slate-700 mb-1">
                    {enrollmentType === 'Pindah Masuk'
                      ? 'Dos Semasa (mg)'
                      : 'Dos Induksi (20–30, maks 40)'}
                  </label>
                  <input
                    id="reg-dose"
                    type="number"
                    min={10}
                    max={enrollmentType === 'Pindah Masuk' ? 160 : 40}
                    step={5}
                    value={initialDoseMg}
                    onChange={(e) => setInitialDoseMg(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                  />
                </div>

                <div>
                  <label htmlFor="reg-rx" className="block text-xs font-medium text-slate-700 mb-1">
                    No. Siri Preskripsi
                  </label>
                  <input
                    id="reg-rx"
                    type="text"
                    value={prescriptionSerial}
                    onChange={(e) => setPrescriptionSerial(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-700 mb-1">
                    Sah Hingga (3 Bln)
                  </span>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono tabular-nums text-slate-700">
                    {expiryIso}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="reg-prescriber"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Pengamal Perubatan Terlatih
                  </label>
                  <input
                    id="reg-prescriber"
                    type="text"
                    value={prescriberName}
                    onChange={(e) => setPrescriberName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <span className="block text-xs font-medium text-slate-700 mb-1">
                    Pegawai Pendaftar
                  </span>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 truncate">
                    {activeOfficer}
                  </div>
                </div>
              </div>

              <label className="flex items-start gap-2.5 rounded-lg border border-teal-200 bg-teal-50/50 p-3.5 text-xs text-teal-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentSigned}
                  onChange={(e) => setConsentSigned(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-teal-400 text-teal-700"
                />
                <span>
                  Borang Kontrak Persetujuan Rawatan telah diterangkan dan ditandatangani oleh
                  pesakit.
                </span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Set Semula
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Daftar Pesakit
              </button>
            </div>
          </section>
        </div>
      </form>

      {/* Registered Patients Directory (Click row to open in Hub) */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Senarai Pesakit Berdaftar ({existingPatients.length})
          </h2>
          <span className="text-xs text-slate-500">Klik baris untuk buka profil</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500">
                <th className="py-2.5 px-4 font-medium">No. Daftar</th>
                <th className="py-2.5 px-4 font-medium">Nama &amp; No. KP</th>
                <th className="py-2.5 px-4 font-medium">Tarikh Daftar</th>
                <th className="py-2.5 px-4 font-medium">Rujukan</th>
                <th className="py-2.5 px-4 font-medium text-right">Dos</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {existingPatients.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => onSelectExistingPatient(p.id)}
                  className="hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <td className="py-2.5 px-4 font-mono font-semibold text-teal-800 whitespace-nowrap">
                    {p.methadoneId}
                  </td>
                  <td className="py-2.5 px-4">
                    <p className="font-semibold text-slate-900">{p.name}</p>
                    <p className="font-mono text-slate-500">{p.icNumber}</p>
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600">
                    {p.registrationDate}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">{p.referralSource}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {p.currentDoseMg} mg
                  </td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        p.status === 'Aktif' ? 'text-emerald-700' : 'text-amber-800'
                      }`}
                    >
                      {p.status === 'Aktif' && (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
