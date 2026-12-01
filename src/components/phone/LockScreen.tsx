import { Camera, Fingerprint, Lock, Phone, Unlock } from 'lucide-react';
import type { LiveWeatherState } from '../../hooks/useRealNetworkStatus';
import { WALLPAPERS, type AppId, type PhoneSettingsState } from '../../types/phone';

interface LockScreenProps {
  settings: PhoneSettingsState;
  timeLabel: string;
  dateLabel: string;
  weather?: LiveWeatherState;
  onUnlock: (targetApp?: AppId) => void;
}

export function LockScreen({
  settings,
  timeLabel,
  dateLabel,
  weather,
  onUnlock,
}: LockScreenProps) {
  const isKore = settings.osStyle === 'kore';
  const wallpaper = WALLPAPERS[settings.wallpaperId] ?? WALLPAPERS['luma-silk'];
  const [hours, minutes] = timeLabel.split(':');
  const displayCity = weather?.city || settings.weatherCity;
  const tempLabel =
    weather?.tempC !== null && weather?.tempC !== undefined
      ? settings.weatherUnit === 'C'
        ? `${weather.tempC}°C`
        : `${Math.round((weather.tempC * 9) / 5 + 32)}°F`
      : '--';

  return (
    <div className="relative w-full h-full flex flex-col justify-between text-white select-none overflow-hidden">
      <img
        src={wallpaper.url}
        alt={wallpaper.name}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover"
      />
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
          onClick={() => onUnlock('dialer')}
          aria-label="Open Phone from lock screen"
          className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-black/65 transition-colors cursor-pointer"
        >
          <Phone className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onUnlock()}
          className="group flex flex-col items-center gap-1.5 cursor-pointer"
        >
          <span className="w-12 h-12 rounded-full bg-white/15 backdrop-blur-md border border-white/35 flex items-center justify-center group-hover:bg-white/25 group-active:scale-95 transition-all">
            {isKore ? <Unlock className="w-5 h-5" /> : <Fingerprint className="w-6 h-6" />}
          </span>
          <span className="text-[10px] font-medium text-white/85">Tap to unlock</span>
        </button>

        <button
          type="button"
          onClick={() => onUnlock('camera')}
          aria-label="Open Camera from lock screen"
          className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-black/65 transition-colors cursor-pointer"
        >
          <Camera className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
