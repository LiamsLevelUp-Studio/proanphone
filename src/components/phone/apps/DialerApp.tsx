import { useEffect, useRef, useState } from 'react';
import {
  Delete,
  Mic,
  MicOff,
  Phone,
  PhoneCall,
  PhoneMissed,
  PhoneOff,
  Volume2,
} from 'lucide-react';
import {
  ACCENT_PALETTES,
  type CallLogEntry,
  type PhoneContact,
  type PhoneSettingsState,
  type SimDirectoryEntry,
} from '../../../types/phone';

interface DialerAppProps {
  settings: PhoneSettingsState;
  simPhoneNumber: string | null;
  contacts: PhoneContact[];
  simDirectory: SimDirectoryEntry[];
  initialNumber?: string;
}

const KEYPAD = [
  { digit: '1', sub: '' },
  { digit: '2', sub: 'ABC' },
  { digit: '3', sub: 'DEF' },
  { digit: '4', sub: 'GHI' },
  { digit: '5', sub: 'JKL' },
  { digit: '6', sub: 'MNO' },
  { digit: '7', sub: 'PQRS' },
  { digit: '8', sub: 'TUV' },
  { digit: '9', sub: 'WXYZ' },
  { digit: '*', sub: '' },
  { digit: '0', sub: '+' },
  { digit: '#', sub: '' },
];

const DTMF_FREQS: Record<string, [number, number]> = {
  '1': [697, 1209],
  '2': [697, 1336],
  '3': [697, 1477],
  '4': [770, 1209],
  '5': [770, 1336],
  '6': [770, 1477],
  '7': [852, 1209],
  '8': [852, 1336],
  '9': [852, 1477],
  '*': [941, 1209],
  '0': [941, 1336],
  '#': [941, 1477],
};

function playDtmf(digit: string, volume: number) {
  if (volume <= 0) return;
  const freqs = DTMF_FREQS[digit];
  if (!freqs) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const gain = ctx.createGain();
    gain.gain.value = (volume / 100) * 0.08;
    gain.connect(ctx.destination);

    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      osc.frequency.value = f;
      osc.connect(gain);
      osc.start();
      osc.stop(ctx.currentTime + 0.11);
    });
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 180);
  } catch {
    // Ignore audio restriction
  }
}

