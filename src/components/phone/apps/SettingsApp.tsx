import { useEffect, useMemo, useState } from 'react';
import {
  AppWindow,
  ArrowLeft,
  Battery,
  Bell,
  Bluetooth,
  Check,
  ChevronRight,
  Clock,
  Code2,
  Cpu,
  HardDrive,
  Info,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Moon,
  Palette,
  Phone,
  Plane,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Signal,
  Sliders,
  Smartphone,
  Sun,
  Upload,
  Volume2,
  Wifi,
  Zap,
} from 'lucide-react';
import type { DevicePreferences } from '../../../hooks/useDevicePreferences';
import type { RealNetworkStatus } from '../../../hooks/useRealNetworkStatus';
import { compressImageFileToDataUrl } from '../../../utils/imageImport';
import { RealPhoneTransferModal } from '../RealPhoneTransferModal';
import {
  ACCENT_PALETTES,
  DEVICE_FINISHES,
  GRADIENT_WALLPAPERS,
  SCENE_IMAGES,
  WALLPAPERS,
  type AccentColor,
  type AppId,
  type DeviceFinish,
  type GalleryPhoto,
  type OsStyle,
  type PhoneSettingsState,
  type UserProfile,
  type WallpaperId,
} from '../../../types/phone';

type SettingsPage =
  | 'root'
  | 'network'
  | 'devices'
  | 'apps'
  | 'notifications'
  | 'battery'
  | 'storage'
  | 'sound'
  | 'display'
  | 'wallpaper'
  | 'security'
  | 'location'
  | 'account'
  | 'system'
  | 'developer'
  | 'about';

interface SettingsAppProps {
  settings: PhoneSettingsState;
  prefs: DevicePreferences;
  profile: UserProfile | null;
  photos: GalleryPhoto[];
  notesCount: number;
  contactsCount: number;
  network?: RealNetworkStatus;
  onUpdateSettings: (partial: Partial<PhoneSettingsState>) => void;
  onUpdatePrefs: (partial: Partial<DevicePreferences>) => void;
  onResetPrefs: () => void;
  onUpdateDisplayName: (name: string) => void;
  onRerunSetup: () => void;
  onOpenApp: (app: AppId) => void;
  onCapturePhoto?: (photo: Omit<GalleryPhoto, 'id' | 'ownerId' | 'createdAt'>) => void;
  onSyncPhotos?: () => Promise<void>;
  onSignIn: () => void;
  onSignOut: () => void;
}

const PAIRED_BT_DEVICES = [
  { name: 'Aura Buds Pro', detail: 'Active · Battery 85%' },
  { name: 'Aura Watch 3', detail: 'Connected · 64%' },
  { name: 'Car Audio', detail: 'Media & calls' },
];

const INSTALLED_APPS_LIST: Array<{ id: AppId; name: string; perms: string }> = [
  { id: 'dialer', name: 'Phone', perms: 'SIM · Contacts · Call audio' },
  { id: 'messages', name: 'Messages', perms: 'SIM SMS · Notifications' },
  { id: 'browser', name: 'Browser', perms: 'Network · Local tabs' },
  { id: 'camera', name: 'Camera', perms: 'Camera · Photos' },
  { id: 'gallery', name: 'Photos', perms: 'Media storage · Wallpaper' },
  { id: 'contacts', name: 'Contacts', perms: 'SIM Directory · Contacts' },
  { id: 'notes', name: 'Notes', perms: 'Cloud sync' },
  { id: 'clock', name: 'Clock', perms: 'Alarms · Timer' },
  { id: 'weather', name: 'Weather', perms: 'Location · Network' },
  { id: 'calendar', name: 'Calendar', perms: 'Events · Reminders' },
  { id: 'music', name: 'Music', perms: 'Media audio' },
  { id: 'calculator', name: 'Calculator', perms: 'Local compute' },
];

const SEARCHABLE_INDEX: Array<{
  title: string;
  sub: string;
  keywords: string;
  page: SettingsPage;
}> = [
  { title: 'Wi-Fi & Internet', sub: 'Real network, latency, 5G SIM', keywords: 'wifi internet network dns', page: 'network' },
  { title: 'Hotspot & Tethering', sub: 'Portable Wi-Fi hotspot', keywords: 'hotspot tethering share', page: 'network' },
  { title: 'Airplane mode', sub: 'Disable wireless radios', keywords: 'airplane flight offline', page: 'network' },
  { title: 'Bluetooth & Paired Devices', sub: 'Aura Buds Pro, Quick Share', keywords: 'bluetooth earbuds watch pair', page: 'devices' },
  { title: 'Installed Apps & Cache', sub: 'Permissions and app cache', keywords: 'apps cache clear permissions', page: 'apps' },
  { title: 'Notifications & DND', sub: 'Do Not Disturb, lock screen alerts', keywords: 'notifications dnd bubbles dots', page: 'notifications' },
  { title: 'Battery & Charging', sub: 'Battery Saver, app usage', keywords: 'battery power saver charge', page: 'battery' },
  { title: 'Storage & Space', sub: '256 GB internal storage breakdown', keywords: 'storage space memory gb', page: 'storage' },
  { title: 'Sound & Vibration', sub: 'Media, call, alarm, ringtones', keywords: 'sound volume ringtone vibrate haptic', page: 'sound' },
  { title: 'Brightness & Dark Theme', sub: 'Display, Night Light, Font size', keywords: 'brightness dark theme light night display font', page: 'display' },
  { title: 'Navigation Mode', sub: 'Gestures or 3-button bar', keywords: 'navigation gestures buttons bar', page: 'display' },
  { title: 'Wallpaper & Style', sub: 'Wallpapers, photos upload, accent colors, grid', keywords: 'wallpaper photo upload background style theme accent icon grid', page: 'wallpaper' },
  { title: 'OS Skin & Device Finish', sub: 'Luma Pure vs KoreFlow, chassis color', keywords: 'luma kore os skin finish chassis', page: 'wallpaper' },
  { title: 'Screen Lock & PIN', sub: 'Fingerprint, 4-digit PIN, privacy', keywords: 'pin lock security password fingerprint privacy camera', page: 'security' },
  { title: 'Location Services', sub: 'City detection & GPS accuracy', keywords: 'location gps city weather', page: 'location' },
  { title: 'SIM Card & Account', sub: 'Phone number, caller name, sign out', keywords: 'sim number account profile sign out', page: 'account' },
  { title: '24-Hour Clock & System', sub: 'Date & time, setup wizard, reset', keywords: 'time clock 24 hour language reset setup', page: 'system' },
  { title: 'About Phone', sub: 'Device name, AuraOS 15, build number', keywords: 'about device model version build developer', page: 'about' },
];

function playRingtonePreview(name: DevicePreferences['ringtone'], volume: number) {
  if (name === 'Silent' || volume <= 0) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes =
      name === 'Glass Chime'
        ? [523.25, 659.25, 783.99]
        : name === 'Nordic Pulse'
          ? [392.0, 493.88, 587.33]
          : [440, 554.37, 659.25];
    const gain = ctx.createGain();
    gain.gain.value = Math.min(0.08, (volume / 100) * 0.08);
    gain.connect(ctx.destination);
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.connect(gain);
      const t = ctx.currentTime + idx * 0.11;
      osc.start(t);
      osc.stop(t + 0.12);
    });
    window.setTimeout(() => ctx.close().catch(() => {}), 550);
  } catch {
    // Ignore audio context block
  }
}


