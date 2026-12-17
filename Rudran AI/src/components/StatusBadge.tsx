import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import type { WaterStatus } from '../types/rudran';

export function getStatusPalette(status: WaterStatus) {
  if (status === 'SAFE') {
    return {
      card: 'bg-white border border-neutral-300',
      badge: 'border border-neutral-300 bg-white text-neutral-900',
      text: 'text-black',
      subtext: 'text-neutral-700',
      bar: 'bg-neutral-800',
      Icon: CheckCircle2,
    };
  }
  if (status === 'WARNING') {
    return {
      card: 'bg-neutral-50 border-2 border-dashed border-neutral-700',
      badge: 'border border-dashed border-neutral-700 bg-neutral-50 text-neutral-900',
      text: 'text-black',
      subtext: 'text-neutral-700',
      bar: 'bg-neutral-600',
      Icon: AlertTriangle,
    };
  }
  return {
    card: 'bg-neutral-100 border-2 border-solid border-black',
    badge: 'border-2 border-solid border-black bg-neutral-100 text-black',
    text: 'text-black',
    subtext: 'text-neutral-800',
    bar: 'bg-black',
    Icon: XCircle,
  };
}

interface StatusLabelProps {
  status: WaterStatus;
  compact?: boolean;
}

export function StatusLabel({ status, compact = false }: StatusLabelProps) {
  const { badge, Icon } = getStatusPalette(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap rounded-lg ${badge} ${
        compact ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm'
      }`}
    >
      <Icon className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} strokeWidth={2} />
      <span>{status}</span>
    </span>
  );
}
