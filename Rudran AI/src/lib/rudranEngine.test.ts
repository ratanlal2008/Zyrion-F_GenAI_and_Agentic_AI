import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addWaterUsed,
  applyTestReading,
  buildHistoryCsv,
  calculateReductionPercent,
  createDefaultState,
  createFreshDemoState,
  createSampleUnit,
  createServiceRequest,
  evaluateMayastra,
  evaluateVritra,
  replaceCartridge,
  sortUnitsByUrgency,
  tickDemoUnit,
  toggleServiceRequestStatus,
  validateTestInput,
} from './rudranEngine';

const REF_DATE = '2026-12-16';

test('Vritra returns SAFE and OPEN valve for healthy readings', () => {
  const unit = createSampleUnit('u1', 'Home', REF_DATE, {
    litresUsedL: 300,
    inlet: 2.5,
    outlet: 0.5,
    lastTestDate: '2026-12-14',
  });
  const res = evaluateVritra(unit, REF_DATE);
  assert.equal(res.status, 'SAFE');
  assert.equal(res.valveState, 'OPEN');
  assert.equal(res.remainingLitres, 700);
  assert.equal(res.reductionPercent, 80);
});

test('Vritra returns STOP for all 5 STOP rules', () => {
  const highOutlet = createSampleUnit('u1', 'U1', REF_DATE, { outlet: 1.05 });
  assert.equal(evaluateVritra(highOutlet, REF_DATE).status, 'STOP');
  assert.equal(evaluateVritra(highOutlet, REF_DATE).valveState, 'CLOSED');

  const emptyCap = createSampleUnit('u2', 'U2', REF_DATE, { litresUsedL: 1000 });
  assert.equal(evaluateVritra(emptyCap, REF_DATE).status, 'STOP');

  const noTest = createSampleUnit('u3', 'U3', REF_DATE, {
    inlet: null,
    outlet: null,
    lastTestDate: null,
  });
  assert.equal(evaluateVritra(noTest, REF_DATE).status, 'STOP');

  const oldTest = createSampleUnit('u4', 'U4', REF_DATE, {
    lastTestDate: '2026-12-05',
  });
  assert.equal(evaluateVritra(oldTest, REF_DATE).status, 'STOP');

  const replaced = replaceCartridge(createSampleUnit('u5', 'U5', REF_DATE), REF_DATE);
  assert.equal(evaluateVritra(replaced, REF_DATE).status, 'STOP');
  assert.equal(replaced.litresUsedL, 0);
  assert.equal(replaced.valveState, 'CLOSED');
});

test('Vritra returns WARNING and keeps valve OPEN for WARNING rules', () => {
  const warnOutlet = createSampleUnit('u1', 'U1', REF_DATE, { outlet: 0.9 });
  assert.equal(evaluateVritra(warnOutlet, REF_DATE).status, 'WARNING');
  assert.equal(evaluateVritra(warnOutlet, REF_DATE).valveState, 'OPEN');

  const lowCap = createSampleUnit('u2', 'U2', REF_DATE, { litresUsedL: 850 });
  assert.equal(evaluateVritra(lowCap, REF_DATE).status, 'WARNING');
  assert.equal(evaluateVritra(lowCap, REF_DATE).valveState, 'OPEN');

  const agingTest = createSampleUnit('u3', 'U3', REF_DATE, {
    lastTestDate: '2026-12-08',
  });
  assert.equal(evaluateVritra(agingTest, REF_DATE).status, 'WARNING');
  assert.equal(evaluateVritra(agingTest, REF_DATE).valveState, 'OPEN');
});

test('Mayastra self-correcting capacity estimate applies once per test after 100 L used', () => {
  const lowUsed = createSampleUnit('u1', 'U1', REF_DATE, { litresUsedL: 80 });
  const afterLowTest = applyTestReading(lowUsed, 2.5, 1.1, REF_DATE, REF_DATE);
  assert.equal(afterLowTest.currentCapacityL, 1000);

  const highUsed = createSampleUnit('u2', 'U2', REF_DATE, { litresUsedL: 650 });
  const afterBreakthrough = applyTestReading(highUsed, 2.5, 1.2, REF_DATE, REF_DATE);
  assert.equal(afterBreakthrough.currentCapacityL, 650);

  const earlyWarning = createSampleUnit('u3', 'U3', REF_DATE, { litresUsedL: 500 });
  const afterWarnTest = applyTestReading(
    earlyWarning,
    2.5,
    0.9,
    REF_DATE,
    REF_DATE,
    'same-key'
  );
  assert.equal(afterWarnTest.currentCapacityL, 575);

  // Applying same test key again does NOT re-adjust
  const repeatedSameKey = applyTestReading(
    { ...afterWarnTest, litresUsedL: 520 },
    2.5,
    0.9,
    REF_DATE,
    REF_DATE,
    'same-key'
  );
  assert.equal(repeatedSameKey.currentCapacityL, 575);
});

