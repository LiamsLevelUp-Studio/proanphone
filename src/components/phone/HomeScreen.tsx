import { useState } from 'react';
import {
  Calculator,
  CalendarDays,
  Camera,
  Clock,
  CloudSun,
  Grid,
  Image as ImageIcon,
  MessageSquare,
  Music,
  NotebookPen,
  Phone,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react';
import {
  ACCENT_PALETTES,
  WALLPAPERS,
  type AppId,
  type PhoneAlarm,
  type PhoneSettingsState,
} from '../../types/phone';

interface HomeScreenProps {
  settings: PhoneSettingsState;
  timeLabel: string;
  dateLabel: string;
  alarms: PhoneAlarm[];
  onOpenApp: (app: AppId) => void;
}

interface AppItem {
  id: AppId;
  name: string;
  icon: typeof Phone;
  pixelBg: string;
  samsungBg: string;
}

const ALL_APPS: AppItem[] = [
  {
    id: 'dialer',
    name: 'Phone',
    icon: Phone,
    pixelBg: 'bg-emerald-600 text-white',
    samsungBg: 'bg-emerald-500 text-white',
  },
  {
    id: 'messages',
    name: 'Messages',
    icon: MessageSquare,
    pixelBg: 'bg-blue-600 text-white',
    samsungBg: 'bg-sky-500 text-white',
  },
  {
    id: 'contacts',
    name: 'Contacts',
    icon: Users,
    pixelBg: 'bg-indigo-600 text-white',
    samsungBg: 'bg-orange-500 text-white',
  },
  {
    id: 'camera',
    name: 'Camera',
    icon: Camera,
    pixelBg: 'bg-slate-800 text-white',
    samsungBg: 'bg-rose-500 text-white',
  },
  {
    id: 'gallery',
    name: 'Gallery',
    icon: ImageIcon,
    pixelBg: 'bg-amber-600 text-white',
    samsungBg: 'bg-pink-600 text-white',
  },
  {
    id: 'notes',
    name: 'Notes',
    icon: NotebookPen,
    pixelBg: 'bg-yellow-500 text-slate-950',
    samsungBg: 'bg-amber-500 text-white',
  },
  {
    id: 'clock',
    name: 'Clock',
    icon: Clock,
    pixelBg: 'bg-sky-600 text-white',
    samsungBg: 'bg-indigo-600 text-white',
  },
  {
    id: 'calculator',
    name: 'Calculator',
    icon: Calculator,
    pixelBg: 'bg-teal-600 text-white',
    samsungBg: 'bg-emerald-700 text-white',
  },
  {
    id: 'weather',
    name: 'Weather',
    icon: CloudSun,
    pixelBg: 'bg-cyan-600 text-white',
    samsungBg: 'bg-blue-500 text-white',
  },
  {
    id: 'calendar',
    name: 'Calendar',
    icon: CalendarDays,
    pixelBg: 'bg-blue-700 text-white',
    samsungBg: 'bg-teal-600 text-white',
  },
  {
    id: 'music',
    name: 'Music',
    icon: Music,
    pixelBg: 'bg-rose-600 text-white',
    samsungBg: 'bg-violet-600 text-white',
  },
  {
    id: 'settings',
    name: 'Settings',
    icon: Settings,
    pixelBg: 'bg-slate-700 text-white',
    samsungBg: 'bg-slate-600 text-white',
  },
];

const DOCK_IDS: AppId[] = ['dialer', 'messages', 'camera', 'gallery'];

export function HomeScreen({
  settings,
  timeLabel,
  dateLabel,
  alarms,
  onOpenApp,
}: HomeScreenProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [edgeOpen, setEdgeOpen] = useState(false);
  const [query, setQuery] = useState('');

  const isSamsung = settings.osStyle === 'samsung';
  const wallpaper = WALLPAPERS[settings.wallpaperId];
  const accent = ACCENT_PALETTES[settings.accentColor];
  const nextAlarm = alarms.find((a) => a.enabled);
  const gridApps = ALL_APPS.filter((a) => !DOCK_IDS.includes(a.id));
  const dockApps = ALL_APPS.filter((a) => DOCK_IDS.includes(a.id));

  const filteredDrawerApps = ALL_APPS.filter((app) =>
    app.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  const iconShape = isSamsung ? 'rounded-[15px]' : 'rounded-full';

  return (
    <div className="relative w-full h-full flex flex-col justify-between overflow-hidden select-none">
      {/* Wallpaper */}
      <img
        src={wallpaper.url}
        alt={wallpaper.name}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/45" />

      {/* Top Widget Zone */}
      <div className="relative z-10 px-4 pt-3">
        {isSamsung ? (
          /* Samsung One UI Weather & Clock Card */
          <div className="rounded-3xl bg-black/35 backdrop-blur-md border border-white/15 p-4 text-white flex items-center justify-between">
            <div>
              <div className="font-display text-3xl font-semibold tabular-nums leading-none">
                {timeLabel}
              </div>
              <div className="text-[11px] text-white/80 mt-1">{dateLabel}</div>
            </div>
            <button
              type="button"
              onClick={() => onOpenApp('weather')}
              className="text-right cursor-pointer hover:opacity-85 transition-opacity"
            >
              <div className="text-xl font-semibold tabular-nums">
                {settings.weatherUnit === 'C' ? '19°' : '66°'}
              </div>
              <div className="text-[10px] text-white/80">{settings.weatherCity}</div>
            </button>
          </div>
        ) : (
          /* Pixel At a Glance */
          <div className="px-1 pt-2 pb-1 text-white">
            <div className="text-sm font-semibold tracking-tight drop-shadow-sm">{dateLabel}</div>
            <div className="flex items-center gap-2 text-xs text-white/90 mt-1 drop-shadow-sm">
              <button
                type="button"
                onClick={() => onOpenApp('weather')}
                className="inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <CloudSun className="w-3.5 h-3.5" />
                <span className="tabular-nums">
                  {settings.weatherUnit === 'C' ? '19°C' : '66°F'} · {settings.weatherCity}
                </span>
              </button>
              {nextAlarm && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onOpenApp('clock')}
                    className="inline-flex items-center gap-1 hover:underline cursor-pointer tabular-nums"
                  >
                    <Clock className="w-3 h-3" />
                    {nextAlarm.time}
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Home App Grid */}
      <div className="relative z-10 px-4 grid grid-cols-4 gap-x-3 gap-y-4">
        {gridApps.map((app) => {
          const Icon = app.icon;
          return (
            <button
              key={app.id}
              type="button"
              onClick={() => onOpenApp(app.id)}
              className="flex flex-col items-center gap-1.5 group cursor-pointer"
            >
              <span
                className={`w-12 h-12 ${iconShape} ${
                  isSamsung ? app.samsungBg : app.pixelBg
                } shadow-md flex items-center justify-center group-hover:scale-105 group-active:scale-95 transition-transform duration-150`}
              >
                <Icon className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-medium text-white drop-shadow-sm truncate max-w-full">
                {app.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom Search + Dock */}
      <div className="relative z-10 px-4 pb-4 space-y-3">
        {/* Search / App Drawer Trigger */}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className={`w-full h-10 px-3.5 flex items-center justify-between text-xs transition-colors cursor-pointer ${
            isSamsung
              ? 'rounded-2xl bg-white/88 text-slate-800 shadow-sm'
              : 'rounded-full bg-white/90 text-slate-700 shadow-sm'
          }`}
        >
          <span className="flex items-center gap-2 font-medium">
            <Search className={`w-3.5 h-3.5 ${accent.textClass}`} />
            <span>{isSamsung ? 'Finder search & apps' : 'Search apps & phone'}</span>
          </span>
          <Grid className="w-3.5 h-3.5 opacity-70" />
        </button>

        {/* Dock */}
        <div
          className={`grid grid-cols-4 gap-3 px-2 py-2 ${
            isSamsung ? 'rounded-3xl bg-black/25 backdrop-blur-md' : ''
          }`}
        >
          {dockApps.map((app) => {
            const Icon = app.icon;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => onOpenApp(app.id)}
                className="flex flex-col items-center gap-1 group cursor-pointer"
              >
                <span
                  className={`w-12 h-12 ${iconShape} ${
                    isSamsung ? app.samsungBg : app.pixelBg
                  } shadow-md flex items-center justify-center group-hover:scale-105 group-active:scale-95 transition-transform duration-150`}
                >
                  <Icon className="w-5 h-5" />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Samsung Edge Panel Handle */}
      {isSamsung && (
        <button
          type="button"
          aria-label="Open Samsung Edge Panel"
          onClick={() => setEdgeOpen((prev) => !prev)}
          className="absolute right-0 top-1/3 z-20 w-1.5 h-16 rounded-l-full bg-white/60 hover:bg-white transition-colors cursor-pointer"
        />
      )}

      {/* Samsung Edge Panel Drawer */}
      {isSamsung && edgeOpen && (
        <div className="absolute right-2 top-20 z-30 w-20 rounded-3xl bg-slate-900/90 backdrop-blur-xl border border-white/15 p-2.5 flex flex-col items-center gap-3 shadow-xl">
          <button
            type="button"
            onClick={() => setEdgeOpen(false)}
            aria-label="Close Edge Panel"
            className="text-white/70 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          {(['calculator', 'notes', 'clock', 'settings'] as AppId[]).map((appId) => {
            const app = ALL_APPS.find((a) => a.id === appId)!;
            const Icon = app.icon;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => {
                  setEdgeOpen(false);
                  onOpenApp(app.id);
                }}
                className="flex flex-col items-center gap-1 cursor-pointer"
                title={app.name}
              >
                <span className={`w-10 h-10 rounded-[13px] ${app.samsungBg} flex items-center justify-center`}>
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-[9px] text-white/80">{app.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* App Drawer Modal */}
      {drawerOpen && (
        <div className="absolute inset-0 z-30 bg-[#0F131A]/95 backdrop-blur-xl text-white flex flex-col p-4">
          <div className="flex items-center gap-2 mb-4">
            <div className="flex-1 flex items-center gap-2 bg-white/10 rounded-full px-3 h-9">
              <Search className="w-3.5 h-3.5 text-slate-300" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search all apps..."
                className="w-full bg-transparent text-xs text-white placeholder:text-slate-400 focus:outline-none"
                autoFocus
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                setQuery('');
              }}
              aria-label="Close app drawer"
              className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-3 overflow-y-auto phone-scroll py-2">
            {filteredDrawerApps.map((app) => {
              const Icon = app.icon;
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setQuery('');
                    onOpenApp(app.id);
                  }}
                  className="flex flex-col items-center gap-1.5 cursor-pointer"
                >
                  <span
                    className={`w-12 h-12 ${iconShape} ${
                      isSamsung ? app.samsungBg : app.pixelBg
                    } flex items-center justify-center`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] text-slate-200 truncate max-w-full">
                    {app.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
