import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { FilterUnit, VritraEvaluation } from '../types/rudran';
import { buildHistoryCsv } from '../lib/rudranEngine';

interface HistoryTabProps {
  unit: FilterUnit;
  vritra: VritraEvaluation;
}

type HistoryFilter = 'all' | 'test' | 'flow' | 'service';

export function HistoryTab({ unit, vritra }: HistoryTabProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');

  const filteredEvents = useMemo(() => {
    if (filter === 'all') return unit.history;
    if (filter === 'service') {
      return unit.history.filter(
        (e) => e.type === 'service' || e.type === 'cartridge'
      );
    }
    return unit.history.filter((e) => e.type === filter);
  }, [unit.history, filter]);

  function handleDownloadCsv() {
    const csv = buildHistoryCsv(unit, vritra.status);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = unit.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.href = url;
    link.download = `rudran-${safeName}-history.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-black">
            History
          </h1>
          <p className="text-sm text-neutral-600">
            Tests, water usage, and service records for {unit.name}.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          className="self-start inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-neutral-800 transition-colors whitespace-nowrap cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download CSV</span>
        </button>
      </div>

      {/* Category Filter */}
      <div
        role="group"
        aria-label="Filter history entries"
        className="inline-flex p-1 rounded-xl bg-neutral-100 border border-neutral-200"
      >
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'test', label: 'Tests' },
            { id: 'flow', label: 'Usage' },
            { id: 'service', label: 'Services' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              filter === item.id
                ? 'bg-white text-black border border-neutral-200'
                : 'text-neutral-600 hover:text-black'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Events List */}
      <section
        aria-label="History log"
        className="rounded-xl border border-neutral-200 bg-white divide-y divide-neutral-200"
      >
        {filteredEvents.length === 0 ? (
          <div className="p-6 text-sm text-neutral-500">
            No {filter === 'all' ? '' : filter + ' '}records logged yet.
          </div>
        ) : (
          filteredEvents.map((evt) => (
            <div
              key={evt.id}
              className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm"
            >
              <div className="space-y-0.5">
                <p className="text-neutral-900">{evt.summary}</p>
                <p className="text-xs text-neutral-500 capitalize">
                  {evt.type}
                </p>
              </div>
              <span className="text-xs text-neutral-500 tabular-nums shrink-0">
                {new Date(evt.timestamp).toLocaleString()}
              </span>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
