import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Moon, Sun } from 'lucide-react';
import { auth, googleAuthProvider } from './lib/firebase';
import {
  createAlarm,
  createCalendarEvent,
  createContact,
  createGalleryPhoto,
  createMessage,
  createNote,
  ensureUserProfile,
  removeAlarm,
  removeCalendarEvent,
  removeContact,
  removeGalleryPhoto,
  removeMessage,
  removeNote,
  resetUserPhoneSettings,
  subscribeUserPhoneData,
  toggleAlarmDoc,
  toggleContactFavorite,
  togglePhotoFavorite,
  updateNote,
  updateUserProfile,
} from './services/phoneSync';
import {
  ACCENT_PALETTES,
  DEVICE_FINISHES,
  FACTORY_SETTINGS,
  GUEST_SAMPLE_ALARMS,
  GUEST_SAMPLE_CONTACTS,
  GUEST_SAMPLE_EVENTS,
  GUEST_SAMPLE_MESSAGES,
  GUEST_SAMPLE_NOTES,
  GUEST_SAMPLE_PHOTOS,
  WALLPAPERS,
  type AccentColor,
  type AppId,
  type CalendarEvent,
  type DeviceFinish,
  type GalleryPhoto,
  type OsStyle,
  type PhoneAlarm,
  type PhoneContact,
  type PhoneMessage,
  type PhoneNote,
  type PhoneSettingsState,
  type UserProfile,
  type WallpaperId,
} from './types/phone';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { PhoneSimulator } from './components/phone/PhoneSimulator';
import { StyleComparisonSection } from './components/StyleComparisonSection';
import { FeaturesBentoSection } from './components/FeaturesBentoSection';
import { ProfileSyncSection } from './components/ProfileSyncSection';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<PhoneSettingsState>(FACTORY_SETTINGS);
  const [activeApp, setActiveApp] = useState<AppId>('home');

  const [notes, setNotes] = useState<PhoneNote[]>(GUEST_SAMPLE_NOTES);
  const [alarms, setAlarms] = useState<PhoneAlarm[]>(GUEST_SAMPLE_ALARMS);
  const [contacts, setContacts] = useState<PhoneContact[]>(GUEST_SAMPLE_CONTACTS);
  const [messages, setMessages] = useState<PhoneMessage[]>(GUEST_SAMPLE_MESSAGES);
  const [events, setEvents] = useState<CalendarEvent[]>(GUEST_SAMPLE_EVENTS);
  const [photos, setPhotos] = useState<GalleryPhoto[]>(GUEST_SAMPLE_PHOTOS);

  const unsubRef = useRef<(() => void) | null>(null);

  // Apply Tailwind dark class cleanly on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.darkMode);
  }, [settings.darkMode]);

  // Auth listener: loads user data on sign-in, wipes to factory defaults on sign-out
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      if (unsubRef.current) {
        unsubRef.current();
        unsubRef.current = null;
      }

      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        // Signed out: reset immediately so user's saved data is not shown
        setProfile(null);
        setSettings(FACTORY_SETTINGS);
        setNotes(GUEST_SAMPLE_NOTES);
        setAlarms(GUEST_SAMPLE_ALARMS);
        setContacts(GUEST_SAMPLE_CONTACTS);
        setMessages(GUEST_SAMPLE_MESSAGES);
        setEvents(GUEST_SAMPLE_EVENTS);
        setPhotos(GUEST_SAMPLE_PHOTOS);
        setActiveApp('home');
        setAuthLoading(false);
        return;
      }

      try {
        await ensureUserProfile(nextUser);
        unsubRef.current = subscribeUserPhoneData(nextUser.uid, {
          onProfile: (p) => {
            setProfile(p);
            setSettings({
              osStyle: p.osStyle,
              deviceFinish: p.deviceFinish,
              wallpaperId: p.wallpaperId,
              accentColor: p.accentColor,
              darkMode: p.darkMode,
              navMode: p.navMode,
              brightness: p.brightness,
              volume: p.volume,
              wifiEnabled: p.wifiEnabled,
              bluetoothEnabled: p.bluetoothEnabled,
              cellularEnabled: p.cellularEnabled,
              dndEnabled: p.dndEnabled,
              airplaneMode: p.airplaneMode,
              flashlightOn: p.flashlightOn,
              autoRotate: p.autoRotate,
              batteryLevel: p.batteryLevel,
              weatherCity: p.weatherCity,
              weatherUnit: p.weatherUnit,
            });
          },
          onNotes: setNotes,
          onAlarms: setAlarms,
          onContacts: setContacts,
          onMessages: setMessages,
          onEvents: setEvents,
          onPhotos: setPhotos,
        });
      } catch (err) {
        console.error('Failed loading user phone profile:', err);
        setAuthError('Could not load saved profile right now.');
      } finally {
        setAuthLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubRef.current) unsubRef.current();
    };
  }, []);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      console.error('Sign-in error:', err);
      setAuthError('Sign-in was cancelled or blocked by popup settings.');
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Sign-out error:', err);
    }
  };

  const handleUpdateSettings = (partial: Partial<PhoneSettingsState>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
    if (user) {
      updateUserProfile(user.uid, partial).catch((err) =>
        console.error('Failed saving settings:', err)
      );
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const launchApp = (app: AppId) => {
    setActiveApp(app);
    scrollToSection('studio');
  };

  // App action handlers (write to Firestore when signed in, ephemeral in guest mode)
  const handleAddNote = (note: Omit<PhoneNote, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
    if (user) {
      createNote(user.uid, note).catch(console.error);
    } else {
      setNotes((prev) => [{ ...note, id: `guest-n-${Date.now()}`, ownerId: 'guest' }, ...prev]);
    }
  };

  const handleUpdateNote = (
    id: string,
    updates: Partial<Pick<PhoneNote, 'title' | 'body' | 'color' | 'pinned'>>
  ) => {
    if (user) {
      updateNote(user.uid, id, updates).catch(console.error);
    } else {
      setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...updates } : n)));
    }
  };

  const handleDeleteNote = (id: string) => {
    if (user) {
      removeNote(user.uid, id).catch(console.error);
    } else {
      setNotes((prev) => prev.filter((n) => n.id !== id));
    }
  };

  const handleAddAlarm = (alarm: Omit<PhoneAlarm, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
    if (user) {
      createAlarm(user.uid, alarm).catch(console.error);
    } else {
      setAlarms((prev) => [...prev, { ...alarm, id: `guest-a-${Date.now()}`, ownerId: 'guest' }]);
    }
  };

  const handleToggleAlarm = (id: string, enabled: boolean) => {
    if (user) {
      toggleAlarmDoc(user.uid, id, enabled).catch(console.error);
    } else {
      setAlarms((prev) => prev.map((a) => (a.id === id ? { ...a, enabled } : a)));
    }
  };

  const handleDeleteAlarm = (id: string) => {
    if (user) {
      removeAlarm(user.uid, id).catch(console.error);
    } else {
      setAlarms((prev) => prev.filter((a) => a.id !== id));
    }
  };

  const handleAddContact = (
    contact: Omit<PhoneContact, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (user) {
      createContact(user.uid, contact).catch(console.error);
    } else {
      setContacts((prev) => [
        ...prev,
        { ...contact, id: `guest-c-${Date.now()}`, ownerId: 'guest' },
      ]);
    }
  };

  const handleToggleContactFav = (id: string, favorite: boolean) => {
    if (user) {
      toggleContactFavorite(user.uid, id, favorite).catch(console.error);
    } else {
      setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, favorite } : c)));
    }
  };

  const handleDeleteContact = (id: string) => {
    if (user) {
      removeContact(user.uid, id).catch(console.error);
    } else {
      setContacts((prev) => prev.filter((c) => c.id !== id));
    }
  };

  const handleSendMessage = (msg: Omit<PhoneMessage, 'id' | 'ownerId' | 'createdAt'>) => {
    if (user) {
      createMessage(user.uid, msg).catch(console.error);
    } else {
      setMessages((prev) => [...prev, { ...msg, id: `guest-m-${Date.now()}`, ownerId: 'guest' }]);
    }
  };

  const handleDeleteMessage = (id: string) => {
    if (user) {
      removeMessage(user.uid, id).catch(console.error);
    } else {
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }
  };

  const handleAddEvent = (evt: Omit<CalendarEvent, 'id' | 'ownerId' | 'createdAt'>) => {
    if (user) {
      createCalendarEvent(user.uid, evt).catch(console.error);
    } else {
      setEvents((prev) => [...prev, { ...evt, id: `guest-e-${Date.now()}`, ownerId: 'guest' }]);
    }
  };

  const handleDeleteEvent = (id: string) => {
    if (user) {
      removeCalendarEvent(user.uid, id).catch(console.error);
    } else {
      setEvents((prev) => prev.filter((e) => e.id !== id));
    }
  };

  const handleCapturePhoto = (photo: Omit<GalleryPhoto, 'id' | 'ownerId' | 'createdAt'>) => {
    if (user) {
      createGalleryPhoto(user.uid, photo).catch(console.error);
    } else {
      setPhotos((prev) => [{ ...photo, id: `guest-p-${Date.now()}`, ownerId: 'guest' }, ...prev]);
    }
  };

  const handleTogglePhotoFav = (id: string, favorite: boolean) => {
    if (user) {
      togglePhotoFavorite(user.uid, id, favorite).catch(console.error);
    } else {
      setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, favorite } : p)));
    }
  };

  const handleDeletePhoto = (id: string) => {
    if (user) {
      removeGalleryPhoto(user.uid, id).catch(console.error);
    } else {
      setPhotos((prev) => prev.filter((p) => p.id !== id));
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#090C12] text-slate-900 dark:text-slate-100 transition-colors">
        <Navbar
          user={user}
          authLoading={authLoading}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onNavigate={scrollToSection}
        />

        <main className="flex-1">
          {/* Hero & Interactive Phone Studio */}
          <section id="studio" className="py-10 sm:py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              {/* Left Column: Controls & Proposition */}
              <div className="lg:col-span-6 space-y-8">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {user
                      ? `Signed in as ${profile?.displayName || user.email} · Synced`
                      : 'Guest Preview · Sign in to save your phone'}
                  </p>
                  <h1 className="mt-3 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance leading-[1.1]">
                    Your Android smartphone, tailored to Pixel or Galaxy.
                  </h1>
                  <p className="mt-4 text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                    Switch interfaces between Google Pixel Material You and Samsung One UI, customize
                    your hardware finish and wallpaper, and use every built-in phone app live.
                  </p>
                </div>

                {authError && (
                  <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
                    {authError}
                  </div>
                )}

                {/* Studio Configurator Card */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
                  {/* OS Style Segmented Switcher */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                      <span>Android Interface</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {settings.osStyle === 'pixel' ? 'Material You' : 'One UI'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                      {(
                        [
                          { id: 'pixel', label: 'Google Pixel' },
                          { id: 'samsung', label: 'Samsung Galaxy' },
                        ] as { id: OsStyle; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            handleUpdateSettings({
                              osStyle: opt.id,
                              wallpaperId:
                                opt.id === 'samsung' ? 'samsung-prism' : 'pixel-abstract',
                            })
                          }
                          className={`py-2.5 px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                            settings.osStyle === opt.id
                              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hardware Finish + Accent */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                        Chassis Finish
                      </span>
                      <div className="flex items-center gap-2.5">
                        {(Object.keys(DEVICE_FINISHES) as DeviceFinish[]).map((fId) => (
                          <button
                            key={fId}
                            type="button"
                            onClick={() => handleUpdateSettings({ deviceFinish: fId })}
                            title={DEVICE_FINISHES[fId].label}
                            aria-label={`Select ${DEVICE_FINISHES[fId].label} finish`}
                            className={`w-8 h-8 rounded-full border border-slate-300 dark:border-slate-700 cursor-pointer transition-transform ${
                              settings.deviceFinish === fId
                                ? 'ring-2 ring-offset-2 ring-blue-600 dark:ring-offset-slate-900 scale-105'
                                : 'hover:scale-105'
                            }`}
                            style={{ backgroundColor: DEVICE_FINISHES[fId].swatch }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                        System Accent
                      </span>
                      <div className="flex items-center gap-2.5">
                        {(Object.keys(ACCENT_PALETTES) as AccentColor[]).map((aId) => (
                          <button
                            key={aId}
                            type="button"
                            onClick={() => handleUpdateSettings({ accentColor: aId })}
                            title={ACCENT_PALETTES[aId].label}
                            aria-label={`Select ${ACCENT_PALETTES[aId].label} accent`}
                            className={`w-8 h-8 rounded-full cursor-pointer transition-transform ${
                              settings.accentColor === aId
                                ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 scale-105'
                                : 'hover:scale-105'
                            }`}
                            style={{ backgroundColor: ACCENT_PALETTES[aId].hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Wallpaper Picker */}
                  <div className="space-y-2">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                      Wallpaper
                    </span>
                    <div className="grid grid-cols-3 gap-2.5">
                      {(Object.keys(WALLPAPERS) as WallpaperId[]).map((wId) => {
                        const wp = WALLPAPERS[wId];
                        const selected = settings.wallpaperId === wId;
                        return (
                          <button
                            key={wId}
                            type="button"
                            onClick={() => handleUpdateSettings({ wallpaperId: wId })}
                            className={`group rounded-xl border p-1.5 text-left transition-colors cursor-pointer ${
                              selected
                                ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/30'
                                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                            }`}
                          >
                            <div className="aspect-[16/10] rounded-lg overflow-hidden">
                              <img
                                src={wp.url}
                                alt={wp.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                              />
                            </div>
                            <div className="mt-1.5 px-0.5 text-[11px] font-medium text-slate-800 dark:text-slate-200 truncate">
                              {wp.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Studio Actions */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => handleUpdateSettings({ darkMode: !settings.darkMode })}
                      className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-2 cursor-pointer"
                    >
                      {settings.darkMode ? (
                        <Sun className="w-3.5 h-3.5" />
                      ) : (
                        <Moon className="w-3.5 h-3.5" />
                      )}
                      <span>{settings.darkMode ? 'Light Theme' : 'Dark Theme'}</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => launchApp('settings')}
                        className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Phone Settings
                      </button>
                      <button
                        type="button"
                        onClick={() => launchApp('home')}
                        className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer"
                      >
                        Home Screen
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Live Interactive Android Smartphone */}
              <div className="lg:col-span-6 flex flex-col items-center">
                <PhoneSimulator
                  settings={settings}
                  activeApp={activeApp}
                  onChangeApp={setActiveApp}
                  userEmail={user?.email || null}
                  notes={notes}
                  alarms={alarms}
                  contacts={contacts}
                  messages={messages}
                  events={events}
                  photos={photos}
                  onUpdateSettings={handleUpdateSettings}
                  onAddNote={handleAddNote}
                  onUpdateNote={handleUpdateNote}
                  onDeleteNote={handleDeleteNote}
                  onAddAlarm={handleAddAlarm}
                  onToggleAlarm={handleToggleAlarm}
                  onDeleteAlarm={handleDeleteAlarm}
                  onAddContact={handleAddContact}
                  onToggleContactFavorite={handleToggleContactFav}
                  onDeleteContact={handleDeleteContact}
                  onSendMessage={handleSendMessage}
                  onDeleteMessage={handleDeleteMessage}
                  onAddEvent={handleAddEvent}
                  onDeleteEvent={handleDeleteEvent}
                  onCapturePhoto={handleCapturePhoto}
                  onTogglePhotoFavorite={handleTogglePhotoFav}
                  onDeletePhoto={handleDeletePhoto}
                />
                <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 text-center">
                  Tap the top status bar for Quick Settings · Side buttons control Volume & Lock
                </p>
              </div>
            </div>
          </section>

          <StyleComparisonSection
            currentStyle={settings.osStyle}
            onSelectStyle={(style) =>
              handleUpdateSettings({
                osStyle: style,
                wallpaperId: style === 'samsung' ? 'samsung-prism' : 'pixel-abstract',
              })
            }
          />

          <FeaturesBentoSection onLaunchApp={launchApp} />

          <ProfileSyncSection
            user={user}
            profile={profile}
            settings={settings}
            counts={{
              notes: notes.length,
              alarms: alarms.length,
              contacts: contacts.length,
              messages: messages.length,
              events: events.length,
              photos: photos.length,
            }}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onSaveProfileDetails={async (displayName, bio) => {
              if (!user) return;
              await updateUserProfile(user.uid, { displayName, bio });
            }}
            onResetDefaults={async () => {
              if (!user) return;
              await resetUserPhoneSettings(user.uid);
            }}
          />
        </main>

        <footer className="border-t border-slate-200/80 dark:border-slate-800/80 py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span>AuraOS Android Studio</span>
            <div className="flex items-center gap-6">
              <a href="#studio" className="hover:text-slate-900 dark:hover:text-slate-200">
                Phone Studio
              </a>
              <a href="#styles" className="hover:text-slate-900 dark:hover:text-slate-200">
                OS Styles
              </a>
              <a href="#features" className="hover:text-slate-900 dark:hover:text-slate-200">
                Features
              </a>
              <a href="#profile" className="hover:text-slate-900 dark:hover:text-slate-200">
                Profile
              </a>
            </div>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
