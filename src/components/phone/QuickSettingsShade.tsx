import {
  Bluetooth,
  BellOff,
  ChevronUp,
  Flashlight,
  Moon,
  Plane,
  RotateCw,
  Settings,
  Signal,
  Sun,
  Volume2,
  Wifi,
} from 'lucide-react';
import type { RealNetworkStatus } from '../../hooks/useRealNetworkStatus';
import { ACCENT_PALETTES, type AppId, type PhoneSettingsState } from '../../types/phone';

interface QuickSettingsShadeProps {
  open: boolean;
  settings: PhoneSettingsState;
  timeLabel: string;
  dateLabel: string;
  simPhoneNumber: string | null;
  network?: RealNetworkStatus;
  onClose: () => void;
  onUpdateSettings: (partial: Partial<PhoneSettingsState>) => void;
  onOpenApp: (app: AppId) => void;
}

export function QuickSettingsShade({
  open,
  settings,
  timeLabel,
  dateLabel,
  simPhoneNumber,
  network,
  onClose,
  onUpdateSettings,
  onOpenApp,
}: QuickSettingsShadeProps) {
  const isKore = settings.osStyle === 'kore';
  const accent = ACCENT_PALETTES[settings.accentColor] ?? ACCENT_PALETTES.cobalt;

  const tiles = [
    {
      key: 'wifi',
      label: 'Wi-Fi',
      sub:
        settings.wifiEnabled && !settings.airplaneMode
          ? network && !network.deviceOnline
            ? 'No Internet'
            : network?.latencyMs
              ? `AuraHome · ${network.latencyMs}ms`
              : 'AuraHome_6E'
          : 'Off',
      active: settings.wifiEnabled && !settings.airplaneMode && (!network || network.deviceOnline),
      icon: Wifi,
      onClick: () =>
        onUpdateSettings({
          wifiEnabled: !settings.wifiEnabled,
          airplaneMode: false,
        }),
    },
    {
      key: 'cellular',
      label: '5G SIM',
      sub: !simPhoneNumber
        ? 'No SIM'
        : settings.cellularEnabled && !settings.airplaneMode
          ? network && !network.deviceOnline
            ? 'No Internet'
            : 'Aura 5G'
          : 'Off',
      active:
        Boolean(simPhoneNumber) &&
        settings.cellularEnabled &&
        !settings.airplaneMode &&
        (!network || network.deviceOnline),
      icon: Signal,
      onClick: () =>
        onUpdateSettings({
          cellularEnabled: !settings.cellularEnabled,
          airplaneMode: false,
        }),
    },
    {
      key: 'bluetooth',
      label: 'Bluetooth',
      sub: settings.bluetoothEnabled ? 'Buds Pro' : 'Off',
      active: settings.bluetoothEnabled,
      icon: Bluetooth,
      onClick: () => onUpdateSettings({ bluetoothEnabled: !settings.bluetoothEnabled }),
    },
    {
      key: 'flashlight',
      label: 'Flashlight',
      sub: settings.flashlightOn ? 'On' : 'Off',
      active: settings.flashlightOn,
      icon: Flashlight,
      onClick: () => onUpdateSettings({ flashlightOn: !settings.flashlightOn }),
    },
    {
      key: 'dnd',
      label: 'Do Not Disturb',
      sub: settings.dndEnabled ? 'Active' : 'Off',
      active: settings.dndEnabled,
      icon: BellOff,
      onClick: () => onUpdateSettings({ dndEnabled: !settings.dndEnabled }),
    },
    {
      key: 'dark',
      label: 'Dark Theme',
      sub: settings.darkMode ? 'On' : 'Off',
      active: settings.darkMode,
      icon: Moon,
      onClick: () => onUpdateSettings({ darkMode: !settings.darkMode }),
    },
    {
      key: 'rotate',
      label: 'Auto-rotate',
      sub: settings.autoRotate ? 'On' : 'Locked',
      active: settings.autoRotate,
      icon: RotateCw,
      onClick: () => onUpdateSettings({ autoRotate: !settings.autoRotate }),
    },
    {
      key: 'airplane',
      label: 'Airplane',
      sub: settings.airplaneMode ? 'On' : 'Off',
      active: settings.airplaneMode,
      icon: Plane,
      onClick: () =>
        onUpdateSettings({
          airplaneMode: !settings.airplaneMode,
          ...(settings.airplaneMode ? {} : { wifiEnabled: false, cellularEnabled: false }),
        }),
    },
  ];

  return (
    <div
      aria-hidden={!open}
      className={`absolute inset-0 z-30 flex flex-col transition-all duration-200 ease-out ${
        open
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 -translate-y-4 pointer-events-none'
      } ${
        isKore
          ? 'bg-slate-950/94 backdrop-blur-xl text-white'
          : 'bg-[#0F1218]/96 backdrop-blur-xl text-slate-100'
      }`}
    >
      <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-white/10">
        <div>
          <span className="font-mono tabular-nums text-base font-semibold">{timeLabel}</span>
          <span className="ml-2 text-xs text-slate-400">{dateLabel}</span>
          {simPhoneNumber && (
            <div className="text-[10px] font-mono text-emerald-400 mt-0.5 tabular-nums">
              SIM: {simPhoneNumber}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenApp('settings');
            }}
            aria-label="Open Settings"
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Settings"
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto phone-scroll p-4 space-y-4">
        {isKore ? (
          <>
            <div className="rounded-2xl bg-white/8 p-3.5 grid grid-cols-4 gap-2.5">
              {tiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <button
                    key={tile.key}
                    type="button"
                    onClick={tile.onClick}
                    className="flex flex-col items-center gap-1.5 text-center cursor-pointer group"
                  >
                    <span
                      className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                        tile.active
                          ? `${accent.primaryBg} text-white`
                          : 'bg-white/12 text-slate-300 group-hover:bg-white/20'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[10px] font-medium leading-tight text-slate-200 line-clamp-1">
                      {tile.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl bg-white/8 p-3.5 space-y-3">
              <label className="flex items-center gap-3 text-xs text-slate-300">
                <Sun className="w-4 h-4 shrink-0 text-amber-300" />
                <input
                  type="range"
                  min={25}
                  max={100}
                  value={settings.brightness}
                  onChange={(e) => onUpdateSettings({ brightness: Number(e.target.value) })}
                  className="w-full accent-blue-500 cursor-pointer"
                  aria-label="Screen brightness"
                />
                <span className="font-mono tabular-nums w-8 text-right">{settings.brightness}%</span>
              </label>

              <label className="flex items-center gap-3 text-xs text-slate-300">
                <Volume2 className="w-4 h-4 shrink-0 text-blue-300" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.volume}
                  onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) })}
                  className="w-full accent-blue-500 cursor-pointer"
                  aria-label="Media volume"
                />
                <span className="font-mono tabular-nums w-8 text-right">{settings.volume}%</span>
              </label>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-2xl bg-white/8 px-3.5 py-2.5 space-y-2.5">
              <label className="flex items-center gap-3 text-xs text-slate-200">
                <Sun className="w-4 h-4 shrink-0" />
                <input
                  type="range"
                  min={25}
                  max={100}
                  value={settings.brightness}
                  onChange={(e) => onUpdateSettings({ brightness: Number(e.target.value) })}
                  className="w-full accent-emerald-500 cursor-pointer"
                  aria-label="Display brightness"
                />
                <span className="font-mono tabular-nums w-8 text-right">{settings.brightness}%</span>
              </label>
              <label className="flex items-center gap-3 text-xs text-slate-200">
                <Volume2 className="w-4 h-4 shrink-0" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.volume}
                  onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) })}
                  className="w-full accent-emerald-500 cursor-pointer"
                  aria-label="Media volume"
                />
                <span className="font-mono tabular-nums w-8 text-right">{settings.volume}%</span>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {tiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <button
                    key={tile.key}
                    type="button"
                    onClick={tile.onClick}
                    className={`px-3.5 py-3 rounded-[20px] flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                      tile.active
                        ? `${accent.primaryBg} text-white`
                        : 'bg-white/10 text-slate-200 hover:bg-white/15'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{tile.label}</div>
                      <div className="text-[10px] opacity-80 truncate">{tile.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        <div className="space-y-2 pt-1">
          <div className="text-[11px] font-medium text-slate-400 px-1">Notifications</div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenApp('messages');
            }}
            className={`w-full text-left p-3 ${
              isKore ? 'rounded-2xl' : 'rounded-[22px]'
            } bg-white/8 hover:bg-white/12 transition-colors cursor-pointer`}
          >
            <div className="flex items-center justify-between text-[11px] text-slate-300">
              <span className="font-semibold">Messages</span>
              <span className="font-mono tabular-nums text-[10px] text-slate-400">SMS</span>
            </div>
            <p className="text-xs text-slate-200 mt-0.5 truncate">
              {simPhoneNumber
                ? `Active on ${simPhoneNumber} · Tap to text users`
                : 'Tap to open Messages'}
            </p>
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="py-3 flex justify-center cursor-pointer"
        aria-label="Collapse quick settings"
      >
        <span className="w-12 h-1 rounded-full bg-white/35" />
      </button>
    </div>
  );
}
