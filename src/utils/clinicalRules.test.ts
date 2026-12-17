import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDilutionVolume,
  calculateMissedDoseProtocol,
  calculateRetentionRate,
  evaluateDbbStability,
  evaluateQTCInterval,
  getRecommendedFollowUpCadence,
  getRecommendedUrinePhase,
} from './clinicalRules';

test('CPG Jadual 9.7.1: missed dose protocol across 0 to 6 days', () => {
  // 1 day -> unchanged
  const d1 = calculateMissedDoseProtocol(70, 1);
  assert.equal(d1.recommendedDoseMg, 70);
  assert.equal(d1.requiresDoctorReview, false);

  // 2 days -> unchanged if no intoxication
  const d2 = calculateMissedDoseProtocol(70, 2);
  assert.equal(d2.recommendedDoseMg, 70);
  assert.equal(d2.severity, 'warning');

  // 3 days -> >60mg => half dose; 30-60mg => 30mg; <30mg => original
  const d3High = calculateMissedDoseProtocol(70, 3);
  assert.equal(d3High.recommendedDoseMg, 35);
  assert.equal(d3High.requiresDoctorReview, true);

  const d3Mid = calculateMissedDoseProtocol(45, 3);
  assert.equal(d3Mid.recommendedDoseMg, 30);

  const d3Low = calculateMissedDoseProtocol(25, 3);
  assert.equal(d3Low.recommendedDoseMg, 25);

  // 4 days -> min(40, half dose)
  const d4High = calculateMissedDoseProtocol(100, 4);
  assert.equal(d4High.recommendedDoseMg, 40);

  const d4Low = calculateMissedDoseProtocol(50, 4);
  assert.equal(d4Low.recommendedDoseMg, 25);

  // >= 5 days -> re-induction required
  const d5 = calculateMissedDoseProtocol(80, 5);
  assert.equal(d5.recommendedDoseMg, null);
  assert.equal(d5.requiresReInduction, true);
});

test('CPG Seksyen 11.4 & 9.6.5: dilution calculations for DOT, DBB, and >6 days exception', () => {
  const dot = calculateDilutionVolume(60, 'DOT', 0);
  assert.equal(dot.syrupVolumeMl, 12);
  assert.equal(dot.dilutedToMl, 30);
  assert.equal(dot.isUndilutedException, false);

  const dbbLow = calculateDilutionVolume(25, 'DBB', 3);
  assert.equal(dbbLow.dilutedToMl, 30);

  const dbbHigh = calculateDilutionVolume(60, 'DBB', 3);
  assert.equal(dbbHigh.dilutedToMl, 50);

  const dbbFisherman = calculateDilutionVolume(70, 'DBB', 10);
  assert.equal(dbbFisherman.isUndilutedException, true);
  assert.equal(dbbFisherman.dilutedToMl, null);
  assert.equal(dbbFisherman.syrupVolumeMl, 14);
});

test('CPG Seksyen 8.3.5: EKG QTc safety thresholds for doses >100mg', () => {
  const missingEkg = evaluateQTCInterval(110, null);
  assert.equal(missingEkg.ekgRequired, true);
  assert.equal(missingEkg.status, 'perlu_ekg');

  const borderline = evaluateQTCInterval(110, 475);
  assert.equal(borderline.status, 'amaran');

  const prolonged = evaluateQTCInterval(120, 515);
  assert.equal(prolonged.status, 'kritikal');

  const normal = evaluateQTCInterval(80, 420);
  assert.equal(normal.status, 'normal');
});

test('CPG Lampiran 12: DBB stability tiers compute accurately', () => {
  const baseStable = {
    attendanceRisk: 'LOW' as const,
    opioidUseRisk: 'LOW' as const,
    benzoUseRisk: 'LOW' as const,
    alcoholUseRisk: 'LOW' as const,
    stimulantUseRisk: 'LOW' as const,
    mentalStateRisk: 'LOW' as const,
    comorbidityRisk: 'LOW' as const,
    recentInjectionRisk: 'LOW' as const,
    missedDosesRisk: 'LOW' as const,
    intoxicationRisk: 'LOW' as const,
    behaviourRisk: 'LOW' as const,
    diversionRisk: 'LOW' as const,
    udsProvided: true,
    stableAccommodation: true,
    stableOccupation: true,
    monthsStable: 4,
    remoteOrSeaWorkWithDoc: false,
  };

  assert.equal(evaluateDbbStability(baseStable).tier, 'Rendah');
  assert.equal(evaluateDbbStability(baseStable).maxTakeAwayDaysPerWeek, 3);

  const highRisk = evaluateDbbStability({...baseStable, diversionRisk: 'HIGH'});
  assert.equal(highRisk.tier, 'Tinggi');
  assert.equal(highRisk.maxTakeAwayDaysPerWeek, 0);

  const veryLow = evaluateDbbStability({
    ...baseStable,
    monthsStable: 8,
    remoteOrSeaWorkWithDoc: true,
  });
  assert.equal(veryLow.tier, 'Sangat Rendah');
  assert.equal(veryLow.maxTakeAwayDaysPerWeek, 6);
});

