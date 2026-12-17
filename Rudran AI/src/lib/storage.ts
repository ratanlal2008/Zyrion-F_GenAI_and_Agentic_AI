import type { DataSourceMode, FilterUnit, RudranState } from '../types/rudran';
import {
  createDefaultState,
  createFreshDemoState,
  DEFAULT_DAILY_USAGE_L,
  DEFAULT_TESTED_CAPACITY_L,
  evaluateVritra,
  getTodayIsoDate,
} from './rudranEngine';

const LIVE_STORAGE_KEY = 'rudran_live_state_v2';
const DEMO_STORAGE_KEY = 'rudran_demo_state_v2';
const LEGACY_STORAGE_KEY = 'rudran_filter_state_v1';
const DATASOURCE_KEY = 'rudran_datasource_mode_v2';

function sanitizeUnit(raw: unknown): FilterUnit | null {
  if (!raw || typeof raw !== 'object') return null;
  const u = raw as Record<string, unknown>;
  if (typeof u.id !== 'string' || typeof u.name !== 'string') return null;

  const today = getTodayIsoDate();
  const testedCapacityL =
    typeof u.testedCapacityL === 'number' && u.testedCapacityL > 0
      ? u.testedCapacityL
      : DEFAULT_TESTED_CAPACITY_L;
  const currentCapacityL =
    typeof u.currentCapacityL === 'number' && u.currentCapacityL > 0
      ? u.currentCapacityL
      : testedCapacityL;
  const litresUsedL =
    typeof u.litresUsedL === 'number' && u.litresUsedL >= 0 ? u.litresUsedL : 0;
  const dailyUsageL =
    typeof u.dailyUsageL === 'number' && u.dailyUsageL > 0
      ? u.dailyUsageL
      : DEFAULT_DAILY_USAGE_L;

  const draft: FilterUnit = {
    id: u.id,
    name: u.name,
    testedCapacityL,
    currentCapacityL,
    litresUsedL,
    litresTodayL:
      typeof u.litresTodayL === 'number' && u.litresTodayL >= 0
        ? u.litresTodayL
        : 0,
    litresTodayDate:
      typeof u.litresTodayDate === 'string' ? u.litresTodayDate : today,
    lastFlowRateLpm:
      typeof u.lastFlowRateLpm === 'number' && u.lastFlowRateLpm >= 0
        ? u.lastFlowRateLpm
        : 0,
    lastFlowUpdateAt:
      typeof u.lastFlowUpdateAt === 'string' ? u.lastFlowUpdateAt : null,
    dailyUsageL,
    inletFluorideMgL:
      typeof u.inletFluorideMgL === 'number' ? u.inletFluorideMgL : null,
    outletFluorideMgL:
      typeof u.outletFluorideMgL === 'number' ? u.outletFluorideMgL : null,
    lastTestDate: typeof u.lastTestDate === 'string' ? u.lastTestDate : null,
    lastCapacityAdjustedTestKey:
      typeof u.lastCapacityAdjustedTestKey === 'string'
        ? u.lastCapacityAdjustedTestKey
        : null,
    cartridgeReplacedPendingTest: Boolean(u.cartridgeReplacedPendingTest),
    valveState: 'OPEN',
    serviceRequests: Array.isArray(u.serviceRequests) ? u.serviceRequests : [],
    history: Array.isArray(u.history) ? u.history : [],
    alerts: Array.isArray(u.alerts) ? u.alerts : [],
    flowSamples: Array.isArray(u.flowSamples) ? u.flowSamples : [],
    isExampleData: Boolean(u.isExampleData),
  };

  const vritra = evaluateVritra(draft, today);
  return { ...draft, valveState: vritra.valveState };
}

function parseState(raw: string | null, fallbackFn: () => RudranState): RudranState {
  if (!raw) return fallbackFn();
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const rawUnits = Array.isArray(parsed.units) ? parsed.units : [];
    const units = rawUnits
      .map(sanitizeUnit)
      .filter((u): u is FilterUnit => u !== null);

    if (units.length === 0) return fallbackFn();

    const mode = parsed.mode === 'commercial' ? 'commercial' : 'household';
    const language = parsed.language === 'ta' ? 'ta' : 'en';
    const activeUnitId =
      typeof parsed.activeUnitId === 'string' &&
      units.some((u) => u.id === parsed.activeUnitId)
        ? parsed.activeUnitId
        : units[0].id;

    return { mode, activeUnitId, units, language };
  } catch {
    return fallbackFn();
  }
}

export function loadDataSourceMode(): DataSourceMode {
  if (typeof window === 'undefined') return 'live';
  const raw = window.localStorage.getItem(DATASOURCE_KEY);
  return raw === 'demo' ? 'demo' : 'live';
}

export function saveDataSourceMode(mode: DataSourceMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DATASOURCE_KEY, mode);
  } catch {
    // ignore storage quota errors
  }
}

export function loadLiveState(): RudranState {
  if (typeof window === 'undefined') return createDefaultState();
  const raw =
    window.localStorage.getItem(LIVE_STORAGE_KEY) ??
    window.localStorage.getItem(LEGACY_STORAGE_KEY);
  return parseState(raw, () => createDefaultState());
}

export function saveLiveState(state: RudranState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LIVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loadDemoState(): RudranState {
  if (typeof window === 'undefined') return createFreshDemoState();
  const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
  return parseState(raw, () => createFreshDemoState());
}

export function saveDemoState(state: RudranState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function resetLiveState(): RudranState {
  const fresh = createDefaultState();
  saveLiveState(fresh);
  return fresh;
}

export function resetDemoState(): RudranState {
  const fresh = createFreshDemoState();
  saveDemoState(fresh);
  return fresh;
}
