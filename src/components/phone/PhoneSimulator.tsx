import { useEffect, useState } from 'react';
import { ChevronLeft, Circle, Smartphone, Square, X } from 'lucide-react';
import {
  DEVICE_FINISHES,
  type AppId,
  type CalendarEvent,
  type GalleryPhoto,
  type PhoneAlarm,
  type PhoneContact,
  type PhoneNote,
  type PhoneSettingsState,
  type SimDirectoryEntry,
  type SmsThread,
  type UserProfile,
} from '../../types/phone';
import { useDevicePreferences } from '../../hooks/useDevicePreferences';
import { useRealNetworkStatus } from '../../hooks/useRealNetworkStatus';
import { StatusBar } from './StatusBar';
import { QuickSettingsShade } from './QuickSettingsShade';
import { LockScreen } from './LockScreen';
import { HomeScreen } from './HomeScreen';
import { SetupWizard } from './SetupWizard';
import { BrowserApp } from './apps/BrowserApp';
import { DialerApp } from './apps/DialerApp';
import { MessagesApp } from './apps/MessagesApp';
import { ContactsApp } from './apps/ContactsApp';
import { CameraApp, GalleryApp } from './apps/CameraGalleryApps';
import { NotesApp } from './apps/NotesApp';
import { ClockApp } from './apps/ClockApp';
import {
  CalculatorApp,
  CalendarApp,
  MusicApp,
  WeatherApp,
} from './apps/UtilityApps';
import { SettingsApp } from './apps/SettingsApp';

