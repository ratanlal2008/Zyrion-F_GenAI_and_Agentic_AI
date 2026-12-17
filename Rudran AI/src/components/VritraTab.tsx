import React, { useEffect, useState } from 'react';
import {
  Droplets,
  Lock,
  LockOpen,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { FilterUnit, VritraEvaluation } from '../types/rudran';
import { getTodayIsoDate, validateTestInput } from '../lib/rudranEngine';
import { getStatusPalette, StatusLabel } from './StatusBadge';

interface VritraTabProps {
  unit: FilterUnit;
  vritra: VritraEvaluation;
  soundEnabled: boolean;
  soundMuted: boolean;
  onEnableSound: () => void;
  onTestSound: () => void;
  onToggleMute: () => void;
  onSubmitTest: (inlet: number, outlet: number, date: string) => void;
  onAddWaterUsed: (litres: number) => void;
}

export function VritraTab({
  unit,
  vritra,
  soundEnabled,
  soundMuted,
  onEnableSound,
  onTestSound,
  onToggleMute,
  onSubmitTest,
  onAddWaterUsed,
}: VritraTabProps) {
  const [inletInput, setInletInput] = useState(
    unit.inletFluorideMgL !== null ? String(unit.inletFluorideMgL) : ''
  );
  const [outletInput, setOutletInput] = useState(
    unit.outletFluorideMgL !== null ? String(unit.outletFluorideMgL) : ''
  );
  const [dateInput, setDateInput] = useState(
    unit.lastTestDate ?? getTodayIsoDate()
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [formSavedMsg, setFormSavedMsg] = useState<string | null>(null);
  const [soundNotice, setSoundNotice] = useState<string | null>(null);
  const [customLitres, setCustomLitres] = useState('20');
  const [flowError, setFlowError] = useState<string | null>(null);

  // Sync form fields when switching active unit or LIVE/DEMO mode
  useEffect(() => {
    setInletInput(
      unit.inletFluorideMgL !== null ? String(unit.inletFluorideMgL) : ''
    );
    setOutletInput(
      unit.outletFluorideMgL !== null ? String(unit.outletFluorideMgL) : ''
    );
    setDateInput(unit.lastTestDate ?? getTodayIsoDate());
    setFormError(null);
    setFormSavedMsg(null);
  }, [unit.id, unit.inletFluorideMgL, unit.outletFluorideMgL, unit.lastTestDate]);

  const palette = getStatusPalette(vritra.status);
  const isValveOpen = vritra.valveState === 'OPEN';

  function handleTestSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormSavedMsg(null);
    const check = validateTestInput(inletInput, outletInput, dateInput);
    if (
      !check.valid ||
      check.inlet === undefined ||
      check.outlet === undefined ||
      !check.date
    ) {
      setFormError(check.error ?? 'Invalid test values.');
      return;
    }
    setFormError(null);
    onSubmitTest(check.inlet, check.outlet, check.date);
    setFormSavedMsg(
      `Saved test (${check.outlet.toFixed(2)} mg/L outlet on ${check.date}).`
    );
  }

  function handleCustomFlowSubmit(e: React.FormEvent) {
    e.preventDefault();
    const val = Number(customLitres);
    if (!Number.isFinite(val) || val <= 0 || val > 5000) {
      setFlowError('Enter a positive volume up to 5000 L.');
      return;
    }
    setFlowError(null);
    onAddWaterUsed(val);
  }

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-black">
          Vritra · Safety Guard
        </h1>
        <p className="text-sm text-neutral-600">
          Fixed code safety rules control the status and valve. AI never decides
          safety status.
        </p>
      </div>

      {/* Status + Valve + Audio Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section
          aria-label="Safety status and valve"
          className={`rounded-2xl p-6 space-y-4 ${palette.card}`}
        >
          <div className="flex items-center justify-between gap-4">
            <StatusLabel status={vritra.status} />
            <span className="text-xs font-medium text-neutral-600">
              {unit.name}
            </span>
          </div>

          <p className={`text-sm font-medium ${palette.text}`}>{vritra.reason}</p>

          <div
            data-testid="valve-indicator"
            className="pt-4 border-t border-neutral-300 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              {isValveOpen ? (
                <LockOpen className="w-5 h-5 text-black" />
              ) : (
                <Lock className="w-5 h-5 text-black" />
              )}
              <div>
                <p className="text-xs text-neutral-600">Column outlet valve</p>
                <p className="text-base font-semibold text-black">
                  {isValveOpen ? 'OPEN' : 'CLOSED'}
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-neutral-700">
              {isValveOpen ? 'Flow permitted' : 'Flow blocked'}
            </span>
          </div>
        </section>

        {/* Sound Alert Control */}
        <section
          aria-label="Audio alert controls"
          className="rounded-2xl border border-neutral-200 bg-white p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-2">
            <h2 className="text-base font-semibold text-black">Sound alerts</h2>
            <p className="text-sm text-neutral-600">
              Silent for SAFE · 2 short beeps hourly for WARNING · repeated long
              beeps for STOP.
            </p>
            <p className="text-xs text-neutral-500">
              Muting silences sound and sends M to the ESP32; it never opens the
              valve.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onEnableSound();
                  setSoundNotice('Sound alerts enabled.');
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  soundEnabled && !soundMuted
                    ? 'bg-black text-white'
                    : 'bg-neutral-900 text-white hover:bg-black'
                }`}
              >
                <Volume2 className="w-4 h-4" />
                <span>{soundEnabled ? 'Sound enabled' : 'Enable sound'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onTestSound();
                  setSoundNotice('Played test tone.');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-neutral-300 bg-white text-sm font-medium text-black hover:border-black transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Test sound</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onToggleMute();
                  setSoundNotice(soundMuted ? 'Sound unmuted.' : 'Sound muted.');
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  soundMuted
                    ? 'border-black bg-black text-white'
                    : 'border-neutral-300 bg-white text-neutral-800 hover:border-black'
                }`}
              >
                <VolumeX className="w-4 h-4" />
                <span>{soundMuted ? 'Muted (Unmute)' : 'Mute'}</span>
              </button>
            </div>

            {soundNotice && (
              <p role="status" className="text-xs text-neutral-600">
                {soundNotice}
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Test Entry + Flow Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section
          aria-label="Enter fluoride test"
          className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-5"
        >
          <div>
            <h2 className="text-base font-semibold text-black">
              Enter fluoride test
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              Safe ≤ 0.80 mg/L · Warning &gt; 0.80 to 1.00 mg/L · Stop &gt; 1.00
              mg/L
            </p>
          </div>

          <form onSubmit={handleTestSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="test-inlet"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  Inlet fluoride (mg/L)
                </label>
                <input
                  id="test-inlet"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="30"
                  value={inletInput}
                  onChange={(e) => setInletInput(e.target.value)}
                  placeholder="e.g. 2.40"
                  className="w-full h-10 rounded-xl border border-neutral-300 px-3 text-sm tabular-nums text-black focus:border-black focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="test-outlet"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  Outlet fluoride (mg/L)
                </label>
                <input
                  id="test-outlet"
                  type="number"
                  step="0.01"
                  min="0"
                  max="30"
                  value={outletInput}
                  onChange={(e) => setOutletInput(e.target.value)}
                  placeholder="e.g. 0.45"
                  className="w-full h-10 rounded-xl border border-neutral-300 px-3 text-sm tabular-nums text-black focus:border-black focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="test-date"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Test date
              </label>
              <input
                id="test-date"
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="w-full h-10 rounded-xl border border-neutral-300 px-3 text-sm tabular-nums text-black focus:border-black focus:outline-none"
              />
            </div>

            {formError && (
              <p role="alert" className="text-xs font-semibold text-black">
                {formError}
              </p>
            )}
            {formSavedMsg && (
              <p role="status" className="text-xs font-medium text-neutral-700">
                {formSavedMsg}
              </p>
            )}

            <button
              type="submit"
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Save test
            </button>
          </form>
        </section>

        {/* Manual Flow Input */}
        <section
          aria-label="Add water used"
          className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-black">
                Add water used
              </h2>
              <p className="mt-1 text-xs text-neutral-500">
                Record manual flow readings when not connected to USB serial.
              </p>
            </div>
            <Droplets className="w-5 h-5 text-neutral-800 shrink-0" />
          </div>

          <div className="py-3 border-y border-neutral-200 flex items-center justify-between text-sm">
            <span className="text-neutral-600">Current total used</span>
            <span className="font-semibold text-black tabular-nums">
              {unit.litresUsedL} L / {unit.currentCapacityL} L
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {[10, 25, 50, 100].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => onAddWaterUsed(amt)}
                className="px-4 py-2 rounded-xl border border-neutral-300 bg-white text-sm font-medium text-black hover:border-black transition-colors tabular-nums cursor-pointer"
              >
                +{amt} L
              </button>
            ))}
          </div>

          <form
            onSubmit={handleCustomFlowSubmit}
            className="flex items-end gap-3"
            noValidate
          >
            <div className="flex-1">
              <label
                htmlFor="custom-litres"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Custom volume (L)
              </label>
              <input
                id="custom-litres"
                type="number"
                min="1"
                max="5000"
                step="1"
                value={customLitres}
                onChange={(e) => setCustomLitres(e.target.value)}
                className="w-full h-10 rounded-xl border border-neutral-300 px-3 text-sm tabular-nums text-black focus:border-black focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-4 rounded-xl bg-black text-white text-sm font-medium hover:bg-neutral-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              Add water used
            </button>
          </form>

          {flowError && (
            <p role="alert" className="text-xs font-semibold text-black">
              {flowError}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
