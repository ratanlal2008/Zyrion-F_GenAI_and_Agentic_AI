import type { FilterUnit } from '../types/rudran';
import { StatusLabel } from './StatusBadge';

interface AlertsTabProps {
  unit: FilterUnit;
}

export function AlertsTab({ unit }: AlertsTabProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-black">Alerts</h1>
        <p className="text-sm text-neutral-600">
          Status changes with timestamps and plain explanations for {unit.name}.
        </p>
      </div>

      <section
        aria-label="Status change alerts"
        className="rounded-xl border border-neutral-200 bg-white divide-y divide-neutral-200"
      >
        {unit.alerts.length === 0 ? (
          <div className="p-6 text-sm text-neutral-500">
            No status alerts recorded for this unit yet.
          </div>
        ) : (
          unit.alerts.map((alert) => (
            <div key={alert.id} className="p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <StatusLabel status={alert.toStatus} compact />
                  {alert.fromStatus && (
                    <span className="text-xs text-neutral-500">
                      Changed from {alert.fromStatus} to {alert.toStatus}
                    </span>
                  )}
                </div>
                <span className="text-xs text-neutral-500 tabular-nums">
                  {new Date(alert.timestamp).toLocaleString()}
                </span>
              </div>

              <p className="text-sm font-medium text-neutral-900">
                {alert.reason}
              </p>
              <p className="text-xs text-neutral-600">{alert.explanation}</p>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
