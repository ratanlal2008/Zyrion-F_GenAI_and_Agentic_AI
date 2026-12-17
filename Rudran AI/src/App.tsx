/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertsTab } from './components/AlertsTab';
import { AppShell } from './components/AppShell';
import { BaliTab } from './components/BaliTab';
import { DeviceTab } from './components/DeviceTab';
import { HistoryTab } from './components/HistoryTab';
import { HomeTab } from './components/HomeTab';
import { LiveMonitorTab } from './components/LiveMonitorTab';
import { MayastraTab } from './components/MayastraTab';
import { SettingsTab } from './components/SettingsTab';
import { VritraTab } from './components/VritraTab';
import { VritraAudioController } from './lib/audioAlerts';
import {
  addWaterUsed,
  applyTestReading,
  createEventId,
  createSampleUnit,
  createServiceRequest,
  evaluateMayastra,
  evaluateVritra,
  getTimeLabel,
  getTodayIsoDate,
  replaceCartridge,
  sortUnitsByUrgency,
  tickDemoUnit,
  toggleServiceRequestStatus,
  withStatusTransitionAlert,
} from './lib/rudranEngine';
import {
  loadDataSourceMode,
  loadDemoState,
  loadLiveState,
  resetDemoState,
  resetLiveState,
  saveDataSourceMode,
  saveDemoState,
  saveLiveState,
} from './lib/storage';
import type {
  ConnectionStatus,
  DataSourceMode,
  FilterUnit,
  Language,
  OperationMode,
  RudranState,
  SerialLogEntry,
  TabId,
  WaterStatus,
} from './types/rudran';

interface SerialPortLike {
  open: (opts: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
}

interface NavigatorSerialLike {
  requestPort: () => Promise<SerialPortLike>;
}

function statusToSerialCommand(status: WaterStatus): 'S' | 'W' | 'X' {
  if (status === 'SAFE') return 'S';
  if (status === 'WARNING') return 'W';
  return 'X';
}

export default function App() {
  const [dataSource, setDataSource] = useState<DataSourceMode>(() =>
    loadDataSourceMode()
  );
  const [liveState, setLiveState] = useState<RudranState>(() => loadLiveState());
  const [demoState, setDemoState] = useState<RudranState>(() => loadDemoState());
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [demoRunning, setDemoRunning] = useState(false);

  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundMuted, setSoundMuted] = useState(false);

  // Web Serial live hardware state
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>('disconnected');
  const [serialError, setSerialError] = useState<string | null>(null);
  const [serialLogs, setSerialLogs] = useState<SerialLogEntry[]>([]);
  const [lastPacketAt, setLastPacketAt] = useState<string | null>(null);

  const serialSupported =
    typeof navigator !== 'undefined' && 'serial' in navigator;

  const portRef = useRef<SerialPortLike | null>(null);
  const readerRef = useRef<ReadableStreamDefaultReader<string> | null>(null);
  const writerRef = useRef<WritableStreamDefaultWriter<Uint8Array> | null>(null);
  const lastSerialTotalRef = useRef<number | null>(null);
  const lastPacketMsRef = useRef<number | null>(null);
  const readLoopActiveRef = useRef(false);

  const audioRef = useRef<VritraAudioController | null>(null);
  if (!audioRef.current) {
    audioRef.current = new VritraAudioController();
  }

  // Persist separate Live and Demo stores + dataSource
  useEffect(() => {
    saveDataSourceMode(dataSource);
  }, [dataSource]);

  useEffect(() => {
    saveLiveState(liveState);
  }, [liveState]);

  useEffect(() => {
    saveDemoState(demoState);
  }, [demoState]);

  useEffect(() => {
    const controller = audioRef.current;
    return () => {
      controller?.dispose();
    };
  }, []);

  const currentState = dataSource === 'demo' ? demoState : liveState;
  const setCurrentState =
    dataSource === 'demo' ? setDemoState : setLiveState;

  const activeUnit = useMemo(() => {
    return (
      currentState.units.find((u) => u.id === currentState.activeUnitId) ??
      currentState.units[0]
    );
  }, [currentState.units, currentState.activeUnitId]);

  const vritraEval = useMemo(
    () => evaluateVritra(activeUnit),
    [activeUnit]
  );

  const mayastraProj = useMemo(
    () => evaluateMayastra(activeUnit),
    [activeUnit]
  );

  const urgencyList = useMemo(
    () => sortUnitsByUrgency(currentState.units),
    [currentState.units]
  );

  // Sync Vritra status to Web Audio alert controller
  useEffect(() => {
    audioRef.current?.updateStatus(vritraEval.status);
  }, [vritraEval.status]);

