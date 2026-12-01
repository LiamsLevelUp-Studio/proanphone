import { useEffect, useState } from 'react';
import { Check, ChevronRight, Cpu, Moon, Palette, Smartphone, Sun } from 'lucide-react';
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
} from '../../types/phone';

interface SetupWizardProps {
  mode: 'welcome' | 'onboarding';
  profile: UserProfile | null;
  settings: PhoneSettingsState;
  authLoading: boolean;
  authError: string | null;
  onSignIn: () => void;
  onEnterGuest: () => void;
  onUpdateSettings: (partial: Partial<PhoneSettingsState>) => void;
  onCompleteSetup: (displayName: string) => Promise<void>;
  onSignOut: () => void;
}

export function SetupWizard({
  mode,
  profile,
  settings,
  authLoading,
  authError,
  onSignIn,
  onEnterGuest,
  onUpdateSettings,
  onCompleteSetup,
  onSignOut,
}: SetupWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [nameInput, setNameInput] = useState(profile?.displayName || '');
  const [finishing, setFinishing] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.displayName && !nameInput) {
      setNameInput(profile.displayName);
    }
  }, [profile?.displayName]);

  const isDark = settings.darkMode;
  const accent = ACCENT_PALETTES[settings.accentColor] ?? ACCENT_PALETTES.cobalt;

  if (mode === 'welcome') {
    return (
      <div
        className={`h-full flex flex-col justify-between p-6 select-none ${
          isDark
            ? 'bg-gradient-to-b from-[#0E131D] to-[#090C12] text-slate-100'
            : 'bg-gradient-to-b from-[#F8FAFC] to-[#EEF2F7] text-slate-900'
        }`}
      >
        <div className="pt-8 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center shadow-md">
            <Smartphone className="w-7 h-7" />
          </div>
          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            AuraOS · New Device
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Hello</h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-[250px] mx-auto">
            Sign in to activate your virtual SIM card, get your personal phone number, and set up
            your device.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">SIM Slot 1</span>
            <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
              Needs Activation
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Available Skins</span>
            <span className="font-medium">Luma Pure · KoreFlow</span>
          </div>
        </div>

        <div className="space-y-2.5 pb-2">
          {authError && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-[11px] text-rose-600 dark:text-rose-400 text-center">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={authLoading}
            onClick={onSignIn}
            className="w-full h-12 rounded-2xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <span>{authLoading ? 'Connecting...' : 'Sign in with Google & Activate SIM'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onEnterGuest}
            className="w-full h-10 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            Preview Without Saving (No SIM)
          </button>
        </div>
      </div>
    );
  }

  // Onboarding wizard for newly signed-in user
  const resolvedName = nameInput || profile?.displayName || 'Aura User';

  return (
    <div
      className={`h-full flex flex-col justify-between p-5 select-none ${
        isDark ? 'bg-[#0C1018] text-slate-100' : 'bg-[#F8FAFC] text-slate-900'
      }`}
    >
      {/* Progress Dots */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map((s) => (
            <span
              key={s}
              className={`h-1.5 rounded-full transition-all ${
                step === s
                  ? `w-6 ${accent.primaryBg}`
                  : step > s
                    ? 'w-3 bg-emerald-500'
                    : 'w-3 bg-slate-300 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          Sign Out
        </button>
      </div>

      {/* Step Content */}
      <div className="flex-1 overflow-y-auto phone-scroll py-4 space-y-4">
        {step === 1 && (
          <div className="space-y-4">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold">SIM Card Activated</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Your phone now has a live SIM number. Other users can text you at this number.
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div className="text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                Aura 5G · SIM Slot 1 Active
              </div>
              <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
                {profile?.phoneNumber || '+1 (555) 000-0000'}
              </div>
            </div>

            <label className="block space-y-1.5 pt-1">
              <span className="text-xs font-medium">Your Caller / Display Name</span>
              <input
                type="text"
                value={nameInput || profile?.displayName || ''}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={80}
                placeholder="Enter your name"
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-xl font-semibold">Choose Your OS Style</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Pick how icons, widgets, and quick settings look. You can change this anytime.
              </p>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  {
                    id: 'luma',
                    name: 'Luma Pure',
                    desc: 'Circular icons, stacked lock clock, At-a-Glance bar, and pill quick tiles.',
                  },
                  {
                    id: 'kore',
                    name: 'KoreFlow',
                    desc: 'Squircle icons, dual weather card, slide-out Edge Bar, and circular toggles.',
                  },
                ] as { id: OsStyle; name: string; desc: string }[]
              ).map((opt) => {
                const selected = settings.osStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        osStyle: opt.id,
                        wallpaperId: opt.id === 'kore' ? 'kore-prism' : 'luma-silk',
                      })
                    }
                    className={`w-full text-left rounded-2xl border p-4 transition-colors cursor-pointer ${
                      selected
                        ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-semibold">{opt.name}</span>
                      {selected && <Check className="w-4 h-4 text-blue-600" />}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-semibold">Look & Finish</h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Personalize your theme, wallpaper, and frame.
                </p>
              </div>
              <Palette className="w-5 h-5 text-slate-400" />
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
              <span className="flex items-center gap-2 text-xs font-medium">
                {isDark ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                {isDark ? 'Dark Theme' : 'Light Theme'}
              </span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ darkMode: !isDark })}
                className={`px-3 py-1 rounded-full text-[11px] font-medium cursor-pointer ${accent.primaryBg} text-white`}
              >
                Switch
              </button>
            </div>

            <div>
              <div className="text-[11px] font-medium text-slate-500 mb-1.5">Wallpaper</div>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(WALLPAPERS) as WallpaperId[]).map((wId) => {
                  const wp = WALLPAPERS[wId];
                  return (
                    <button
                      key={wId}
                      type="button"
                      onClick={() => onUpdateSettings({ wallpaperId: wId })}
                      className={`relative aspect-[9/14] rounded-xl overflow-hidden border-2 cursor-pointer ${
                        settings.wallpaperId === wId ? 'border-blue-600' : 'border-transparent opacity-80'
                      }`}
                    >
                      <img
                        src={wp.url}
                        alt={wp.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Accent</span>
              <div className="flex gap-2">
                {(Object.keys(ACCENT_PALETTES) as AccentColor[]).map((aId) => (
                  <button
                    key={aId}
                    type="button"
                    onClick={() => onUpdateSettings({ accentColor: aId })}
                    className={`w-6 h-6 rounded-full cursor-pointer ${
                      settings.accentColor === aId ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white' : ''
                    }`}
                    style={{ backgroundColor: ACCENT_PALETTES[aId].hex }}
                    aria-label={ACCENT_PALETTES[aId].label}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Chassis</span>
              <div className="flex gap-2">
                {(Object.keys(DEVICE_FINISHES) as DeviceFinish[]).map((fId) => (
                  <button
                    key={fId}
                    type="button"
                    onClick={() => onUpdateSettings({ deviceFinish: fId })}
                    className={`w-6 h-6 rounded-full border border-slate-300 dark:border-slate-700 cursor-pointer ${
                      settings.deviceFinish === fId ? 'ring-2 ring-offset-2 ring-blue-600' : ''
                    }`}
                    style={{ backgroundColor: DEVICE_FINISHES[fId].swatch }}
                    aria-label={DEVICE_FINISHES[fId].label}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {setupError && (
        <div className="mb-2 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-[11px] text-rose-600 dark:text-rose-400 text-center">
          {setupError}
        </div>
      )}

      {/* Bottom Wizard Navigation */}
      <div className="flex items-center justify-between gap-2 pt-2">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
            className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
          >
            Back
          </button>
        ) : (
          <div />
        )}

        {step < 3 ? (
          <button
            type="button"
            onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
            className={`px-5 py-2.5 rounded-xl ${accent.primaryBg} text-white text-xs font-semibold flex items-center gap-1 cursor-pointer`}
          >
            <span>Continue</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            disabled={finishing}
            onClick={async () => {
              setSetupError(null);
              setFinishing(true);
              try {
                await onCompleteSetup(resolvedName.trim() || 'Aura User');
              } catch (err) {
                console.error('Setup completion failed:', err);
                setSetupError('Could not save phone setup. Please try again.');
              } finally {
                setFinishing(false);
              }
            }}
            className={`px-5 py-2.5 rounded-xl ${accent.primaryBg} text-white text-xs font-semibold cursor-pointer disabled:opacity-50`}
          >
            {finishing ? 'Starting Phone...' : 'Start Using Phone'}
          </button>
        )}
      </div>
    </div>
  );
}