interface PhoneSimulatorProps {
  settings: PhoneSettingsState;
  profile: UserProfile | null;
  simDirectory: SimDirectoryEntry[];
  threads: SmsThread[];
  guestMode: boolean;
  authLoading: boolean;
  authError: string | null;
  activeApp: AppId;
  onChangeApp: (app: AppId) => void;
  onSignIn: () => void;
  onEnterGuest: () => void;
  onSignOut: () => void;
  onCompleteSetup: (displayName: string) => Promise<void>;
  onRerunSetup: () => void;
  onUpdateDisplayName: (name: string) => void;
  onUpdateSettings: (partial: Partial<PhoneSettingsState>) => void;
  notes: PhoneNote[];
  alarms: PhoneAlarm[];
  contacts: PhoneContact[];
  events: CalendarEvent[];
  photos: GalleryPhoto[];
  onAddNote: (note: Omit<PhoneNote, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateNote: (id: string, updates: Partial<Pick<PhoneNote, 'title' | 'body' | 'color' | 'pinned'>>) => void;
  onDeleteNote: (id: string) => void;
  onAddAlarm: (alarm: Omit<PhoneAlarm, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => void;
  onToggleAlarm: (id: string, enabled: boolean) => void;
  onDeleteAlarm: (id: string) => void;
  onAddContact: (c: Omit<PhoneContact, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => void;
  onToggleContactFavorite: (id: string, favorite: boolean) => void;
  onDeleteContact: (id: string) => void;
  onAddEvent: (evt: Omit<CalendarEvent, 'id' | 'ownerId' | 'createdAt'>) => void;
  onDeleteEvent: (id: string) => void;
  onCapturePhoto: (photo: Omit<GalleryPhoto, 'id' | 'ownerId' | 'createdAt'>) => void;
  onTogglePhotoFavorite: (id: string, favorite: boolean) => void;
  onDeletePhoto: (id: string) => void;
  onSyncPhotos?: () => Promise<void>;
}

export function PhoneSimulator({
  settings,
  profile,
  simDirectory,
  threads,
  guestMode,
  authLoading,
  authError,
  activeApp,
  onChangeApp,
  onSignIn,
  onEnterGuest,
  onSignOut,
  onCompleteSetup,
  onRerunSetup,
  onUpdateDisplayName,
  onUpdateSettings,
  notes,
  alarms,
  contacts,
  events,
  photos,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onAddAlarm,
  onToggleAlarm,
  onDeleteAlarm,
  onAddContact,
  onToggleContactFavorite,
  onDeleteContact,
  onAddEvent,
  onDeleteEvent,
  onCapturePhoto,
  onTogglePhotoFavorite,
  onDeletePhoto,
  onSyncPhotos,
}: PhoneSimulatorProps) {
  const [locked, setLocked] = useState(false);
  const [shadeOpen, setShadeOpen] = useState(false);
  const [recentsOpen, setRecentsOpen] = useState(false);
  const [recentApps, setRecentApps] = useState<AppId[]>(['messages', 'camera', 'notes']);
  const [volumeHud, setVolumeHud] = useState(false);
  const [dialTarget, setDialTarget] = useState('');
  const [msgTarget, setMsgTarget] = useState<SimDirectoryEntry | null>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (activeApp !== 'home') {
      setRecentApps((prev) => [activeApp, ...prev.filter((a) => a !== activeApp)].slice(0, 6));
    }
  }, [activeApp]);

  useEffect(() => {
    // Clear transient navigation targets when signed out
    if (!profile) {
      setMsgTarget(null);
      setDialTarget('');
      setLocked(false);
      setShadeOpen(false);
      setRecentsOpen(false);
    }
  }, [profile]);

  const finish = DEVICE_FINISHES[settings.deviceFinish] ?? DEVICE_FINISHES.obsidian;
  const isKore = settings.osStyle === 'kore';
  const { prefs, updatePrefs, resetPrefs } = useDevicePreferences(
    profile?.uid || null,
    settings.osStyle
  );

  const timeLabel = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: !prefs.use24Hour,
  });

  const dateLabel = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const hasSim = Boolean(profile?.phoneNumber);
  const phoneRadioOnline =
    !settings.airplaneMode && (settings.wifiEnabled || (settings.cellularEnabled && hasSim));
  const network = useRealNetworkStatus(phoneRadioOnline, settings.weatherCity);
  const showSetupWizard = (!profile && !guestMode) || Boolean(profile && !profile.setupComplete);

  useEffect(() => {
    if (!profile) return;
    const remoteWallPhotos = photos.filter(
      (p) => p.ownerId === profile.uid && Boolean(p.imageData) && p.capturedLabel?.startsWith('Wall:')
    );
    if (remoteWallPhotos.length === 0) return;

    const storageKey = `aura_applied_walls_${profile.uid}`;
    let appliedIds: string[] = [];
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) appliedIds = parsed.filter((x) => typeof x === 'string');
      }
    } catch {
      appliedIds = [];
    }

    const appliedSet = new Set(appliedIds);
    const newestUnapplied = remoteWallPhotos.find((p) => !appliedSet.has(p.id));
    if (!newestUnapplied || !newestUnapplied.imageData) return;

    const target =
      newestUnapplied.capturedLabel === 'Wall:Home'
        ? 'home'
        : newestUnapplied.capturedLabel === 'Wall:Lock'
          ? 'lock'
          : 'both';

    updatePrefs({
      customWallpaperMode: 'photo',
      ...(target === 'home' || target === 'both' ? { homePhotoUrl: newestUnapplied.imageData } : {}),
      ...(target === 'lock' || target === 'both' ? { lockPhotoUrl: newestUnapplied.imageData } : {}),
    });

    const mergedIds = Array.from(
      new Set([...appliedIds, ...remoteWallPhotos.map((p) => p.id)])
    ).slice(-100);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(mergedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [photos, profile, updatePrefs]);

  const triggerVolumeStep = (delta: number) => {
    onUpdateSettings({ volume: Math.min(100, Math.max(0, settings.volume + delta)) });
    setVolumeHud(true);
    window.setTimeout(() => setVolumeHud(false), 1400);
  };

  const openApp = (app: AppId) => {
    setRecentsOpen(false);
    setShadeOpen(false);
    setLocked(false);
    onChangeApp(app);
  };

  const renderApp = () => {
    switch (activeApp) {
      case 'dialer':
        return (
          <DialerApp
            settings={settings}
            simPhoneNumber={profile?.phoneNumber || null}
            contacts={contacts}
            simDirectory={simDirectory}
            initialNumber={dialTarget}
          />
        );
      case 'messages':
        return (
          <MessagesApp
            settings={settings}
            profile={profile}
            threads={threads}
            simDirectory={simDirectory}
            initialRecipient={msgTarget}
            onRequestSignIn={onSignIn}
          />
        );
      case 'contacts':
        return (
          <ContactsApp
            settings={settings}
            currentUid={profile?.uid || null}
            contacts={contacts}
            simDirectory={simDirectory}
            onAddContact={onAddContact}
            onToggleFavorite={onToggleContactFavorite}
            onDeleteContact={onDeleteContact}
            onCallContact={(phone) => {
              setDialTarget(phone);
              openApp('dialer');
            }}
            onMessageUser={(recipient) => {
              setMsgTarget(recipient);
              openApp('messages');
            }}
          />
        );
      case 'browser':
        return (
          <BrowserApp
            settings={settings}
            hasSim={hasSim}
            profileUid={profile?.uid || null}
            network={network}
            onUpdateSettings={onUpdateSettings}
          />
        );
      case 'camera':
        return (
          <CameraApp
            settings={settings}
            photos={photos}
            cameraAllowed={prefs.cameraPermissionEnabled}
            onCapturePhoto={onCapturePhoto}
            onOpenApp={openApp}
          />
        );
      case 'gallery':
        return (
          <GalleryApp
            settings={settings}
            photos={photos}
            isSignedIn={Boolean(profile)}
            onCapturePhoto={onCapturePhoto}
            onToggleFavorite={onTogglePhotoFavorite}
            onDeletePhoto={onDeletePhoto}
            onSetWallpaper={(imageUrl, target) =>
              updatePrefs({
                customWallpaperMode: 'photo',
                ...(target === 'home' || target === 'both' ? { homePhotoUrl: imageUrl } : {}),
                ...(target === 'lock' || target === 'both' ? { lockPhotoUrl: imageUrl } : {}),
              })
            }
            onOpenCamera={() => openApp('camera')}
            onSyncPhotos={onSyncPhotos}
            onSignIn={onSignIn}
          />
        );
      case 'notes':
        return (
          <NotesApp
            settings={settings}
            notes={notes}
            onAddNote={onAddNote}
            onUpdateNote={onUpdateNote}
            onDeleteNote={onDeleteNote}
          />
        );
      case 'clock':
        return (
          <ClockApp
            settings={settings}
            alarms={alarms}
            onAddAlarm={onAddAlarm}
            onToggleAlarm={onToggleAlarm}
            onDeleteAlarm={onDeleteAlarm}
          />
        );
      case 'calculator':
        return <CalculatorApp settings={settings} />;
      case 'weather':
        return (
          <WeatherApp
            settings={settings}
            network={network}
            onUpdateSettings={onUpdateSettings}
          />
        );
      case 'calendar':
        return (
          <CalendarApp
            settings={settings}
            events={events}
            onAddEvent={onAddEvent}
            onDeleteEvent={onDeleteEvent}
          />
        );
      case 'music':
        return <MusicApp settings={settings} />;
      case 'settings':
        return (
          <SettingsApp
            settings={settings}
            prefs={prefs}
            profile={profile}
            photos={photos}
            notesCount={notes.length}
            contactsCount={contacts.length}
            network={network}
            onUpdateSettings={onUpdateSettings}
            onUpdatePrefs={updatePrefs}
            onResetPrefs={resetPrefs}
            onUpdateDisplayName={onUpdateDisplayName}
            onRerunSetup={onRerunSetup}
            onOpenApp={openApp}
            onCapturePhoto={onCapturePhoto}
            onSyncPhotos={onSyncPhotos}
            onSignIn={onSignIn}
            onSignOut={onSignOut}
          />
        );
      default:
        return (
          <HomeScreen
            settings={settings}
            prefs={prefs}
            timeLabel={timeLabel}
            dateLabel={dateLabel}
            alarms={alarms}
            weather={network.weather}
            onOpenApp={openApp}
          />
        );
    }
  };

  return (
    <div className="relative mx-auto w-full max-w-[374px] select-none">
      {/* Flashlight glow */}
      {settings.flashlightOn && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 rounded-[56px] bg-amber-300/20 blur-xl"
        />
      )}

      {/* Physical Side Buttons (Volume & Power) */}
      <button
        type="button"
        onClick={() => triggerVolumeStep(10)}
        title="Volume Up"
        aria-label="Hardware Volume Up"
        className="hidden sm:block absolute -right-1.5 top-28 w-1.5 h-10 rounded-r bg-slate-600 hover:bg-slate-400 cursor-pointer transition-colors"
      />
      <button
        type="button"
        onClick={() => triggerVolumeStep(-10)}
        title="Volume Down"
        aria-label="Hardware Volume Down"
        className="hidden sm:block absolute -right-1.5 top-40 w-1.5 h-10 rounded-r bg-slate-600 hover:bg-slate-400 cursor-pointer transition-colors"
      />
      <button
        type="button"
        onClick={() => {
          if (showSetupWizard) return;
          setShadeOpen(false);
          setRecentsOpen(false);
          setLocked((l) => !l);
        }}
        title="Power / Lock Screen"
        aria-label="Hardware Power Button"
        className="hidden sm:block absolute -right-1.5 top-56 w-1.5 h-14 rounded-r bg-slate-700 hover:bg-slate-400 cursor-pointer transition-colors"
      />

      {/* Outer Phone Chassis */}
      <div
        className={`relative p-[10px] ${
          isKore ? 'rounded-[38px]' : 'rounded-[46px]'
        } ${finish.frameClass} ring-2 shadow-2xl transition-[border-radius,background-color] duration-200`}
      >
        {/* Inner Display Screen */}
        <div
          className={`relative h-[min(710px,calc(100vh-44px))] min-h-[580px] w-full ${
            isKore ? 'rounded-[30px]' : 'rounded-[36px]'
          } overflow-hidden bg-black flex flex-col ${
            prefs.fontScale === 'small'
              ? 'text-[12px]'
              : prefs.fontScale === 'large'
                ? 'text-[15px]'
                : ''
          } ${prefs.showLayoutBounds ? '[&_*]:outline [&_*]:outline-1 [&_*]:outline-cyan-400/25' : ''}`}
          style={{ filter: `brightness(${Math.max(45, settings.brightness) / 100})` }}
        >
          {/* Night Light Eye Comfort Tint */}
          {prefs.nightLight && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-50 bg-amber-500/18 mix-blend-multiply"
            />
          )}

          {/* Status Bar */}
          <div className="relative z-20 shrink-0 bg-black/25 backdrop-blur-sm">
            <StatusBar
              settings={settings}
              timeLabel={timeLabel}
              isLocked={locked}
              hasSim={hasSim}
              deviceOnline={network.deviceOnline}
              charging={prefs.chargingSimulated}
              lightForeground={
                locked ||
                (!showSetupWizard && (activeApp === 'home' || activeApp === 'camera')) ||
                settings.darkMode
              }
              onPullDown={() => {
                if (!showSetupWizard) setShadeOpen((o) => !o);
              }}
            />
          </div>

          {/* Main Screen Viewport */}
          <div className="relative flex-1 overflow-hidden">
            {authLoading && !profile && !guestMode ? (
              <div className="h-full bg-[#090C12] text-white flex flex-col items-center justify-center gap-3 p-6">
                <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center animate-pulse">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div className="font-display text-sm font-semibold tracking-tight">AuraOS</div>
                <div className="text-[11px] text-slate-400">Starting device...</div>
              </div>
            ) : locked && !showSetupWizard ? (
              <LockScreen
                settings={settings}
                prefs={prefs}
                timeLabel={timeLabel}
                dateLabel={dateLabel}
                weather={network.weather}
                onUnlock={(target) => {
                  setLocked(false);
                  if (target) onChangeApp(target);
                }}
              />
            ) : showSetupWizard ? (
              <SetupWizard
                mode={!profile ? 'welcome' : 'onboarding'}
                profile={profile}
                settings={settings}
                authLoading={authLoading}
                authError={authError}
                onSignIn={onSignIn}
                onEnterGuest={onEnterGuest}
                onUpdateSettings={onUpdateSettings}
                onCompleteSetup={onCompleteSetup}
                onSignOut={onSignOut}
              />
            ) : (
              renderApp()
            )}

            {/* Quick Settings Pull-Down Shade */}
            {!showSetupWizard && (
              <QuickSettingsShade
                open={shadeOpen}
                settings={settings}
                timeLabel={timeLabel}
                dateLabel={dateLabel}
                simPhoneNumber={profile?.phoneNumber || null}
                network={network}
                onClose={() => setShadeOpen(false)}
                onUpdateSettings={onUpdateSettings}
                onOpenApp={openApp}
              />
            )}

            {/* Recents / Multitasking Switcher */}
            {recentsOpen && !locked && !showSetupWizard && (
              <div className="absolute inset-0 z-30 bg-slate-950/92 backdrop-blur-xl text-white p-4 flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold">Recent Apps</span>
                  <button
                    type="button"
                    onClick={() => setRecentsOpen(false)}
                    aria-label="Close recents"
                    className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {recentApps.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
                    No recently opened apps
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto phone-scroll space-y-2.5">
                    {recentApps.map((app) => (
                      <div
                        key={app}
                        className="rounded-2xl bg-white/10 border border-white/10 p-3 flex items-center justify-between"
                      >
                        <button
                          type="button"
                          onClick={() => openApp(app)}
                          className="text-left flex-1 text-xs font-semibold capitalize cursor-pointer"
                        >
                          {app}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRecentApps((prev) => prev.filter((item) => item !== app))
                          }
                          aria-label={`Close ${app}`}
                          className="p-1 text-slate-400 hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Hardware Volume HUD */}
            {volumeHud && (
              <div className="absolute right-3 top-12 z-40 px-2.5 py-2 rounded-2xl bg-slate-900/90 text-white border border-white/15 shadow-lg flex flex-col items-center gap-1.5">
                <span className="font-mono text-[10px] tabular-nums">{settings.volume}%</span>
                <div className="w-1.5 h-16 rounded-full bg-white/20 overflow-hidden flex items-end">
                  <div
                    className="w-full bg-blue-400 transition-all"
                    style={{ height: `${settings.volume}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* System Navigation Bar (Gestures or 3-Button) */}
          {!locked && !showSetupWizard && (
            <div
              className={`relative z-20 h-9 shrink-0 flex items-center justify-around px-6 ${
                activeApp === 'home' || settings.darkMode || activeApp === 'camera'
                  ? 'bg-black/80 text-white/85'
                  : 'bg-white/95 text-slate-700 border-t border-slate-200/70'
              }`}
            >
              {settings.navMode === 'buttons' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (shadeOpen) setShadeOpen(false);
                      else if (recentsOpen) setRecentsOpen(false);
                      else onChangeApp('home');
                    }}
                    aria-label="Back"
                    className="p-2 hover:opacity-75 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShadeOpen(false);
                      setRecentsOpen(false);
                      onChangeApp('home');
                    }}
                    aria-label="Home"
                    className="p-2 hover:opacity-75 cursor-pointer"
                  >
                    <Circle className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShadeOpen(false);
                      setRecentsOpen((r) => !r);
                    }}
                    aria-label="Recents"
                    className="p-2 hover:opacity-75 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <div className="w-full flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setRecentsOpen((r) => !r)}
                    className="text-[10px] opacity-65 hover:opacity-100 cursor-pointer"
                  >
                    Recents
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShadeOpen(false);
                      setRecentsOpen(false);
                      onChangeApp('home');
                    }}
                    aria-label="Gesture Home"
                    className="py-2 px-6 cursor-pointer"
                  >
                    <span className="block w-24 h-1 rounded-full bg-current opacity-80" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocked(true)}
                    className="text-[10px] opacity-65 hover:opacity-100 cursor-pointer"
                  >
                    Lock
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