  const appendSerialLog = useCallback(
    (direction: SerialLogEntry['direction'], text: string) => {
      const entry: SerialLogEntry = {
        id: createEventId('ser'),
        timestamp: getTimeLabel(),
        direction,
        text,
      };
      setSerialLogs((prev) => [entry, ...prev].slice(0, 60));
    },
    []
  );

  const sendSerialChar = useCallback(
    async (ch: 'S' | 'W' | 'X' | 'M') => {
      if (!writerRef.current) return;
      try {
        const bytes = new TextEncoder().encode(ch);
        await writerRef.current.write(bytes);
        appendSerialLog('tx', ch);
      } catch {
        // Ignore write error; watchdog/disconnect handles teardown
      }
    },
    [appendSerialLog]
  );

  const disconnectSerial = useCallback(
    async (reason?: string) => {
      readLoopActiveRef.current = false;
      try {
        if (readerRef.current) {
          await readerRef.current.cancel().catch(() => {});
          readerRef.current.releaseLock();
          readerRef.current = null;
        }
      } catch {
        // ignore
      }
      try {
        if (writerRef.current) {
          writerRef.current.releaseLock();
          writerRef.current = null;
        }
      } catch {
        // ignore
      }
      try {
        if (portRef.current) {
          await portRef.current.close().catch(() => {});
          portRef.current = null;
        }
      } catch {
        // ignore
      }
      lastSerialTotalRef.current = null;
      lastPacketMsRef.current = null;
      setConnectionStatus('disconnected');
      if (reason) {
        appendSerialLog('sys', reason);
      }
    },
    [appendSerialLog]
  );

