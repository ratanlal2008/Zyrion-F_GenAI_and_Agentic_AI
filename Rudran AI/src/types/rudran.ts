export type WaterStatus = 'SAFE' | 'WARNING' | 'STOP';

export type ValveState = 'OPEN' | 'CLOSED';

export type OperationMode = 'household' | 'commercial';

export type DataSourceMode = 'live' | 'demo';

export type ConnectionStatus = 'connected' | 'disconnected';

export type TabId =
  | 'home'
  | 'vritra'
  | 'mayastra'
  | 'bali'
  | 'live-monitor'
  | 'alerts'
  | 'history'
  | 'device'
  | 'settings';

export type Language = 'en' | 'ta';

export type ServiceStatus = 'Pending' | 'Done';

export interface ServiceRequest {
  id: string;
  createdAt: string;
  note: string;
  status: ServiceStatus;
}

export interface HistoryEvent {
  id: string;
  timestamp: string;
  type: 'test' | 'flow' | 'cartridge' | 'service' | 'demo' | 'settings' | 'alert';
  summary: string;
  inletMgL?: number | null;
  outletMgL?: number | null;
  litresDelta?: number;
  litresTotal?: number;
}

export interface AlertRecord {
  id: string;
  timestamp: string;
  fromStatus: WaterStatus | null;
  toStatus: WaterStatus;
  reason: string;
  explanation: string;
}

export interface FlowSample {
  id: string;
  label: string;
  timestamp: string;
  litresTotal: number;
  litresToday: number;
  flowRateLpm: number;
  outletMgL: number | null;
}

export interface FilterUnit {
  id: string;
  name: string;
  testedCapacityL: number;
  currentCapacityL: number;
  litresUsedL: number;
  litresTodayL: number;
  litresTodayDate: string;
  lastFlowRateLpm: number;
  lastFlowUpdateAt: string | null;
  dailyUsageL: number;
  inletFluorideMgL: number | null;
  outletFluorideMgL: number | null;
  lastTestDate: string | null;
  lastCapacityAdjustedTestKey: string | null;
  cartridgeReplacedPendingTest: boolean;
  valveState: ValveState;
  serviceRequests: ServiceRequest[];
  history: HistoryEvent[];
  alerts: AlertRecord[];
  flowSamples: FlowSample[];
  isExampleData: boolean;
}

export interface RudranState {
  mode: OperationMode;
  activeUnitId: string;
  units: FilterUnit[];
  language: Language;
}

export interface VritraEvaluation {
  status: WaterStatus;
  reason: string;
  valveState: ValveState;
  remainingLitres: number;
  daysSinceTest: number | null;
  reductionPercent: number | null;
}

export interface MayastraProjection {
  remainingLitres: number;
  usedPercent: number;
  remainingPercent: number;
  daysLeft: number | null;
  predictedReplacementDate: string | null;
}

export interface UnitUrgencyItem {
  unit: FilterUnit;
  vritra: VritraEvaluation;
  mayastra: MayastraProjection;
}

export interface BaliMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language: Language;
  timestamp: string;
  statusAtReply?: WaterStatus;
  error?: string;
}

export interface SerialLogEntry {
  id: string;
  timestamp: string;
  direction: 'rx' | 'tx' | 'sys';
  text: string;
}