export function DialerApp({
  settings,
  simPhoneNumber,
  contacts,
  simDirectory,
  initialNumber = '',
}: DialerAppProps) {
  const [tab, setTab] = useState<'keypad' | 'recents'>('keypad');
  const [number, setNumber] = useState(initialNumber);
  const [activeCall, setActiveCall] = useState<{ name: string; phone: string } | null>(null);
  const [callSeconds, setCallSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [callLog, setCallLog] = useState<CallLogEntry[]>([
    { id: 'r1', name: 'Alex Rivera', phone: '+1 (555) 204-8192', type: 'incoming', timeLabel: '10:14' },
  ]);

  const timerRef = useRef<number | null>(null);
  const accent = ACCENT_PALETTES[settings.accentColor];
  const isDark = settings.darkMode;

  useEffect(() => {
    if (initialNumber) setNumber(initialNumber);
  }, [initialNumber]);

  useEffect(() => {
    if (!activeCall) {
      setCallSeconds(0);
      return;
    }
    timerRef.current = window.setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [activeCall]);

  const startCall = (targetNumber: string, targetName?: string) => {
    const clean = targetNumber.trim();
    if (!clean || settings.airplaneMode) return;
    const digits = clean.replace(/\D/g, '');
    const matchedContact = contacts.find((c) => c.phone.replace(/\D/g, '') === digits);
    const matchedSim = simDirectory.find((s) => s.phoneDigits.endsWith(digits.slice(-10)));
    const resolvedName =
      targetName || matchedContact?.name || matchedSim?.displayName || 'Unknown Caller';
    setActiveCall({ name: resolvedName, phone: clean });
    setCallLog((prev) => [
      {
        id: `call-${Date.now()}`,
        name: resolvedName,
        phone: clean,
        type: 'outgoing',
        timeLabel: 'Just now',
      },
      ...prev.slice(0, 14),
    ]);
  };

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  if (activeCall) {
    return (
      <div className="h-full flex flex-col justify-between bg-[#0B1220] text-white p-6">
        <div className="text-center pt-6">
          <div className="text-xs text-emerald-400 font-medium">
            {callSeconds < 2 ? 'Calling...' : 'Connected'}
          </div>
          <h3 className="mt-2 font-display text-2xl font-semibold">{activeCall.name}</h3>
          <p className="mt-1 font-mono text-xs text-slate-400 tabular-nums">{activeCall.phone}</p>
          <p className="mt-4 font-mono text-lg tabular-nums text-slate-200">
            {formatTimer(callSeconds)}
          </p>
        </div>

        <div className="space-y-6 pb-4">
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className={`py-3 rounded-2xl flex flex-col items-center gap-1.5 text-xs cursor-pointer transition-colors ${
                muted ? 'bg-white text-slate-900' : 'bg-white/10 text-white hover:bg-white/15'
              }`}
            >
              {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              <span>{muted ? 'Muted' : 'Mute'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSpeaker((s) => !s)}
              className={`py-3 rounded-2xl flex flex-col items-center gap-1.5 text-xs cursor-pointer transition-colors ${
                speaker ? 'bg-white text-slate-900' : 'bg-white/10 text-white hover:bg-white/15'
              }`}
            >
              <Volume2 className="w-5 h-5" />
              <span>Speaker</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveCall(null)}
            className="w-full h-12 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-medium text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <PhoneOff className="w-4 h-4" />
            <span>End Call</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`h-full flex flex-col ${
        isDark ? 'bg-[#0F131A] text-slate-100' : 'bg-white text-slate-900'
      }`}
    >
      <div className="px-4 pt-3 pb-2 border-b border-slate-200/70 dark:border-slate-800 space-y-1.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">Phone</h2>
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
            {(['keypad', 'recents'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md capitalize cursor-pointer transition-colors ${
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
        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
          {simPhoneNumber ? `My SIM: ${simPhoneNumber}` : 'Guest Mode · No SIM'}
        </div>
      </div>

      {tab === 'keypad' ? (
        <div className="flex-1 flex flex-col justify-between p-4">
          {settings.airplaneMode && (
            <div className="text-[11px] text-amber-600 dark:text-amber-400 text-center bg-amber-500/10 rounded-lg py-1.5 px-2">
              Airplane mode is on.
            </div>
          )}

          <div className="flex items-center justify-between px-2 py-2 min-h-[48px]">
            <input
              type="text"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              placeholder="Enter number"
              className="w-full text-center font-mono text-2xl font-semibold tracking-tight bg-transparent focus:outline-none tabular-nums"
            />
            {number && (
              <button
                type="button"
                onClick={() => setNumber((n) => n.slice(0, -1))}
                aria-label="Backspace digit"
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Delete className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5 px-2">
            {KEYPAD.map((key) => (
              <button
                key={key.digit}
                type="button"
                onClick={() => {
                  playDtmf(key.digit, settings.volume);
                  setNumber((n) => (n + key.digit).slice(0, 20));
                }}
                className={`h-12 flex flex-col items-center justify-center ${
                  settings.osStyle === 'kore' ? 'rounded-2xl' : 'rounded-full'
                } bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition-all cursor-pointer`}
              >
                <span className="font-mono text-lg font-semibold leading-none">{key.digit}</span>
                {key.sub && (
                  <span className="text-[8px] tracking-widest text-slate-500 dark:text-slate-400 mt-0.5">
                    {key.sub}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="pt-2 flex justify-center">
            <button
              type="button"
              disabled={!number.trim() || settings.airplaneMode}
              onClick={() => startCall(number)}
              className="w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white flex items-center justify-center shadow-md cursor-pointer transition-colors"
              aria-label="Start call"
            >
              <Phone className="w-5 h-5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto phone-scroll divide-y divide-slate-100 dark:divide-slate-800/80 px-4">
          {callLog.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => startCall(entry.phone, entry.name)}
              className="w-full py-3 flex items-center justify-between text-left hover:opacity-80 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className={`w-8 h-8 rounded-full ${accent.softBg} flex items-center justify-center shrink-0`}>
                  {entry.type === 'missed' ? (
                    <PhoneMissed className="w-4 h-4 text-rose-500" />
                  ) : (
                    <PhoneCall className={`w-4 h-4 ${accent.textClass}`} />
                  )}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{entry.name}</div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate tabular-nums">
                    {entry.phone}
                  </div>
                </div>
              </div>
              <span className="text-[10px] text-slate-400 font-mono tabular-nums shrink-0">
                {entry.timeLabel}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