  const connectSerial = useCallback(async () => {
    setSerialError(null);
    if (!serialSupported) {
      setSerialError(
        'Web Serial is not supported in this browser. Use desktop Chrome or Edge.'
      );
      return;
    }

    try {
      const serialApi = (navigator as unknown as { serial: NavigatorSerialLike })
        .serial;
      const port = await serialApi.requestPort();
      await port.open({ baudRate: 115200 });

      portRef.current = port;
      lastSerialTotalRef.current = null;
      lastPacketMsRef.current = Date.now();
      setLastPacketAt(new Date().toISOString());
      setConnectionStatus('connected');
      appendSerialLog('sys', 'Connected at 115200 baud');

      if (port.writable) {
        writerRef.current = port.writable.getWriter();
      }

      if (port.readable) {
        const decoder = new TextDecoderStream();
        port.readable
          .pipeTo(decoder.writable as unknown as WritableStream<Uint8Array>)
          .catch(() => {});
        const reader = decoder.readable.getReader();
        readerRef.current = reader;
        readLoopActiveRef.current = true;

        let buffer = '';
        (async () => {
          while (readLoopActiveRef.current) {
            const { value, done } = await reader.read();
            if (done) break;
            if (!value) continue;
            buffer += value;
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() ?? '';

            for (const rawLine of lines) {
              const line = rawLine.trim();
              if (!line) continue;
              appendSerialLog('rx', line);
              lastPacketMsRef.current = Date.now();
              setLastPacketAt(new Date().toISOString());
              setConnectionStatus('connected');

              try {
                const parsed = JSON.parse(line) as { litres?: unknown };
                if (
                  typeof parsed.litres === 'number' &&
                  Number.isFinite(parsed.litres) &&
                  parsed.litres >= 0
                ) {
                  const total = parsed.litres;
                  if (lastSerialTotalRef.current === null) {
                    lastSerialTotalRef.current = total;
                  } else if (total > lastSerialTotalRef.current) {
                    const delta = total - lastSerialTotalRef.current;
                    lastSerialTotalRef.current = total;
                    setLiveState((prev) => ({
                      ...prev,
                      units: prev.units.map((u) =>
                        u.id === prev.activeUnitId
                          ? addWaterUsed(u, delta, {
                              flowRateLpm: Math.round(delta * 60 * 10) / 10,
                            })
                          : u
                      ),
                    }));
                  } else if (total < lastSerialTotalRef.current) {
                    // ESP32 rebooted counter; reset baseline without adding negative
                    lastSerialTotalRef.current = total;
                  }
                }
              } catch {
                // Ignore non-JSON serial debug lines
              }
            }
          }
        })().catch((err: unknown) => {
          const msg = err instanceof Error ? err.message : 'Serial read error';
          setSerialError(msg);
          disconnectSerial('Serial stream closed');
        });
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Could not open serial port.';
      setSerialError(msg);
      await disconnectSerial();
    }
  }, [appendSerialLog, disconnectSerial, serialSupported]);

  // Live Mode: send S, W or X every 2 seconds (and M if muted), and 10s disconnect watchdog
  const liveStatusRef = useRef<WaterStatus>(vritraEval.status);
  liveStatusRef.current = vritraEval.status;
  const mutedRef = useRef<boolean>(soundMuted);
  mutedRef.current = soundMuted;

  useEffect(() => {
    if (dataSource !== 'live' || connectionStatus !== 'connected') {
      return;
    }

    const cmdTimer = window.setInterval(() => {
      const cmd = statusToSerialCommand(liveStatusRef.current);
      sendSerialChar(cmd);
      if (mutedRef.current) {
        sendSerialChar('M');
      }
    }, 2000);

    const watchdogTimer = window.setInterval(() => {
      if (
        lastPacketMsRef.current !== null &&
        Date.now() - lastPacketMsRef.current > 10_000
      ) {
        setConnectionStatus('disconnected');
        appendSerialLog('sys', 'Disconnected (10s timeout without data)');
      }
    }, 1000);

    return () => {
      window.clearInterval(cmdTimer);
      window.clearInterval(watchdogTimer);
    };
  }, [dataSource, connectionStatus, sendSerialChar, appendSerialLog]);

  // Demo Mode: 10 L per second timer
  useEffect(() => {
    if (dataSource !== 'demo' || !demoRunning) {
      return;
    }

    const timer = window.setInterval(() => {
      setDemoState((prev) => {
        const nextUnits = prev.units.map((u) => {
          if (u.id !== prev.activeUnitId) return u;
          return tickDemoUnit(u);
        });
        return { ...prev, units: nextUnits };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [dataSource, demoRunning]);

  useEffect(() => {
    if (
      dataSource === 'demo' &&
      demoRunning &&
      activeUnit.valveState === 'CLOSED'
    ) {
      setDemoRunning(false);
    }
  }, [dataSource, demoRunning, activeUnit.valveState]);

  function updateActiveUnit(updater: (unit: FilterUnit) => FilterUnit) {
    setCurrentState((prev) => ({
      ...prev,
      units: prev.units.map((u) =>
        u.id === activeUnit.id ? updater(u) : u
      ),
    }));
  }

  async function handleEnableSound() {
    if (!audioRef.current) return;
    const ok = await audioRef.current.enable();
    if (ok) {
      setSoundEnabled(true);
      setSoundMuted(false);
    }
  }

  async function handleTestSound() {
    if (!audioRef.current) return;
    await audioRef.current.playTestSound();
  }

  function handleToggleMute() {
    if (!audioRef.current) return;
    if (soundMuted) {
      audioRef.current.unmute();
      setSoundMuted(false);
    } else {
      audioRef.current.mute();
      setSoundMuted(true);
      if (dataSource === 'live' && connectionStatus === 'connected') {
        sendSerialChar('M');
      }
    }
  }

  function handleChangeDataSource(nextMode: DataSourceMode) {
    if (nextMode !== 'demo') {
      setDemoRunning(false);
    }
    setDataSource(nextMode);
  }

  function handleDemoStart() {
    if (activeUnit.valveState === 'CLOSED') return;
    setDemoRunning(true);
  }

  function handleDemoPause() {
    setDemoRunning(false);
  }

  function handleDemoReset() {
    setDemoRunning(false);
    const fresh = resetDemoState();
    setDemoState(fresh);
  }

  function handleSubmitTest(inlet: number, outlet: number, date: string) {
    updateActiveUnit((u) => applyTestReading(u, inlet, outlet, date));
  }

  function handleAddWaterUsed(litres: number) {
    updateActiveUnit((u) => addWaterUsed(u, litres));
  }

  function handleBookService(note: string) {
    updateActiveUnit((u) => createServiceRequest(u, note));
  }

  function handleToggleServiceStatus(requestId: string) {
    updateActiveUnit((u) => toggleServiceRequestStatus(u, requestId));
  }

  function handleReplaceCartridge() {
    updateActiveUnit((u) => replaceCartridge(u));
  }

  function handleChangeLanguage(language: Language) {
    setCurrentState((prev) => ({ ...prev, language }));
  }

  function handleChangeMode(mode: OperationMode) {
    setCurrentState((prev) => ({ ...prev, mode }));
  }

  function handleSelectUnit(unitId: string) {
    setCurrentState((prev) => ({ ...prev, activeUnitId: unitId }));
  }

  function handleAddUnit(name: string) {
    const newUnit = createSampleUnit(
      createEventId('unit'),
      name,
      getTodayIsoDate(),
      {
        litresUsedL: 0,
        inlet: null,
        outlet: null,
        lastTestDate: null,
        isExampleData: false,
      }
    );
    setCurrentState((prev) => ({
      ...prev,
      units: [...prev.units, newUnit],
      activeUnitId: newUnit.id,
    }));
  }

  function handleRenameUnit(unitId: string, newName: string) {
    setCurrentState((prev) => ({
      ...prev,
      units: prev.units.map((u) =>
        u.id === unitId ? { ...u, name: newName } : u
      ),
    }));
  }

  function handleDeleteUnit(unitId: string) {
    setCurrentState((prev) => {
      if (prev.units.length <= 1) return prev;
      const nextUnits = prev.units.filter((u) => u.id !== unitId);
      const nextActiveId =
        prev.activeUnitId === unitId ? nextUnits[0].id : prev.activeUnitId;
      return {
        ...prev,
        units: nextUnits,
        activeUnitId: nextActiveId,
      };
    });
  }

  function handleUpdateUnitSpecs(updates: {
    name: string;
    testedCapacityL: number;
    currentCapacityL: number;
    dailyUsageL: number;
    litresUsedL: number;
  }) {
    updateActiveUnit((u) => {
      const draft: FilterUnit = {
        ...u,
        ...updates,
        isExampleData: false,
        history: [
          {
            id: createEventId('spec'),
            timestamp: new Date().toISOString(),
            type: 'settings' as const,
            summary: `Updated unit specs: ${updates.currentCapacityL} L capacity, ${updates.dailyUsageL} L/day, ${updates.litresUsedL} L used.`,
          },
          ...u.history,
        ].slice(0, 200),
      };
      return withStatusTransitionAlert(u, draft);
    });
  }

  function handleResetData() {
    if (dataSource === 'demo') {
      handleDemoReset();
    } else {
      const fresh = resetLiveState();
      setLiveState(fresh);
    }
  }

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      dataSource={dataSource}
      onChangeDataSource={handleChangeDataSource}
      units={currentState.units}
      activeUnitId={activeUnit.id}
      onSelectUnit={handleSelectUnit}
      connectionStatus={connectionStatus}
      demoRunning={demoRunning}
      onDemoStart={handleDemoStart}
      onDemoPause={handleDemoPause}
      onDemoReset={handleDemoReset}
    >
      {activeTab === 'home' && (
        <HomeTab
          unit={activeUnit}
          mode={currentState.mode}
          dataSource={dataSource}
          vritra={vritraEval}
          mayastra={mayastraProj}
          onNavigate={setActiveTab}
        />
      )}

      {activeTab === 'vritra' && (
        <VritraTab
          unit={activeUnit}
          vritra={vritraEval}
          soundEnabled={soundEnabled}
          soundMuted={soundMuted}
          onEnableSound={handleEnableSound}
          onTestSound={handleTestSound}
          onToggleMute={handleToggleMute}
          onSubmitTest={handleSubmitTest}
          onAddWaterUsed={handleAddWaterUsed}
        />
      )}

      {activeTab === 'mayastra' && (
        <MayastraTab
          unit={activeUnit}
          mode={currentState.mode}
          vritra={vritraEval}
          mayastra={mayastraProj}
          urgencyList={urgencyList}
          onBookService={handleBookService}
          onToggleServiceStatus={handleToggleServiceStatus}
          onReplaceCartridge={handleReplaceCartridge}
          onSelectUnit={handleSelectUnit}
        />
      )}

      {activeTab === 'bali' && (
        <BaliTab
          unit={activeUnit}
          mode={currentState.mode}
          vritra={vritraEval}
          mayastra={mayastraProj}
          language={currentState.language}
          onChangeLanguage={handleChangeLanguage}
        />
      )}

      {activeTab === 'live-monitor' && (
        <LiveMonitorTab
          unit={activeUnit}
          vritra={vritraEval}
          dataSource={dataSource}
          connectionStatus={connectionStatus}
          demoRunning={demoRunning}
        />
      )}

      {activeTab === 'alerts' && <AlertsTab unit={activeUnit} />}

      {activeTab === 'history' && (
        <HistoryTab unit={activeUnit} vritra={vritraEval} />
      )}

      {activeTab === 'device' && (
        <DeviceTab
          connectionStatus={connectionStatus}
          serialSupported={serialSupported}
          serialError={serialError}
          serialLogs={serialLogs}
          lastPacketAt={lastPacketAt}
          onConnect={connectSerial}
          onDisconnect={() => disconnectSerial('Disconnected by user')}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsTab
          mode={currentState.mode}
          dataSource={dataSource}
          units={currentState.units}
          activeUnit={activeUnit}
          onChangeMode={handleChangeMode}
          onSelectUnit={handleSelectUnit}
          onAddUnit={handleAddUnit}
          onRenameUnit={handleRenameUnit}
          onDeleteUnit={handleDeleteUnit}
          onUpdateUnitSpecs={handleUpdateUnitSpecs}
          onResetData={handleResetData}
        />
      )}
    </AppShell>
  );
}
