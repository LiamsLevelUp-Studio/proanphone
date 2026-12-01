export type OsStyle = 'pixel' | 'samsung';
export type DeviceFinish = 'obsidian' | 'porcelain' | 'titanium-blue' | 'sage';
export type WallpaperId = 'pixel-abstract' | 'samsung-prism' | 'alpine-dusk';
export type AccentColor = 'sage' | 'cobalt' | 'amber' | 'slate';
export type NavMode = 'gestures' | 'buttons';

export type AppId =
  | 'home'
  | 'dialer'
  | 'messages'
  | 'contacts'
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
  createdAt?: unknown;
  updatedAt?: unknown;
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
  time: string; // HH:MM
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

export interface PhoneMessage {
  id: string;
  ownerId: string;
  contactName: string;
  contactPhone: string;
  sender: 'me' | 'them';
  text: string;
  timestampLabel: string;
  createdAt?: unknown;
}

export interface CalendarEvent {
  id: string;
  ownerId: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string;
  createdAt?: unknown;
}

export interface GalleryPhoto {
  id: string;
  ownerId: string;
  title: string;
  lens: '0.5x' | '1x' | '3x';
  filter: 'natural' | 'vivid' | 'mono' | 'warm';
  scene: 'city' | 'alpine' | 'prism' | 'pixel' | 'studio';
  favorite: boolean;
  capturedLabel: string;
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
  'pixel-abstract': {
    id: 'pixel-abstract',
    name: 'Material Silk',
    subtitle: 'Pixel Studio Series',
    url: './src/assets/images/wallpaper_pixel_abstract_1796161102702.jpg',
    recommendedOs: 'pixel',
  },
  'samsung-prism': {
    id: 'samsung-prism',
    name: 'Titanium Prism',
    subtitle: 'Galaxy Flagship',
    url: './src/assets/images/wallpaper_samsung_prism_1796161102872.jpg',
    recommendedOs: 'samsung',
  },
  'alpine-dusk': {
    id: 'alpine-dusk',
    name: 'Alpine Dusk',
    subtitle: 'Editorial Landscape',
    url: './src/assets/images/wallpaper_alpine_dusk_1796161103517.jpg',
    recommendedOs: 'pixel',
  },
};

export const SCENE_IMAGES: Record<GalleryPhoto['scene'], { label: string; url: string }> = {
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
    url: './src/assets/images/wallpaper_samsung_prism_1796161102872.jpg',
  },
  pixel: {
    label: 'Frosted Glass',
    url: './src/assets/images/wallpaper_pixel_abstract_1796161102702.jpg',
  },
  studio: {
    label: 'Studio Still Life',
    url: './src/assets/images/album_cover_ambient_1796161103439.jpg',
  },
};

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
  'titanium-blue': {
    id: 'titanium-blue',
    label: 'Titanium Blue',
    frameClass: 'bg-[#283649] ring-[#4A5D78]',
    swatch: '#384C67',
  },
  sage: {
    id: 'sage',
    label: 'Hazel Sage',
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
    label: 'Pixel Sage',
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
  osStyle: 'pixel',
  deviceFinish: 'obsidian',
  wallpaperId: 'pixel-abstract',
  accentColor: 'cobalt',
  darkMode: false,
  navMode: 'gestures',
  brightness: 92,
  volume: 65,
  wifiEnabled: true,
  bluetoothEnabled: true,
  cellularEnabled: true,
  dndEnabled: false,
  airplaneMode: false,
  flashlightOn: false,
  autoRotate: true,
  batteryLevel: 88,
  weatherCity: 'San Francisco',
  weatherUnit: 'C',
};

export const GUEST_SAMPLE_NOTES: PhoneNote[] = [
  {
    id: 'guest-note-1',
    ownerId: 'guest',
    title: 'Guest Mode Preview',
    body: 'Sign in with Google to save your custom Samsung or Pixel setup, notes, alarms, messages, and camera gallery.',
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
    phone: '+1 (415) 555-0142',
    email: 'alex.rivera@example.com',
    favorite: true,
  },
  {
    id: 'guest-contact-2',
    ownerId: 'guest',
    name: 'Maya Lin',
    phone: '+1 (415) 555-0198',
    email: 'maya.lin@example.com',
    favorite: false,
  },
];

export const GUEST_SAMPLE_MESSAGES: PhoneMessage[] = [
  {
    id: 'guest-msg-1',
    ownerId: 'guest',
    contactName: 'Alex Rivera',
    contactPhone: '+1 (415) 555-0142',
    sender: 'them',
    text: 'Try switching between Pixel Material You and Samsung One UI in Settings.',
    timestampLabel: '09:41',
  },
];

export const GUEST_SAMPLE_EVENTS: CalendarEvent[] = [
  {
    id: 'guest-evt-1',
    ownerId: 'guest',
    title: 'Android OS Walkthrough',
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
