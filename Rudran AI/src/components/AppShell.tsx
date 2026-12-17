import React from 'react';
import {
  Activity,
  Bell,
  Cpu,
  Gauge,
  History,
  Home,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import type {
  ConnectionStatus,
  DataSourceMode,
  FilterUnit,
  TabId,
} from '../types/rudran';

interface AppShellProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  dataSource: DataSourceMode;
  onChangeDataSource: (mode: DataSourceMode) => void;
  units: FilterUnit[];
  activeUnitId: string;
  onSelectUnit: (unitId: string) => void;
  connectionStatus: ConnectionStatus;
  demoRunning: boolean;
  onDemoStart: () => void;
  onDemoPause: () => void;
  onDemoReset: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: TabId; label: string; Icon: typeof Home }> = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'vritra', label: 'Vritra', Icon: ShieldCheck },
  { id: 'mayastra', label: 'Mayastra', Icon: Gauge },
  { id: 'bali', label: 'Bali', Icon: MessageSquare },
  { id: 'live-monitor', label: 'Live Monitor', Icon: Activity },
  { id: 'alerts', label: 'Alerts', Icon: Bell },
  { id: 'history', label: 'History', Icon: History },
  { id: 'device', label: 'Device', Icon: Cpu },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export function AppShell({
  activeTab,
  onSelectTab,
  dataSource,
  onChangeDataSource,
  units,
  activeUnitId,
  onSelectUnit,
  connectionStatus,
  demoRunning,
  onDemoStart,
  onDemoPause,
  onDemoReset,
  children,
}: AppShellProps) {
  const activeUnit = units.find((u) => u.id === activeUnitId) ?? units[0];
  const connectionText =
    dataSource === 'demo'
      ? demoRunning
        ? 'Demo running'
        : 'Demo paused'
      : connectionStatus === 'connected'
      ? 'Connected'
      : 'Disconnected';

  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-neutral-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
          {/* Row 1 on mobile: Logo + Name (+ Connection Status on mobile right) */}
          <div className="flex items-center justify-between gap-2.5 shrink-0">
            <div className="flex items-center gap-2.5 shrink-0">
              <img
                src="/assets/aistudio/WhatsApp_Image_2026-12-17_at_11.03.47_AM_eac7604a.jpeg"
                alt="Rudran logo"
                className="w-8 h-8 rounded-lg object-cover border border-neutral-200 shrink-0"
              />
              <span className="text-lg font-bold tracking-tight text-black whitespace-nowrap">
                Rudran
              </span>
            </div>

            <span
              className={`sm:hidden text-xs font-medium whitespace-nowrap px-2.5 py-1 rounded-lg border ${
                (dataSource === 'live' && connectionStatus === 'connected') ||
                (dataSource === 'demo' && demoRunning)
                  ? 'border-black bg-neutral-900 text-white'
                  : 'border-neutral-300 bg-white text-neutral-700'
              }`}
            >
              {connectionText}
            </span>
          </div>

          {/* LIVE / DEMO Switch, Unit Selector, Connection Status */}
          <div className="flex items-center justify-between sm:justify-end gap-2.5 sm:gap-3">
            <div
              role="group"
              aria-label="Data mode switch"
              className="inline-flex p-0.5 rounded-lg bg-neutral-100 border border-neutral-200 shrink-0"
            >
              <button
                type="button"
                onClick={() => onChangeDataSource('live')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  dataSource === 'live'
                    ? 'bg-black text-white'
                    : 'text-neutral-600 hover:text-black'
                }`}
              >
                LIVE
              </button>
              <button
                type="button"
                onClick={() => onChangeDataSource('demo')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  dataSource === 'demo'
                    ? 'bg-black text-white'
                    : 'text-neutral-600 hover:text-black'
                }`}
              >
                DEMO
              </button>
            </div>

            <select
              aria-label="Unit selector"
              value={activeUnit.id}
              onChange={(e) => onSelectUnit(e.target.value)}
              className="h-8 flex-1 sm:flex-initial max-w-[200px] sm:max-w-[170px] rounded-lg border border-neutral-300 bg-white px-2.5 text-xs font-medium text-black focus:border-black focus:outline-none"
            >
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.name}
                </option>
              ))}
            </select>

            <span
              data-testid="connection-status"
              className={`hidden sm:inline-block text-xs font-medium whitespace-nowrap px-2.5 py-1 rounded-lg border ${
                (dataSource === 'live' && connectionStatus === 'connected') ||
                (dataSource === 'demo' && demoRunning)
                  ? 'border-black bg-neutral-900 text-white'
                  : 'border-neutral-300 bg-white text-neutral-700'
              }`}
            >
              {connectionText}
            </span>
          </div>
        </div>

        {/* Desktop 9-Tab Navigation Strip */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:block border-t border-neutral-100 bg-white"
        >
          <div className="max-w-6xl mx-auto px-6 flex items-center gap-6 overflow-x-auto">
            {NAV_ITEMS.map(({ id, label }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-3 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-black ${
                    isActive
                      ? 'border-black text-black'
                      : 'border-transparent text-neutral-500 hover:text-black'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Demo Controls Bar (only when DEMO mode is active) */}
      {dataSource === 'demo' && (
        <div
          aria-label="Demo mode controls"
          className="border-b border-neutral-200 bg-neutral-50"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-neutral-700 tabular-nums">
              <span className="font-semibold text-black">Demo Mode</span>
              <span aria-hidden="true"> · </span>
              <span>
                1000 L fresh filter · 10 L/s · Used{' '}
                {activeUnit.litresUsedL.toFixed(0)} L · Outlet{' '}
                {activeUnit.outletFluorideMgL !== null
                  ? `${activeUnit.outletFluorideMgL.toFixed(1)} mg/L`
                  : '—'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={demoRunning || activeUnit.valveState === 'CLOSED'}
                onClick={onDemoStart}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black text-white text-xs font-medium hover:bg-neutral-800 disabled:opacity-40 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Start</span>
              </button>
              <button
                type="button"
                disabled={!demoRunning}
                onClick={onDemoPause}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-black hover:border-black disabled:opacity-40 cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" />
                <span>Pause</span>
              </button>
              <button
                type="button"
                onClick={onDemoReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-black hover:border-black cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:py-8">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar (scrollable 9 tabs, <= 60px high) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-sm border-t border-neutral-200"
      >
        <div className="flex items-center overflow-x-auto h-15 px-1">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[44px] min-w-[63px] shrink-0 px-1 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-black font-semibold'
                    : 'text-neutral-500 hover:text-black'
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={isActive ? 2.2 : 1.75} />
                <span className="text-[10px] whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
