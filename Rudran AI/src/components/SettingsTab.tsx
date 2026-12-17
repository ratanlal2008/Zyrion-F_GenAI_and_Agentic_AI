import React, { useEffect, useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { DataSourceMode, FilterUnit, OperationMode } from '../types/rudran';
import { StatusLabel } from './StatusBadge';
import { evaluateVritra } from '../lib/rudranEngine';

interface SettingsTabProps {
  mode: OperationMode;
  dataSource: DataSourceMode;
  units: FilterUnit[];
  activeUnit: FilterUnit;
  onChangeMode: (mode: OperationMode) => void;
  onSelectUnit: (unitId: string) => void;
  onAddUnit: (name: string) => void;
  onRenameUnit: (unitId: string, newName: string) => void;
  onDeleteUnit: (unitId: string) => void;
  onUpdateUnitSpecs: (updates: {
    name: string;
    testedCapacityL: number;
    currentCapacityL: number;
    dailyUsageL: number;
    litresUsedL: number;
  }) => void;
  onResetData: () => void;
}

export function SettingsTab({
  mode,
  dataSource,
  units,
  activeUnit,
  onChangeMode,
  onSelectUnit,
  onAddUnit,
  onRenameUnit,
  onDeleteUnit,
  onUpdateUnitSpecs,
  onResetData,
}: SettingsTabProps) {
  const [newUnitName, setNewUnitName] = useState('');
  const [renameValues, setRenameValues] = useState<Record<string, string>>({});
  const [unitName, setUnitName] = useState(activeUnit.name);
  const [testedCap, setTestedCap] = useState(String(activeUnit.testedCapacityL));
  const [currentCap, setCurrentCap] = useState(String(activeUnit.currentCapacityL));
  const [dailyUsage, setDailyUsage] = useState(String(activeUnit.dailyUsageL));
  const [litresUsed, setLitresUsed] = useState(String(activeUnit.litresUsedL));
  const [specError, setSpecError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setUnitName(activeUnit.name);
    setTestedCap(String(activeUnit.testedCapacityL));
    setCurrentCap(String(activeUnit.currentCapacityL));
    setDailyUsage(String(activeUnit.dailyUsageL));
    setLitresUsed(String(activeUnit.litresUsedL));
    setSpecError(null);
  }, [activeUnit]);

  function handleSaveSpecs(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = unitName.trim();
    const tCap = Number(testedCap);
    const cCap = Number(currentCap);
    const dUse = Number(dailyUsage);
    const lUsed = Number(litresUsed);

    if (!cleanName) {
      setSpecError('Unit name cannot be empty.');
      return;
    }
    if (!Number.isFinite(tCap) || tCap <= 0) {
      setSpecError('Tested capacity must be greater than 0 L.');
      return;
    }
    if (!Number.isFinite(cCap) || cCap <= 0) {
      setSpecError('Current capacity estimate must be greater than 0 L.');
      return;
    }
    if (!Number.isFinite(dUse) || dUse <= 0) {
      setSpecError('Daily usage must be greater than 0 L.');
      return;
    }
    if (!Number.isFinite(lUsed) || lUsed < 0) {
      setSpecError('Litres used cannot be negative.');
      return;
    }

    setSpecError(null);
    onUpdateUnitSpecs({
      name: cleanName,
      testedCapacityL: tCap,
      currentCapacityL: cCap,
      dailyUsageL: dUse,
      litresUsedL: lUsed,
    });
    setFeedback(`Saved settings for "${cleanName}".`);
  }

  function handleAddUnitSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = newUnitName.trim();
    if (!clean) return;
    onAddUnit(clean);
    setNewUnitName('');
    setFeedback(`Added unit "${clean}".`);
  }

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-black">
          Settings
        </h1>
        <p className="text-sm text-neutral-600">
          Configure {dataSource === 'demo' ? 'Demo' : 'Live'} filter capacity
          (1000 L default), daily usage (20 L default), and units.
        </p>
      </div>

      {feedback && (
        <p
          role="status"
          className="rounded-xl border border-neutral-300 bg-neutral-50 px-4 py-2.5 text-xs font-medium text-black"
        >
          {feedback}
        </p>
      )}

      {/* Mode Switch */}
      <section
        aria-label="Operation mode"
        className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4"
      >
        <div>
          <h2 className="text-base font-semibold text-black">Site mode</h2>
          <p className="mt-1 text-sm text-neutral-600">
            Household tracks one unit. Commercial lets you add, rename, delete,
            and select multiple units.
          </p>
        </div>

        <div
          role="group"
          aria-label="Mode selector"
          className="inline-flex p-1 rounded-xl bg-neutral-100 border border-neutral-200"
        >
          <button
            type="button"
            onClick={() => {
              onChangeMode('household');
              setFeedback('Switched to Household mode.');
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'household'
                ? 'bg-black text-white'
                : 'text-neutral-700 hover:text-black'
            }`}
          >
            Household
          </button>
          <button
            type="button"
            onClick={() => {
              onChangeMode('commercial');
              setFeedback('Switched to Commercial mode.');
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'commercial'
                ? 'bg-black text-white'
                : 'text-neutral-700 hover:text-black'
            }`}
          >
            Commercial
          </button>
        </div>
      </section>

      {/* Commercial Fleet Manager */}
      {mode === 'commercial' && (
        <section
          aria-label="Commercial units"
          className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-5"
        >
          <div>
            <h2 className="text-base font-semibold text-black">
              Commercial filter units
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              Each unit stores independent fluoride readings, capacity, and
              history.
            </p>
          </div>

          <form onSubmit={handleAddUnitSubmit} className="flex gap-2">
            <label htmlFor="new-unit-name" className="sr-only">
              New unit name
            </label>
            <input
              id="new-unit-name"
              type="text"
              value={newUnitName}
              onChange={(e) => setNewUnitName(e.target.value)}
              placeholder="New column name (e.g. School Block B)"
              className="flex-1 h-10 rounded-xl border border-neutral-300 px-3 text-sm text-black focus:border-black focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newUnitName.trim()}
              className="h-10 px-4 rounded-xl bg-black text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-40 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add unit</span>
            </button>
          </form>

          <div className="divide-y divide-neutral-200">
            {units.map((u) => {
              const evalResult = evaluateVritra(u);
              const isSelected = u.id === activeUnit.id;
              const draftRename = renameValues[u.id] ?? u.name;

              return (
                <div
                  key={u.id}
                  className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectUnit(u.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-black bg-black text-white'
                          : 'border-neutral-300 bg-white text-neutral-800 hover:border-black'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Select'}
                    </button>
                    <StatusLabel status={evalResult.status} compact />
                    <span className="text-xs text-neutral-600 tabular-nums">
                      {u.litresUsedL} / {u.currentCapacityL} L
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      aria-label={`Rename ${u.name}`}
                      type="text"
                      value={draftRename}
                      onChange={(e) =>
                        setRenameValues((prev) => ({
                          ...prev,
                          [u.id]: e.target.value,
                        }))
                      }
                      className="h-9 w-44 rounded-lg border border-neutral-300 px-2.5 text-xs text-black focus:border-black focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const trimmed = draftRename.trim();
                        if (trimmed) {
                          onRenameUnit(u.id, trimmed);
                          setFeedback(`Renamed unit to "${trimmed}".`);
                        }
                      }}
                      className="h-9 px-3 rounded-lg border border-neutral-300 text-xs font-medium text-black hover:border-black cursor-pointer whitespace-nowrap"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      disabled={units.length <= 1}
                      aria-label={`Delete ${u.name}`}
                      onClick={() => {
                        onDeleteUnit(u.id);
                        setFeedback(`Deleted unit "${u.name}".`);
                      }}
                      className="h-9 px-2.5 rounded-lg border border-neutral-300 text-neutral-600 hover:text-black hover:border-black disabled:opacity-40 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Editable Column Parameters */}
      <section
        aria-label="Unit capacity and usage defaults"
        className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-5"
      >
        <div>
          <h2 className="text-base font-semibold text-black">
            Unit parameters ({activeUnit.name})
          </h2>
          <p className="mt-1 text-xs text-neutral-500">
            Default capacity is 1000 L and daily usage is 20 L/day.
          </p>
        </div>

        <form onSubmit={handleSaveSpecs} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="spec-name"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Unit name
              </label>
              <input
                id="spec-name"
                type="text"
                value={unitName}
                onChange={(e) => setUnitName(e.target.value)}
                className="w-full h-10 rounded-xl border border-neutral-300 px-3 text-sm text-black focus:border-black focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="spec-tested-cap"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Tested capacity (L)
              </label>
              <input
                id="spec-tested-cap"
                type="number"
                min="1"
                value={testedCap}
                onChange={(e) => setTestedCap(e.target.value)}
                className="w-full h-10 rounded-xl border border-neutral-300 px-3 text-sm tabular-nums text-black focus:border-black focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="spec-current-cap"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Current capacity estimate (L)
              </label>
              <input
                id="spec-current-cap"
                type="number"
                min="1"
                value={currentCap}
                onChange={(e) => setCurrentCap(e.target.value)}
                className="w-full h-10 rounded-xl border border-neutral-300 px-3 text-sm tabular-nums text-black focus:border-black focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="spec-daily-usage"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Daily usage (L/day)
              </label>
              <input
                id="spec-daily-usage"
                type="number"
                min="1"
                value={dailyUsage}
                onChange={(e) => setDailyUsage(e.target.value)}
                className="w-full h-10 rounded-xl border border-neutral-300 px-3 text-sm tabular-nums text-black focus:border-black focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="spec-litres-used"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Litres used (L)
              </label>
              <input
                id="spec-litres-used"
                type="number"
                min="0"
                value={litresUsed}
                onChange={(e) => setLitresUsed(e.target.value)}
                className="w-full h-10 rounded-xl border border-neutral-300 px-3 text-sm tabular-nums text-black focus:border-black focus:outline-none"
              />
            </div>
          </div>

          {specError && (
            <p role="alert" className="text-xs font-semibold text-black">
              {specError}
            </p>
          )}

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            Save settings
          </button>
        </form>
      </section>

      {/* Reset Data */}
      <section
        aria-label="Reset data"
        className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4"
      >
        <div>
          <h2 className="text-base font-semibold text-black">Reset data</h2>
          <p className="mt-1 text-xs text-neutral-500">
            Restores {dataSource === 'demo' ? 'Demo' : 'Live'} storage to clean
            defaults. Live and Demo stores are kept separate.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            onResetData();
            setFeedback(
              `Reset ${dataSource === 'demo' ? 'Demo' : 'Live'} data to defaults.`
            );
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-neutral-300 bg-white text-sm font-medium text-black hover:border-black transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset data</span>
        </button>
      </section>
    </div>
  );
}
