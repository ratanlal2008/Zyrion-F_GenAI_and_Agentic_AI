import type {
  ConnectionStatus,
  DataSourceMode,
  FilterUnit,
  VritraEvaluation,
} from '../types/rudran';
import { getTodayIsoDate } from '../lib/rudranEngine';
import { StatusLabel } from './StatusBadge';

interface LiveMonitorTabProps {
  unit: FilterUnit;
  vritra: VritraEvaluation;
  dataSource: DataSourceMode;
  connectionStatus: ConnectionStatus;
  demoRunning: boolean;
}

export function LiveMonitorTab({
  unit,
  vritra,
  dataSource,
  connectionStatus,
  demoRunning,
}: LiveMonitorTabProps) {
  const today = getTodayIsoDate();
  const litresToday = unit.litresTodayDate === today ? unit.litresTodayL : 0;
  const samples = unit.flowSamples;
  const flowLps = Math.round((unit.lastFlowRateLpm / 60) * 10) / 10;

  // SVG chart dimensions
  const width = 760;
  const height = 220;
  const padLeft = 48;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxLitres = Math.max(
    unit.currentCapacityL,
    ...samples.map((s) => s.litresTotal),
    100
  );

  const points = samples.map((s, idx) => {
    const x =
      samples.length <= 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (samples.length - 1)) * plotW;
    const y = padTop + plotH - (s.litresTotal / maxLitres) * plotH;
    return { x, y, sample: s };
  });

  const polylinePoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-black">
            Live Monitor
          </h1>
          <p className="text-sm text-neutral-600">
            {dataSource === 'demo'
              ? `Demo stream (${demoRunning ? 'Running at 10 L/s' : 'Paused / Idle'}) · ${unit.name}`
              : `Web Serial telemetry (${
                  connectionStatus === 'connected' ? 'Connected' : 'Disconnected'
                }) · ${unit.name}`}
          </p>
        </div>
        <StatusLabel status={vritra.status} />
      </div>

      {/* 4 Live Metrics */}
      <section aria-label="Live telemetry metrics">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <p className="text-xs font-medium text-neutral-500">Flow rate</p>
            <p className="mt-2 text-2xl font-semibold text-black tabular-nums">
              {unit.lastFlowRateLpm.toFixed(1)} L/min
            </p>
            <p className="mt-1 text-xs text-neutral-500 tabular-nums">
              {flowLps.toFixed(1)} L/sec
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <p className="text-xs font-medium text-neutral-500">Litres today</p>
            <p className="mt-2 text-2xl font-semibold text-black tabular-nums">
              {litresToday.toFixed(1)} L
            </p>
            <p className="mt-1 text-xs text-neutral-500 tabular-nums">
              Total {unit.litresUsedL.toFixed(1)} L used
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <p className="text-xs font-medium text-neutral-500">Valve</p>
            <p className="mt-2 text-2xl font-semibold text-black">
              {vritra.valveState}
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              {vritra.valveState === 'OPEN' ? 'Flow permitted' : 'Flow blocked'}
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <p className="text-xs font-medium text-neutral-500">Last update</p>
            <p className="mt-2 text-lg sm:text-xl font-semibold text-black tabular-nums">
              {unit.lastFlowUpdateAt
                ? new Date(unit.lastFlowUpdateAt).toLocaleTimeString()
                : 'No data'}
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              {dataSource === 'live' && connectionStatus === 'disconnected'
                ? 'Disconnected'
                : 'Active stream'}
            </p>
          </div>
        </div>
      </section>

      {/* Monochrome SVG Volume Graph */}
      <section
        aria-label="Cumulative water volume graph"
        className="rounded-xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-black">
              Cumulative volume trend (L)
            </h2>
            <p className="text-xs text-neutral-500">
              Recent {samples.length} readings against {unit.currentCapacityL} L
              capacity estimate
            </p>
          </div>
          <span className="text-xs font-mono text-neutral-600 tabular-nums">
            {unit.litresUsedL.toFixed(1)} / {unit.currentCapacityL} L
          </span>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label="Cumulative water litres graph"
            className="w-full h-56 min-w-[460px]"
          >
            {/* Horizontal Gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = padTop + plotH - ratio * plotH;
              const labelVal = Math.round(ratio * maxLitres);
              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="#e5e5e5"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="#737373"
                  >
                    {labelVal}
                  </text>
                </g>
              );
            })}

            {/* Current Capacity Threshold Line */}
            <line
              x1={padLeft}
              y1={padTop + plotH - (unit.currentCapacityL / maxLitres) * plotH}
              x2={width - padRight}
              y2={padTop + plotH - (unit.currentCapacityL / maxLitres) * plotH}
              stroke="#525252"
              strokeWidth="1"
              strokeDasharray="4 4"
            />

            {/* Trend Line */}
            {points.length > 1 && (
              <polyline
                fill="none"
                stroke="#000000"
                strokeWidth="2"
                points={polylinePoints}
              />
            )}

            {/* Sample Dots */}
            {points.map((pt, i) => (
              <circle
                key={pt.sample.id}
                cx={pt.x}
                cy={pt.y}
                r={i === points.length - 1 ? 4 : 2.5}
                fill="#000000"
              />
            ))}

            {/* X-axis Labels (start, mid, end) */}
            {points.length > 0 && (
              <>
                <text
                  x={points[0].x}
                  y={height - 8}
                  textAnchor="start"
                  fontSize="10"
                  fill="#737373"
                >
                  {points[0].sample.label}
                </text>
                {points.length > 2 && (
                  <text
                    x={points[Math.floor(points.length / 2)].x}
                    y={height - 8}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#737373"
                  >
                    {points[Math.floor(points.length / 2)].sample.label}
                  </text>
                )}
                <text
                  x={points[points.length - 1].x}
                  y={height - 8}
                  textAnchor="end"
                  fontSize="10"
                  fill="#737373"
                >
                  {points[points.length - 1].sample.label}
                </text>
              </>
            )}
          </svg>
        </div>
      </section>
    </div>
  );
}
