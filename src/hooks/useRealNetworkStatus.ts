import { useCallback, useEffect, useState } from 'react';

export interface RealNetworkStatus {
  deviceOnline: boolean;
  effectiveType: string | null;
  downlinkMbps: number | null;
  rttMs: number | null;
  latencyMs: number | null;
  checking: boolean;
  recheck: () => void;
}

interface NetworkInformationLike {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

export function useRealNetworkStatus(phoneRadioOnline: boolean): RealNetworkStatus {
  const [deviceOnline, setDeviceOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [effectiveType, setEffectiveType] = useState<string | null>(null);
  const [downlinkMbps, setDownlinkMbps] = useState<number | null>(null);
  const [rttMs, setRttMs] = useState<number | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [checking, setChecking] = useState(false);

  const readConnectionMeta = useCallback(() => {
    const nav = navigator as Navigator & { connection?: NetworkInformationLike };
    const conn = nav.connection;
    if (conn) {
      setEffectiveType(conn.effectiveType || null);
      setDownlinkMbps(typeof conn.downlink === 'number' ? conn.downlink : null);
      setRttMs(typeof conn.rtt === 'number' ? conn.rtt : null);
    }
  }, []);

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

  useEffect(() => {
    readConnectionMeta();
    const handleOnline = () => {
      setDeviceOnline(true);
      readConnectionMeta();
      pingInternet();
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

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      conn?.removeEventListener?.('change', readConnectionMeta);
    };
  }, [pingInternet, readConnectionMeta]);

  return {
    deviceOnline,
    effectiveType,
    downlinkMbps,
    rttMs,
    latencyMs,
    checking,
    recheck: pingInternet,
  };
}
