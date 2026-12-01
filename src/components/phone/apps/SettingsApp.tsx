import {
  Battery,
  Check,
  HardDrive,
  Moon,
  Palette,
  Smartphone,
  Sun,
  Volume2,
} from 'lucide-react';
import {
  ACCENT_PALETTES,
  DEVICE_FINISHES,
  WALLPAPERS,
  type AccentColor,
  type DeviceFinish,
  type OsStyle,
  type PhoneSettingsState,
  type WallpaperId,
} from '../../../types/phone';

interface SettingsAppProps {
  settings: PhoneSettingsState;
  userEmail: string | null;
  onUpdateSettings: (partial: Partial<PhoneSettingsState>) => void;
}

export function SettingsApp({ settings, userEmail, onUpdateSettings }: SettingsAppProps) {
  const isDark = settings.darkMode;
  const accent = ACCENT_PALETTES[settings.accentColor];

  return (
    <div
      className={`h-full flex flex-col ${
        isDark ? 'bg-[#0F131A] text-slate-100' : 'bg-[#F8FAFC] text-slate-900'
      }`}
    >
      <div className="px-4 pt-3 pb-2.5 border-b border-slate-200/70 dark:border-slate-800">
        <h2 className="font-display text-base font-semibold">Settings</h2>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {userEmail ? `Synced to ${userEmail}` : 'Guest preview (sign in to save)'}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto phone-scroll p-3 space-y-3">
        {/* Android Skin Style */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Smartphone className={`w-4 h-4 ${accent.textClass}`} />
            <span>Android Style</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'pixel', label: 'Google Pixel', sub: 'Material You' },
                { id: 'samsung', label: 'Samsung Galaxy', sub: 'One UI' },
              ] as { id: OsStyle; label: string; sub: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ osStyle: opt.id })}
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
                    settings.accentColor === cId ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white' : ''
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
                    settings.deviceFinish === fId ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white' : ''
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
              Storage Used
            </span>
            <span className="font-mono tabular-nums font-semibold">42.6 / 256 GB</span>
          </div>
        </section>
      </div>
    </div>
  );
}
