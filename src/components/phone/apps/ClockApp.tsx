import { useEffect, useRef, useState } from 'react';
import { Flag, Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  ACCENT_PALETTES,
  type PhoneAlarm,
  type PhoneSettingsState,
} from '../../../types/phone';

interface ClockAppProps {
  settings: PhoneSettingsState;
  alarms: PhoneAlarm[];
  onAddAlarm: (alarm: Omit<PhoneAlarm, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => void;
  onToggleAlarm: (id: string, enabled: boolean) => void;
  onDeleteAlarm: (id: string) => void;
}

function playChime(volume: number) {
  if (volume <= 0) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.value = (volume / 100) * 0.12;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
    setTimeout(() => ctx.close().catch(() => {}), 550);
  } catch {
    // Ignore audio context restriction
  }
}

export function ClockApp({
  settings,
  alarms,
  onAddAlarm,
  onToggleAlarm,
  onDeleteAlarm,
}: ClockAppProps) {
  const [tab, setTab] = useState<'alarm' | 'world' | 'stopwatch' | 'timer'>('alarm');
  const [newTime, setNewTime] = useState('08:00');
  const [newLabel, setNewLabel] = useState('');
  const [addingAlarm, setAddingAlarm] = useState(false);

  // Stopwatch state
  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const swRef = useRef<number | null>(null);

  // Timer state
  const [timerSec, setTimerSec] = useState(60);
  const [timerRemaining, setTimerRemaining] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);

  // World clock tick
  const [now, setNow] = useState(() => new Date());

  const isDark = settings.darkMode;
  const accent = ACCENT_PALETTES[settings.accentColor];

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!swRunning) return;
    const start = Date.now() - swMs;
    swRef.current = window.setInterval(() => {
      setSwMs(Date.now() - start);
    }, 50);
    return () => {
      if (swRef.current) window.clearInterval(swRef.current);
    };
  }, [swRunning]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerRemaining((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playChime(settings.volume);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, settings.volume]);

  const formatSw = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const min = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const sec = String(totalSec % 60).padStart(2, '0');
    const cs = String(Math.floor((ms % 1000) / 10)).padStart(2, '0');
    return `${min}:${sec}.${cs}`;
  };

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const formatZone = (tz: string) =>
    now.toLocaleTimeString([], { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false });

  return (
    <div
      className={`h-full flex flex-col ${
        isDark ? 'bg-[#0F131A] text-slate-100' : 'bg-white text-slate-900'
      }`}
    >
      <div className="px-4 pt-3 pb-2 border-b border-slate-200/70 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">Clock</h2>
          {tab === 'alarm' && (
            <button
              type="button"
              onClick={() => setAddingAlarm((v) => !v)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center gap-1 ${accent.primaryBg} text-white cursor-pointer`}
            >
              <Plus className="w-3 h-3" />
              <span>Alarm</span>
            </button>
          )}
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
          {(['alarm', 'world', 'stopwatch', 'timer'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`py-1 text-[10px] font-medium rounded-md capitalize cursor-pointer transition-colors ${
                tab === t
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto phone-scroll p-4">
        {tab === 'alarm' && (
          <div className="space-y-3">
            {addingAlarm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onAddAlarm({
                    time: newTime,
                    label: newLabel.trim() || 'Alarm',
                    enabled: true,
                    days: ['Mon', 'Wed', 'Fri'],
                  });
                  setNewLabel('');
                  setAddingAlarm(false);
                }}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex gap-2">
                  <input
                    type="time"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    required
                    className="px-2.5 py-1.5 text-xs font-mono rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                  <input
                    type="text"
                    placeholder="Label (e.g. Workout)"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    maxLength={60}
                    className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
                >
                  Save Alarm
                </button>
              </form>
            )}

            {alarms.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No alarms scheduled.
              </div>
            ) : (
              alarms.map((alarm) => (
                <div
                  key={alarm.id}
                  className="p-3.5 rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 flex items-center justify-between"
                >
                  <div>
                    <div className="font-mono text-2xl font-semibold tabular-nums leading-none">
                      {alarm.time}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {alarm.label || 'Alarm'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleAlarm(alarm.id, !alarm.enabled)}
                      aria-label={`Toggle alarm ${alarm.time}`}
                      className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                        alarm.enabled ? accent.primaryBg : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                          alarm.enabled ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAlarm(alarm.id)}
                      aria-label="Delete alarm"
                      className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'world' && (
          <div className="space-y-2.5">
            {[
              { city: 'San Francisco', tz: 'America/Los_Angeles', offset: 'UTC-8' },
              { city: 'New York', tz: 'America/New_York', offset: 'UTC-5' },
              { city: 'London', tz: 'Europe/London', offset: 'UTC+0' },
              { city: 'Tokyo', tz: 'Asia/Tokyo', offset: 'UTC+9' },
            ].map((item) => (
              <div
                key={item.city}
                className="p-3.5 rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-semibold">{item.city}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">{item.offset}</div>
                </div>
                <div className="font-mono text-xl font-semibold tabular-nums">
                  {formatZone(item.tz)}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'stopwatch' && (
          <div className="flex flex-col items-center pt-4 space-y-5">
            <div className="font-mono text-4xl font-semibold tabular-nums tracking-tight">
              {formatSw(swMs)}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSwRunning((r) => !r)}
                className={`px-4 py-2 rounded-full ${accent.primaryBg} text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer`}
              >
                {swRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{swRunning ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                disabled={!swRunning}
                onClick={() => setLaps((prev) => [swMs, ...prev])}
                className="px-3 py-2 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-medium disabled:opacity-40 flex items-center gap-1 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Lap</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSwRunning(false);
                  setSwMs(0);
                  setLaps([]);
                }}
                aria-label="Reset stopwatch"
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
            {laps.length > 0 && (
              <div className="w-full divide-y divide-slate-100 dark:divide-slate-800">
                {laps.map((lap, idx) => (
                  <div
                    key={`${lap}-${idx}`}
                    className="py-2 flex items-center justify-between text-xs font-mono tabular-nums"
                  >
                    <span className="text-slate-400">Lap {laps.length - idx}</span>
                    <span>{formatSw(lap)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'timer' && (
          <div className="flex flex-col items-center pt-4 space-y-5">
            <div className="font-mono text-4xl font-semibold tabular-nums tracking-tight">
              {formatTimer(timerRemaining)}
            </div>
            <div className="flex items-center gap-2">
              {[30, 60, 180, 300].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSec(sec);
                    setTimerRemaining(sec);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono tabular-nums cursor-pointer ${
                    timerSec === sec
                      ? `${accent.primaryBg} text-white`
                      : 'bg-slate-100 dark:bg-slate-800'
                  }`}
                >
                  {sec < 60 ? `${sec}s` : `${sec / 60}m`}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (timerRemaining === 0) setTimerRemaining(timerSec);
                  setTimerRunning((r) => !r);
                }}
                className={`px-5 py-2 rounded-full ${accent.primaryBg} text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer`}
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{timerRunning ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerRemaining(timerSec);
                }}
                className="px-3 py-2 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-medium cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
