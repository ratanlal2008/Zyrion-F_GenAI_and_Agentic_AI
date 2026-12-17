import type {
  AlertRecord,
  FilterUnit,
  FlowSample,
  HistoryEvent,
  MayastraProjection,
  RudranState,
  UnitUrgencyItem,
  VritraEvaluation,
  WaterStatus,
} from '../types/rudran';

export const DEFAULT_TESTED_CAPACITY_L = 1000;
export const DEFAULT_DAILY_USAGE_L = 20;

export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTimeLabel(now: Date = new Date()): string {
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function addDaysToIsoDate(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function daysBetweenIsoDates(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split('-').map(Number);
  const [ty, tm, td] = toIso.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.floor((toUtc - fromUtc) / 86_400_000);
}

export function createEventId(prefix = 'evt'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function calculateRemainingLitres(
  unit: Pick<FilterUnit, 'currentCapacityL' | 'litresUsedL'>
): number {
  return Math.max(
    0,
    Math.round((unit.currentCapacityL - unit.litresUsedL) * 100) / 100
  );
}

export function calculateReductionPercent(
  inlet: number | null,
  outlet: number | null
): number | null {
  if (inlet === null || outlet === null || inlet <= 0) {
    return null;
  }
  const pct = ((inlet - outlet) / inlet) * 100;
  return Math.round(pct * 10) / 10;
}

/**
 * Agent 1: Vritra (Safety Guard)
 * Fixed deterministic rules only. Never decided by AI or mute state.
 */
export function evaluateVritra(
  unit: FilterUnit,
  referenceDate: string = getTodayIsoDate()
): VritraEvaluation {
  const remainingLitres = calculateRemainingLitres(unit);
  const reductionPercent = calculateReductionPercent(
    unit.inletFluorideMgL,
    unit.outletFluorideMgL
  );
  const daysSinceTest =
    unit.lastTestDate !== null
      ? Math.max(0, daysBetweenIsoDates(unit.lastTestDate, referenceDate))
      : null;

  let status: WaterStatus = 'SAFE';
  let reason = '';

  // STOP rules
  if (unit.cartridgeReplacedPendingTest) {
    status = 'STOP';
    reason =
      'New cartridge installed without a post-replacement test (must be 1.0 mg/L or below).';
  } else if (
    unit.lastTestDate === null ||
    unit.outletFluorideMgL === null ||
    unit.inletFluorideMgL === null
  ) {
    status = 'STOP';
    reason = 'No fluoride test recorded yet.';
  } else if (unit.outletFluorideMgL > 1.0) {
    status = 'STOP';
    reason = `Outlet fluoride is ${unit.outletFluorideMgL.toFixed(2)} mg/L (above 1.0 mg/L limit).`;
  } else if (remainingLitres <= 0) {
    status = 'STOP';
    reason = 'No remaining filter capacity (0 L left).';
  } else if (daysSinceTest !== null && daysSinceTest > 10) {
    status = 'STOP';
    reason = `Last test is ${daysSinceTest} days old (over 10-day limit).`;
  }
  // WARNING rules
  else if (unit.outletFluorideMgL > 0.8 && unit.outletFluorideMgL <= 1.0) {
    status = 'WARNING';
    reason = `Outlet fluoride is ${unit.outletFluorideMgL.toFixed(2)} mg/L (above 0.8 mg/L up to 1.0 mg/L).`;
  } else if (
    unit.currentCapacityL > 0 &&
    remainingLitres < 0.2 * unit.currentCapacityL
  ) {
    status = 'WARNING';
    reason = `Remaining capacity is under 20% (${Math.round(remainingLitres)} L left).`;
  } else if (daysSinceTest !== null && daysSinceTest > 7) {
    status = 'WARNING';
    reason = `Last test is ${daysSinceTest} days old (over 7 days).`;
  }
  // SAFE
  else {
    status = 'SAFE';
    reason = `Outlet fluoride is ${unit.outletFluorideMgL.toFixed(2)} mg/L and capacity is within safe limits.`;
  }

  return {
    status,
    reason,
    valveState: status === 'STOP' ? 'CLOSED' : 'OPEN',
    remainingLitres,
    daysSinceTest,
    reductionPercent,
  };
}

/**
 * Agent 2: Mayastra (Maintenance Planner)
 */
export function evaluateMayastra(
  unit: FilterUnit,
  referenceDate: string = getTodayIsoDate()
): MayastraProjection {
  const remainingLitres = calculateRemainingLitres(unit);
  const capacity = Math.max(0, unit.currentCapacityL);
  const usedPercent =
    capacity > 0
      ? Math.min(100, Math.round((unit.litresUsedL / capacity) * 100))
      : 100;
  const remainingPercent = Math.max(0, 100 - usedPercent);
  const daysLeft =
    unit.dailyUsageL > 0
      ? Math.round((remainingLitres / unit.dailyUsageL) * 10) / 10
      : null;

  const predictedReplacementDate =
    daysLeft !== null
      ? addDaysToIsoDate(referenceDate, Math.max(0, Math.ceil(daysLeft)))
      : null;

  return {
    remainingLitres,
    usedPercent,
    remainingPercent,
    daysLeft,
    predictedReplacementDate,
  };
}

function buildPlainAlertExplanation(
  status: WaterStatus,
  reason: string
): string {
  if (status === 'STOP') {
    return `${reason} Valve closed automatically. Do not drink filtered water until resolved and retested.`;
  }
  if (status === 'WARNING') {
    return `${reason} Valve remains open. Plan cartridge service and retest soon.`;
  }
  return `${reason} Valve open and safe for use.`;
}

export function withStatusTransitionAlert(
  prevUnit: FilterUnit,
  nextUnit: FilterUnit,
  referenceDate: string = getTodayIsoDate()
): FilterUnit {
  const prevEval = evaluateVritra(prevUnit, referenceDate);
  const nextEval = evaluateVritra(nextUnit, referenceDate);
  const syncedUnit: FilterUnit = {
    ...nextUnit,
    valveState: nextEval.valveState,
  };

  if (prevEval.status === nextEval.status) {
    return syncedUnit;
  }

  const alert: AlertRecord = {
    id: createEventId('alt'),
    timestamp: new Date().toISOString(),
    fromStatus: prevEval.status,
    toStatus: nextEval.status,
    reason: nextEval.reason,
    explanation: buildPlainAlertExplanation(nextEval.status, nextEval.reason),
  };

  return {
    ...syncedUnit,
    alerts: [alert, ...syncedUnit.alerts].slice(0, 100),
  };
}

export interface TestValidationResult {
  valid: boolean;
  error?: string;
  inlet?: number;
  outlet?: number;
  date?: string;
}

export function validateTestInput(
  inletRaw: string,
  outletRaw: string,
  dateRaw: string,
  referenceDate: string = getTodayIsoDate()
): TestValidationResult {
  if (!inletRaw.trim() || !outletRaw.trim() || !dateRaw.trim()) {
    return {
      valid: false,
      error: 'Enter inlet fluoride, outlet fluoride, and test date.',
    };
  }
  const inlet = Number(inletRaw);
  const outlet = Number(outletRaw);
  if (!Number.isFinite(inlet) || inlet <= 0 || inlet > 30) {
    return {
      valid: false,
      error: 'Inlet fluoride must be greater than 0 and up to 30 mg/L.',
    };
  }
  if (!Number.isFinite(outlet) || outlet < 0 || outlet > 30) {
    return {
      valid: false,
      error: 'Outlet fluoride must be between 0 and 30 mg/L.',
    };
  }
  if (outlet > inlet) {
    return {
      valid: false,
      error: 'Outlet fluoride cannot exceed inlet fluoride.',
    };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateRaw)) {
    return { valid: false, error: 'Enter a valid test date (YYYY-MM-DD).' };
  }
  if (daysBetweenIsoDates(dateRaw, referenceDate) < 0) {
    return { valid: false, error: 'Test date cannot be in the future.' };
  }
  return { valid: true, inlet, outlet, date: dateRaw };
}

export function applyTestReading(
  unit: FilterUnit,
  inlet: number,
  outlet: number,
  date: string,
  referenceDate: string = getTodayIsoDate(),
  testKey?: string
): FilterUnit {
  const effectiveTestKey =
    testKey ??
    `${date}:${inlet.toFixed(2)}:${outlet.toFixed(2)}:${Math.round(unit.litresUsedL)}`;

  let nextCapacity = unit.currentCapacityL;
  let adjustmentNote = '';
  let nextAdjustedKey = unit.lastCapacityAdjustedTestKey;

  // After 100 L used, apply once per test:
  if (
    unit.litresUsedL >= 100 &&
    unit.lastCapacityAdjustedTestKey !== effectiveTestKey
  ) {
    if (outlet > 1.0) {
      nextCapacity = Math.round(unit.litresUsedL);
      nextAdjustedKey = effectiveTestKey;
      adjustmentNote = ` Capacity recalibrated to ${nextCapacity} L (outlet > 1.0 mg/L).`;
    } else if (outlet > 0.8 && unit.litresUsedL < 0.8 * unit.currentCapacityL) {
      nextCapacity = Math.round(unit.litresUsedL * 1.15);
      nextAdjustedKey = effectiveTestKey;
      adjustmentNote = ` Capacity estimate updated to ${nextCapacity} L (used × 1.15).`;
    }
  }

  const nextPendingFlag =
    unit.cartridgeReplacedPendingTest && outlet > 1.0 ? true : false;

  const event: HistoryEvent = {
    id: createEventId('test'),
    timestamp: new Date().toISOString(),
    type: 'test',
    summary: `Fluoride test (${date}): inlet ${inlet.toFixed(2)} mg/L, outlet ${outlet.toFixed(2)} mg/L.${adjustmentNote}`,
    inletMgL: inlet,
    outletMgL: outlet,
    litresTotal: unit.litresUsedL,
  };

  const draft: FilterUnit = {
    ...unit,
    currentCapacityL: nextCapacity,
    inletFluorideMgL: inlet,
    outletFluorideMgL: outlet,
    lastTestDate: date,
    lastCapacityAdjustedTestKey: nextAdjustedKey,
    cartridgeReplacedPendingTest: nextPendingFlag,
    isExampleData: false,
    history: [event, ...unit.history].slice(0, 200),
  };

  return withStatusTransitionAlert(unit, draft, referenceDate);
}

export function addWaterUsed(
  unit: FilterUnit,
  litresDelta: number,
  options?: {
    referenceDate?: string;
    flowRateLpm?: number;
    now?: Date;
    logHistory?: boolean;
  }
): FilterUnit {
  if (!Number.isFinite(litresDelta) || litresDelta <= 0) {
    return unit;
  }
  const now = options?.now ?? new Date();
  const referenceDate = options?.referenceDate ?? getTodayIsoDate(now);
  const roundedDelta = Math.round(litresDelta * 100) / 100;
  const nextUsed = Math.round((unit.litresUsedL + roundedDelta) * 100) / 100;
  const isSameDay = unit.litresTodayDate === referenceDate;
  const nextToday =
    Math.round(((isSameDay ? unit.litresTodayL : 0) + roundedDelta) * 100) / 100;
  const flowRateLpm =
    options?.flowRateLpm ?? Math.round(roundedDelta * 60 * 10) / 10;

  const sample: FlowSample = {
    id: createEventId('smp'),
    label: getTimeLabel(now),
    timestamp: now.toISOString(),
    litresTotal: nextUsed,
    litresToday: nextToday,
    flowRateLpm,
    outletMgL: unit.outletFluorideMgL,
  };

  const nextHistory =
    options?.logHistory === false
      ? unit.history
      : [
          {
            id: createEventId('flow'),
            timestamp: now.toISOString(),
            type: 'flow' as const,
            summary: `Flow recorded +${roundedDelta} L (total ${nextUsed} L).`,
            litresDelta: roundedDelta,
            litresTotal: nextUsed,
          },
          ...unit.history,
        ].slice(0, 200);

  const draft: FilterUnit = {
    ...unit,
    litresUsedL: nextUsed,
    litresTodayL: nextToday,
    litresTodayDate: referenceDate,
    lastFlowRateLpm: flowRateLpm,
    lastFlowUpdateAt: now.toISOString(),
    flowSamples: [...unit.flowSamples, sample].slice(-30),
    isExampleData: false,
    history: nextHistory,
  };

  return withStatusTransitionAlert(unit, draft, referenceDate);
}

/**
 * Demo Mode tick: 10 L per second on a 1000 L filter.
 * Outlet 0.6 mg/L -> 0.9 mg/L at 500 L -> 1.2 mg/L at 560 L.
 */
export function tickDemoUnit(
  unit: FilterUnit,
  now: Date = new Date()
): FilterUnit {
  const referenceDate = getTodayIsoDate(now);
  const currentEval = evaluateVritra(unit, referenceDate);
  if (currentEval.valveState === 'CLOSED') {
    return {
      ...unit,
      lastFlowRateLpm: 0,
      lastFlowUpdateAt: now.toISOString(),
    };
  }

  let updated = addWaterUsed(unit, 10, {
    referenceDate,
    flowRateLpm: 600, // 10 L/sec = 600 L/min
    now,
    logHistory: false,
  });

  // Trigger outlet 0.9 at 500 L
  if (
    updated.litresUsedL >= 500 &&
    updated.litresUsedL < 560 &&
    (updated.outletFluorideMgL ?? 0) < 0.9
  ) {
    updated = applyTestReading(
      updated,
      updated.inletFluorideMgL ?? 2.4,
      0.9,
      referenceDate,
      referenceDate,
      'demo-500-0.9'
    );
  }
  // Trigger outlet 1.2 at 560 L
  else if (
    updated.litresUsedL >= 560 &&
    (updated.outletFluorideMgL ?? 0) < 1.2
  ) {
    updated = applyTestReading(
      updated,
      updated.inletFluorideMgL ?? 2.4,
      1.2,
      referenceDate,
      referenceDate,
      'demo-560-1.2'
    );
    updated = {
      ...updated,
      lastFlowRateLpm: 0,
    };
  }

  return updated;
}

export function replaceCartridge(
  unit: FilterUnit,
  referenceDate: string = getTodayIsoDate()
): FilterUnit {
  const event: HistoryEvent = {
    id: createEventId('cart'),
    timestamp: new Date().toISOString(),
    type: 'cartridge',
    summary: `Cartridge replaced. Litres used reset to 0 L; capacity kept at ${unit.currentCapacityL} L. Awaiting new test ≤ 1.0 mg/L.`,
    litresTotal: 0,
  };
  const draft: FilterUnit = {
    ...unit,
    litresUsedL: 0,
    lastFlowRateLpm: 0,
    cartridgeReplacedPendingTest: true,
    lastCapacityAdjustedTestKey: null,
    isExampleData: false,
    history: [event, ...unit.history].slice(0, 200),
  };

  return withStatusTransitionAlert(unit, draft, referenceDate);
}

export function createServiceRequest(unit: FilterUnit, note: string): FilterUnit {
  const cleanNote = note.trim() || 'Routine activated alumina column service';
  const req = {
    id: createEventId('srv'),
    createdAt: new Date().toISOString(),
    note: cleanNote,
    status: 'Pending' as const,
  };
  const event: HistoryEvent = {
    id: createEventId('srv-evt'),
    timestamp: new Date().toISOString(),
    type: 'service',
    summary: `Service requested (Pending): ${cleanNote}`,
  };
  return {
    ...unit,
    serviceRequests: [req, ...unit.serviceRequests],
    history: [event, ...unit.history].slice(0, 200),
  };
}

export function toggleServiceRequestStatus(
  unit: FilterUnit,
  requestId: string
): FilterUnit {
  let updatedStatus: 'Pending' | 'Done' = 'Done';
  const nextRequests = unit.serviceRequests.map((req) => {
    if (req.id !== requestId) return req;
    updatedStatus = req.status === 'Pending' ? 'Done' : 'Pending';
    return { ...req, status: updatedStatus };
  });
  const event: HistoryEvent = {
    id: createEventId('srv-upd'),
    timestamp: new Date().toISOString(),
    type: 'service',
    summary: `Service request marked ${updatedStatus}.`,
  };
  return {
    ...unit,
    serviceRequests: nextRequests,
    history: [event, ...unit.history].slice(0, 200),
  };
}

export function sortUnitsByUrgency(
  units: FilterUnit[],
  referenceDate: string = getTodayIsoDate()
): UnitUrgencyItem[] {
  const priorityMap: Record<WaterStatus, number> = {
    STOP: 0,
    WARNING: 1,
    SAFE: 2,
  };

  return units
    .map((unit) => ({
      unit,
      vritra: evaluateVritra(unit, referenceDate),
      mayastra: evaluateMayastra(unit, referenceDate),
    }))
    .sort((a, b) => {
      const pDiff = priorityMap[a.vritra.status] - priorityMap[b.vritra.status];
      if (pDiff !== 0) return pDiff;
      const aDays = a.mayastra.daysLeft ?? Number.POSITIVE_INFINITY;
      const bDays = b.mayastra.daysLeft ?? Number.POSITIVE_INFINITY;
      return aDays - bDays;
    });
}

export function buildHistoryCsv(unit: FilterUnit, status: WaterStatus): string {
  const header = [
    'Timestamp',
    'Unit',
    'Type',
    'Summary',
    'Inlet_mgL',
    'Outlet_mgL',
    'Litres_Delta',
    'Litres_Total',
    'Current_Capacity_L',
    'Status',
  ];

  const escapeCsv = (val: string | number | null | undefined): string => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = unit.history.map((evt) =>
    [
      evt.timestamp,
      unit.name,
      evt.type,
      evt.summary,
      evt.inletMgL ?? '',
      evt.outletMgL ?? '',
      evt.litresDelta ?? '',
      evt.litresTotal ?? '',
      unit.currentCapacityL,
      status,
    ]
      .map(escapeCsv)
      .join(',')
  );

  return [header.join(','), ...rows].join('\n');
}

export function createSampleUnit(
  id: string,
  name: string,
  referenceDate: string = getTodayIsoDate(),
  options?: {
    litresUsedL?: number;
    inlet?: number | null;
    outlet?: number | null;
    lastTestDate?: string | null;
    isExampleData?: boolean;
  }
): FilterUnit {
  const litresUsedL = options?.litresUsedL ?? 320;
  const inlet = options?.inlet === undefined ? 2.4 : options.inlet;
  const outlet = options?.outlet === undefined ? 0.45 : options.outlet;
  const lastTestDate =
    options?.lastTestDate === undefined ? referenceDate : options.lastTestDate;
  const isExampleData = options?.isExampleData ?? true;

  const nowIso = new Date().toISOString();
  const history: HistoryEvent[] =
    lastTestDate !== null && inlet !== null && outlet !== null
      ? [
          {
            id: createEventId('init-test'),
            timestamp: nowIso,
            type: 'test',
            summary: `Baseline test (${lastTestDate}): inlet ${inlet.toFixed(2)} mg/L, outlet ${outlet.toFixed(2)} mg/L.`,
            inletMgL: inlet,
            outletMgL: outlet,
            litresTotal: litresUsedL,
          },
        ]
      : [
          {
            id: createEventId('init-unit'),
            timestamp: nowIso,
            type: 'settings',
            summary: `Unit "${name}" created. Awaiting first fluoride test.`,
          },
        ];

  const draft: FilterUnit = {
    id,
    name,
    testedCapacityL: DEFAULT_TESTED_CAPACITY_L,
    currentCapacityL: DEFAULT_TESTED_CAPACITY_L,
    litresUsedL,
    litresTodayL: 0,
    litresTodayDate: referenceDate,
    lastFlowRateLpm: 0,
    lastFlowUpdateAt: null,
    dailyUsageL: DEFAULT_DAILY_USAGE_L,
    inletFluorideMgL: inlet,
    outletFluorideMgL: outlet,
    lastTestDate,
    lastCapacityAdjustedTestKey: null,
    cartridgeReplacedPendingTest: false,
    valveState: 'OPEN',
    serviceRequests: [],
    history,
    alerts: [],
    flowSamples: [
      {
        id: createEventId('smp-init'),
        label: '00:00:00',
        timestamp: nowIso,
        litresTotal: litresUsedL,
        litresToday: 0,
        flowRateLpm: 0,
        outletMgL: outlet,
      },
    ],
    isExampleData,
  };

  const evaluation = evaluateVritra(draft, referenceDate);
  const initialAlert: AlertRecord = {
    id: createEventId('alt-init'),
    timestamp: nowIso,
    fromStatus: null,
    toStatus: evaluation.status,
    reason: evaluation.reason,
    explanation: buildPlainAlertExplanation(evaluation.status, evaluation.reason),
  };

  return {
    ...draft,
    valveState: evaluation.valveState,
    alerts: [initialAlert],
  };
}

export function createDefaultState(
  referenceDate: string = getTodayIsoDate()
): RudranState {
  const primaryUnit = createSampleUnit('unit-1', 'Kitchen Column', referenceDate);
  return {
    mode: 'household',
    activeUnitId: primaryUnit.id,
    units: [primaryUnit],
    language: 'en',
  };
}

export function createFreshDemoState(
  referenceDate: string = getTodayIsoDate()
): RudranState {
  const demoUnit = createSampleUnit('demo-unit-1', 'Demo Column', referenceDate, {
    litresUsedL: 0,
    inlet: 2.4,
    outlet: 0.6,
    lastTestDate: referenceDate,
    isExampleData: false,
  });
  return {
    mode: 'household',
    activeUnitId: demoUnit.id,
    units: [demoUnit],
    language: 'en',
  };
}
