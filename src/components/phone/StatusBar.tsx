import {
  Battery,
  BatteryCharging,
  Bluetooth,
  BellOff,
  Plane,
  Signal,
  Wifi,
  WifiOff,
  ChevronDown,
} from 'lucide-react';
import type { PhoneSettingsState } from '../../types/phone';

interface StatusBarProps {
  settings: PhoneSettingsState;
  timeLabel: string;
  isLocked: boolean;
  hasSim: boolean;
  deviceOnline?: boolean;
  charging?: boolean;
  onPullDown: () => void;
  lightForeground?: boolean;
}

export function StatusBar({
  settings,
  timeLabel,
  isLocked,
  hasSim,
  deviceOnline = true,
  charging = false,
  onPullDown,
  lightForeground = false,
}: StatusBarProps) {
  const isKore = settings.osStyle === 'kore';
  const textTone = lightForeground
    ? 'text-white'
    : settings.darkMode
      ? 'text-slate-100'
      : 'text-slate-900';

  return (
    <button
      type="button"
      onClick={onPullDown}
      title="Open Quick Settings"
      className={`w-full h-9 px-4 flex items-center justify-between text-[11px] font-medium select-none cursor-pointer transition-colors ${textTone}`}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="font-mono tabular-nums font-semibold tracking-tight">
          {isLocked && isKore ? (hasSim ? 'Aura 5G' : 'No SIM') : timeLabel}
        </span>
        {settings.dndEnabled && <BellOff className="w-3 h-3 opacity-85" />}
      </div>

      {/* Punch-hole camera */}
      <div className="w-3.5 h-3.5 rounded-full bg-black ring-1 ring-white/15 shrink-0 flex items-center justify-center">
        <div className="w-1.5 h-1.5 rounded-full bg-[#1a2238]" />
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {settings.airplaneMode ? (
          <Plane className="w-3.5 h-3.5" />
        ) : (
          <>
            {settings.bluetoothEnabled && <Bluetooth className="w-3 h-3 opacity-90" />}
            {settings.wifiEnabled && deviceOnline ? (
              <Wifi className="w-3.5 h-3.5" />
            ) : (
              <WifiOff className="w-3 h-3 opacity-60" />
            )}
            {settings.cellularEnabled && hasSim && (
              <span className="flex items-center gap-0.5">
                <Signal className="w-3.5 h-3.5" />
                {!isKore && <span className="text-[9px] font-bold">5G</span>}
              </span>
            )}
          </>
        )}
        <div className="flex items-center gap-0.5 pl-0.5">
          <span className="font-mono tabular-nums text-[10px] font-semibold">
            {settings.batteryLevel}%
          </span>
          {charging ? (
            <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
          ) : isKore ? (
            <span className="inline-flex items-center justify-center w-5 h-2.5 rounded-[3px] border border-current/60 p-[1px]">
              <span
                className="h-full bg-current rounded-[1px] block"
                style={{ width: `${Math.max(12, settings.batteryLevel)}%` }}
              />
            </span>
          ) : (
            <Battery className="w-3.5 h-3.5" />
          )}
        </div>
        <ChevronDown className="w-3 h-3 opacity-60" />
      </div>
    </button>
  );
}