function AndroidSwitch({
  checked,
  onToggle,
  label,
  activeClass,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
  activeClass: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-pressed={checked}
      className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
        checked ? activeClass : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export function SettingsApp({
  settings,
  prefs,
  profile,
  photos,
  notesCount,
  contactsCount,
  network,
  onUpdateSettings,
  onUpdatePrefs,
  onResetPrefs,
  onUpdateDisplayName,
  onRerunSetup,
  onOpenApp,
  onCapturePhoto,
  onSyncPhotos,
  onSignIn,
  onSignOut,
}: SettingsAppProps) {
  const [page, setPage] = useState<SettingsPage>('root');
  const [searchQuery, setSearchQuery] = useState('');
  const [nameInput, setNameInput] = useState(profile?.displayName || '');
  const [savedName, setSavedName] = useState(false);
  const [pinInput, setPinInput] = useState(prefs.lockPin);
  const [pinSavedMsg, setPinSavedMsg] = useState<string | null>(null);
  const [deviceNameInput, setDeviceNameInput] = useState(prefs.deviceName);
  const [btScanning, setBtScanning] = useState(false);
  const [buildTapCount, setBuildTapCount] = useState(0);
  const [devToast, setDevToast] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [wallpaperTarget, setWallpaperTarget] = useState<'both' | 'home' | 'lock'>('both');
  const [phoneImportOpen, setPhoneImportOpen] = useState(false);
  const [wallpaperNotice, setWallpaperNotice] = useState<string | null>(null);

  useEffect(() => {
    setNameInput(profile?.displayName || '');
  }, [profile?.displayName]);

  useEffect(() => {
    setDeviceNameInput(prefs.deviceName);
  }, [prefs.deviceName]);

  const isDark = settings.darkMode;
  const isKore = settings.osStyle === 'kore';
  const accent = ACCENT_PALETTES[settings.accentColor] ?? ACCENT_PALETTES.cobalt;

  const cardClass = isKore
    ? 'rounded-3xl bg-white dark:bg-[#171C26] border border-slate-200/70 dark:border-slate-800/80 overflow-hidden'
    : 'rounded-2xl bg-white dark:bg-[#151A23] border border-slate-200/80 dark:border-slate-800/80 overflow-hidden';

  const totalCacheMb = useMemo(
    () => Object.values(prefs.appCachesMb).reduce((acc, v) => acc + v, 0),
    [prefs.appCachesMb]
  );

  const storageUsedGb = useMemo(() => {
    const baseSystemGb = 18.4;
    const appsGb = 16.2;
    const photosGb = Math.max(0.1, photos.length * 0.14);
    const dataGb = (notesCount * 0.01 + contactsCount * 0.005 + totalCacheMb / 1024);
    return Number((baseSystemGb + appsGb + photosGb + dataGb).toFixed(1));
  }, [photos.length, notesCount, contactsCount, totalCacheMb]);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed || !profile) return;
    onUpdateDisplayName(trimmed);
    setSavedName(true);
    window.setTimeout(() => setSavedName(false), 1500);
  };

  const applyUploadedPhoto = (dataUrl: string, fileName: string, target: 'both' | 'home' | 'lock') => {
    onCapturePhoto?.({
      title: fileName || 'Wallpaper Photo',
      lens: '1x',
      filter: 'natural',
      scene: 'upload',
      favorite: false,
      capturedLabel: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      imageData: dataUrl,
    });
    onUpdatePrefs({
      customWallpaperMode: 'photo',
      ...(target === 'home' || target === 'both' ? { homePhotoUrl: dataUrl } : {}),
      ...(target === 'lock' || target === 'both' ? { lockPhotoUrl: dataUrl } : {}),
    });
    setWallpaperNotice(
      target === 'both'
        ? 'Applied to Home & Lock screen!'
        : target === 'home'
          ? 'Applied to Home screen!'
          : 'Applied to Lock screen!'
    );
    window.setTimeout(() => setWallpaperNotice(null), 2600);
  };

  const handleUploadWallpaper = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 48) || 'Wallpaper Photo';
      applyUploadedPhoto(dataUrl, cleanName, wallpaperTarget);
    } catch {
      setWallpaperNotice('Could not read that image. Try a JPG or PNG photo.');
    }
  };

  const applyGradientWallpaper = (gradId: string) => {
    onUpdatePrefs({
      customWallpaperMode: 'gradient',
      ...(wallpaperTarget === 'home' || wallpaperTarget === 'both' ? { homeGradientId: gradId } : {}),
      ...(wallpaperTarget === 'lock' || wallpaperTarget === 'both' ? { lockGradientId: gradId } : {}),
    });
  };

  const applyBuiltinWallpaper = (wId: WallpaperId) => {
    onUpdateSettings({ wallpaperId: wId });
    onUpdatePrefs({
      customWallpaperMode: 'builtin',
      homePhotoUrl: null,
      lockPhotoUrl: null,
    });
  };

  const getMiniPreviewStyle = (screen: 'home' | 'lock') => {
    if (prefs.customWallpaperMode === 'photo') {
      const photoUrl = screen === 'home' ? prefs.homePhotoUrl : prefs.lockPhotoUrl;
      if (photoUrl) {
        return {
          backgroundImage: `url("${photoUrl}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        };
      }
    }
    if (prefs.customWallpaperMode === 'gradient') {
      const gId = screen === 'home' ? prefs.homeGradientId : prefs.lockGradientId;
      const grad = GRADIENT_WALLPAPERS.find((g) => g.id === gId) || GRADIENT_WALLPAPERS[0];
      return { background: grad.background };
    }
    const wp = WALLPAPERS[settings.wallpaperId] ?? WALLPAPERS['luma-silk'];
    return {
      backgroundImage: `url("${wp.url}")`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    };
  };

  const handleBuildTap = () => {
    if (prefs.developerMode) {
      setDevToast('No need, you are already a developer.');
      window.setTimeout(() => setDevToast(null), 1800);
      return;
    }
    const next = buildTapCount + 1;
    setBuildTapCount(next);
    if (next >= 7) {
      onUpdatePrefs({ developerMode: true });
      setDevToast('You are now a developer!');
      setBuildTapCount(0);
      window.setTimeout(() => setDevToast(null), 2400);
    } else if (next >= 3) {
      setDevToast(`You are now ${7 - next} steps away from being a developer.`);
      window.setTimeout(() => setDevToast(null), 1400);
    }
  };

  const rootCategories: Array<{
    id: SettingsPage;
    title: string;
    subtitle: string;
    icon: typeof Wifi;
    iconBg: string;
  }> = [
    {
      id: 'network',
      title: 'Network & internet',
      subtitle: settings.airplaneMode
        ? 'Airplane mode is on'
        : settings.wifiEnabled
          ? network?.ispName
            ? `Wi-Fi (${network.ispName}) · 5G SIM`
            : 'Wi-Fi · Mobile network'
          : 'Mobile data · Wi-Fi off',
      icon: Wifi,
      iconBg: 'bg-blue-500 text-white',
    },
    {
      id: 'devices',
      title: 'Connected devices',
      subtitle: settings.bluetoothEnabled
        ? prefs.connectedBluetoothDevices.length > 0
          ? `Bluetooth · ${prefs.connectedBluetoothDevices[0]}`
          : 'Bluetooth on · Quick Share'
        : 'Bluetooth off',
      icon: Bluetooth,
      iconBg: 'bg-cyan-600 text-white',
    },
    {
      id: 'apps',
      title: 'Apps',
      subtitle: `${INSTALLED_APPS_LIST.length} apps · ${totalCacheMb} MB cache`,
      icon: AppWindow,
      iconBg: 'bg-emerald-600 text-white',
    },
    {
      id: 'notifications',
      title: 'Notifications',
      subtitle: settings.dndEnabled ? 'Do Not Disturb active' : 'Notification history, dots',
      icon: Bell,
      iconBg: 'bg-rose-500 text-white',
    },
    {
      id: 'battery',
      title: 'Battery',
      subtitle: `${settings.batteryLevel}%${prefs.chargingSimulated ? ' · Charging' : ' · ~14 hr left'}`,
      icon: Battery,
      iconBg: 'bg-lime-600 text-white',
    },
    {
      id: 'storage',
      title: 'Storage',
      subtitle: `${Math.round((storageUsedGb / 256) * 100)}% used · ${(256 - storageUsedGb).toFixed(1)} GB free`,
      icon: HardDrive,
      iconBg: 'bg-amber-600 text-white',
    },
    {
      id: 'sound',
      title: 'Sound & vibration',
      subtitle: `${prefs.ringtone} · Media ${settings.volume}%`,
      icon: Volume2,
      iconBg: 'bg-indigo-600 text-white',
    },
    {
      id: 'display',
      title: 'Display',
      subtitle: `${isDark ? 'Dark theme' : 'Light theme'} · ${settings.brightness}%${prefs.nightLight ? ' · Night Light' : ''}`,
      icon: Sun,
      iconBg: 'bg-orange-500 text-white',
    },
    {
      id: 'wallpaper',
      title: 'Wallpaper & style',
      subtitle: `${isKore ? 'KoreFlow' : 'Luma Pure'} · ${ACCENT_PALETTES[settings.accentColor]?.label || 'Cobalt'}`,
      icon: Palette,
      iconBg: 'bg-pink-600 text-white',
    },
    {
      id: 'security',
      title: 'Security & privacy',
      subtitle: `Screen lock: ${prefs.screenLockType.toUpperCase()} · Permissions`,
      icon: Shield,
      iconBg: 'bg-teal-600 text-white',
    },
    {
      id: 'location',
      title: 'Location',
      subtitle: prefs.locationPermissionEnabled
        ? network?.weather?.city
          ? `On · ${network.weather.city}`
          : 'On · IP & GPS enabled'
        : 'Off',
      icon: MapPin,
      iconBg: 'bg-sky-600 text-white',
    },
    {
      id: 'system',
      title: 'System',
      subtitle: `${prefs.use24Hour ? '24-hour' : '12-hour'} time · Setup & reset`,
      icon: Sliders,
      iconBg: 'bg-slate-600 text-white',
    },
    {
      id: 'about',
      title: 'About phone',
      subtitle: `${prefs.deviceName} · AuraOS 15`,
      icon: Info,
      iconBg: 'bg-slate-800 text-white',
    },
  ];

  const filteredSearch = searchQuery.trim()
    ? SEARCHABLE_INDEX.filter((item) => {
        const q = searchQuery.trim().toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.sub.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
        );
      })
    : [];

  const PAGE_TITLES: Record<SettingsPage, string> = {
    root: 'Settings',
    network: 'Network & internet',
    devices: 'Connected devices',
    apps: 'Apps',
    notifications: 'Notifications',
    battery: 'Battery',
    storage: 'Storage',
    sound: 'Sound & vibration',
    display: 'Display',
    wallpaper: 'Wallpaper & style',
    security: 'Security & privacy',
    location: 'Location',
    account: 'SIM & Aura account',
    system: 'System',
    developer: 'Developer options',
    about: 'About phone',
  };

  return (
    <div
      className={`relative h-full flex flex-col ${
        isDark ? 'bg-[#0C0F16] text-slate-100' : 'bg-[#F2F4F8] text-slate-900'
      }`}
    >
      {/* Top Android Bar */}
      <div className="px-4 pt-3 pb-2.5 border-b border-slate-200/70 dark:border-slate-800/80 flex items-center gap-2.5 shrink-0">
        {page !== 'root' && (
          <button
            type="button"
            onClick={() => setPage(page === 'developer' ? 'system' : 'root')}
            aria-label="Back to Settings"
            className="w-8 h-8 -ml-1.5 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-base font-semibold truncate">{PAGE_TITLES[page]}</h2>
          {page === 'root' && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {profile ? `${profile.phoneNumber} · ${profile.email}` : 'Guest mode · No active SIM'}
            </p>
          )}
        </div>
      </div>

      {/* Main Scroll Area */}
      <div className="flex-1 overflow-y-auto phone-scroll p-3 space-y-3">
        {page === 'root' && (
          <>
            {/* Search Settings Bar */}
            <div className="flex items-center gap-2 px-3.5 h-10 rounded-full bg-white dark:bg-[#171C26] border border-slate-200/80 dark:border-slate-800">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search settings"
                className="w-full bg-transparent text-xs focus:outline-none"
              />
            </div>

            {searchQuery.trim() ? (
              <div className={cardClass}>
                {filteredSearch.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No matching settings for "{searchQuery.trim()}"
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {filteredSearch.map((item) => (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => {
                          setPage(item.page);
                          setSearchQuery('');
                        }}
                        className="w-full px-3.5 py-3 text-left flex items-center justify-between hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium">{item.title}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {item.sub}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Account & SIM Banner Card */}
                <button
                  type="button"
                  onClick={() => setPage('account')}
                  className={`w-full ${cardClass} p-3.5 flex items-center justify-between gap-3 text-left hover:opacity-95 cursor-pointer`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full ${accent.primaryBg} text-white font-display font-semibold text-sm flex items-center justify-center shrink-0`}
                    >
                      {(profile?.displayName || 'G').slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        {profile ? profile.displayName : 'Guest Account'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {profile ? `SIM Active · ${profile.phoneNumber}` : 'Sign in to activate SIM & sync'}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>

                {/* Android Category List */}
                <div className={`${cardClass} divide-y divide-slate-100 dark:divide-slate-800/80`}>
                  {rootCategories.map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setPage(cat.id)}
                        className="w-full px-3.5 py-3 flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        <span
                          className={`w-8 h-8 ${
                            isKore ? 'rounded-xl' : 'rounded-full'
                          } ${cat.iconBg} flex items-center justify-center shrink-0`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-medium">{cat.title}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {cat.subtitle}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </>
        )}

        {/* ---------- 1. NETWORK & INTERNET ---------- */}
        {page === 'network' && (
          <div className="space-y-3">
            <div className={`${cardClass} p-3.5 space-y-3`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Wifi className={`w-4 h-4 ${accent.textClass}`} />
                  <span>Internet Connection</span>
                </div>
                {network && (
                  <button
                    type="button"
                    onClick={network.recheck}
                    className={`inline-flex items-center gap-1 text-[11px] font-medium ${accent.textClass} cursor-pointer`}
                  >
                    <RefreshCw className={`w-3 h-3 ${network.checking ? 'animate-spin' : ''}`} />
                    <span>{network.latencyMs ? `${network.latencyMs} ms` : 'Check'}</span>
                  </button>
                )}
              </div>

              <div className="rounded-xl bg-slate-100 dark:bg-slate-800/70 p-2.5 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Provider</span>
                  <span className="font-medium truncate max-w-[160px]">
                    {settings.airplaneMode
                      ? 'Airplane mode'
                      : network?.ispName || (network?.deviceOnline ? 'Connected' : 'Offline')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Link Speed</span>
                  <span className="font-mono tabular-nums">
                    {network?.downlinkMbps ? `${network.downlinkMbps} Mbps` : 'Standard'}{' '}
                    {network?.effectiveType ? `· ${network.effectiveType.toUpperCase()}` : ''}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div>
                  <div className="text-xs font-medium">Wi-Fi</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {settings.wifiEnabled && !settings.airplaneMode
                      ? network?.wifiDisplayLabel || 'Connected'
                      : 'Off'}
                  </div>
                </div>
                <AndroidSwitch
                  checked={settings.wifiEnabled && !settings.airplaneMode}
                  onToggle={() =>
                    onUpdateSettings({ wifiEnabled: !settings.wifiEnabled, airplaneMode: false })
                  }
                  label="Toggle Wi-Fi"
                  activeClass={accent.primaryBg}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium">5G Mobile Data (SIM)</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {profile ? profile.phoneNumber : 'Sign in for SIM'}
                  </div>
                </div>
                <AndroidSwitch
                  checked={settings.cellularEnabled && !settings.airplaneMode}
                  onToggle={() =>
                    onUpdateSettings({
                      cellularEnabled: !settings.cellularEnabled,
                      airplaneMode: false,
                    })
                  }
                  label="Toggle Mobile Data"
                  activeClass={accent.primaryBg}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium">
                  <Plane className="w-3.5 h-3.5 text-slate-400" />
                  <span>Airplane mode</span>
                </div>
                <AndroidSwitch
                  checked={settings.airplaneMode}
                  onToggle={() =>
                    onUpdateSettings({
                      airplaneMode: !settings.airplaneMode,
                      ...(settings.airplaneMode ? {} : { wifiEnabled: false, cellularEnabled: false }),
                    })
                  }
                  label="Toggle Airplane mode"
                  activeClass={accent.primaryBg}
                />
              </div>
            </div>

            <div className={`${cardClass} p-3.5 space-y-3`}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium">Wi-Fi Hotspot</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {prefs.hotspotEnabled ? `Broadcasting ${prefs.hotspotName}` : 'Not sharing internet'}
                  </div>
                </div>
                <AndroidSwitch
                  checked={prefs.hotspotEnabled}
                  onToggle={() => onUpdatePrefs({ hotspotEnabled: !prefs.hotspotEnabled })}
                  label="Toggle Hotspot"
                  activeClass={accent.primaryBg}
                />
              </div>

              <label className="block space-y-1">
                <span className="text-[10px] text-slate-500 dark:text-slate-400">Hotspot Name</span>
                <input
                  type="text"
                  value={prefs.hotspotName}
                  maxLength={32}
                  onChange={(e) => onUpdatePrefs({ hotspotName: e.target.value })}
                  className="w-full h-8 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </label>

              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium">Data Saver</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Restrict background data usage
                  </div>
                </div>
                <AndroidSwitch
                  checked={prefs.dataSaver}
                  onToggle={() => onUpdatePrefs({ dataSaver: !prefs.dataSaver })}
                  label="Toggle Data Saver"
                  activeClass={accent.primaryBg}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium">Data Roaming</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Connect to partner networks abroad
                  </div>
                </div>
                <AndroidSwitch
                  checked={prefs.roamingEnabled}
                  onToggle={() => onUpdatePrefs({ roamingEnabled: !prefs.roamingEnabled })}
                  label="Toggle Roaming"
                  activeClass={accent.primaryBg}
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">Private DNS</span>
                <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
                  {(['automatic', 'off'] as const).map((dns) => (
                    <button
                      key={dns}
                      type="button"
                      onClick={() => onUpdatePrefs({ privateDns: dns })}
                      className={`px-2 py-1 rounded-md text-[10px] capitalize cursor-pointer ${
                        prefs.privateDns === dns
                          ? 'bg-white dark:bg-slate-700 font-semibold'
                          : 'text-slate-500'
                      }`}
                    >
                      {dns}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---------- 2. CONNECTED DEVICES ---------- */}
        {page === 'devices' && (
          <div className="space-y-3">
            <div className={`${cardClass} p-3.5 space-y-3`}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold">Bluetooth</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {settings.bluetoothEnabled
                      ? `Visible as ${prefs.deviceName}`
                      : 'Turn on to connect accessories'}
                  </div>
                </div>
                <AndroidSwitch
                  checked={settings.bluetoothEnabled}
                  onToggle={() => onUpdateSettings({ bluetoothEnabled: !settings.bluetoothEnabled })}
                  label="Toggle Bluetooth"
                  activeClass={accent.primaryBg}
                />
              </div>

              {settings.bluetoothEnabled && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setBtScanning(true);
                      window.setTimeout(() => setBtScanning(false), 1800);
                    }}
                    className={`w-full h-9 rounded-xl ${accent.softBg} ${accent.textClass} text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer`}
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${btScanning ? 'animate-spin' : ''}`} />
                    <span>{btScanning ? 'Scanning nearby devices...' : 'Pair new device'}</span>
                  </button>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {PAIRED_BT_DEVICES.map((dev) => {
                      const connected = prefs.connectedBluetoothDevices.includes(dev.name);
                      return (
                        <button
                          key={dev.name}
                          type="button"
                          onClick={() => {
                            const next = connected
                              ? prefs.connectedBluetoothDevices.filter((n) => n !== dev.name)
                              : [...prefs.connectedBluetoothDevices, dev.name];
                            onUpdatePrefs({ connectedBluetoothDevices: next });
                          }}
                          className="w-full py-2.5 flex items-center justify-between text-left cursor-pointer"
                        >
                          <div>
                            <div className="text-xs font-medium">{dev.name}</div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400">
                              {connected ? dev.detail : 'Saved · Tap to connect'}
                            </div>
                          </div>
                          <span
                            className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                              connected
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                            }`}
                          >
                            {connected ? 'Connected' : 'Connect'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className={`${cardClass} p-3.5 flex items-center justify-between`}>
              <div>
                <div className="text-xs font-medium">Quick Share</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Share photos & links with nearby devices
                </div>
              </div>
              <AndroidSwitch
                checked={prefs.nearbyShare}
                onToggle={() => onUpdatePrefs({ nearbyShare: !prefs.nearbyShare })}
                label="Toggle Quick Share"
                activeClass={accent.primaryBg}
              />
            </div>
          </div>
        )}

        {/* ---------- 3. APPS ---------- */}
        {page === 'apps' && (
          <div className={`${cardClass} divide-y divide-slate-100 dark:divide-slate-800`}>
            {INSTALLED_APPS_LIST.map((app) => {
              const cacheMb = prefs.appCachesMb[app.id] ?? 8;
              return (
                <div key={app.id} className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium">{app.name}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {app.perms} · {cacheMb} MB cache
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={cacheMb === 0}
                      onClick={() =>
                        onUpdatePrefs({
                          appCachesMb: { ...prefs.appCachesMb, [app.id]: 0 },
                        })
                      }
                      className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] font-medium disabled:opacity-40 cursor-pointer"
                    >
                      {cacheMb === 0 ? 'Cleared' : 'Clear'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenApp(app.id)}
                      className={`px-2.5 py-1 rounded-lg ${accent.primaryBg} text-white text-[10px] font-semibold cursor-pointer`}
                    >
                      Open
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ---------- 4. NOTIFICATIONS ---------- */}
        {page === 'notifications' && (
          <div className={`${cardClass} p-3.5 space-y-3.5`}>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-medium">Do Not Disturb</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Silence incoming message & call banners
                </div>
              </div>
              <AndroidSwitch
                checked={settings.dndEnabled}
                onToggle={() => onUpdateSettings({ dndEnabled: !settings.dndEnabled })}
                label="Toggle Do Not Disturb"
                activeClass={accent.primaryBg}
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-medium">Notifications on lock screen</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'show', label: 'Show all' },
                    { id: 'sensitive', label: 'Hide sensitive' },
                    { id: 'hide', label: 'Don’t show' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdatePrefs({ lockScreenNotifications: opt.id })}
                    className={`py-2 px-1.5 rounded-xl border text-[10px] font-medium cursor-pointer ${
                      prefs.lockScreenNotifications === opt.id
                        ? `${accent.softBg} border-current ${accent.textClass}`
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Notification dot on app icons</span>
              <AndroidSwitch
                checked={prefs.notificationDots}
                onToggle={() => onUpdatePrefs({ notificationDots: !prefs.notificationDots })}
                label="Toggle notification dots"
                activeClass={accent.primaryBg}
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Bubbles for conversations</span>
              <AndroidSwitch
                checked={prefs.bubblesEnabled}
                onToggle={() => onUpdatePrefs({ bubblesEnabled: !prefs.bubblesEnabled })}
                label="Toggle bubbles"
                activeClass={accent.primaryBg}
              />
            </div>
          </div>
        )}

        {/* ---------- 5. BATTERY ---------- */}
        {page === 'battery' && (
          <div className="space-y-3">
            <div className={`${cardClass} p-4 space-y-3`}>
              <div className="flex items-baseline justify-between">
                <span className="font-display text-3xl font-semibold tabular-nums">
                  {settings.batteryLevel}%
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {prefs.chargingSimulated ? 'Fast charging' : 'About 14 hr 20 min left'}
                </span>
              </div>
              <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    prefs.batterySaver ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${settings.batteryLevel}%` }}
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2 text-xs font-medium">
                  <Zap className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Plug in / Charge Battery</span>
                </div>
                <AndroidSwitch
                  checked={prefs.chargingSimulated}
                  onToggle={() => {
                    const nextCharge = !prefs.chargingSimulated;
                    onUpdatePrefs({ chargingSimulated: nextCharge });
                    if (nextCharge && settings.batteryLevel < 100) {
                      onUpdateSettings({ batteryLevel: Math.min(100, settings.batteryLevel + 4) });
                    }
                  }}
                  label="Simulate charging"
                  activeClass={accent.primaryBg}
                />
              </div>
            </div>

            <div className={`${cardClass} p-3.5 space-y-3`}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium">Battery Saver</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Limits background activity & visual effects
                  </div>
                </div>
                <AndroidSwitch
                  checked={prefs.batterySaver}
                  onToggle={() => onUpdatePrefs({ batterySaver: !prefs.batterySaver })}
                  label="Toggle Battery Saver"
                  activeClass={accent.primaryBg}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium">Adaptive Battery</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Optimize power for frequently used apps
                  </div>
                </div>
                <AndroidSwitch
                  checked={prefs.adaptiveBattery}
                  onToggle={() => onUpdatePrefs({ adaptiveBattery: !prefs.adaptiveBattery })}
                  label="Toggle Adaptive Battery"
                  activeClass={accent.primaryBg}
                />
              </div>
            </div>

            <div className={`${cardClass} p-3.5 space-y-2.5`}>
              <div className="text-xs font-semibold">Battery Usage</div>
              {[
                { label: 'Screen & Display', pct: 34 },
                { label: 'Browser', pct: 22 },
                { label: 'Camera & Photos', pct: 19 },
                { label: 'Messages (5G)', pct: 14 },
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span>{row.label}</span>
                    <span className="font-mono tabular-nums text-slate-500">{row.pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className={`h-full ${accent.primaryBg}`} style={{ width: `${row.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ---------- 6. STORAGE ---------- */}
        {page === 'storage' && (
          <div className="space-y-3">
            <div className={`${cardClass} p-4 space-y-3`}>
              <div className="flex items-baseline justify-between">
                <div>
                  <div className="font-display text-2xl font-semibold tabular-nums">
                    {storageUsedGb} GB
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    used of 256 GB
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const cleared: Record<string, number> = {};
                    Object.keys(prefs.appCachesMb).forEach((k) => {
                      cleared[k] = 0;
                    });
                    onUpdatePrefs({ appCachesMb: cleared });
                  }}
                  className={`px-3 py-1.5 rounded-xl ${accent.primaryBg} text-white text-[11px] font-semibold cursor-pointer`}
                >
                  Free up {totalCacheMb} MB
                </button>
              </div>

              <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                <div className="bg-blue-600 h-full" style={{ width: '7%' }} />
                <div className="bg-emerald-500 h-full" style={{ width: '6%' }} />
                <div className="bg-amber-500 h-full" style={{ width: '2%' }} />
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-1 text-xs">
                <div className="py-2 flex justify-between">
                  <span>Photos & Camera</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {photos.length} items ({(photos.length * 0.14).toFixed(2)} GB)
                  </span>
                </div>
                <div className="py-2 flex justify-between">
                  <span>Apps & Cache</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    16.2 GB ({totalCacheMb} MB cache)
                  </span>
                </div>
                <div className="py-2 flex justify-between">
                  <span>Notes & Contacts</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {notesCount + contactsCount} records
                  </span>
                </div>
                <div className="py-2 flex justify-between">
                  <span>AuraOS 15 System</span>
                  <span className="font-mono tabular-nums text-slate-500">18.4 GB</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---------- 7. SOUND & VIBRATION ---------- */}
        {page === 'sound' && (
          <div className="space-y-3">
            <div className={`${cardClass} p-3.5 space-y-3`}>
              {[
                {
                  label: 'Media volume',
                  val: settings.volume,
                  onChange: (v: number) => onUpdateSettings({ volume: v }),
                },
                {
                  label: 'Call volume',
                  val: prefs.callVolume,
                  onChange: (v: number) => onUpdatePrefs({ callVolume: v }),
                },
                {
                  label: 'Ring & notification',
                  val: prefs.ringVolume,
                  onChange: (v: number) => onUpdatePrefs({ ringVolume: v }),
                },
                {
                  label: 'Alarm volume',
                  val: prefs.alarmVolume,
                  onChange: (v: number) => onUpdatePrefs({ alarmVolume: v }),
                },
              ].map((slider) => (
                <label key={slider.label} className="block space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium">{slider.label}</span>
                    <span className="font-mono tabular-nums text-slate-500">{slider.val}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={slider.val}
                    onChange={(e) => slider.onChange(Number(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </label>
              ))}
            </div>

            <div className={`${cardClass} p-3.5 space-y-2.5`}>
              <div className="text-xs font-semibold">Phone Ringtone</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['Aura Horizon', 'Glass Chime', 'Nordic Pulse', 'Silent'] as const).map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => {
                      onUpdatePrefs({ ringtone: tone });
                      playRingtonePreview(tone, prefs.ringVolume);
                    }}
                    className={`p-2.5 rounded-xl border text-left text-xs font-medium cursor-pointer flex items-center justify-between ${
                      prefs.ringtone === tone
                        ? `${accent.softBg} border-current ${accent.textClass}`
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <span className="truncate">{tone}</span>
                    {prefs.ringtone === tone && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                ))}
              </div>
            </div>

            <div className={`${cardClass} p-3.5 space-y-3`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">Vibration & haptics</span>
                <AndroidSwitch
                  checked={prefs.hapticsEnabled}
                  onToggle={() => onUpdatePrefs({ hapticsEnabled: !prefs.hapticsEnabled })}
                  label="Toggle haptics"
                  activeClass={accent.primaryBg}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">Dial pad tones</span>
                <AndroidSwitch
                  checked={prefs.dialPadTones}
                  onToggle={() => onUpdatePrefs({ dialPadTones: !prefs.dialPadTones })}
                  label="Toggle dial pad tones"
                  activeClass={accent.primaryBg}
                />
              </div>
            </div>
          </div>
        )}

        {/* ---------- 8. DISPLAY ---------- */}
        {page === 'display' && (
          <div className="space-y-3">
            <div className={`${cardClass} p-3.5 space-y-3`}>
              <label className="block space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium">Brightness level</span>
                  <span className="font-mono tabular-nums text-slate-500">{settings.brightness}%</span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={100}
                  value={settings.brightness}
                  onChange={(e) => onUpdateSettings({ brightness: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </label>

              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">Adaptive brightness</span>
                <AndroidSwitch
                  checked={prefs.adaptiveBrightness}
                  onToggle={() => onUpdatePrefs({ adaptiveBrightness: !prefs.adaptiveBrightness })}
                  label="Toggle adaptive brightness"
                  activeClass={accent.primaryBg}
                />
              </div>
            </div>

            <div className={`${cardClass} p-3.5 space-y-3`}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-medium">
                  <Moon className="w-3.5 h-3.5" />
                  Dark theme
                </span>
                <AndroidSwitch
                  checked={isDark}
                  onToggle={() => onUpdateSettings({ darkMode: !isDark })}
                  label="Toggle dark theme"
                  activeClass={accent.primaryBg}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium">Night Light</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Tints screen amber for eye comfort
                  </div>
                </div>
                <AndroidSwitch
                  checked={prefs.nightLight}
                  onToggle={() => onUpdatePrefs({ nightLight: !prefs.nightLight })}
                  label="Toggle Night Light"
                  activeClass={accent.primaryBg}
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-medium">Font size</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['small', 'default', 'large'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onUpdatePrefs({ fontScale: sz })}
                      className={`py-1.5 rounded-xl border text-[11px] capitalize cursor-pointer ${
                        prefs.fontScale === sz
                          ? `${accent.softBg} border-current ${accent.textClass} font-semibold`
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className={`${cardClass} p-3.5 space-y-3`}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium">Smooth Display (120 Hz)</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Automatically raises refresh rate
                  </div>
                </div>
                <AndroidSwitch
                  checked={prefs.smoothDisplay}
                  onToggle={() => onUpdatePrefs({ smoothDisplay: !prefs.smoothDisplay })}
                  label="Toggle Smooth Display"
                  activeClass={accent.primaryBg}
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">Auto-rotate screen</span>
                <AndroidSwitch
                  checked={settings.autoRotate}
                  onToggle={() => onUpdateSettings({ autoRotate: !settings.autoRotate })}
                  label="Toggle Auto-rotate"
                  activeClass={accent.primaryBg}
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">Screen timeout</span>
                <select
                  value={prefs.screenTimeoutSec}
                  onChange={(e) =>
                    onUpdatePrefs({
                      screenTimeoutSec: Number(e.target.value) as 15 | 30 | 60 | 300,
                    })
                  }
                  className="text-xs px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  <option value={15}>15 seconds</option>
                  <option value={30}>30 seconds</option>
                  <option value={60}>1 minute</option>
                  <option value={300}>5 minutes</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">Navigation mode</span>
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
            </div>
          </div>
        )}

        {/* ---------- 9. WALLPAPER & STYLE ---------- */}
        {page === 'wallpaper' && (
          <div className="space-y-3">
            {/* Live Lock & Home Dual Preview */}
            <div className={`${cardClass} p-3.5 space-y-3`}>
              <div className="grid grid-cols-2 gap-3 px-2">
                <div className="space-y-1 text-center">
                  <div
                    className="aspect-[9/15] rounded-2xl border border-slate-300 dark:border-slate-700 overflow-hidden relative flex flex-col justify-between p-2 text-white shadow-sm"
                    style={getMiniPreviewStyle('lock')}
                  >
                    <div className="text-[11px] font-display font-bold pt-2 drop-shadow">14:55</div>
                    <div className="text-[8px] opacity-80 pb-1">Lock screen</div>
                  </div>
                </div>
                <div className="space-y-1 text-center">
                  <div
                    className="aspect-[9/15] rounded-2xl border border-slate-300 dark:border-slate-700 overflow-hidden relative flex flex-col justify-between p-2 text-white shadow-sm"
                    style={getMiniPreviewStyle('home')}
                  >
                    <div className="grid grid-cols-4 gap-1 pt-4">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <span
                          key={i}
                          className={`aspect-square ${isKore ? 'rounded-sm' : 'rounded-full'} ${
                            prefs.themedIcons ? accent.primaryBg : 'bg-white/80'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="text-[8px] opacity-80 pb-1">Home screen</div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                {(
                  [
                    { id: 'both', label: 'Home & lock' },
                    { id: 'home', label: 'Home screen' },
                    { id: 'lock', label: 'Lock screen' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setWallpaperTarget(t.id)}
                    className={`flex-1 py-1.5 rounded-lg text-[10px] font-medium cursor-pointer ${
                      wallpaperTarget === t.id
                        ? 'bg-white dark:bg-slate-700 font-semibold shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <label
                  className={`w-full h-10 rounded-xl ${accent.primaryBg} text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer`}
                >
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadWallpaper}
                    className="sr-only"
                  />
                  <Upload className="w-3.5 h-3.5" />
                  <span>Choose Photo from This Device</span>
                </label>

                <button
                  type="button"
                  onClick={() => setPhoneImportOpen(true)}
                  className={`w-full h-10 rounded-xl ${accent.softBg} ${accent.textClass} text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Send from Real Phone (Android / iPhone)</span>
                </button>

                {wallpaperNotice && (
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 py-1.5 px-3 text-[11px] font-medium text-emerald-600 dark:text-emerald-300 text-center">
                    {wallpaperNotice}
                  </div>
                )}
              </div>
            </div>

            {/* Built-in Photographic Wallpapers */}
            <div className={`${cardClass} p-3.5 space-y-2.5`}>
              <div className="text-xs font-semibold">Signature Wallpapers</div>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(WALLPAPERS) as WallpaperId[]).map((wId) => {
                  const wp = WALLPAPERS[wId];
                  const active =
                    prefs.customWallpaperMode === 'builtin' && settings.wallpaperId === wId;
                  return (
                    <button
                      key={wId}
                      type="button"
                      onClick={() => applyBuiltinWallpaper(wId)}
                      className={`relative aspect-[9/14] rounded-xl overflow-hidden border-2 cursor-pointer ${
                        active ? 'border-blue-600' : 'border-transparent opacity-85 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={wp.url}
                        alt={wp.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {active && (
                        <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="text-xs font-semibold pt-2">Studio Mesh Colors</div>
              <div className="grid grid-cols-3 gap-2">
                {GRADIENT_WALLPAPERS.map((g) => {
                  const active =
                    prefs.customWallpaperMode === 'gradient' &&
                    ((wallpaperTarget === 'lock' ? prefs.lockGradientId : prefs.homeGradientId) ===
                      g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => applyGradientWallpaper(g.id)}
                      className={`relative aspect-[9/14] rounded-xl overflow-hidden border-2 cursor-pointer flex items-end p-1.5 text-left ${
                        active ? 'border-blue-600' : 'border-transparent opacity-90 hover:opacity-100'
                      }`}
                      style={{ background: g.background }}
                    >
                      <span className="text-[9px] font-medium text-white/90 truncate">{g.name}</span>
                    </button>
                  );
                })}
              </div>

              {photos.length > 0 && (
                <>
                  <div className="text-xs font-semibold pt-2">From Your Photos</div>
                  <div className="flex gap-2 overflow-x-auto phone-scroll pb-1">
                    {photos.slice(0, 8).map((photo) => {
                      const src = photo.imageData || (SCENE_IMAGES[photo.scene] ?? SCENE_IMAGES.city).url;
                      return (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() =>
                            onUpdatePrefs({
                              customWallpaperMode: 'photo',
                              ...(wallpaperTarget === 'home' || wallpaperTarget === 'both'
                                ? { homePhotoUrl: src }
                                : {}),
                              ...(wallpaperTarget === 'lock' || wallpaperTarget === 'both'
                                ? { lockPhotoUrl: src }
                                : {}),
                            })
                          }
                          className="w-16 h-24 rounded-xl overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 cursor-pointer hover:opacity-90"
                        >
                          <img
                            src={src}
                            alt={photo.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Palette, Icons, OS Style, Finish */}
            <div className={`${cardClass} p-3.5 space-y-3`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">Wallpaper colors</span>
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
                <div>
                  <div className="text-xs font-medium">Themed icons</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Tint home screen icons to match palette
                  </div>
                </div>
                <AndroidSwitch
                  checked={prefs.themedIcons}
                  onToggle={() => onUpdatePrefs({ themedIcons: !prefs.themedIcons })}
                  label="Toggle themed icons"
                  activeClass={accent.primaryBg}
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">App grid</span>
                <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
                  {([4, 5] as const).map((cols) => (
                    <button
                      key={cols}
                      type="button"
                      onClick={() => onUpdatePrefs({ homeGridCols: cols })}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-mono cursor-pointer ${
                        prefs.homeGridCols === cols
                          ? 'bg-white dark:bg-slate-700 font-semibold'
                          : 'text-slate-500'
                      }`}
                    >
                      {cols}×4
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="text-xs font-medium">OS Interface Skin</div>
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
                      className={`p-2.5 rounded-xl border text-left cursor-pointer ${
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
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-medium">Hardware Chassis</span>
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
            </div>
          </div>
        )}

        {/* ---------- 10. SECURITY & PRIVACY ---------- */}
        {page === 'security' && (
          <div className="space-y-3">
            <div className={`${cardClass} p-3.5 space-y-3`}>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Lock className={`w-4 h-4 ${accent.textClass}`} />
                <span>Screen Lock</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'fingerprint', label: 'Fingerprint' },
                    { id: 'pin', label: '4-Digit PIN' },
                    { id: 'swipe', label: 'Swipe' },
                    { id: 'none', label: 'None' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onUpdatePrefs({ screenLockType: mode.id })}
                    className={`p-2 rounded-xl border text-xs font-medium cursor-pointer ${
                      prefs.screenLockType === mode.id
                        ? `${accent.softBg} border-current ${accent.textClass}`
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {prefs.screenLockType === 'pin' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = pinInput.replace(/\D/g, '').slice(0, 4);
                    if (clean.length !== 4) {
                      setPinSavedMsg('Enter exactly 4 digits.');
                      return;
                    }
                    onUpdatePrefs({ lockPin: clean });
                    setPinInput(clean);
                    setPinSavedMsg('PIN updated.');
                    window.setTimeout(() => setPinSavedMsg(null), 1600);
                  }}
                  className="space-y-1.5 pt-1"
                >
                  <div className="flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="4-digit PIN"
                      className="flex-1 h-8 px-2.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                    <button
                      type="submit"
                      className={`h-8 px-3 rounded-lg ${accent.primaryBg} text-white text-[11px] font-semibold cursor-pointer`}
                    >
                      Save PIN
                    </button>
                  </div>
                  {pinSavedMsg && <div className="text-[10px] text-emerald-500">{pinSavedMsg}</div>}
                </form>
              )}
            </div>

            <div className={`${cardClass} p-3.5 space-y-3`}>
              <div className="text-xs font-semibold">Privacy Controls</div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium">Camera access</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Allow Camera app to open webcam/camera
                  </div>
                </div>
                <AndroidSwitch
                  checked={prefs.cameraPermissionEnabled}
                  onToggle={() =>
                    onUpdatePrefs({ cameraPermissionEnabled: !prefs.cameraPermissionEnabled })
                  }
                  label="Toggle Camera access"
                  activeClass={accent.primaryBg}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium">Location access</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Allow Weather & Browser to read location
                  </div>
                </div>
                <AndroidSwitch
                  checked={prefs.locationPermissionEnabled}
                  onToggle={() =>
                    onUpdatePrefs({ locationPermissionEnabled: !prefs.locationPermissionEnabled })
                  }
                  label="Toggle Location access"
                  activeClass={accent.primaryBg}
                />
              </div>
            </div>
          </div>
        )}

        {/* ---------- 11. LOCATION ---------- */}
        {page === 'location' && (
          <div className="space-y-3">
            <div className={`${cardClass} p-3.5 space-y-3`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">Use location</span>
                <AndroidSwitch
                  checked={prefs.locationPermissionEnabled}
                  onToggle={() =>
                    onUpdatePrefs({ locationPermissionEnabled: !prefs.locationPermissionEnabled })
                  }
                  label="Toggle Use location"
                  activeClass={accent.primaryBg}
                />
              </div>

              <div className="rounded-xl bg-slate-100 dark:bg-slate-800/70 p-2.5 text-[11px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Current City</span>
                  <span className="font-medium">
                    {prefs.locationPermissionEnabled
                      ? network?.weather?.city || settings.weatherCity
                      : 'Location disabled'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Source</span>
                  <span className="capitalize">{network?.weather?.source || 'ip'}</span>
                </div>
              </div>

              {network && prefs.locationPermissionEnabled && (
                <button
                  type="button"
                  onClick={network.useGpsLocation}
                  className={`w-full h-9 rounded-xl ${accent.primaryBg} text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Improve Accuracy with GPS</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* ---------- 12. ACCOUNT & SIM ---------- */}
        {page === 'account' && (
          <div className={`${cardClass} p-3.5 space-y-3`}>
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
              <div className="space-y-3">
                <div className="rounded-xl bg-slate-100 dark:bg-slate-800/70 p-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">SIM Number</span>
                    <span className="font-mono font-semibold tabular-nums">{profile.phoneNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Account</span>
                    <span className="truncate max-w-[165px]">{profile.email}</span>
                  </div>
                </div>

                <form onSubmit={handleSaveName} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    maxLength={80}
                    placeholder="Caller display name"
                    className="flex-1 h-9 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className={`h-9 px-3 rounded-xl text-xs font-semibold text-white ${accent.primaryBg} cursor-pointer`}
                  >
                    {savedName ? 'Saved' : 'Save'}
                  </button>
                </form>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onRerunSetup}
                    className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Setup Wizard</span>
                  </button>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="h-9 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Sign in to activate your SIM card, claim your personal phone number, and text other users.
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className={`w-full h-10 rounded-xl ${accent.primaryBg} text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer`}
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In & Activate SIM</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ---------- 13. SYSTEM ---------- */}
        {page === 'system' && (
          <div className="space-y-3">
            <div className={`${cardClass} p-3.5 space-y-3`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Use 24-hour format</span>
                </div>
                <AndroidSwitch
                  checked={prefs.use24Hour}
                  onToggle={() => onUpdatePrefs({ use24Hour: !prefs.use24Hour })}
                  label="Toggle 24-hour clock"
                  activeClass={accent.primaryBg}
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">Languages</span>
                <span className="text-slate-500 dark:text-slate-400">English (United States)</span>
              </div>

              {prefs.developerMode && (
                <button
                  type="button"
                  onClick={() => setPage('developer')}
                  className="w-full py-2 flex items-center justify-between text-left border-t border-slate-100 dark:border-slate-800 cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-medium">
                    <Code2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Developer options</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              )}
            </div>

            <div className={`${cardClass} p-3.5 space-y-2.5`}>
              {profile && (
                <button
                  type="button"
                  onClick={onRerunSetup}
                  className="w-full h-9 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Re-run Device Setup Wizard</span>
                </button>
              )}

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full h-9 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 text-xs font-medium cursor-pointer"
                >
                  Reset All Preferences
                </button>
              ) : (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-2">
                  <div className="text-[11px] text-rose-600 dark:text-rose-400 text-center">
                    Reset custom wallpapers, PIN, and display preferences?
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="h-8 rounded-lg bg-white dark:bg-slate-800 text-xs font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetPrefs();
                        setConfirmReset(false);
                      }}
                      className="h-8 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Confirm Reset
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ---------- 14. DEVELOPER OPTIONS ---------- */}
        {page === 'developer' && (
          <div className={`${cardClass} p-3.5 space-y-3`}>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-medium">Developer mode</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Advanced testing toggles
                </div>
              </div>
              <AndroidSwitch
                checked={prefs.developerMode}
                onToggle={() => {
                  onUpdatePrefs({ developerMode: false, showLayoutBounds: false });
                  setPage('system');
                }}
                label="Toggle Developer mode"
                activeClass={accent.primaryBg}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-medium">Show layout bounds</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Draw UI container outlines across screen
                </div>
              </div>
              <AndroidSwitch
                checked={prefs.showLayoutBounds}
                onToggle={() => onUpdatePrefs({ showLayoutBounds: !prefs.showLayoutBounds })}
                label="Toggle Show layout bounds"
                activeClass={accent.primaryBg}
              />
            </div>
          </div>
        )}

        {/* ---------- 15. ABOUT PHONE ---------- */}
        {page === 'about' && (
          <div className="space-y-3">
            <div className={`${cardClass} p-3.5 space-y-2.5`}>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = deviceNameInput.trim().slice(0, 40);
                  if (clean) onUpdatePrefs({ deviceName: clean });
                }}
                className="space-y-1.5"
              >
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Device name</span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={deviceNameInput}
                    maxLength={40}
                    onChange={(e) => setDeviceNameInput(e.target.value)}
                    className="flex-1 h-8 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                  <button
                    type="submit"
                    className={`h-8 px-3 rounded-lg ${accent.primaryBg} text-white text-[11px] font-semibold cursor-pointer`}
                  >
                    Rename
                  </button>
                </div>
              </form>
            </div>

            <div className={`${cardClass} divide-y divide-slate-100 dark:divide-slate-800 text-xs`}>
              <div className="p-3.5 flex justify-between">
                <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" /> SIM Number
                </span>
                <span className="font-mono tabular-nums font-medium">
                  {profile?.phoneNumber || 'Not activated'}
                </span>
              </div>
              <div className="p-3.5 flex justify-between">
                <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5" /> Model
                </span>
                <span className="font-medium">{isKore ? 'Kore S25 Ultra' : 'AuraPhone 9 Pro'}</span>
              </div>
              <div className="p-3.5 flex justify-between">
                <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Signal className="w-3.5 h-3.5" /> AuraOS Version
                </span>
                <span className="font-mono font-medium">AuraOS 15</span>
              </div>
              <div className="p-3.5 flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Security Update</span>
                <span className="font-medium">December 1, 2026</span>
              </div>
              <button
                type="button"
                onClick={handleBuildTap}
                className="w-full p-3.5 flex justify-between text-left hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
              >
                <span className="text-slate-500 dark:text-slate-400">Build number</span>
                <span className="font-mono text-[11px]">AP15.261201.004</span>
              </button>
            </div>

            {devToast && (
              <div className="rounded-xl bg-slate-900 text-white text-[11px] py-2 px-3 text-center">
                {devToast}
              </div>
            )}
          </div>
        )}
      </div>

      <RealPhoneTransferModal
        open={phoneImportOpen}
        isDark={isDark}
        isSignedIn={Boolean(profile)}
        accentBg={accent.primaryBg}
        target={wallpaperTarget}
        photos={photos}
        onClose={() => setPhoneImportOpen(false)}
        onImportPhoto={applyUploadedPhoto}
        onReceiveRemoteWallpaper={(imageUrl, target) => {
          onUpdatePrefs({
            customWallpaperMode: 'photo',
            ...(target === 'home' || target === 'both' ? { homePhotoUrl: imageUrl } : {}),
            ...(target === 'lock' || target === 'both' ? { lockPhotoUrl: imageUrl } : {}),
          });
          setWallpaperNotice('Received photo from real phone & set as wallpaper!');
          window.setTimeout(() => setWallpaperNotice(null), 2600);
        }}
        onSyncPhotos={onSyncPhotos}
        onSignIn={onSignIn}
      />
    </div>
  );
}
