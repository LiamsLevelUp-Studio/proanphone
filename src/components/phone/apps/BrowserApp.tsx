import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  ExternalLink,
  Globe,
  History,
  Home,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Signal,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { RealNetworkStatus } from '../../../hooks/useRealNetworkStatus';
import { ACCENT_PALETTES, type PhoneSettingsState } from '../../../types/phone';

interface BrowserAppProps {
  settings: PhoneSettingsState;
  hasSim: boolean;
  profileUid: string | null;
  network: RealNetworkStatus;
  onUpdateSettings: (partial: Partial<PhoneSettingsState>) => void;
}

interface NavEntry {
  title: string;
  mode: 'home' | 'search' | 'web' | 'reader';
  query?: string;
  url?: string;
}

interface BrowserTab {
  id: string;
  entries: NavEntry[];
  index: number;
}

interface BrowserBookmark {
  id: string;
  title: string;
  url: string;
  short: string;
}

interface SearchResultItem {
  pageid: number;
  title: string;
  snippet: string;
  url: string;
}

interface ReaderSummary {
  title: string;
  description?: string;
  extract: string;
  thumbnail?: string;
  url: string;
}

interface DiscoverArticle {
  title: string;
  description: string;
  url: string;
}

const DEFAULT_BOOKMARKS: BrowserBookmark[] = [
  {
    id: 'bm-wiki',
    title: 'Wikipedia',
    url: 'https://en.m.wikipedia.org/wiki/Main_Page',
    short: 'W',
  },
  {
    id: 'bm-osm',
    title: 'OpenStreetMap',
    url: 'https://www.openstreetmap.org/export/embed.html?bbox=-122.52%2C37.70%2C-122.35%2C37.82&layer=mapnik',
    short: 'M',
  },
  {
    id: 'bm-archive',
    title: 'Internet Archive',
    url: 'https://archive.org',
    short: 'A',
  },
  {
    id: 'bm-example',
    title: 'Example Web',
    url: 'https://example.com',
    short: 'E',
  },
];

function stripHtmlTags(html: string): string {
  return html.replace(/<[^>]*>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#039;/g, "'");
}

function normalizeSafeUrl(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;

  // Block dangerous schemes upfront
  if (/^(javascript|data|vbscript|file|blob):/i.test(trimmed)) {
    return null;
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (!candidate.includes('.')) return null;
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function formatHostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function extractWikiTitleFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith('wikipedia.org')) return null;
    const match = parsed.pathname.match(/\/wiki\/(.+)$/);
    if (!match) return null;
    return decodeURIComponent(match[1]).replace(/_/g, ' ');
  } catch {
    return null;
  }
}

function createHomeTab(): BrowserTab {
  return {
    id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    entries: [{ title: 'New Tab', mode: 'home' }],
    index: 0,
  };
}

