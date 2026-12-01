export type OsStyle = 'luma' | 'kore';
export type DeviceFinish = 'obsidian' | 'porcelain' | 'cobalt' | 'sage';
export type WallpaperId = 'luma-silk' | 'kore-prism' | 'alpine-dusk';
export type AccentColor = 'sage' | 'cobalt' | 'amber' | 'slate';
export type NavMode = 'gestures' | 'buttons';

export type AppId =
  | 'home'
  | 'dialer'
  | 'messages'
  | 'contacts'
  | 'browser'
  | 'camera'
  | 'gallery'
  | 'notes'
  | 'clock'
  | 'calculator'
  | 'weather'
  | 'calendar'
  | 'music'
  | 'settings';

export interface PhoneSettingsState {
  osStyle: OsStyle;
  deviceFinish: DeviceFinish;
  wallpaperId: WallpaperId;
  accentColor: AccentColor;
  darkMode: boolean;
  navMode: NavMode;
  brightness: number;
  volume: number;
  wifiEnabled: boolean;
  bluetoothEnabled: boolean;
  cellularEnabled: boolean;
  dndEnabled: boolean;
  airplaneMode: boolean;
  flashlightOn: boolean;
  autoRotate: boolean;
  batteryLevel: number;
  weatherCity: string;
  weatherUnit: 'C' | 'F';
}

