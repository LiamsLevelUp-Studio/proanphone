import { useEffect, useRef, useState } from 'react';
import {
  CloudRain,
  CloudSun,
  Droplets,
  MapPin,
  Pause,
  Play,
  Plus,
  Search,
  SkipBack,
  SkipForward,
  Sun,
  Trash2,
  Wind,
} from 'lucide-react';
import type { RealNetworkStatus } from '../../../hooks/useRealNetworkStatus';
import {
  ACCENT_PALETTES,
  ALBUM_COVER_URL,
  type CalendarEvent,
  type PhoneSettingsState,
} from '../../../types/phone';

/* ---------------- CALCULATOR APP ---------------- */
function evaluateSafeExpression(expr: string): string {
  const sanitized = expr.replace(/[^0-9+\-*/().]/g, '');
  if (!sanitized) return '0';
  try {
    const tokens = sanitized.match(/(\d+\.?\d*|\.\d+|[+\-*/()])/g);
    if (!tokens) return 'Error';
    let idx = 0;

    const parseExpr = (): number => {
      let left = parseTerm();
      while (tokens[idx] === '+' || tokens[idx] === '-') {
        const op = tokens[idx++];
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseTerm = (): number => {
      let left = parseFactor();
      while (tokens[idx] === '*' || tokens[idx] === '/') {
        const op = tokens[idx++];
        const right = parseFactor();
        left = op === '*' ? left * right : right === 0 ? NaN : left / right;
      }
      return left;
    };

    const parseFactor = (): number => {
      if (tokens[idx] === '-') {
        idx++;
        return -parseFactor();
      }
      if (tokens[idx] === '(') {
        idx++;
        const val = parseExpr();
        if (tokens[idx] === ')') idx++;
        return val;
      }
      return parseFloat(tokens[idx++] || '0');
    };

    const result = parseExpr();
    if (!Number.isFinite(result)) return 'Error';
    return String(Number(result.toFixed(8)));
  } catch {
    return 'Error';
  }
}

export function CalculatorApp({ settings }: { settings: PhoneSettingsState }) {
  const [expr, setExpr] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const isDark = settings.darkMode;
  const accent = ACCENT_PALETTES[settings.accentColor];

  const buttons = [
    'C', '(', ')', '/',
    '7', '8', '9', '*',
    '4', '5', '6', '-',
    '1', '2', '3', '+',
    '0', '.', 'DEL', '=',
  ];

  const handlePress = (btn: string) => {
    if (btn === 'C') {
      setExpr('');
      return;
    }
    if (btn === 'DEL') {
      setExpr((prev) => prev.slice(0, -1));
      return;
    }
    if (btn === '=') {
      if (!expr) return;
      const result = evaluateSafeExpression(expr);
      setHistory((prev) => [`${expr} = ${result}`, ...prev.slice(0, 4)]);
      setExpr(result === 'Error' ? '' : result);
      return;
    }
    setExpr((prev) => (prev + btn).slice(0, 28));
  };

  return (
    <div
      className={`h-full flex flex-col justify-between p-4 ${
        isDark ? 'bg-[#0F131A] text-slate-100' : 'bg-white text-slate-900'
      }`}
    >
      <div className="space-y-1 text-right pt-2">
        {history.slice(0, 2).map((item, i) => (
          <div key={i} className="text-[11px] font-mono text-slate-400 tabular-nums truncate">
            {item}
          </div>
        ))}
        <div className="font-mono text-3xl font-semibold tabular-nums min-h-[42px] break-all">
          {expr || '0'}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {buttons.map((b) => {
          const isOp = ['/', '*', '-', '+', '='].includes(b);
          const isEqual = b === '=';
          return (
            <button
              key={b}
              type="button"
              onClick={() => handlePress(b)}
              className={`h-12 font-mono text-sm font-semibold ${
                settings.osStyle === 'kore' ? 'rounded-2xl' : 'rounded-full'
              } active:scale-95 transition-transform cursor-pointer ${
                isEqual
                  ? `${accent.primaryBg} text-white`
                  : isOp
                    ? `${accent.softBg} ${accent.textClass}`
                    : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {b}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- WEATHER APP ---------------- */
const CITY_WEATHER: Record<
  string,
  { tempC: number; condition: string; humidity: number; windKmh: number; uv: number; hourly: number[] }
> = {
  'San Francisco': {
    tempC: 19,
    condition: 'Partly Sunny',
    humidity: 62,
    windKmh: 18,
    uv: 5,
    hourly: [16, 18, 19, 20, 18, 15],
  },
  Tokyo: {
    tempC: 22,
    condition: 'Clear Skies',
    humidity: 54,
    windKmh: 11,
    uv: 6,
    hourly: [19, 21, 22, 23, 20, 18],
  },
  London: {
    tempC: 13,
    condition: 'Light Showers',
    humidity: 78,
    windKmh: 21,
    uv: 2,
    hourly: [11, 12, 13, 13, 12, 10],
  },
  'New York': {
    tempC: 17,
    condition: 'Crisp Breeze',
    humidity: 49,
    windKmh: 14,
    uv: 4,
    hourly: [14, 16, 17, 18, 15, 13],
  },
};

export function WeatherApp({
  settings,
  network,
  onUpdateSettings,
}: {
  settings: PhoneSettingsState;
  network?: RealNetworkStatus;
  onUpdateSettings: (partial: Partial<PhoneSettingsState>) => void;
}) {
  const [cityQuery, setCityQuery] = useState('');
  const [searchStatus, setSearchStatus] = useState<string | null>(null);

  const live = network?.weather;
  const fallback = CITY_WEATHER[settings.weatherCity] || CITY_WEATHER['San Francisco'];
  const tempC = live?.tempC !== null && live?.tempC !== undefined ? live.tempC : fallback.tempC;
  const condition = live?.tempC !== null && live?.tempC !== undefined ? live.condition : fallback.condition;
  const humidity = live?.humidity !== null && live?.humidity !== undefined ? live.humidity : fallback.humidity;
  const windKmh = live?.windKmh !== null && live?.windKmh !== undefined ? live.windKmh : fallback.windKmh;
  const displayCity = live?.city || settings.weatherCity;
  const hourly =
    live?.hourly && live.hourly.length > 0
      ? live.hourly
      : fallback.hourly.map((t, i) => ({ timeLabel: `${9 + i * 2}:00`, tempC: t }));

  const toUnit = (c: number) => (settings.weatherUnit === 'C' ? c : Math.round((c * 9) / 5 + 32));
  const isDark = settings.darkMode;

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityQuery.trim() || !network) return;
    setSearchStatus(null);
    const ok = await network.searchWeatherCity(cityQuery);
    if (!ok) {
      setSearchStatus('City not found.');
    } else {
      onUpdateSettings({ weatherCity: cityQuery.trim() });
      setCityQuery('');
    }
  };

  return (
    <div
      className={`h-full flex flex-col overflow-y-auto phone-scroll p-4 space-y-3.5 ${
        isDark
          ? 'bg-gradient-to-b from-[#0E1726] to-[#0B1018] text-white'
          : 'bg-gradient-to-b from-[#EFF6FF] to-white text-slate-900'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold truncate">{displayCity}</div>
          <div className="text-[10px] opacity-65">
            {live?.source === 'gps'
              ? 'GPS Live Weather'
              : live?.source === 'ip'
                ? 'Local Area Live Weather'
                : live?.source === 'search'
                  ? 'Live Forecast'
                  : 'Weather Forecast'}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {network && (
            <button
              type="button"
              onClick={network.useGpsLocation}
              title="Use exact GPS location"
              aria-label="Use exact GPS location"
              className="p-1.5 rounded-lg bg-slate-900/10 dark:bg-white/10 hover:opacity-80 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ weatherUnit: settings.weatherUnit === 'C' ? 'F' : 'C' })
            }
            className="px-2.5 py-1 rounded-lg bg-slate-900/10 dark:bg-white/10 font-mono text-xs font-semibold cursor-pointer"
          >
            °{settings.weatherUnit}
          </button>
        </div>
      </div>

      <form onSubmit={handleCitySearch} className="flex gap-1.5">
        <div className="flex-1 flex items-center gap-1.5 px-2.5 h-8 rounded-xl bg-black/5 dark:bg-white/10">
          <Search className="w-3.5 h-3.5 opacity-60 shrink-0" />
          <input
            type="text"
            value={cityQuery}
            onChange={(e) => setCityQuery(e.target.value)}
            placeholder="Search any city..."
            className="w-full bg-transparent text-xs focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="px-2.5 h-8 rounded-xl bg-blue-600 text-white text-[11px] font-medium cursor-pointer"
        >
          Go
        </button>
      </form>

      {searchStatus && <div className="text-[11px] text-rose-500">{searchStatus}</div>}

      <div className="py-2 flex items-center justify-between">
        <div>
          <div className="font-display text-5xl font-semibold tabular-nums">
            {toUnit(tempC)}°
          </div>
          <div className="text-xs font-medium opacity-80 mt-1">
            {live?.loading ? 'Updating live weather...' : condition}
          </div>
        </div>
        {condition.includes('Rain') || condition.includes('Shower') || condition.includes('Drizzle') ? (
          <CloudRain className="w-12 h-12 text-blue-500" />
        ) : (
          <CloudSun className="w-12 h-12 text-amber-500" />
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="p-2.5 rounded-2xl bg-black/5 dark:bg-white/8 text-center">
          <Droplets className="w-3.5 h-3.5 mx-auto text-blue-500" />
          <div className="mt-1 font-mono text-xs font-semibold tabular-nums">{humidity}%</div>
          <div className="text-[10px] opacity-70">Humidity</div>
        </div>
        <div className="p-2.5 rounded-2xl bg-black/5 dark:bg-white/8 text-center">
          <Wind className="w-3.5 h-3.5 mx-auto text-cyan-500" />
          <div className="mt-1 font-mono text-xs font-semibold tabular-nums">{windKmh} km/h</div>
          <div className="text-[10px] opacity-70">Wind</div>
        </div>
        <div className="p-2.5 rounded-2xl bg-black/5 dark:bg-white/8 text-center">
          <Sun className="w-3.5 h-3.5 mx-auto text-amber-500" />
          <div className="mt-1 font-mono text-xs font-semibold tabular-nums">
            {live?.country ? live.country.slice(0, 10) : 'Live'}
          </div>
          <div className="text-[10px] opacity-70">Region</div>
        </div>
      </div>

      <div className="p-3 rounded-2xl bg-black/5 dark:bg-white/8">
        <div className="text-[11px] font-medium opacity-75 mb-2.5">Hourly Forecast</div>
        <div className="grid grid-cols-6 gap-1 text-center">
          {hourly.map((slot, idx) => (
            <div key={idx} className="space-y-1">
              <div className="text-[10px] font-mono opacity-65 tabular-nums">
                {slot.timeLabel}
              </div>
              <div className="text-xs font-mono font-semibold tabular-nums">
                {toUnit(slot.tempC)}°
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- CALENDAR APP ---------------- */
export function CalendarApp({
  settings,
  events,
  onAddEvent,
  onDeleteEvent,
}: {
  settings: PhoneSettingsState;
  events: CalendarEvent[];
  onAddEvent: (evt: Omit<CalendarEvent, 'id' | 'ownerId' | 'createdAt'>) => void;
  onDeleteEvent: (id: string) => void;
}) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('10:00');
  const isDark = settings.darkMode;
  const accent = ACCENT_PALETTES[settings.accentColor];

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const monthLabel = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();

  const dayEvents = events.filter((e) => e.date === selectedDate);

  return (
    <div
      className={`h-full flex flex-col ${
        isDark ? 'bg-[#0F131A] text-slate-100' : 'bg-white text-slate-900'
      }`}
    >
      <div className="px-4 pt-3 pb-2 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
        <h2 className="font-display text-base font-semibold">Calendar</h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">{monthLabel}</span>
      </div>

      <div className="p-3">
        <div className="grid grid-cols-7 text-center text-[10px] text-slate-400 mb-1">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <div key={i}>{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const hasEvents = events.some((e) => e.date === dateStr);
            const isSelected = selectedDate === dateStr;
            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => setSelectedDate(dateStr)}
                className={`h-7 rounded-full text-[11px] font-mono tabular-nums flex flex-col items-center justify-center cursor-pointer transition-colors ${
                  isSelected
                    ? `${accent.primaryBg} text-white font-semibold`
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{dayNum}</span>
                {hasEvents && !isSelected && (
                  <span className={`w-1 h-1 rounded-full ${accent.primaryBg}`} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          onAddEvent({ title: title.trim(), date: selectedDate, time });
          setTitle('');
        }}
        className="px-3 pb-2 flex gap-1.5"
      >
        <input
          type="text"
          placeholder="Add event..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={100}
          className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-slate-800 focus:outline-none"
        />
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="px-1.5 py-1.5 text-[11px] font-mono rounded-lg bg-slate-100 dark:bg-slate-800"
        />
        <button
          type="submit"
          aria-label="Add event"
          className={`px-2.5 rounded-lg ${accent.primaryBg} text-white cursor-pointer`}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </form>

      <div className="flex-1 overflow-y-auto phone-scroll px-3 pb-3 space-y-1.5">
        {dayEvents.length === 0 ? (
          <div className="text-center text-[11px] text-slate-400 py-4">
            No events on {selectedDate}.
          </div>
        ) : (
          dayEvents.map((evt) => (
            <div
              key={evt.id}
              className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/70 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-medium truncate">{evt.title}</div>
                <div className="text-[10px] font-mono text-slate-400 tabular-nums">{evt.time}</div>
              </div>
              <button
                type="button"
                onClick={() => onDeleteEvent(evt.id)}
                aria-label="Delete event"
                className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ---------------- MUSIC PLAYER APP ---------------- */
const TRACKS = [
  { title: 'Warm Glass Horizon', artist: 'Aura Ambient', duration: 96, freqs: [220, 277.18, 329.63] },
  { title: 'Rain on Travertine', artist: 'Studio Session', duration: 120, freqs: [196, 246.94, 293.66] },
  { title: 'Twilight Telemetry', artist: 'Nordic Pulse', duration: 84, freqs: [261.63, 329.63, 392.0] },
];

export function MusicApp({ settings }: { settings: PhoneSettingsState }) {
  const [trackIdx, setTrackIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const track = TRACKS[trackIdx];
  const isDark = settings.darkMode;
  const accent = ACCENT_PALETTES[settings.accentColor];

  useEffect(() => {
    if (!playing) {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const gain = ctx.createGain();
        gain.gain.value = (settings.volume / 100) * 0.04;
        gain.connect(ctx.destination);
        track.freqs.forEach((f) => {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = f;
          osc.connect(gain);
          osc.start();
        });
        audioCtxRef.current = ctx;
        gainRef.current = gain;
      }
    } catch {
      // Ignore audio restriction
    }

    const timer = window.setInterval(() => {
      setElapsed((e) => {
        if (e + 1 >= track.duration) {
          setTrackIdx((i) => (i + 1) % TRACKS.length);
          return 0;
        }
        return e + 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(timer);
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [playing, trackIdx]);

  useEffect(() => {
    if (gainRef.current) {
      gainRef.current.gain.value = (settings.volume / 100) * 0.04;
    }
  }, [settings.volume]);

  const fmt = (sec: number) =>
    `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <div
      className={`h-full flex flex-col justify-between p-5 ${
        isDark ? 'bg-[#0F131A] text-slate-100' : 'bg-white text-slate-900'
      }`}
    >
      <div className="text-center">
        <div className="text-[11px] font-medium text-slate-400">Now Playing</div>
      </div>

      <div className="flex flex-col items-center space-y-4">
        <div className="w-44 h-44 rounded-2xl overflow-hidden shadow-md border border-slate-200 dark:border-slate-800">
          <img
            src={ALBUM_COVER_URL}
            alt={track.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="text-center">
          <h3 className="font-display text-base font-semibold">{track.title}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{track.artist}</p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <input
            type="range"
            min={0}
            max={track.duration}
            value={elapsed}
            onChange={(e) => setElapsed(Number(e.target.value))}
            aria-label="Track progress"
            className="w-full accent-blue-600 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] font-mono text-slate-400 tabular-nums mt-1">
            <span>{fmt(elapsed)}</span>
            <span>{fmt(track.duration)}</span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-6 pb-2">
          <button
            type="button"
            onClick={() => {
              setElapsed(0);
              setTrackIdx((i) => (i - 1 + TRACKS.length) % TRACKS.length);
            }}
            aria-label="Previous track"
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <SkipBack className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause music' : 'Play music'}
            className={`w-13 h-13 rounded-full ${accent.primaryBg} text-white flex items-center justify-center shadow-md cursor-pointer`}
          >
            {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setElapsed(0);
              setTrackIdx((i) => (i + 1) % TRACKS.length);
            }}
            aria-label="Next track"
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <SkipForward className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
