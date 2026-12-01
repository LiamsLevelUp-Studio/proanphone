import { useState } from 'react';
import { Camera, Delete, Fingerprint, Lock, Phone, Unlock, X } from 'lucide-react';
import type { DevicePreferences } from '../../hooks/useDevicePreferences';
import type { LiveWeatherState } from '../../hooks/useRealNetworkStatus';
import {
  GRADIENT_WALLPAPERS,
  WALLPAPERS,
  type AppId,
  type PhoneSettingsState,
} from '../../types/phone';

interface LockScreenProps {
  settings: PhoneSettingsState;
  prefs: DevicePreferences;
  timeLabel: string;
  dateLabel: string;
  weather?: LiveWeatherState;
  onUnlock: (targetApp?: AppId) => void;
}

export function LockScreen({
  settings,
  prefs,
  timeLabel,
  dateLabel,
  weather,
  onUnlock,
}: LockScreenProps) {
  const [pinEntryOpen, setPinEntryOpen] = useState(false);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState(false);
  const [pendingApp, setPendingApp] = useState<AppId | undefined>(undefined);

  const isKore = settings.osStyle === 'kore';
  const wallpaper = WALLPAPERS[settings.wallpaperId] ?? WALLPAPERS['luma-silk'];
  const customGradient =
    prefs.customWallpaperMode === 'gradient'
      ? GRADIENT_WALLPAPERS.find((g) => g.id === prefs.lockGradientId) || GRADIENT_WALLPAPERS[0]
      : null;
  const customPhoto =
    prefs.customWallpaperMode === 'photo' && prefs.lockPhotoUrl ? prefs.lockPhotoUrl : null;

  const [hours, minutes] = timeLabel.split(':');
  const displayCity = weather?.city || settings.weatherCity;
  const tempLabel =
    weather?.tempC !== null && weather?.tempC !== undefined
      ? settings.weatherUnit === 'C'
        ? `${weather.tempC}°C`
        : `${Math.round((weather.tempC * 9) / 5 + 32)}°F`
      : '--';

  const requestUnlock = (target?: AppId) => {
    if (prefs.screenLockType === 'pin') {
      setPendingApp(target);
      setEnteredPin('');
      setPinError(false);
      setPinEntryOpen(true);
      return;
    }
    onUnlock(target);
  };

  const handleDigit = (d: string) => {
    const next = (enteredPin + d).slice(0, 4);
    setEnteredPin(next);
    setPinError(false);
    if (next.length === 4) {
      if (next === prefs.lockPin) {
        setPinEntryOpen(false);
        setEnteredPin('');
        onUnlock(pendingApp);
      } else {
        setPinError(true);
        window.setTimeout(() => {
          setEnteredPin('');
          setPinError(false);
        }, 550);
      }
    }
  };

  return (
    <div className="relative w-full h-full flex flex-col justify-between text-white select-none overflow-hidden">
      {customPhoto ? (
        <img
          src={customPhoto}
          alt="Custom lock wallpaper"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : customGradient ? (
        <div
          className="absolute inset-0 w-full h-full"
          style={{ background: customGradient.background }}
        />
      ) : (
        <img
          src={wallpaper.url}
          alt={wallpaper.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/25 to-black/70" />

      <div className="relative z-10 pt-10 px-6 flex flex-col items-center text-center">
        {isKore ? (
          <>
            <Lock className="w-4 h-4 text-white/80 mb-3" />
            <div className="font-display text-6xl font-semibold tracking-tight tabular-nums leading-none">
              {timeLabel}
            </div>
            <div className="mt-2 text-xs font-medium text-white/85">{dateLabel}</div>
          </>
        ) : (
          <div className="w-full text-left pt-2">
            <div className="text-xs font-medium text-white/85">{dateLabel}</div>
            <div className="mt-3 font-display text-7xl font-semibold tracking-tight tabular-nums leading-[0.9] text-white/95">
              <div>{hours}</div>
              <div>{minutes}</div>
            </div>
            <div className="mt-4 text-xs text-white/80">
              {displayCity} · {weather?.condition || 'Live'} · {tempLabel}
            </div>
          </div>
        )}
      </div>

      <div className="relative z-10 pb-6 px-5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => requestUnlock('dialer')}
          aria-label="Open Phone from lock screen"
          className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-black/65 transition-colors cursor-pointer"
        >
          <Phone className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => requestUnlock()}
          className="group flex flex-col items-center gap-1.5 cursor-pointer"
        >
          <span className="w-12 h-12 rounded-full bg-white/15 backdrop-blur-md border border-white/35 flex items-center justify-center group-hover:bg-white/25 group-active:scale-95 transition-all">
            {prefs.screenLockType === 'pin' ? (
              <Lock className="w-5 h-5" />
            ) : isKore ? (
              <Unlock className="w-5 h-5" />
            ) : (
              <Fingerprint className="w-6 h-6" />
            )}
          </span>
          <span className="text-[10px] font-medium text-white/85">
            {prefs.screenLockType === 'pin' ? 'Enter PIN' : 'Tap to unlock'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => requestUnlock('camera')}
          aria-label="Open Camera from lock screen"
          className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-black/65 transition-colors cursor-pointer"
        >
          <Camera className="w-4 h-4" />
        </button>
      </div>

      {/* PIN Keypad Overlay */}
      {pinEntryOpen && (
        <div className="absolute inset-0 z-20 bg-slate-950/90 backdrop-blur-xl flex flex-col justify-between p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">Enter Device PIN</span>
            <button
              type="button"
              onClick={() => {
                setPinEntryOpen(false);
                setEnteredPin('');
              }}
              aria-label="Cancel PIN entry"
              className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col items-center gap-3">
            <div className="flex items-center gap-3">
              {[0, 1, 2, 3].map((idx) => (
                <span
                  key={idx}
                  className={`w-3.5 h-3.5 rounded-full border transition-all ${
                    pinError
                      ? 'bg-rose-500 border-rose-500'
                      : idx < enteredPin.length
                        ? 'bg-white border-white'
                        : 'border-white/40'
                  }`}
                />
              ))}
            </div>
            <div className="h-4 text-[11px] text-rose-400">
              {pinError ? 'Incorrect PIN' : ''}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-[240px] mx-auto w-full pb-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="h-13 rounded-full bg-white/10 hover:bg-white/20 text-lg font-mono font-semibold cursor-pointer active:scale-95 transition-transform"
              >
                {digit}
              </button>
            ))}
            <div />
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-13 rounded-full bg-white/10 hover:bg-white/20 text-lg font-mono font-semibold cursor-pointer active:scale-95 transition-transform"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setEnteredPin((p) => p.slice(0, -1))}
              aria-label="Backspace PIN"
              className="h-13 rounded-full flex items-center justify-center text-white/75 hover:text-white cursor-pointer"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
