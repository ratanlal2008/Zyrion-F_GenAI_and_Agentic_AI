import { useState } from 'react';
import { Check, Copy, Plug, Unplug } from 'lucide-react';
import type { ConnectionStatus, SerialLogEntry } from '../types/rudran';
import { ESP32_FIRMWARE_CODE } from '../lib/esp32Code';

interface DeviceTabProps {
  connectionStatus: ConnectionStatus;
  serialSupported: boolean;
  serialError: string | null;
  serialLogs: SerialLogEntry[];
  lastPacketAt: string | null;
  onConnect: () => void;
  onDisconnect: () => void;
}

export function DeviceTab({
  connectionStatus,
  serialSupported,
  serialError,
  serialLogs,
  lastPacketAt,
  onConnect,
  onDisconnect,
}: DeviceTabProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopyCode() {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(ESP32_FIRMWARE_CODE);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = ESP32_FIRMWARE_CODE;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(textarea);
        setCopied(ok);
        if (ok) {
          window.setTimeout(() => setCopied(false), 2000);
        }
      } catch {
        setCopied(false);
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-black">
          Device · ESP32 Web Serial
        </h1>
        <p className="text-sm text-neutral-600">
          Connect via USB Web Serial at 115200 baud. Reads{' '}
          <code className="font-mono text-xs bg-neutral-100 px-1.5 py-0.5 rounded">
            {'{"litres": total}'}
          </code>{' '}
          every second and sends S, W, X every 2 seconds (plus M when muted).
        </p>
      </div>

      {/* Connection Controls */}
      <section
        aria-label="Serial connection"
        className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-neutral-500">Connection status</p>
            <p className="text-lg font-semibold text-black">
              {connectionStatus === 'connected' ? 'Connected' : 'Disconnected'}
            </p>
            <p className="text-xs text-neutral-500 tabular-nums">
              115200 baud ·{' '}
              {lastPacketAt
                ? `Last packet ${new Date(lastPacketAt).toLocaleTimeString()}`
                : 'No packets received yet (times out after 10s without data)'}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!serialSupported || connectionStatus === 'connected'}
              onClick={onConnect}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Plug className="w-4 h-4" />
              <span>Connect</span>
            </button>

            <button
              type="button"
              disabled={connectionStatus !== 'connected'}
              onClick={onDisconnect}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-neutral-300 bg-white text-sm font-medium text-neutral-900 hover:border-black disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Unplug className="w-4 h-4" />
              <span>Disconnect</span>
            </button>
          </div>
        </div>

        {!serialSupported && (
          <p className="text-xs text-neutral-600 border-t border-neutral-100 pt-3">
            Web Serial is not available in this browser. Open Rudran in desktop
            Chrome or Edge over HTTPS or localhost to connect an ESP32 over USB.
          </p>
        )}

        {serialError && (
          <p
            role="alert"
            className="text-xs font-medium text-black border border-black rounded-lg px-3 py-2 bg-neutral-100"
          >
            {serialError}
          </p>
        )}
      </section>

      {/* Raw Data Stream */}
      <section
        aria-label="Raw serial data"
        className="rounded-xl border border-neutral-200 bg-white p-6 space-y-3"
      >
        <h2 className="text-base font-semibold text-black">Raw data</h2>
        <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 max-h-56 overflow-y-auto font-mono text-xs text-neutral-800 space-y-1">
          {serialLogs.length === 0 ? (
            <p className="text-neutral-500">
              No raw serial packets yet. Connect an ESP32 in LIVE mode to view
              streamed JSON and outgoing S/W/X/M commands.
            </p>
          ) : (
            serialLogs.map((entry) => (
              <div key={entry.id} className="flex gap-3 tabular-nums">
                <span className="text-neutral-400 shrink-0">
                  {entry.timestamp}
                </span>
                <span className="uppercase font-semibold w-7 shrink-0 text-neutral-700">
                  {entry.direction}
                </span>
                <span className="break-all">{entry.text}</span>
              </div>
            ))
          )}
        </div>
      </section>

      {/* ESP32 Firmware Code */}
      <section
        aria-label="ESP32 firmware code"
        className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-black">ESP32 code</h2>
            <p className="text-xs text-neutral-500">
              Flash onto your ESP32 to stream cumulative litres and receive
              valve/buzzer commands.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-black hover:border-black transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        <pre className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 overflow-x-auto text-xs font-mono text-neutral-900 leading-relaxed">
          <code>{ESP32_FIRMWARE_CODE}</code>
        </pre>
      </section>
    </div>
  );
}