test('CPG Lampiran 24A: Kadar Retensi & Follow-Up/Urine schedules', () => {
  const reten = calculateRetentionRate({
    aktif: 8,
    totalCumulative: 12,
    berhenti: 1,
    diberhentikan: 1,
    mati: 0,
    transferOut: 1,
    transferIn: 1,
    semula: 0,
  });
  // Denominator = 12 - 1 - 1 - 0 - 1 + 1 + 0 = 10 -> 80%
  assert.equal(reten.denominator, 10);
  assert.equal(reten.retentionRatePercent, 80);

  assert.equal(getRecommendedFollowUpCadence(10).nextIntervalDays, 3);
  assert.equal(getRecommendedFollowUpCadence(20).nextIntervalDays, 7);
  assert.equal(getRecommendedFollowUpCadence(45).nextIntervalDays, 14);
  assert.equal(getRecommendedFollowUpCadence(120).nextIntervalDays, 90);

  assert.equal(getRecommendedUrinePhase(0), 'Pra-Induksi');
  assert.equal(getRecommendedUrinePhase(18), 'M3 (Mingguan)');
  assert.equal(getRecommendedUrinePhase(40), 'M6 (2-Mingguan)');
});

test('BPF PR4 Langkah 7: vomited dose protocol (<15m, 15-30m, >30m) & Hub IC/ID matching', async () => {
  const {evaluateVomitedDoseProtocol, matchPatientByHubQuery} = await import('./clinicalRules');

  const v10 = evaluateVomitedDoseProtocol(60, 10);
  assert.equal(v10.replacementDoseMg, 60);
  assert.equal(v10.replacementPercent, 100);
  assert.equal(v10.requiresNewPrescription, true);

  const v20 = evaluateVomitedDoseProtocol(70, 20);
  assert.equal(v20.replacementDoseMg, 35);
  assert.equal(v20.replacementPercent, 50);

  const v40 = evaluateVomitedDoseProtocol(70, 40);
  assert.equal(v40.replacementDoseMg, 0);
  assert.equal(v40.replacementPercent, 0);
  assert.equal(v40.requiresNewPrescription, false);

  const mockPatient = {
    id: 'p1',
    methadoneId: 'MTH-2025-089',
    name: 'Rizal bin Kamaruddin',
    icNumber: '871103-01-5871',
  } as Parameters<typeof matchPatientByHubQuery>[0];

  assert.equal(matchPatientByHubQuery(mockPatient, '871103015871'), true);
  assert.equal(matchPatientByHubQuery(mockPatient, 'MTH-2025-089'), true);
  assert.equal(matchPatientByHubQuery(mockPatient, 'mth2025089'), true);
  assert.equal(matchPatientByHubQuery(mockPatient, 'rizal'), true);
  assert.equal(matchPatientByHubQuery(mockPatient, '999999'), false);
});

test('KKM Registration Validation: duplicate IC/ID, age, induction dose cap, and transfer-in', async () => {
  const {validatePatientRegistration} = await import('./clinicalRules');

  const existing = [
    {id: 'pt-01', methadoneId: 'MTH-2025-014', icNumber: '840512-04-5123', name: 'Ahmad Firdaus'},
  ];

  const validBase = {
    enrollmentType: 'Baharu' as const,
    methadoneId: 'MTH-2026-009',
    name: 'Mohamad Amirul bin Roslan',
    icNumber: '910415-04-5119',
    age: 35,
    phone: '019-412 8820',
    address: 'No. 14, Taman Seri, Masjid Tanah',
    nextOfKinName: 'Roslan bin Bakar',
    nextOfKinPhone: '012-345 6789',
    initialDoseMg: 25,
    dsm5Confirmed: true,
    voluntaryConfirmed: true,
    noSevereHepaticFailure: true,
    noHypersensitivity: true,
    noRecentMaoi: true,
    noUncontrolledPsychiatric: true,
    consentSigned: true,
  };

  assert.equal(validatePatientRegistration(validBase, existing), null);

  // Duplicate normalized IC (without hyphens) must fail
  assert.ok(
    validatePatientRegistration({...validBase, icNumber: '840512045123'}, existing)?.includes('telah berdaftar')
  );

  // New patient induction dose > 40mg must fail, but Transfer-In 80mg must pass
  assert.ok(
    validatePatientRegistration({...validBase, initialDoseMg: 60}, existing)?.includes('40 mg')
  );
  assert.equal(
    validatePatientRegistration(
      {...validBase, enrollmentType: 'Pindah Masuk', initialDoseMg: 80},
      existing
    ),
    null
  );

  // Age < 18 without specialist override fails, with override passes
  assert.ok(validatePatientRegistration({...validBase, age: 17}, existing)?.includes('18 tahun'));
  assert.equal(
    validatePatientRegistration({...validBase, age: 17, specialistUnder18Override: true}, existing),
    null
  );

  // Missing consent fails
  assert.ok(
    validatePatientRegistration({...validBase, consentSigned: false}, existing)?.includes('Kontrak')
  );
});


