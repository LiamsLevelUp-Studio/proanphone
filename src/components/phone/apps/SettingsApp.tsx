import { useEffect, useState } from 'react';
import {
  Battery,
  Check,
  Cpu,
  HardDrive,
  LogIn,
  LogOut,
  Moon,
  Palette,
  Plane,
  RefreshCw,
  RotateCcw,
  Signal,
  Smartphone,
  Sun,
  Volume2,
  Wifi,
} from 'lucide-react';
import type { RealNetworkStatus } from '../../../hooks/useRealNetworkStatus';
import {
  ACCENT_PALETTES,
  DEVICE_FINISHES,
  WALLPAPERS,
  type AccentColor,
  type DeviceFinish,
  type OsStyle,
  type PhoneSettingsState,
  type UserProfile,
  type WallpaperId,
} from '../../../types/phone';

interface SettingsAppProps {
  settings: PhoneSettingsState;
  profile: UserProfile | null;
  network?: RealNetworkStatus;
  onUpdateSettings: (partial: Partial<PhoneSettingsState>) => void;
  onUpdateDisplayName: (name: string) => void;
  onRerunSetup: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function SettingsApp({
  settings,
  profile,
  network,
  onUpdateSettings,
  onUpdateDisplayName,
  onRerunSetup,
  onSignIn,
  onSignOut,
}: SettingsAppProps) {
  const [nameInput, setNameInput] = useState(profile?.displayName || '');
  const [savedName, setSavedName] = useState(false);

  useEffect(() => {
    setNameInput(profile?.displayName || '');
  }, [profile?.displayName]);

  const isDark = settings.darkMode;
  const accent = ACCENT_PALETTES[settings.accentColor];

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed || !profile) return;
    onUpdateDisplayName(trimmed);
    setSavedName(true);
    window.setTimeout(() => setSavedName(false), 1500);
  };

  return (
    <div
      className={`h-full flex flex-col ${
        isDark ? 'bg-[#0F131A] text-slate-100' : 'bg-[#F8FAFC] text-slate-900'
      }`}
    >
      <div className="px-4 pt-3 pb-2.5 border-b border-slate-200/70 dark:border-slate-800">
        <h2 className="font-display text-base font-semibold">Settings</h2>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
          {profile ? `Synced · ${profile.email}` : 'Temporary Guest Mode (No SIM)'}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto phone-scroll p-3 space-y-3">
        {/* SIM Card & Account */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Cpu className={`w-4 h-4 ${accent.textClass}`} />
              <span>SIM Card & Account</span>
            </div>
            <span
              className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                profile
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
              }`}
            >
              {profile ? 'Aura 5G Active' : 'No SIM'}
            </span>
          </div>

          {profile ? (
            <div className="space-y-2.5">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3 py-2 flex items-center justify-between">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">My Number</span>
                <span className="font-mono text-xs font-semibold tabular-nums">
                  {profile.phoneNumber}
                </span>
              </div>

              <form onSubmit={handleSaveName} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  maxLength={80}
                  placeholder="Caller display name"
                  className="flex-1 h-8 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none"
                />
                <button
                  type="submit"
                  className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold text-white ${accent.primaryBg} cursor-pointer`}
                >
                  {savedName ? 'Saved' : 'Save'}
                </button>
              </form>

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={onRerunSetup}
                  className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium flex items-center justify-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Re-run Setup</span>
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="h-8 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 text-[11px] font-medium flex items-center justify-center gap-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Sign in to activate your SIM card, claim a personal number, and text other users.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className={`w-full h-9 rounded-xl ${accent.primaryBg} text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In & Activate SIM</span>
              </button>
            </div>
          )}
        </section>

        {/* Wi-Fi & Real Internet */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Wifi className={`w-4 h-4 ${accent.textClass}`} />
              <span>Wi-Fi & Internet</span>
            </div>
            {network && (
              <button
                type="button"
                onClick={network.recheck}
                aria-label="Test internet connection"
                className="inline-flex items-center gap-1 text-[10px] text-blue-600 dark:text-blue-400 font-medium cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${network.checking ? 'animate-spin' : ''}`} />
                <span>
                  {!network.deviceOnline
                    ? 'Host Offline'
                    : network.latencyMs
                      ? `${network.latencyMs} ms`
                      : 'Online'}
                </span>
              </button>
            )}
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3 py-2 space-y-1 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Real Network</span>
              <span className="font-mono font-semibold tabular-nums truncate max-w-[165px]">
                {settings.airplaneMode
                  ? 'Airplane Mode'
                  : !network?.deviceOnline
                    ? 'Disconnected'
                    : [
                        network?.ispName,
                        network?.effectiveType?.toUpperCase(),
                        network?.downlinkMbps ? `${network.downlinkMbps} Mbps` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Connected'}
              </span>
            </div>
            {network?.weather?.city && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Detected Location</span>
                <span className="font-medium truncate max-w-[165px]">{network.weather.city}</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-medium min-w-0">
              <Wifi className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                Wi-Fi{network?.ispName ? ` (${network.ispName})` : ''}
              </span>
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ wifiEnabled: !settings.wifiEnabled, airplaneMode: false })
              }
              aria-label="Toggle Wi-Fi"
              className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                settings.wifiEnabled && !settings.airplaneMode
                  ? accent.primaryBg
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.wifiEnabled && !settings.airplaneMode ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-medium">
              <Signal className="w-3.5 h-3.5" />
              5G Mobile Data
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ cellularEnabled: !settings.cellularEnabled, airplaneMode: false })
              }
              aria-label="Toggle 5G Mobile Data"
              className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                settings.cellularEnabled && !settings.airplaneMode
                  ? accent.primaryBg
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.cellularEnabled && !settings.airplaneMode ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-medium">
              <Plane className="w-3.5 h-3.5" />
              Airplane Mode
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  airplaneMode: !settings.airplaneMode,
                  ...(settings.airplaneMode ? {} : { wifiEnabled: false, cellularEnabled: false }),
                })
              }
              aria-label="Toggle Airplane Mode"
              className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                settings.airplaneMode ? accent.primaryBg : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.airplaneMode ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </section>

        {/* OS Interface Style */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Smartphone className={`w-4 h-4 ${accent.textClass}`} />
            <span>OS Interface Style</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'luma', label: 'Luma Pure', sub: 'Minimal Adaptive' },
                { id: 'kore', label: 'KoreFlow', sub: 'Dual Prism & Edge' },
              ] as { id: OsStyle; label: string; sub: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    osStyle: opt.id,
                    wallpaperId: opt.id === 'kore' ? 'kore-prism' : 'luma-silk',
                  })
                }
                className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  settings.osStyle === opt.id
                    ? `${accent.softBg} border-current ${accent.textClass}`
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="text-xs font-semibold">{opt.label}</div>
                <div className="text-[10px] opacity-75">{opt.sub}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Wallpaper & Theme */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Palette className={`w-4 h-4 ${accent.textClass}`} />
            <span>Wallpaper & Palette</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(WALLPAPERS) as WallpaperId[]).map((wId) => {
              const wp = WALLPAPERS[wId];
              return (
                <button
                  key={wId}
                  type="button"
                  onClick={() => onUpdateSettings({ wallpaperId: wId })}
                  className={`relative aspect-[9/14] rounded-xl overflow-hidden border-2 cursor-pointer ${
                    settings.wallpaperId === wId
                      ? 'border-blue-600'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <img
                    src={wp.url}
                    alt={wp.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {settings.wallpaperId === wId && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-medium">Accent Color</span>
            <div className="flex items-center gap-1.5">
              {(Object.keys(ACCENT_PALETTES) as AccentColor[]).map((cId) => (
                <button
                  key={cId}
                  type="button"
                  aria-label={`Accent ${ACCENT_PALETTES[cId].label}`}
                  onClick={() => onUpdateSettings({ accentColor: cId })}
                  className={`w-6 h-6 rounded-full cursor-pointer ${
                    settings.accentColor === cId
                      ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white'
                      : ''
                  }`}
                  style={{ backgroundColor: ACCENT_PALETTES[cId].hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">Device Finish</span>
            <div className="flex items-center gap-1.5">
              {(Object.keys(DEVICE_FINISHES) as DeviceFinish[]).map((fId) => (
                <button
                  key={fId}
                  type="button"
                  aria-label={`Finish ${DEVICE_FINISHES[fId].label}`}
                  onClick={() => onUpdateSettings({ deviceFinish: fId })}
                  className={`w-6 h-6 rounded-full border border-slate-300 dark:border-slate-700 cursor-pointer ${
                    settings.deviceFinish === fId
                      ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white'
                      : ''
                  }`}
                  style={{ backgroundColor: DEVICE_FINISHES[fId].swatch }}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Display & Navigation */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-medium">
              {isDark ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              Dark Theme
            </span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
              aria-label="Toggle dark theme"
              className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                isDark ? accent.primaryBg : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  isDark ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">Navigation Bar</span>
            <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
              {(['gestures', 'buttons'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onUpdateSettings({ navMode: m })}
                  className={`px-2 py-1 text-[10px] font-medium rounded-md capitalize cursor-pointer ${
                    settings.navMode === m
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white'
                      : 'text-slate-500'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 text-xs">
            <span className="flex items-center gap-2 shrink-0">
              <Sun className="w-3.5 h-3.5" />
              Brightness
            </span>
            <input
              type="range"
              min={25}
              max={100}
              value={settings.brightness}
              onChange={(e) => onUpdateSettings({ brightness: Number(e.target.value) })}
              className="w-28 accent-blue-600 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-3 text-xs">
            <span className="flex items-center gap-2 shrink-0">
              <Volume2 className="w-3.5 h-3.5" />
              Volume
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={settings.volume}
              onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) })}
              className="w-28 accent-blue-600 cursor-pointer"
            />
          </label>
        </section>

        {/* System Specs */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
              <Battery className="w-3.5 h-3.5" />
              Battery Health
            </span>
            <span className="font-mono tabular-nums font-semibold">{settings.batteryLevel}%</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
              <HardDrive className="w-3.5 h-3.5" />
              AuraOS Build
            </span>
            <span className="font-mono tabular-nums font-semibold">42.6 / 256 GB</span>
          </div>
        </section>
      </div>
    </div>
  );
}
