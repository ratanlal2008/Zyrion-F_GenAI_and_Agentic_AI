import React, { useState } from 'react';
import { CalendarClock, Check, RefreshCw, Wrench } from 'lucide-react';
import type {
  FilterUnit,
  MayastraProjection,
  OperationMode,
  UnitUrgencyItem,
  VritraEvaluation,
} from '../types/rudran';
import { getStatusPalette, StatusLabel } from './StatusBadge';

interface MayastraTabProps {
  unit: FilterUnit;
  mode: OperationMode;
  vritra: VritraEvaluation;
  mayastra: MayastraProjection;
  urgencyList: UnitUrgencyItem[];
  onBookService: (note: string) => void;
  onToggleServiceStatus: (requestId: string) => void;
  onReplaceCartridge: () => void;
  onSelectUnit: (unitId: string) => void;
}

export function MayastraTab({
  unit,
  mode,
  vritra,
  mayastra,
  urgencyList,
  onBookService,
  onToggleServiceStatus,
  onReplaceCartridge,
  onSelectUnit,
}: MayastraTabProps) {
  const [serviceNote, setServiceNote] = useState('');
  const [confirmReplace, setConfirmReplace] = useState(false);

  const palette = getStatusPalette(vritra.status);

  function handleBookSubmit(e: React.FormEvent) {
    e.preventDefault();
    onBookService(serviceNote);
    setServiceNote('');
  }

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-black">
          Mayastra · Maintenance Planner
        </h1>
        <p className="text-sm text-neutral-600">
          Tracks remaining capacity, recalibrates once per test after 100 L
          used, and schedules cartridge replacement.
        </p>
      </div>

      {/* Capacity & Prediction Card */}
      <section
        aria-label="Cartridge capacity projection"
        className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <p className="text-xs text-neutral-500">{unit.name}</p>
            <h2 className="text-lg font-semibold text-black">
              Column media life
            </h2>
          </div>
          <StatusLabel status={vritra.status} />
        </div>

        {/* Monochrome Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-neutral-700 tabular-nums">
            <span>{unit.litresUsedL} L used</span>
            <span>{Math.round(mayastra.remainingLitres)} L remaining</span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={mayastra.usedPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Cartridge capacity used"
            className="w-full h-3 rounded-full bg-neutral-200 overflow-hidden"
          >
            <div
              className={`h-full rounded-full transition-all duration-200 ${palette.bar}`}
              style={{ width: `${mayastra.usedPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-neutral-500 tabular-nums">
            <span>{mayastra.usedPercent}% used</span>
            <span>
              Capacity estimate: {unit.currentCapacityL} L (tested{' '}
              {unit.testedCapacityL} L)
            </span>
          </div>
        </div>

        {/* Key Projections */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-neutral-200">
          <div>
            <p className="text-xs text-neutral-500">Remaining litres</p>
            <p className="mt-1 text-xl font-semibold text-black tabular-nums">
              {Math.round(mayastra.remainingLitres)} L
            </p>
          </div>

          <div>
            <p className="text-xs text-neutral-500">Days left</p>
            <p className="mt-1 text-xl font-semibold text-black tabular-nums">
              {mayastra.daysLeft !== null
                ? `${Math.floor(mayastra.daysLeft)} days`
                : '—'}
            </p>
            <p className="text-xs text-neutral-500 tabular-nums">
              Based on {unit.dailyUsageL} L/day
            </p>
          </div>

          <div>
            <p className="text-xs text-neutral-500">Replacement date</p>
            <p className="mt-1 text-xl font-semibold text-black tabular-nums inline-flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-neutral-700 shrink-0" />
              <span>{mayastra.predictedReplacementDate ?? '—'}</span>
            </p>
          </div>
        </div>

        <p className="text-xs text-neutral-500">
          After 100 L used, applied once per test: outlet above 1.0 mg/L sets
          capacity to litres used; outlet above 0.8 mg/L with under 80% used
          sets capacity to litres used × 1.15.
        </p>
      </section>

      {/* Actions: Cartridge Replaced & Book Service */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section
          aria-label="Cartridge replacement"
          className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-black">
                Cartridge replacement
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                Resets litres used to 0 L, keeps learned capacity (
                {unit.currentCapacityL} L), and keeps Vritra on STOP until a new
                test is 1.0 mg/L or below.
              </p>
            </div>
            <RefreshCw className="w-5 h-5 text-neutral-800 shrink-0" />
          </div>

          {!confirmReplace ? (
            <button
              type="button"
              onClick={() => setConfirmReplace(true)}
              className="px-4 py-2.5 rounded-xl border border-neutral-300 bg-white text-sm font-medium text-black hover:border-black transition-colors cursor-pointer"
            >
              Cartridge replaced
            </button>
          ) : (
            <div className="rounded-xl border border-neutral-300 bg-neutral-50 p-4 space-y-3">
              <p className="text-xs font-medium text-black">
                Confirm cartridge replacement for {unit.name}? Litres used will
                reset to 0 L and the valve will stay closed until a safe test is
                logged.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onReplaceCartridge();
                    setConfirmReplace(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-black text-white text-xs font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  Confirm replacement
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReplace(false)}
                  className="px-4 py-2 rounded-xl border border-neutral-300 bg-white text-xs font-medium text-neutral-800 hover:border-black transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {unit.cartridgeReplacedPendingTest && (
            <p className="text-xs font-medium text-black">
              Awaiting post-replacement fluoride test (≤ 1.0 mg/L) in Vritra.
            </p>
          )}
        </section>

        <section
          aria-label="Service requests"
          className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-black">
                Service requests
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                Create a maintenance request and toggle Pending or Done status.
              </p>
            </div>
            <Wrench className="w-5 h-5 text-neutral-800 shrink-0" />
          </div>

          <form onSubmit={handleBookSubmit} className="flex gap-2">
            <label htmlFor="service-note" className="sr-only">
              Service note
            </label>
            <input
              id="service-note"
              type="text"
              value={serviceNote}
              onChange={(e) => setServiceNote(e.target.value)}
              placeholder="Optional note (e.g. Media recharge)"
              className="flex-1 h-10 rounded-xl border border-neutral-300 px-3 text-sm text-black focus:border-black focus:outline-none"
            />
            <button
              type="submit"
              className="h-10 px-4 rounded-xl bg-black text-white text-sm font-medium hover:bg-neutral-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              Book service
            </button>
          </form>

          <div className="divide-y divide-neutral-200 border-t border-neutral-200 pt-2">
            {unit.serviceRequests.length === 0 ? (
              <p className="py-3 text-xs text-neutral-500">
                No service requests yet.
              </p>
            ) : (
              unit.serviceRequests.map((req) => (
                <div
                  key={req.id}
                  className="py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-black truncate">{req.note}</p>
                    <p className="text-xs text-neutral-500 tabular-nums">
                      {req.createdAt.slice(0, 10)} · {req.status}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleServiceStatus(req.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      req.status === 'Done'
                        ? 'border-black bg-black text-white'
                        : 'border-neutral-300 bg-white text-black hover:border-black'
                    }`}
                  >
                    {req.status === 'Done' && <Check className="w-3.5 h-3.5" />}
                    <span>
                      {req.status === 'Pending' ? 'Mark Done' : 'Done'}
                    </span>
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Commercial Mode Urgency Queue */}
      {mode === 'commercial' && (
        <section
          aria-label="Commercial units by urgency"
          className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold text-black">
              Commercial units by urgency
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              Sorted by STOP, then WARNING, then fewest days remaining.
            </p>
          </div>

          <div className="divide-y divide-neutral-200">
            {urgencyList.map(({ unit: u, vritra: v, mayastra: m }) => {
              const isSelected = u.id === unit.id;
              return (
                <div
                  key={u.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-sm font-semibold text-black">
                        {u.name}
                      </span>
                      <StatusLabel status={v.status} compact />
                      {isSelected && (
                        <span className="text-xs font-semibold text-neutral-700">
                          Selected
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-neutral-600 tabular-nums">
                      {Math.round(m.remainingLitres)} L left ·{' '}
                      {m.daysLeft !== null
                        ? `${Math.floor(m.daysLeft)} days left`
                        : 'No usage rate'}{' '}
                      ·{' '}
                      {u.outletFluorideMgL !== null
                        ? `Outlet ${u.outletFluorideMgL.toFixed(2)} mg/L`
                        : 'Not tested'}
                    </p>
                  </div>

                  {!isSelected && (
                    <button
                      type="button"
                      onClick={() => onSelectUnit(u.id)}
                      className="self-start sm:self-center px-3 py-1.5 rounded-lg border border-neutral-300 text-xs font-medium text-black hover:border-black transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Inspect unit
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
