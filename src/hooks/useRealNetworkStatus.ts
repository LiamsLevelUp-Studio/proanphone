import { useCallback, useEffect, useRef, useState } from 'react';

export interface LiveWeatherState {
  city: string;
  country: string | null;
  tempC: number | null;
  condition: string;
  humidity: number | null;
  windKmh: number | null;
  hourly: Array<{ timeLabel: string; tempC: number }>;
  source: 'ip' | 'gps' | 'search' | 'default';
  loading: boolean;
}

export interface RealNetworkStatus {
  deviceOnline: boolean;
  connectionType: string | null;
  effectiveType: string | null;
  downlinkMbps: number | null;
  rttMs: number | null;
  latencyMs: number | null;
  ispName: string | null;
  wifiDisplayLabel: string;
  checking: boolean;
  weather: LiveWeatherState;
  recheck: () => void;
  useGpsLocation: () => void;
  searchWeatherCity: (cityName: string) => Promise<boolean>;
}

interface NetworkInformationLike {
  type?: string;
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

function cleanIspName(rawOrg?: string | null): string | null {
  if (!rawOrg) return null;
  // Strip leading AS numbers like "AS5089 Virgin Media Limited" -> "Virgin Media"
  const stripped = rawOrg
    .replace(/^AS\d+\s+/i, '')
    .replace(/\b(Limited|Ltd\.?|Inc\.?|LLC|PLC|Corp\.?|Corporation|GmbH)\b/gi, '')
    .replace(/,\s*$/, '')
    .trim();
  if (!stripped) return null;
  return stripped.slice(0, 26);
}

function wmoCodeToCondition(code: number): string {
  if (code === 0) return 'Clear';
  if (code === 1) return 'Mostly Clear';
  if (code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Fog';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 85 && code <= 86) return 'Snow Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Cloudy';
}

export function useRealNetworkStatus(
  phoneRadioOnline: boolean,
  savedCity?: string
): RealNetworkStatus {
  const [deviceOnline, setDeviceOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [connectionType, setConnectionType] = useState<string | null>(null);
  const [effectiveType, setEffectiveType] = useState<string | null>(null);
  const [downlinkMbps, setDownlinkMbps] = useState<number | null>(null);
  const [rttMs, setRttMs] = useState<number | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [ispName, setIspName] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const [weather, setWeather] = useState<LiveWeatherState>({
    city: savedCity || 'Locating...',
    country: null,
    tempC: null,
    condition: 'Checking...',
    humidity: null,
    windKmh: null,
    hourly: [],
    source: 'default',
    loading: false,
  });

  const geoFetchedRef = useRef(false);

  const readConnectionMeta = useCallback(() => {
    const nav = navigator as Navigator & { connection?: NetworkInformationLike };
    const conn = nav.connection;
    if (conn) {
      setConnectionType(conn.type || null);
      setEffectiveType(conn.effectiveType || null);
      setDownlinkMbps(typeof conn.downlink === 'number' ? conn.downlink : null);
      setRttMs(typeof conn.rtt === 'number' ? conn.rtt : null);
    }
  }, []);

  const fetchOpenMeteoWeather = useCallback(
    async (
      lat: number,
      lon: number,
      cityName: string,
      country: string | null,
      source: LiveWeatherState['source']
    ) => {
      setWeather((prev) => ({ ...prev, loading: true }));
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
            String(lat)
          )}&longitude=${encodeURIComponent(
            String(lon)
          )}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m&forecast_days=2&timezone=auto`
        );
        if (!res.ok) throw new Error('Weather fetch failed');
        const json = (await res.json()) as {
          current?: {
            temperature_2m?: number;
            relative_humidity_2m?: number;
            weather_code?: number;
            wind_speed_10m?: number;
          };
          hourly?: {
            time?: string[];
            temperature_2m?: number[];
          };
        };

        const nowMs = Date.now();
        const hourlyTimes = json.hourly?.time || [];
        const hourlyTemps = json.hourly?.temperature_2m || [];
        const nextHours: Array<{ timeLabel: string; tempC: number }> = [];

        for (let i = 0; i < hourlyTimes.length && nextHours.length < 6; i++) {
          const tMs = Date.parse(hourlyTimes[i]);
          if (Number.isFinite(tMs) && tMs >= nowMs - 30 * 60 * 1000) {
            const label = hourlyTimes[i].slice(11, 16) || `${i}:00`;
            nextHours.push({
              timeLabel: label,
              tempC: Math.round(hourlyTemps[i] ?? 0),
            });
          }
        }

        setWeather({
          city: cityName,
          country,
          tempC:
            typeof json.current?.temperature_2m === 'number'
              ? Math.round(json.current.temperature_2m)
              : null,
          condition:
            typeof json.current?.weather_code === 'number'
              ? wmoCodeToCondition(json.current.weather_code)
              : 'Clear',
          humidity:
            typeof json.current?.relative_humidity_2m === 'number'
              ? Math.round(json.current.relative_humidity_2m)
              : null,
          windKmh:
            typeof json.current?.wind_speed_10m === 'number'
              ? Math.round(json.current.wind_speed_10m)
              : null,
          hourly: nextHours,
          source,
          loading: false,
        });
      } catch {
        setWeather((prev) => ({ ...prev, loading: false }));
      }
    },
    []
  );

  const detectRealGeoAndIsp = useCallback(async () => {
    if (!phoneRadioOnline) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    try {
      const res = await fetch('https://get.geojs.io/v1/ip/geo.json', { cache: 'no-store' });
      if (res.ok) {
        const geo = (await res.json()) as {
          city?: string;
          region?: string;
          country?: string;
          latitude?: string;
          longitude?: string;
          organization_name?: string;
        };
        const cleanIsp = cleanIspName(geo.organization_name);
        if (cleanIsp) setIspName(cleanIsp);

        const lat = Number(geo.latitude);
        const lon = Number(geo.longitude);
        const resolvedCity = geo.city || geo.region || geo.country || 'Local Area';
        if (Number.isFinite(lat) && Number.isFinite(lon)) {
          await fetchOpenMeteoWeather(lat, lon, resolvedCity, geo.country || null, 'ip');
          return;
        }
      }
    } catch {
      // Fallback to ipwho.is below
    }

    try {
      const res2 = await fetch('https://ipwho.is/', { cache: 'no-store' });
      if (res2.ok) {
        const geo2 = (await res2.json()) as {
          success?: boolean;
          city?: string;
          country?: string;
          latitude?: number;
          longitude?: number;
          connection?: { isp?: string; org?: string };
        };
        if (geo2.success !== false) {
          const cleanIsp = cleanIspName(geo2.connection?.isp || geo2.connection?.org);
          if (cleanIsp) setIspName(cleanIsp);
          if (typeof geo2.latitude === 'number' && typeof geo2.longitude === 'number') {
            await fetchOpenMeteoWeather(
              geo2.latitude,
              geo2.longitude,
              geo2.city || geo2.country || 'Local Area',
              geo2.country || null,
              'ip'
            );
          }
        }
      }
    } catch {
      // Offline or blocked
    }
  }, [fetchOpenMeteoWeather, phoneRadioOnline]);

  const pingInternet = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setDeviceOnline(false);
      setLatencyMs(null);
      return;
    }
    if (!phoneRadioOnline) {
      setLatencyMs(null);
      return;
    }

    setChecking(true);
    const start = performance.now();
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 4500);
      const res = await fetch(
        'https://en.wikipedia.org/w/api.php?action=query&meta=siteinfo&format=json&origin=*',
        { method: 'GET', cache: 'no-store', signal: controller.signal }
      );
      window.clearTimeout(timeout);
      if (res.ok) {
        setDeviceOnline(true);
        setLatencyMs(Math.max(1, Math.round(performance.now() - start)));
      }
    } catch {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setDeviceOnline(false);
      }
      setLatencyMs(null);
    } finally {
      setChecking(false);
    }
  }, [phoneRadioOnline]);

  const useGpsLocation = useCallback(() => {
    if (!phoneRadioOnline || typeof navigator === 'undefined' || !navigator.geolocation) return;
    setWeather((prev) => ({ ...prev, loading: true }));
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        let resolvedCity = weather.city;
        let resolvedCountry = weather.country;
        try {
          const rev = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
              String(latitude)
            )}&lon=${encodeURIComponent(String(longitude))}`
          );
          if (rev.ok) {
            const revJson = (await rev.json()) as {
              address?: { city?: string; town?: string; village?: string; county?: string; country?: string };
            };
            resolvedCity =
              revJson.address?.city ||
              revJson.address?.town ||
              revJson.address?.village ||
              revJson.address?.county ||
              'Current Location';
            resolvedCountry = revJson.address?.country || resolvedCountry;
          }
        } catch {
          resolvedCity = 'Current Location';
        }
        await fetchOpenMeteoWeather(latitude, longitude, resolvedCity, resolvedCountry, 'gps');
      },
      () => {
        setWeather((prev) => ({ ...prev, loading: false }));
      },
      { enableHighAccuracy: false, timeout: 6000 }
    );
  }, [fetchOpenMeteoWeather, phoneRadioOnline, weather.city, weather.country]);

  const searchWeatherCity = useCallback(
    async (cityName: string): Promise<boolean> => {
      const clean = cityName.trim();
      if (!clean || !phoneRadioOnline) return false;
      setWeather((prev) => ({ ...prev, loading: true }));
      try {
        const res = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
            clean
          )}&count=1&language=en&format=json`
        );
        if (!res.ok) throw new Error('Geocoding failed');
        const json = (await res.json()) as {
          results?: Array<{ name: string; country?: string; latitude: number; longitude: number }>;
        };
        const hit = json.results?.[0];
        if (!hit) {
          setWeather((prev) => ({ ...prev, loading: false }));
          return false;
        }
        await fetchOpenMeteoWeather(
          hit.latitude,
          hit.longitude,
          hit.name,
          hit.country || null,
          'search'
        );
        return true;
      } catch {
        setWeather((prev) => ({ ...prev, loading: false }));
        return false;
      }
    },
    [fetchOpenMeteoWeather, phoneRadioOnline]
  );

  useEffect(() => {
    readConnectionMeta();
    const handleOnline = () => {
      setDeviceOnline(true);
      readConnectionMeta();
      pingInternet();
      detectRealGeoAndIsp();
    };
    const handleOffline = () => {
      setDeviceOnline(false);
      setLatencyMs(null);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const nav = navigator as Navigator & { connection?: NetworkInformationLike };
    const conn = nav.connection;
    conn?.addEventListener?.('change', readConnectionMeta);

    pingInternet();
    if (!geoFetchedRef.current && phoneRadioOnline) {
      geoFetchedRef.current = true;
      detectRealGeoAndIsp();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      conn?.removeEventListener?.('change', readConnectionMeta);
    };
  }, [detectRealGeoAndIsp, phoneRadioOnline, pingInternet, readConnectionMeta]);

  const wifiDisplayLabel = !deviceOnline
    ? 'No Internet'
    : ispName && latencyMs
      ? `${ispName} · ${latencyMs}ms`
      : ispName
        ? ispName
        : effectiveType && latencyMs
          ? `${effectiveType.toUpperCase()} · ${latencyMs}ms`
          : latencyMs
            ? `Online · ${latencyMs}ms`
            : 'Connected';

  return {
    deviceOnline,
    connectionType,
    effectiveType,
    downlinkMbps,
    rttMs,
    latencyMs,
    ispName,
    wifiDisplayLabel,
    checking,
    weather,
    recheck: () => {
      pingInternet();
      detectRealGeoAndIsp();
    },
    useGpsLocation,
    searchWeatherCity,
  };
}