export function BrowserApp({
  settings,
  hasSim,
  profileUid,
  network,
  onUpdateSettings,
}: BrowserAppProps) {
  const isKore = settings.osStyle === 'kore';
  const isDark = settings.darkMode;
  const accent = ACCENT_PALETTES[settings.accentColor] ?? ACCENT_PALETTES.cobalt;

  const storageKey = profileUid ? `auraos_browser_${profileUid}` : null;

  const [tabs, setTabs] = useState<BrowserTab[]>(() => [createHomeTab()]);
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0].id);
  const [addressInput, setAddressInput] = useState('');
  const [bookmarks, setBookmarks] = useState<BrowserBookmark[]>(DEFAULT_BOOKMARKS);
  const [historyItems, setHistoryItems] = useState<Array<{ title: string; url: string; time: string }>>([]);

  const [sheetView, setSheetView] = useState<'none' | 'tabs' | 'bookmarks' | 'history'>('none');
  const [iframeKey, setIframeKey] = useState(0);
  const [frameLoading, setFrameLoading] = useState(false);

  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [readerData, setReaderData] = useState<ReaderSummary | null>(null);
  const [readerLoading, setReaderLoading] = useState(false);

  const [discoverItems, setDiscoverItems] = useState<DiscoverArticle[]>([]);
  const [discoverLoading, setDiscoverLoading] = useState(false);

  const hasWifi = settings.wifiEnabled && !settings.airplaneMode;
  const hasCellular = settings.cellularEnabled && hasSim && !settings.airplaneMode;
  const hasPhoneRadio = hasWifi || hasCellular;
  const isInternetReady = hasPhoneRadio && network.deviceOnline;

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );
  const currentEntry = activeTab.entries[activeTab.index];

  // Reset or load bookmarks/history when user signs in/out
  useEffect(() => {
    setTabs(() => {
      const fresh = createHomeTab();
      setActiveTabId(fresh.id);
      return [fresh];
    });
    setSheetView('none');
    setSearchResults([]);
    setReaderData(null);

    if (!storageKey) {
      setBookmarks(DEFAULT_BOOKMARKS);
      setHistoryItems([]);
      return;
    }

    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          bookmarks?: BrowserBookmark[];
          history?: Array<{ title: string; url: string; time: string }>;
        };
        setBookmarks(Array.isArray(parsed.bookmarks) && parsed.bookmarks.length ? parsed.bookmarks : DEFAULT_BOOKMARKS);
        setHistoryItems(Array.isArray(parsed.history) ? parsed.history : []);
      } else {
        setBookmarks(DEFAULT_BOOKMARKS);
        setHistoryItems([]);
      }
    } catch {
      setBookmarks(DEFAULT_BOOKMARKS);
      setHistoryItems([]);
    }
  }, [storageKey]);

  // Persist bookmarks & history for signed-in user
  useEffect(() => {
    if (!storageKey) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({
          bookmarks: bookmarks.slice(0, 24),
          history: historyItems.slice(0, 30),
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [storageKey, bookmarks, historyItems]);

  // Keep address bar synced with active tab
  useEffect(() => {
    if (currentEntry.mode === 'home') {
      setAddressInput('');
    } else if (currentEntry.mode === 'search') {
      setAddressInput(currentEntry.query || '');
    } else {
      setAddressInput(currentEntry.url || '');
    }
  }, [activeTab.id, activeTab.index, currentEntry.mode, currentEntry.query, currentEntry.url]);

  // Load real Discover articles from Wikipedia REST feed when on Home & online
  const loadDiscoverFeed = useCallback(async () => {
    if (!isInternetReady) return;
    setDiscoverLoading(true);
    try {
      const now = new Date();
      // Use yesterday UTC so featured feed is guaranteed published
      const yest = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const yyyy = yest.getUTCFullYear();
      const mm = String(yest.getUTCMonth() + 1).padStart(2, '0');
      const dd = String(yest.getUTCDate()).padStart(2, '0');
      const res = await fetch(
        `https://en.wikipedia.org/api/rest_v1/feed/featured/${yyyy}/${mm}/${dd}`,
        { cache: 'default' }
      );
      if (!res.ok) throw new Error('Feed unavailable');
      const data = (await res.json()) as {
        tfa?: {
          titles?: { normalized?: string };
          description?: string;
          content_urls?: { mobile?: { page?: string } };
        };
        mostread?: {
          articles?: Array<{
            titles?: { normalized?: string };
            description?: string;
            content_urls?: { mobile?: { page?: string } };
          }>;
        };
      };

      const items: DiscoverArticle[] = [];
      if (data.tfa?.titles?.normalized && data.tfa.content_urls?.mobile?.page) {
        items.push({
          title: data.tfa.titles.normalized,
          description: data.tfa.description || 'Featured live article',
          url: data.tfa.content_urls.mobile.page,
        });
      }
      const trending = data.mostread?.articles || [];
      for (const art of trending) {
        if (items.length >= 4) break;
        const t = art.titles?.normalized;
        const u = art.content_urls?.mobile?.page;
        if (t && u && !t.includes('Main Page') && !t.startsWith('Special:')) {
          items.push({
            title: t,
            description: art.description || 'Trending on Wikipedia',
            url: u,
          });
        }
      }
      setDiscoverItems(items);
    } catch {
      // Quietly fall back if offline/blocked
    } finally {
      setDiscoverLoading(false);
    }
  }, [isInternetReady]);

  useEffect(() => {
    if (isInternetReady && discoverItems.length === 0) {
      loadDiscoverFeed();
    }
  }, [isInternetReady, discoverItems.length, loadDiscoverFeed]);

  const pushEntry = useCallback(
    (entry: NavEntry) => {
      setSheetView('none');
      setTabs((prev) =>
        prev.map((tab) => {
          if (tab.id !== activeTab.id) return tab;
          const sliced = tab.entries.slice(0, tab.index + 1);
          return {
            ...tab,
            entries: [...sliced, entry],
            index: sliced.length,
          };
        })
      );

      if ((entry.mode === 'web' || entry.mode === 'reader') && entry.url) {
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setHistoryItems((prev) => [
          { title: entry.title, url: entry.url!, time },
          ...prev.filter((h) => h.url !== entry.url).slice(0, 24),
        ]);
      }
    },
    [activeTab.id]
  );

  const runLiveSearch = useCallback(async (queryText: string) => {
    setSearchLoading(true);
    setSearchError(null);
    setSearchResults([]);
    try {
      const endpoint = `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=10&srsearch=${encodeURIComponent(
        queryText
      )}`;
      const res = await fetch(endpoint);
      if (!res.ok) throw new Error('Search request failed');
      const json = (await res.json()) as {
        query?: {
          search?: Array<{ pageid: number; title: string; snippet: string }>;
        };
      };
      const items = (json.query?.search || []).map((row) => ({
        pageid: row.pageid,
        title: row.title,
        snippet: stripHtmlTags(row.snippet),
        url: `https://en.m.wikipedia.org/wiki/${encodeURIComponent(row.title.replace(/ /g, '_'))}`,
      }));
      setSearchResults(items);
    } catch {
      setSearchError('Could not reach live search over the internet.');
    } finally {
      setSearchLoading(false);
    }
  }, []);

  const loadReaderArticle = useCallback(async (topicTitle: string, url: string) => {
    setReaderLoading(true);
    setReaderData(null);
    try {
      const res = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
          topicTitle.replace(/ /g, '_')
        )}`
      );
      if (!res.ok) throw new Error('Reader unavailable');
      const data = (await res.json()) as {
        title?: string;
        description?: string;
        extract?: string;
        thumbnail?: { source?: string };
      };
      setReaderData({
        title: data.title || topicTitle,
        description: data.description,
        extract: data.extract || 'No article summary available.',
        thumbnail: data.thumbnail?.source,
        url,
      });
    } catch {
      setReaderData({
        title: topicTitle,
        extract: 'Reader summary could not be fetched for this page. Try Live Web view.',
        url,
      });
    } finally {
      setReaderLoading(false);
    }
  }, []);

  const navigateToInput = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    const safeUrl = normalizeSafeUrl(trimmed);
    if (safeUrl) {
      setFrameLoading(true);
      pushEntry({
        title: formatHostLabel(safeUrl),
        mode: 'web',
        url: safeUrl,
      });
      setIframeKey((k) => k + 1);
    } else {
      pushEntry({
        title: `Search: ${trimmed}`,
        mode: 'search',
        query: trimmed,
      });
      if (isInternetReady) {
        runLiveSearch(trimmed);
      }
    }
  };

  const openWebUrl = (url: string, title?: string) => {
    const safe = normalizeSafeUrl(url);
    if (!safe) return;
    setFrameLoading(true);
    pushEntry({
      title: title || formatHostLabel(safe),
      mode: 'web',
      url: safe,
    });
    setIframeKey((k) => k + 1);
  };

  const openReaderForCurrent = () => {
    if (!currentEntry.url) return;
    const wikiTitle = extractWikiTitleFromUrl(currentEntry.url);
    const topic = wikiTitle || currentEntry.title || formatHostLabel(currentEntry.url);
    pushEntry({
      title: topic,
      mode: 'reader',
      url: currentEntry.url,
    });
    loadReaderArticle(topic, currentEntry.url);
  };

  const goBack = () => {
    if (activeTab.index <= 0) return;
    const nextIdx = activeTab.index - 1;
    const target = activeTab.entries[nextIdx];
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, index: nextIdx } : t))
    );
    if (target.mode === 'search' && target.query && isInternetReady) {
      runLiveSearch(target.query);
    } else if (target.mode === 'reader' && target.url) {
      loadReaderArticle(target.title, target.url);
    }
  };

  const goForward = () => {
    if (activeTab.index >= activeTab.entries.length - 1) return;
    const nextIdx = activeTab.index + 1;
    const target = activeTab.entries[nextIdx];
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, index: nextIdx } : t))
    );
    if (target.mode === 'search' && target.query && isInternetReady) {
      runLiveSearch(target.query);
    } else if (target.mode === 'reader' && target.url) {
      loadReaderArticle(target.title, target.url);
    }
  };

  const handleReload = () => {
    network.recheck();
    if (currentEntry.mode === 'web') {
      setFrameLoading(true);
      setIframeKey((k) => k + 1);
    } else if (currentEntry.mode === 'search' && currentEntry.query && isInternetReady) {
      runLiveSearch(currentEntry.query);
    } else if (currentEntry.mode === 'reader' && currentEntry.url) {
      loadReaderArticle(currentEntry.title, currentEntry.url);
    } else {
      loadDiscoverFeed();
    }
  };

  const isBookmarked = Boolean(
    currentEntry.url && bookmarks.some((b) => b.url === currentEntry.url)
  );

  const toggleBookmark = () => {
    if (!currentEntry.url) return;
    if (isBookmarked) {
      setBookmarks((prev) => prev.filter((b) => b.url !== currentEntry.url));
    } else {
      const label = currentEntry.title || formatHostLabel(currentEntry.url);
      setBookmarks((prev) => [
        {
          id: `bm-${Date.now()}`,
          title: label.slice(0, 24),
          url: currentEntry.url!,
          short: label.slice(0, 1).toUpperCase(),
        },
        ...prev,
      ]);
    }
  };

  const addNewTab = () => {
    const fresh = createHomeTab();
    setTabs((prev) => [...prev, fresh]);
    setActiveTabId(fresh.id);
    setSheetView('none');
  };

  const closeTab = (id: string) => {
    if (tabs.length === 1) {
      const fresh = createHomeTab();
      setTabs([fresh]);
      setActiveTabId(fresh.id);
      setSheetView('none');
      return;
    }
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    if (activeTabId === id) {
      setActiveTabId(remaining[remaining.length - 1].id);
    }
  };

  const connectionBanner = !isInternetReady
    ? settings.airplaneMode
      ? 'Airplane Mode'
      : !hasPhoneRadio
        ? 'Wi-Fi & Data Off'
        : 'Host Offline'
    : hasWifi
      ? `Wi-Fi · AuraHome_6E${network.latencyMs ? ` (${network.latencyMs}ms)` : ''}`
      : `5G · Aura 5G${network.latencyMs ? ` (${network.latencyMs}ms)` : ''}`;

  const renderAddressBar = () => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        navigateToInput(addressInput);
      }}
      className="flex items-center gap-1.5 flex-1 min-w-0"
    >
      <div
        className={`flex-1 flex items-center gap-1.5 h-8 px-2.5 min-w-0 border ${
          isKore
            ? 'rounded-xl bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
            : 'rounded-full bg-slate-100 dark:bg-slate-800/90 border-transparent'
        }`}
      >
        {currentEntry.url ? (
          <Lock className="w-3 h-3 text-emerald-500 shrink-0" />
        ) : (
          <Search className="w-3 h-3 text-slate-400 shrink-0" />
        )}
        <input
          type="text"
          value={addressInput}
          onChange={(e) => setAddressInput(e.target.value)}
          placeholder="Search web or enter URL..."
          className="w-full bg-transparent text-[11px] focus:outline-none truncate"
        />
        {addressInput && (
          <button
            type="button"
            onClick={() => setAddressInput('')}
            aria-label="Clear address"
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    </form>
  );

  const renderOfflineScreen = () => (
    <div className="h-full flex flex-col items-center justify-center p-6 text-center space-y-4">
      <div
        className={`w-14 h-14 ${
          isKore ? 'rounded-2xl' : 'rounded-full'
        } bg-rose-500/12 text-rose-500 flex items-center justify-center`}
      >
        <WifiOff className="w-7 h-7" />
      </div>

      <div className="space-y-1.5 max-w-[240px]">
        <h3 className="font-display text-base font-semibold">No Internet Connection</h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {settings.airplaneMode
            ? 'Airplane mode is enabled on your phone. Turn it off to connect to Wi-Fi or 5G.'
            : !hasPhoneRadio
              ? 'Both Wi-Fi and 5G mobile data are turned off in phone settings.'
              : 'Your real browser connection is currently offline. Check your device Wi-Fi and retry.'}
        </p>
      </div>

      <div className="w-full max-w-[230px] space-y-2">
        {settings.airplaneMode && (
          <button
            type="button"
            onClick={() => onUpdateSettings({ airplaneMode: false, wifiEnabled: true })}
            className={`w-full py-2.5 text-xs font-semibold text-white ${accent.primaryBg} ${
              isKore ? 'rounded-xl' : 'rounded-full'
            } cursor-pointer`}
          >
            Turn Off Airplane Mode
          </button>
        )}
        {!settings.airplaneMode && !settings.wifiEnabled && (
          <button
            type="button"
            onClick={() => onUpdateSettings({ wifiEnabled: true })}
            className={`w-full py-2.5 text-xs font-semibold text-white ${accent.primaryBg} ${
              isKore ? 'rounded-xl' : 'rounded-full'
            } cursor-pointer flex items-center justify-center gap-1.5`}
          >
            <Wifi className="w-3.5 h-3.5" />
            <span>Turn On Wi-Fi</span>
          </button>
        )}
        {!settings.airplaneMode && hasSim && !settings.cellularEnabled && (
          <button
            type="button"
            onClick={() => onUpdateSettings({ cellularEnabled: true })}
            className={`w-full py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 ${
              isKore ? 'rounded-xl' : 'rounded-full'
            } cursor-pointer flex items-center justify-center gap-1.5`}
          >
            <Signal className="w-3.5 h-3.5" />
            <span>Enable 5G SIM Data</span>
          </button>
        )}
        <button
          type="button"
          onClick={handleReload}
          className={`w-full py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 ${
            isKore ? 'rounded-xl' : 'rounded-full'
          } cursor-pointer`}
        >
          Retry Connection
        </button>
      </div>
    </div>
  );

  const renderViewportContent = () => {
    if (sheetView === 'tabs') {
      return (
        <div className="h-full flex flex-col p-3.5 space-y-3 overflow-y-auto phone-scroll">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold">Open Tabs ({tabs.length})</h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={addNewTab}
                className={`px-2.5 py-1 text-[11px] font-semibold text-white ${accent.primaryBg} ${
                  isKore ? 'rounded-xl' : 'rounded-full'
                } flex items-center gap-1 cursor-pointer`}
              >
                <Plus className="w-3 h-3" />
                <span>New Tab</span>
              </button>
              <button
                type="button"
                onClick={() => setSheetView('none')}
                className="p-1.5 rounded-full hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close tabs view"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {tabs.map((tab) => {
              const entry = tab.entries[tab.index];
              const isCurrent = tab.id === activeTab.id;
              return (
                <div
                  key={tab.id}
                  className={`p-3 border flex flex-col justify-between min-h-[96px] ${
                    isKore ? 'rounded-2xl' : 'rounded-3xl'
                  } ${
                    isCurrent
                      ? 'border-blue-600 bg-blue-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTabId(tab.id);
                        setSheetView('none');
                      }}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="text-xs font-semibold truncate">{entry.title}</div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">
                        {entry.url ? formatHostLabel(entry.url) : entry.query || 'Start Page'}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => closeTab(tab.id)}
                      aria-label={`Close ${entry.title}`}
                      className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTabId(tab.id);
                      setSheetView('none');
                    }}
                    className="text-[10px] font-medium text-blue-600 dark:text-blue-400 text-left cursor-pointer"
                  >
                    {isCurrent ? 'Active' : 'Switch to tab'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (sheetView === 'bookmarks') {
      return (
        <div className="h-full flex flex-col p-3.5 space-y-3 overflow-y-auto phone-scroll">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold">Bookmarks</h3>
            <button
              type="button"
              onClick={() => setSheetView('none')}
              aria-label="Close bookmarks"
              className="p-1.5 rounded-full hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-1.5">
            {bookmarks.map((bm) => (
              <div
                key={bm.id}
                className={`p-2.5 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2 ${
                  isKore ? 'rounded-xl' : 'rounded-2xl'
                }`}
              >
                <button
                  type="button"
                  onClick={() => openWebUrl(bm.url, bm.title)}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <span
                    className={`w-8 h-8 ${
                      isKore ? 'rounded-xl' : 'rounded-full'
                    } ${accent.softBg} ${accent.textClass} text-xs font-bold flex items-center justify-center shrink-0`}
                  >
                    {bm.short}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{bm.title}</div>
                    <div className="text-[10px] text-slate-400 truncate">{formatHostLabel(bm.url)}</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setBookmarks((prev) => prev.filter((item) => item.id !== bm.id))}
                  aria-label={`Remove ${bm.title}`}
                  className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (sheetView === 'history') {
      return (
        <div className="h-full flex flex-col p-3.5 space-y-3 overflow-y-auto phone-scroll">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold">History</h3>
            <div className="flex items-center gap-2">
              {historyItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHistoryItems([])}
                  className="text-[11px] text-rose-500 font-medium cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setSheetView('none')}
                aria-label="Close history"
                className="p-1.5 rounded-full hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {historyItems.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Pages you visit will appear here.
            </div>
          ) : (
            <div className="space-y-1.5">
              {historyItems.map((h, idx) => (
                <button
                  key={`${h.url}-${idx}`}
                  type="button"
                  onClick={() => openWebUrl(h.url, h.title)}
                  className={`w-full p-2.5 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2 text-left cursor-pointer ${
                    isKore ? 'rounded-xl' : 'rounded-2xl'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{h.title}</div>
                    <div className="text-[10px] text-slate-400 truncate">{formatHostLabel(h.url)}</div>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 tabular-nums shrink-0">
                    {h.time}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (!isInternetReady) {
      return renderOfflineScreen();
    }

    if (currentEntry.mode === 'search') {
      return (
        <div className="h-full overflow-y-auto phone-scroll p-3.5 space-y-3">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="truncate">
              Live Web Results for <strong className="text-slate-800 dark:text-slate-200">{currentEntry.query}</strong>
            </span>
            <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 shrink-0">
              {hasWifi ? 'Wi-Fi' : '5G'}
            </span>
          </div>

          {searchLoading ? (
            <div className="py-12 text-center text-xs text-slate-400">
              Searching live web...
            </div>
          ) : searchError ? (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-center space-y-2">
              <p className="text-xs text-rose-500">{searchError}</p>
              <button
                type="button"
                onClick={handleReload}
                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-medium cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : searchResults.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No articles matched "{currentEntry.query}". Try another term or enter a full website URL.
            </div>
          ) : (
            <div className="space-y-2.5">
              {searchResults.map((item) => (
                <div
                  key={item.pageid}
                  className={`p-3 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5 ${
                    isKore ? 'rounded-2xl' : 'rounded-3xl'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => openWebUrl(item.url, item.title)}
                    className="text-left w-full cursor-pointer group"
                  >
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono truncate">
                      en.m.wikipedia.org
                    </div>
                    <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 group-hover:underline">
                      {item.title}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2 mt-0.5">
                      {item.snippet}...
                    </p>
                  </button>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        pushEntry({ title: item.title, mode: 'reader', url: item.url });
                        loadReaderArticle(item.title, item.url);
                      }}
                      className="text-[10px] font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>Reader Summary</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (currentEntry.mode === 'reader') {
      return (
        <div className="h-full overflow-y-auto phone-scroll p-4 space-y-3">
          {readerLoading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading reader view...</div>
          ) : readerData ? (
            <article className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => openWebUrl(readerData.url, readerData.title)}
                  className={`px-2.5 py-1 text-[10px] font-medium border border-slate-200 dark:border-slate-700 ${
                    isKore ? 'rounded-lg' : 'rounded-full'
                  } cursor-pointer`}
                >
                  Switch to Full Webpage
                </button>
                <a
                  href={readerData.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] text-blue-600 dark:text-blue-400 inline-flex items-center gap-1"
                >
                  <span>Source</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <h3 className="font-display text-lg font-semibold leading-snug">{readerData.title}</h3>
              {readerData.description && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{readerData.description}</p>
              )}
              {readerData.thumbnail && (
                <img
                  src={readerData.thumbnail}
                  alt={readerData.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-40 object-cover rounded-2xl"
                />
              )}
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {readerData.extract}
              </p>
            </article>
          ) : null}
        </div>
      );
    }

    if (currentEntry.mode === 'web' && currentEntry.url) {
      const safeHref = normalizeSafeUrl(currentEntry.url);
      const isWiki = Boolean(extractWikiTitleFromUrl(currentEntry.url));
      return (
        <div className="h-full flex flex-col">
          {/* Thin status/action strip */}
          <div className="px-3 py-1.5 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2 text-[10px] bg-slate-50/90 dark:bg-slate-900/90 shrink-0">
            <span className="truncate text-slate-500 dark:text-slate-400 font-mono">
              {formatHostLabel(currentEntry.url)}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {isWiki && (
                <button
                  type="button"
                  onClick={openReaderForCurrent}
                  className="text-blue-600 dark:text-blue-400 font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Reader</span>
                </button>
              )}
              {safeHref && (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="If a site blocks embedded frames, open directly"
                  className="text-slate-600 dark:text-slate-300 hover:text-blue-600 inline-flex items-center gap-1"
                >
                  <span>Pop-out</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {frameLoading && (
            <div className="h-0.5 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden shrink-0">
              <div className={`h-full w-1/2 ${accent.primaryBg} animate-pulse`} />
            </div>
          )}

          {safeHref && (
            <iframe
              key={`${activeTab.id}-${iframeKey}-${safeHref}`}
              src={safeHref}
              title={currentEntry.title}
              sandbox="allow-scripts allow-forms allow-popups allow-same-origin"
              referrerPolicy="no-referrer"
              onLoad={() => setFrameLoading(false)}
              className="flex-1 w-full border-0 bg-white"
            />
          )}
        </div>
      );
    }

    // Home / Start Page
    return (
      <div className="h-full overflow-y-auto phone-scroll p-4 space-y-4">
        {/* Live Connection Pill */}
        <div
          className={`px-3 py-2 border flex items-center justify-between text-[11px] ${
            isKore ? 'rounded-2xl' : 'rounded-full'
          } border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900`}
        >
          <span className="flex items-center gap-1.5 font-medium truncate">
            {hasWifi ? (
              <Wifi className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            ) : (
              <Signal className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            )}
            <span className="truncate">{connectionBanner}</span>
          </span>
          <span className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium shrink-0">
            <ShieldCheck className="w-3 h-3" />
            <span>Live</span>
          </span>
        </div>

        {/* Brand / Search Hero */}
        <div className="pt-1 text-center space-y-2.5">
          <div
            className={`w-11 h-11 mx-auto ${
              isKore ? 'rounded-2xl' : 'rounded-full'
            } ${accent.primaryBg} text-white flex items-center justify-center shadow-sm`}
          >
            <Globe className="w-5 h-5" />
          </div>
          <div className="font-display text-base font-semibold tracking-tight">
            {isKore ? 'KoreNet Browser' : 'Luma Web'}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigateToInput(addressInput);
            }}
          >
            <div
              className={`flex items-center gap-2 px-3.5 h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs ${
                isKore ? 'rounded-2xl' : 'rounded-full'
              }`}
            >
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={addressInput}
                onChange={(e) => setAddressInput(e.target.value)}
                placeholder="Search Wikipedia or enter URL..."
                className="w-full bg-transparent text-xs focus:outline-none"
              />
            </div>
          </form>
        </div>

        {/* Speed Dial Bookmarks */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span>Bookmarks</span>
            <button
              type="button"
              onClick={() => setSheetView('bookmarks')}
              className="text-blue-600 dark:text-blue-400 cursor-pointer"
            >
              Manage
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {bookmarks.slice(0, 8).map((bm) => (
              <button
                key={bm.id}
                type="button"
                onClick={() => openWebUrl(bm.url, bm.title)}
                className="flex flex-col items-center gap-1.5 group cursor-pointer"
              >
                <span
                  className={`w-11 h-11 ${
                    isKore ? 'rounded-[14px]' : 'rounded-full'
                  } border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${
                    accent.textClass
                  } font-display text-sm font-bold flex items-center justify-center group-hover:scale-105 transition-transform`}
                >
                  {bm.short}
                </span>
                <span className="text-[10px] text-slate-600 dark:text-slate-300 truncate max-w-full">
                  {bm.title}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Real Live Internet Feed */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span>Live Discover</span>
            {discoverLoading && <span className="text-[10px]">Updating...</span>}
          </div>
          {discoverItems.length === 0 && !discoverLoading ? (
            <button
              type="button"
              onClick={loadDiscoverFeed}
              className={`w-full p-3 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 cursor-pointer ${
                isKore ? 'rounded-2xl' : 'rounded-3xl'
              }`}
            >
              Tap to load live headlines
            </button>
          ) : (
            <div className="space-y-2">
              {discoverItems.map((item) => (
                <button
                  key={item.url}
                  type="button"
                  onClick={() => openWebUrl(item.url, item.title)}
                  className={`w-full p-3 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-left hover:border-blue-500/60 transition-colors cursor-pointer ${
                    isKore ? 'rounded-2xl' : 'rounded-3xl'
                  }`}
                >
                  <div className="text-xs font-semibold truncate">{item.title}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {item.description}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const navControls = (
    <div className="flex items-center gap-0.5 shrink-0">
      <button
        type="button"
        onClick={goBack}
        disabled={activeTab.index <= 0}
        aria-label="Back"
        className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={goForward}
        disabled={activeTab.index >= activeTab.entries.length - 1}
        aria-label="Forward"
        className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
      >
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={() => pushEntry({ title: 'New Tab', mode: 'home' })}
        aria-label="Browser Home"
        className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
      >
        <Home className="w-3.5 h-3.5" />
      </button>
      {currentEntry.url ? (
        <button
          type="button"
          onClick={toggleBookmark}
          aria-label="Toggle bookmark"
          className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Bookmark
            className={`w-3.5 h-3.5 ${
              isBookmarked ? 'fill-amber-400 text-amber-400' : ''
            }`}
          />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setSheetView((v) => (v === 'history' ? 'none' : 'history'))}
          aria-label="History"
          className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <History className="w-3.5 h-3.5" />
        </button>
      )}
      <button
        type="button"
        onClick={() => setSheetView((v) => (v === 'tabs' ? 'none' : 'tabs'))}
        aria-label="Open tabs"
        className="px-1.5 py-0.5 rounded-md border border-slate-300 dark:border-slate-700 text-[10px] font-mono font-bold tabular-nums hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
      >
        {tabs.length}
      </button>
    </div>
  );

  return (
    <div
      className={`h-full flex flex-col ${
        isDark ? 'bg-[#0F131A] text-slate-100' : 'bg-[#F8FAFC] text-slate-900'
      }`}
    >
      {/* Luma Pure: Top Address Bar + Toolbar */}
      {!isKore ? (
        <div className="px-2.5 py-2 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131822] flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => pushEntry({ title: 'New Tab', mode: 'home' })}
            aria-label="Browser Home"
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
          {renderAddressBar()}
          <button
            type="button"
            onClick={handleReload}
            aria-label="Reload"
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${frameLoading || network.checking ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setSheetView((v) => (v === 'tabs' ? 'none' : 'tabs'))}
            aria-label="Open tabs"
            className="w-6 h-6 rounded-lg border border-slate-300 dark:border-slate-700 text-[10px] font-mono font-bold tabular-nums flex items-center justify-center cursor-pointer shrink-0"
          >
            {tabs.length}
          </button>
        </div>
      ) : (
        /* KoreFlow: Compact Top Header Bar */
        <div className="px-3 py-1.5 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131822] flex items-center justify-between text-[11px] shrink-0">
          <span className="font-display font-semibold truncate">
            {currentEntry.title || 'KoreNet'}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono text-[10px] text-slate-400">
              {isInternetReady ? (hasWifi ? 'Wi-Fi' : '5G') : 'Offline'}
            </span>
            <button
              type="button"
              onClick={handleReload}
              aria-label="Reload"
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${frameLoading || network.checking ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      )}

      {/* Main Browser Viewport */}
      <div className="flex-1 overflow-hidden relative">
        {renderViewportContent()}
      </div>

      {/* Luma Pure compact bottom nav OR KoreFlow one-handed bottom URL + nav dock */}
      {isKore ? (
        <div className="px-2.5 py-2 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131822] space-y-1.5 shrink-0">
          {renderAddressBar()}
          <div className="flex items-center justify-between px-1">
            {navControls}
            <button
              type="button"
              onClick={() => setSheetView((v) => (v === 'bookmarks' ? 'none' : 'bookmarks'))}
              className="text-[10px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Bookmarks
            </button>
          </div>
        </div>
      ) : (
        <div className="px-3 py-1.5 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131822] flex items-center justify-between shrink-0">
          {navControls}
          <button
            type="button"
            onClick={() => setSheetView((v) => (v === 'bookmarks' ? 'none' : 'bookmarks'))}
            className="text-[10px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            Bookmarks
          </button>
        </div>
      )}
    </div>
  );
}