test('Demo mode simulation runs 10 L/s from 1000 L: SAFE 0.6 -> WARNING 0.9 at 500 L -> STOP 1.2 at 560 L', () => {
  const demoState = createFreshDemoState(REF_DATE);
  let unit = demoState.units[0];
  const now = new Date('2026-12-16T12:00:00Z');

  assert.equal(unit.currentCapacityL, 1000);
  assert.equal(unit.outletFluorideMgL, 0.6);
  assert.equal(evaluateVritra(unit, REF_DATE).status, 'SAFE');

  // Tick 49 times (490 L): still SAFE at 0.6 mg/L
  for (let i = 0; i < 49; i++) {
    unit = tickDemoUnit(unit, now);
  }
  assert.equal(unit.litresUsedL, 490);
  assert.equal(unit.outletFluorideMgL, 0.6);
  assert.equal(evaluateVritra(unit, REF_DATE).status, 'SAFE');

  // Tick 50th time (500 L): outlet becomes 0.9 -> WARNING & capacity becomes 575 L
  unit = tickDemoUnit(unit, now);
  assert.equal(unit.litresUsedL, 500);
  assert.equal(unit.outletFluorideMgL, 0.9);
  assert.equal(unit.currentCapacityL, 575);
  assert.equal(evaluateVritra(unit, REF_DATE).status, 'WARNING');

  // Tick 6 more times (560 L): outlet becomes 1.2 -> STOP, valve CLOSED, capacity 560 L
  for (let i = 0; i < 6; i++) {
    unit = tickDemoUnit(unit, now);
  }
  assert.equal(unit.litresUsedL, 560);
  assert.equal(unit.outletFluorideMgL, 1.2);
  assert.equal(unit.currentCapacityL, 560);
  assert.equal(evaluateVritra(unit, REF_DATE).status, 'STOP');
  assert.equal(unit.valveState, 'CLOSED');

  // Further ticks do not flow when valve is CLOSED
  const afterClosedTick = tickDemoUnit(unit, now);
  assert.equal(afterClosedTick.litresUsedL, 560);
  assert.ok(unit.alerts.length >= 3); // initial SAFE -> WARNING -> STOP
});

test('Cartridge replacement, CSV export, urgency sort, and validation work cleanly', () => {
  const base = createDefaultState(REF_DATE).units[0];
  const flowed = addWaterUsed(base, 180, { referenceDate: REF_DATE });
  assert.equal(flowed.litresUsedL, 500);
  assert.equal(flowed.litresTodayL, 180);

  const csv = buildHistoryCsv(flowed, 'SAFE');
  assert.ok(csv.startsWith('Timestamp,Unit,Type,Summary,'));
  assert.ok(csv.includes('Flow recorded +180 L'));

  const replaced = replaceCartridge(flowed, REF_DATE);
  assert.equal(replaced.litresUsedL, 0);
  assert.equal(evaluateVritra(replaced, REF_DATE).status, 'STOP');

  const safeManyDays = createSampleUnit('s1', 'Safe Many', REF_DATE, {
    litresUsedL: 100,
    outlet: 0.4,
  });
  const warnUnit = createSampleUnit('w1', 'Warn', REF_DATE, {
    litresUsedL: 500,
    outlet: 0.9,
  });
  const stopUnit = createSampleUnit('st1', 'Stop', REF_DATE, {
    litresUsedL: 200,
    outlet: 1.2,
  });
  const sorted = sortUnitsByUrgency([safeManyDays, warnUnit, stopUnit], REF_DATE);
  assert.deepEqual(
    sorted.map((item) => item.unit.id),
    ['st1', 'w1', 's1']
  );

  const srv = createServiceRequest(base, 'Check seals');
  const doneSrv = toggleServiceRequestStatus(srv, srv.serviceRequests[0].id);
  assert.equal(doneSrv.serviceRequests[0].status, 'Done');
  assert.equal(evaluateMayastra(base, REF_DATE).remainingLitres, 680);
  assert.equal(validateTestInput('2.0', '2.5', REF_DATE, REF_DATE).valid, false);
  assert.equal(calculateReductionPercent(2.0, 0.5), 75);
});
