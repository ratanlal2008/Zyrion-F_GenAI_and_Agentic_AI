import {
  ArrowRight,
  Gauge,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import type {
  DataSourceMode,
  FilterUnit,
  MayastraProjection,
  OperationMode,
  TabId,
  VritraEvaluation,
} from '../types/rudran';
import { getStatusPalette } from './StatusBadge';

interface HomeTabProps {
  unit: FilterUnit;
  mode: OperationMode;
  dataSource: DataSourceMode;
  vritra: VritraEvaluation;
  mayastra: MayastraProjection;
  onNavigate: (tab: TabId) => void;
}

export function HomeTab({
  unit,
  mode,
  dataSource,
  vritra,
  mayastra,
  onNavigate,
}: HomeTabProps) {
  const palette = getStatusPalette(vritra.status);
  const StatusIcon = palette.Icon;
  const pendingServices = unit.serviceRequests.filter(
    (req) => req.status === 'Pending'
  ).length;

  return (
    <div className="space-y-8">
      {/* Primary Water Status Card */}
      <section
        aria-label="Water safety status"
        data-testid="home-status-card"
        className={`rounded-2xl p-6 sm:p-8 ${palette.card}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-600">
              <span className="font-semibold text-black whitespace-nowrap">
                {unit.name}
              </span>
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <span aria-hidden="true">·</span>
                <span>{mode === 'commercial' ? 'Commercial' : 'Household'}</span>
              </span>
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <span aria-hidden="true">·</span>
                <span>{dataSource === 'demo' ? 'Demo data' : 'Live data'}</span>
              </span>
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <span aria-hidden="true">·</span>
                <span>
                  Valve {vritra.valveState === 'OPEN' ? 'Open' : 'Closed'}
                </span>
              </span>
            </div>

            <div className={`flex items-center gap-3 pt-1 ${palette.text}`}>
              <StatusIcon className="w-8 h-8 shrink-0" strokeWidth={2} />
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                {vritra.status}
              </h1>
            </div>

            <p className={`text-sm sm:text-base ${palette.subtext}`}>
              {vritra.reason}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('vritra')}
            className="self-start inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-neutral-300 text-sm font-medium text-black hover:border-black transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Log fluoride test</span>
            <ArrowRight className="w-4 h-4 text-neutral-600" />
          </button>
        </div>
      </section>

      {/* Key Metrics */}
      <section aria-label="Filter metrics">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <p className="text-xs font-medium text-neutral-500">
              Outlet fluoride
            </p>
            <p className="mt-2 text-2xl font-semibold text-black tabular-nums">
              {unit.outletFluorideMgL !== null
                ? `${unit.outletFluorideMgL.toFixed(2)} mg/L`
                : 'Not tested'}
            </p>
            <p className="mt-1 text-xs text-neutral-500 tabular-nums">
              {unit.inletFluorideMgL !== null
                ? `Inlet ${unit.inletFluorideMgL.toFixed(2)} mg/L`
                : 'Limit 1.00 mg/L'}
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <p className="text-xs font-medium text-neutral-500">Reduction</p>
            <p className="mt-2 text-2xl font-semibold text-black tabular-nums">
              {vritra.reductionPercent !== null
                ? `${vritra.reductionPercent.toFixed(1)}%`
                : '—'}
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Fluoride removal
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <p className="text-xs font-medium text-neutral-500">Litres left</p>
            <p className="mt-2 text-2xl font-semibold text-black tabular-nums">
              {Math.round(mayastra.remainingLitres)} L
            </p>
            <p className="mt-1 text-xs text-neutral-500 tabular-nums">
              of {unit.currentCapacityL} L capacity
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <p className="text-xs font-medium text-neutral-500">Days left</p>
            <p className="mt-2 text-2xl font-semibold text-black tabular-nums">
              {mayastra.daysLeft !== null
                ? `${Math.floor(mayastra.daysLeft)} days`
                : '—'}
            </p>
            <p className="mt-1 text-xs text-neutral-500 tabular-nums">
              At {unit.dailyUsageL} L/day
            </p>
          </div>
        </div>
      </section>

      {/* Three Agent Cards */}
      <section aria-label="Rudran AI agents" className="space-y-3">
        <h2 className="text-base font-semibold text-black">Agents</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('vritra')}
            className="text-left rounded-xl border border-neutral-200 bg-white p-5 hover:border-black transition-colors cursor-pointer group flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-black">
                  <ShieldCheck className="w-4 h-4 text-neutral-800" />
                  Vritra
                </span>
                <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-black transition-colors" />
              </div>
              <p className="text-xs text-neutral-500">Safety guard · Fixed rules</p>
              <p className="text-sm text-neutral-700">
                Valve is{' '}
                <span className="font-semibold text-black">
                  {vritra.valveState === 'OPEN' ? 'Open' : 'Closed'}
                </span>
                .{' '}
                {unit.lastTestDate
                  ? `Last tested ${unit.lastTestDate}.`
                  : 'No test recorded yet.'}
              </p>
            </div>
            <span className="text-xs font-semibold text-black">
              Open safety controls
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('mayastra')}
            className="text-left rounded-xl border border-neutral-200 bg-white p-5 hover:border-black transition-colors cursor-pointer group flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-black">
                  <Gauge className="w-4 h-4 text-neutral-800" />
                  Mayastra
                </span>
                <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-black transition-colors" />
              </div>
              <p className="text-xs text-neutral-500">Maintenance planner</p>
              <p className="text-sm text-neutral-700 tabular-nums">
                {mayastra.usedPercent}% capacity used.{' '}
                {pendingServices > 0
                  ? `${pendingServices} pending service request.`
                  : mayastra.predictedReplacementDate
                  ? `Replace by ${mayastra.predictedReplacementDate}.`
                  : 'Usage estimate ready.'}
              </p>
            </div>
            <span className="text-xs font-semibold text-black">
              Open maintenance plan
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('bali')}
            className="text-left rounded-xl border border-neutral-200 bg-white p-5 hover:border-black transition-colors cursor-pointer group flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-black">
                  <MessageSquare className="w-4 h-4 text-neutral-800" />
                  Bali
                </span>
                <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-black transition-colors" />
              </div>
              <p className="text-xs text-neutral-500">Generative AI helper</p>
              <p className="text-sm text-neutral-700">
                Ask about water safety, cartridge life, or get a weekly passbook
                in English or Tamil.
              </p>
            </div>
            <span className="text-xs font-semibold text-black">
              Ask Bali AI
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}