export interface UserProfile extends PhoneSettingsState {
  uid: string;
  displayName: string;
  email: string;
  bio: string;
  phoneNumber: string;
  phoneDigits: string;
  setupComplete: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SimDirectoryEntry {
  phoneDigits: string;
  phoneNumber: string;
  uid: string;
  displayName: string;
  active: boolean;
  createdAt?: unknown;
}

export interface SmsThread {
  id: string;
  p1Uid: string;
  p2Uid: string;
  p1Phone: string;
  p2Phone: string;
  p1Name: string;
  p2Name: string;
  lastText: string;
  lastSenderUid: string;
  lastTimestampLabel: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SmsMessage {
  id: string;
  threadId: string;
  p1Uid: string;
  p2Uid: string;
  senderUid: string;
  senderName: string;
  senderPhone: string;
  text: string;
  timestampLabel: string;
  createdAt?: unknown;
}

export interface PhoneNote {
  id: string;
  ownerId: string;
  title: string;
  body: string;
  color: 'default' | 'sage' | 'amber' | 'cobalt';
  pinned: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PhoneAlarm {
  id: string;
  ownerId: string;
  time: string;
  label: string;
  enabled: boolean;
  days: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PhoneContact {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  email: string;
  favorite: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CalendarEvent {
  id: string;
  ownerId: string;
  title: string;
  date: string;
  time: string;
  createdAt?: unknown;
}

export interface GalleryPhoto {
  id: string;
  ownerId: string;
  title: string;
  lens: '0.5x' | '1x' | '3x';
  filter: 'natural' | 'vivid' | 'mono' | 'warm';
  scene: 'camera' | 'upload' | 'city' | 'alpine' | 'prism' | 'luma' | 'studio';
  favorite: boolean;
  capturedLabel: string;
  imageData?: string;
  createdAt?: unknown;
}

export interface CallLogEntry {
  id: string;
  name: string;
  phone: string;
  type: 'outgoing' | 'incoming' | 'missed';
  timeLabel: string;
}

export const WALLPAPERS: Record<
  WallpaperId,
  { id: WallpaperId; name: string; subtitle: string; url: string; recommendedOs: OsStyle }
> = {
  'luma-silk': {
    id: 'luma-silk',
    name: 'Silk Horizon',
    subtitle: 'Luma Pure Series',
    url: './src/assets/images/wallpaper_luma_silk_1796161102702.jpg',
    recommendedOs: 'luma',
  },
  'kore-prism': {
    id: 'kore-prism',
    name: 'Titanium Prism',
    subtitle: 'KoreFlow Flagship',
    url: './src/assets/images/wallpaper_kore_prism_1796161102872.jpg',
    recommendedOs: 'kore',
  },
  'alpine-dusk': {
    id: 'alpine-dusk',
    name: 'Alpine Dusk',
    subtitle: 'Editorial Landscape',
    url: './src/assets/images/wallpaper_alpine_dusk_1796161103517.jpg',
    recommendedOs: 'luma',
  },
};

export const SCENE_IMAGES: Record<GalleryPhoto['scene'], { label: string; url: string }> = {
  camera: {
    label: 'Camera Capture',
    url: './src/assets/images/camera_sample_city_1796161104234.jpg',
  },
  upload: {
    label: 'Imported Photo',
    url: './src/assets/images/wallpaper_luma_silk_1796161102702.jpg',
  },
  city: {
    label: 'Glass Pavilion',
    url: './src/assets/images/camera_sample_city_1796161104234.jpg',
  },
  alpine: {
    label: 'Alpine Horizon',
    url: './src/assets/images/wallpaper_alpine_dusk_1796161103517.jpg',
  },
  prism: {
    label: 'Titanium Waves',
    url: './src/assets/images/wallpaper_kore_prism_1796161102872.jpg',
  },
  luma: {
    label: 'Frosted Glass',
    url: './src/assets/images/wallpaper_luma_silk_1796161102702.jpg',
  },
  studio: {
    label: 'Studio Still Life',
    url: './src/assets/images/album_cover_ambient_1796161103439.jpg',
  },
};

export interface GradientWallpaper {
  id: string;
  name: string;
  subtitle: string;
  background: string;
  accentHint: AccentColor;
}

export const GRADIENT_WALLPAPERS: GradientWallpaper[] = [
  {
    id: 'grad-obsidian',
    name: 'Midnight Obsidian',
    subtitle: 'Studio Mesh',
    background:
      'radial-gradient(circle at 20% 20%, #1e3a5f 0%, transparent 55%), radial-gradient(circle at 80% 75%, #0f172a 0%, #05070c 100%)',
    accentHint: 'cobalt',
  },
  {
    id: 'grad-canopy',
    name: 'Forest Canopy',
    subtitle: 'Natural Tone',
    background:
      'radial-gradient(circle at 75% 25%, #065f46 0%, transparent 55%), radial-gradient(circle at 20% 80%, #115e59 0%, #051814 100%)',
    accentHint: 'sage',
  },
  {
    id: 'grad-terracotta',
    name: 'Sunset Ember',
    subtitle: 'Warm Editorial',
    background:
      'radial-gradient(circle at 30% 25%, #b45309 0%, transparent 52%), radial-gradient(circle at 80% 78%, #7c2d12 0%, #170a05 100%)',
    accentHint: 'amber',
  },
  {
    id: 'grad-cobalt',
    name: 'Deep Cobalt',
    subtitle: 'Oceanic Depth',
    background:
      'radial-gradient(circle at 80% 18%, #2563eb 0%, transparent 52%), radial-gradient(circle at 18% 82%, #1e1b4b 0%, #070b19 100%)',
    accentHint: 'cobalt',
  },
  {
    id: 'grad-aurora',
    name: 'Nordic Mist',
    subtitle: 'Soft Horizon',
    background:
      'radial-gradient(circle at 22% 28%, #0e7490 0%, transparent 50%), radial-gradient(circle at 78% 68%, #047857 0%, #09131c 100%)',
    accentHint: 'sage',
  },
  {
    id: 'grad-stone',
    name: 'Minimal Stone',
    subtitle: 'Warm Daylight',
    background:
      'radial-gradient(circle at 30% 22%, #cbd5e1 0%, transparent 55%), radial-gradient(circle at 80% 80%, #94a3b8 0%, #475569 100%)',
    accentHint: 'slate',
  },
];

export const ALBUM_COVER_URL = './src/assets/images/album_cover_ambient_1796161103439.jpg';

export const DEVICE_FINISHES: Record<
  DeviceFinish,
  { id: DeviceFinish; label: string; frameClass: string; swatch: string }
> = {
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian Matte',
    frameClass: 'bg-[#16181D] ring-[#2D313B]',
    swatch: '#1F242D',
  },
  porcelain: {
    id: 'porcelain',
    label: 'Porcelain Ceramic',
    frameClass: 'bg-[#D9D6CE] ring-[#ECEAE4]',
    swatch: '#E5E2DA',
  },
  cobalt: {
    id: 'cobalt',
    label: 'Cobalt Alloy',
    frameClass: 'bg-[#283649] ring-[#4A5D78]',
    swatch: '#384C67',
  },
  sage: {
    id: 'sage',
    label: 'Sage Slate',
    frameClass: 'bg-[#414D44] ring-[#66776A]',
    swatch: '#57685B',
  },
};

export const ACCENT_PALETTES: Record<
  AccentColor,
  {
    id: AccentColor;
    label: string;
    primaryBg: string;
    softBg: string;
    textClass: string;
    ringClass: string;
    hex: string;
  }
> = {
  cobalt: {
    id: 'cobalt',
    label: 'Cobalt Blue',
    primaryBg: 'bg-blue-600',
    softBg: 'bg-blue-500/15',
    textClass: 'text-blue-600 dark:text-blue-400',
    ringClass: 'ring-blue-500',
    hex: '#2563EB',
  },
  sage: {
    id: 'sage',
    label: 'Forest Sage',
    primaryBg: 'bg-emerald-700',
    softBg: 'bg-emerald-600/15',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    ringClass: 'ring-emerald-600',
    hex: '#047857',
  },
  amber: {
    id: 'amber',
    label: 'Warm Amber',
    primaryBg: 'bg-amber-600',
    softBg: 'bg-amber-500/15',
    textClass: 'text-amber-700 dark:text-amber-400',
    ringClass: 'ring-amber-500',
    hex: '#D97706',
  },
  slate: {
    id: 'slate',
    label: 'Graphite',
    primaryBg: 'bg-slate-800',
    softBg: 'bg-slate-500/15',
    textClass: 'text-slate-700 dark:text-slate-300',
    ringClass: 'ring-slate-500',
    hex: '#334155',
  },
};

export const FACTORY_SETTINGS: PhoneSettingsState = {
  osStyle: 'luma',
  deviceFinish: 'obsidian',
  wallpaperId: 'luma-silk',
  accentColor: 'cobalt',
  darkMode: false,
  navMode: 'gestures',
  brightness: 94,
  volume: 65,
  wifiEnabled: true,
  bluetoothEnabled: true,
  cellularEnabled: true,
  dndEnabled: false,
  airplaneMode: false,
  flashlightOn: false,
  autoRotate: true,
  batteryLevel: 92,
  weatherCity: 'San Francisco',
  weatherUnit: 'C',
};

export const GUEST_SAMPLE_NOTES: PhoneNote[] = [
  {
    id: 'guest-note-1',
    ownerId: 'guest',
    title: 'Temporary Guest Mode',
    body: 'Sign in during phone setup to activate your SIM card, claim your personal phone number, and text other users.',
    color: 'sage',
    pinned: true,
  },
];

export const GUEST_SAMPLE_ALARMS: PhoneAlarm[] = [
  {
    id: 'guest-alarm-1',
    ownerId: 'guest',
    time: '07:30',
    label: 'Morning Briefing',
    enabled: true,
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  },
];

export const GUEST_SAMPLE_CONTACTS: PhoneContact[] = [
  {
    id: 'guest-contact-1',
    ownerId: 'guest',
    name: 'Alex Rivera',
    phone: '+1 (555) 204-8192',
    email: 'alex.rivera@example.com',
    favorite: true,
  },
];

export const GUEST_SAMPLE_EVENTS: CalendarEvent[] = [
  {
    id: 'guest-evt-1',
    ownerId: 'guest',
    title: 'AuraOS Tour',
    date: new Date().toISOString().slice(0, 10),
    time: '14:00',
  },
];

export const GUEST_SAMPLE_PHOTOS: GalleryPhoto[] = [
  {
    id: 'guest-photo-1',
    ownerId: 'guest',
    title: 'Pavilion Golden Hour',
    lens: '1x',
    filter: 'natural',
    scene: 'city',
    favorite: true,
    capturedLabel: 'Today · 17:42',
  },
];

export function normalizePhoneSettings(raw: Partial<Record<string, unknown>> | null | undefined): PhoneSettingsState {
  const src = raw ?? {};

  const osStyle: OsStyle =
    src.osStyle === 'kore' || src.osStyle === 'samsung' ? 'kore' : 'luma';

  let deviceFinish: DeviceFinish = FACTORY_SETTINGS.deviceFinish;
  if (
    src.deviceFinish === 'obsidian' ||
    src.deviceFinish === 'porcelain' ||
    src.deviceFinish === 'cobalt' ||
    src.deviceFinish === 'sage'
  ) {
    deviceFinish = src.deviceFinish;
  } else if (src.deviceFinish === 'titanium-blue') {
    deviceFinish = 'cobalt';
  } else if (src.deviceFinish === 'hazel') {
    deviceFinish = 'sage';
  }

  let wallpaperId: WallpaperId = osStyle === 'kore' ? 'kore-prism' : 'luma-silk';
  if (
    src.wallpaperId === 'luma-silk' ||
    src.wallpaperId === 'kore-prism' ||
    src.wallpaperId === 'alpine-dusk'
  ) {
    wallpaperId = src.wallpaperId;
  } else if (src.wallpaperId === 'samsung-prism') {
    wallpaperId = 'kore-prism';
  }

  const accentColor: AccentColor =
    src.accentColor === 'sage' ||
    src.accentColor === 'cobalt' ||
    src.accentColor === 'amber' ||
    src.accentColor === 'slate'
      ? src.accentColor
      : FACTORY_SETTINGS.accentColor;

  const clampNum = (v: unknown, min: number, max: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;

  return {
    osStyle,
    deviceFinish,
    wallpaperId,
    accentColor,
    darkMode: typeof src.darkMode === 'boolean' ? src.darkMode : FACTORY_SETTINGS.darkMode,
    navMode: src.navMode === 'buttons' ? 'buttons' : 'gestures',
    brightness: clampNum(src.brightness, 10, 100, FACTORY_SETTINGS.brightness),
    volume: clampNum(src.volume, 0, 100, FACTORY_SETTINGS.volume),
    wifiEnabled: typeof src.wifiEnabled === 'boolean' ? src.wifiEnabled : FACTORY_SETTINGS.wifiEnabled,
    bluetoothEnabled:
      typeof src.bluetoothEnabled === 'boolean'
        ? src.bluetoothEnabled
        : FACTORY_SETTINGS.bluetoothEnabled,
    cellularEnabled:
      typeof src.cellularEnabled === 'boolean'
        ? src.cellularEnabled
        : FACTORY_SETTINGS.cellularEnabled,
    dndEnabled: typeof src.dndEnabled === 'boolean' ? src.dndEnabled : FACTORY_SETTINGS.dndEnabled,
    airplaneMode:
      typeof src.airplaneMode === 'boolean' ? src.airplaneMode : FACTORY_SETTINGS.airplaneMode,
    flashlightOn:
      typeof src.flashlightOn === 'boolean' ? src.flashlightOn : FACTORY_SETTINGS.flashlightOn,
    autoRotate: typeof src.autoRotate === 'boolean' ? src.autoRotate : FACTORY_SETTINGS.autoRotate,
    batteryLevel: clampNum(src.batteryLevel, 1, 100, FACTORY_SETTINGS.batteryLevel),
    weatherCity:
      typeof src.weatherCity === 'string' && src.weatherCity.trim().length > 0
        ? src.weatherCity.trim().slice(0, 60)
        : FACTORY_SETTINGS.weatherCity,
    weatherUnit: src.weatherUnit === 'F' ? 'F' : 'C',
  };
}

