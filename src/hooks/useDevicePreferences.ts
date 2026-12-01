import { useCallback, useEffect, useState } from 'react';
import {
  loadCustomWallpaperImages,
  saveCustomWallpaperImage,
} from '../services/localPhotoStore';
import type { OsStyle } from '../types/phone';

export interface DevicePreferences {
  customWallpaperMode: 'builtin' | 'gradient' | 'photo';
  homeGradientId: string;
  lockGradientId: string;
  homePhotoUrl: string | null;
  lockPhotoUrl: string | null;
  themedIcons: boolean;
  homeGridCols: 4 | 5;
  nightLight: boolean;
  smoothDisplay: boolean;
  adaptiveBrightness: boolean;
  fontScale: 'small' | 'default' | 'large';
  screenTimeoutSec: 15 | 30 | 60 | 300;
  use24Hour: boolean;
  ringtone: 'Aura Horizon' | 'Glass Chime' | 'Nordic Pulse' | 'Silent';
  hapticsEnabled: boolean;
  dialPadTones: boolean;
  callVolume: number;
  ringVolume: number;
  alarmVolume: number;
  hotspotEnabled: boolean;
  hotspotName: string;
  dataSaver: boolean;
  roamingEnabled: boolean;
  privateDns: 'automatic' | 'off';
  nearbyShare: boolean;
  connectedBluetoothDevices: string[];
  batterySaver: boolean;
  adaptiveBattery: boolean;
  chargingSimulated: boolean;
  lockScreenNotifications: 'show' | 'sensitive' | 'hide';
  notificationDots: boolean;
  bubblesEnabled: boolean;
  screenLockType: 'fingerprint' | 'pin' | 'swipe' | 'none';
  lockPin: string;
  cameraPermissionEnabled: boolean;
  locationPermissionEnabled: boolean;
  deviceName: string;
  developerMode: boolean;
  showLayoutBounds: boolean;
  appCachesMb: Record<string, number>;
}

export const DEFAULT_APP_CACHES_MB: Record<string, number> = {
  dialer: 14,
  messages: 38,
  browser: 184,
  contacts: 12,
  camera: 64,
  gallery: 128,
  notes: 9,
  clock: 6,
  calculator: 3,
  weather: 22,
  calendar: 11,
  music: 92,
  settings: 18,
};

export function createDefaultDevicePreferences(osStyle: OsStyle = 'luma'): DevicePreferences {
  return {
    customWallpaperMode: 'builtin',
    homeGradientId: 'grad-obsidian',
    lockGradientId: 'grad-obsidian',
    homePhotoUrl: null,
    lockPhotoUrl: null,
    themedIcons: false,
    homeGridCols: 4,
    nightLight: false,
    smoothDisplay: true,
    adaptiveBrightness: true,
    fontScale: 'default',
    screenTimeoutSec: 60,
    use24Hour: true,
    ringtone: 'Aura Horizon',
    hapticsEnabled: true,
    dialPadTones: true,
    callVolume: 75,
    ringVolume: 70,
    alarmVolume: 85,
    hotspotEnabled: false,
    hotspotName: osStyle === 'kore' ? 'Kore_Hotspot' : 'Aura_Hotspot',
    dataSaver: false,
    roamingEnabled: false,
    privateDns: 'automatic',
    nearbyShare: true,
    connectedBluetoothDevices: ['Aura Buds Pro'],
    batterySaver: false,
    adaptiveBattery: true,
    chargingSimulated: false,
    lockScreenNotifications: 'show',
    notificationDots: true,
    bubblesEnabled: true,
    screenLockType: 'fingerprint',
    lockPin: '1234',
    cameraPermissionEnabled: true,
    locationPermissionEnabled: true,
    deviceName: osStyle === 'kore' ? 'Kore S25 Ultra' : 'AuraPhone 9 Pro',
    developerMode: false,
    showLayoutBounds: false,
    appCachesMb: { ...DEFAULT_APP_CACHES_MB },
  };
}

function getStorageKey(profileUid: string | null): string {
  return `auraos_device_prefs_${profileUid || 'guest'}`;
}

export function useDevicePreferences(profileUid: string | null, osStyle: OsStyle) {
  const [prefs, setPrefs] = useState<DevicePreferences>(() =>
    createDefaultDevicePreferences(osStyle)
  );

  useEffect(() => {
    let active = true;
    const scope = profileUid || 'guest';
    const defaults = createDefaultDevicePreferences(osStyle);
    let initial = defaults;
    try {
      const raw = window.localStorage.getItem(getStorageKey(profileUid));
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DevicePreferences>;
        initial = {
          ...defaults,
          ...parsed,
          appCachesMb: {
            ...DEFAULT_APP_CACHES_MB,
            ...(parsed.appCachesMb || {}),
          },
          connectedBluetoothDevices: Array.isArray(parsed.connectedBluetoothDevices)
            ? parsed.connectedBluetoothDevices
            : defaults.connectedBluetoothDevices,
        };
      }
    } catch {
      initial = defaults;
    }
    setPrefs(initial);

    loadCustomWallpaperImages(scope).then((walls) => {
      if (!active) return;
      if (walls.homePhotoUrl || walls.lockPhotoUrl) {
        setPrefs((prev) => ({
          ...prev,
          homePhotoUrl: prev.homePhotoUrl || walls.homePhotoUrl,
          lockPhotoUrl: prev.lockPhotoUrl || walls.lockPhotoUrl,
        }));
      }
    });

    return () => {
      active = false;
    };
  }, [profileUid]);

  const updatePrefs = useCallback(
    (partial: Partial<DevicePreferences> | ((prev: DevicePreferences) => DevicePreferences)) => {
      const scope = profileUid || 'guest';
      setPrefs((prev) => {
        const next = typeof partial === 'function' ? partial(prev) : { ...prev, ...partial };
        if (next.homePhotoUrl !== prev.homePhotoUrl) {
          saveCustomWallpaperImage(scope, 'home', next.homePhotoUrl).catch(() => {});
        }
        if (next.lockPhotoUrl !== prev.lockPhotoUrl) {
          saveCustomWallpaperImage(scope, 'lock', next.lockPhotoUrl).catch(() => {});
        }
        try {
          const toStore: Partial<DevicePreferences> = { ...next };
          // Keep large image data URLs in IndexedDB rather than localStorage
          if (toStore.homePhotoUrl && toStore.homePhotoUrl.startsWith('data:')) {
            toStore.homePhotoUrl = null;
          }
          if (toStore.lockPhotoUrl && toStore.lockPhotoUrl.startsWith('data:')) {
            toStore.lockPhotoUrl = null;
          }
          window.localStorage.setItem(getStorageKey(profileUid), JSON.stringify(toStore));
        } catch {
          // Ignore storage quota errors cleanly
        }
        return next;
      });
    },
    [profileUid]
  );

  const resetPrefs = useCallback(() => {
    const scope = profileUid || 'guest';
    const fresh = createDefaultDevicePreferences(osStyle);
    setPrefs(fresh);
    saveCustomWallpaperImage(scope, 'home', null).catch(() => {});
    saveCustomWallpaperImage(scope, 'lock', null).catch(() => {});
    try {
      window.localStorage.removeItem(getStorageKey(profileUid));
    } catch {
      // Ignore storage errors
    }
  }, [profileUid, osStyle]);

  return { prefs, updatePrefs, resetPrefs };
}
