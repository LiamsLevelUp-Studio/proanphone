import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleAuthProvider } from './lib/firebase';
import {
  createAlarm,
  createCalendarEvent,
  createContact,
  createGalleryPhoto,
  createNote,
  ensureUserProfile,
  removeAlarm,
  removeCalendarEvent,
  removeContact,
  removeGalleryPhoto,
  removeNote,
  subscribeUserPhoneData,
  toggleAlarmDoc,
  toggleContactFavorite,
  togglePhotoFavorite,
  updateNote,
  updateUserProfile,
} from './services/phoneSync';
import {
  FACTORY_SETTINGS,
  GUEST_SAMPLE_ALARMS,
  GUEST_SAMPLE_CONTACTS,
  GUEST_SAMPLE_EVENTS,
  GUEST_SAMPLE_NOTES,
  GUEST_SAMPLE_PHOTOS,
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
} from './types/phone';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PhoneSimulator } from './components/phone/PhoneSimulator';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [guestMode, setGuestMode] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [simDirectory, setSimDirectory] = useState<SimDirectoryEntry[]>([]);
  const [threads, setThreads] = useState<SmsThread[]>([]);
  const [settings, setSettings] = useState<PhoneSettingsState>(FACTORY_SETTINGS);
  const [activeApp, setActiveApp] = useState<AppId>('home');

  const [notes, setNotes] = useState<PhoneNote[]>(GUEST_SAMPLE_NOTES);
  const [alarms, setAlarms] = useState<PhoneAlarm[]>(GUEST_SAMPLE_ALARMS);
  const [contacts, setContacts] = useState<PhoneContact[]>(GUEST_SAMPLE_CONTACTS);
  const [events, setEvents] = useState<CalendarEvent[]>(GUEST_SAMPLE_EVENTS);
  const [photos, setPhotos] = useState<GalleryPhoto[]>(GUEST_SAMPLE_PHOTOS);

  const unsubRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.darkMode);
  }, [settings.darkMode]);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      if (unsubRef.current) {
        unsubRef.current();
        unsubRef.current = null;
      }

      setAuthLoading(true);
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        setProfile(null);
        setSimDirectory([]);
        setThreads([]);
        setGuestMode(false);
        setSettings(FACTORY_SETTINGS);
        setNotes(GUEST_SAMPLE_NOTES);
        setAlarms(GUEST_SAMPLE_ALARMS);
        setContacts(GUEST_SAMPLE_CONTACTS);
        setEvents(GUEST_SAMPLE_EVENTS);
        setPhotos(GUEST_SAMPLE_PHOTOS);
        setActiveApp('home');
        setAuthLoading(false);
        return;
      }

      setGuestMode(false);

      try {
        const ensured = await ensureUserProfile(nextUser);
        setProfile(ensured);
        setSettings({
          osStyle: ensured.osStyle,
          deviceFinish: ensured.deviceFinish,
          wallpaperId: ensured.wallpaperId,
          accentColor: ensured.accentColor,
          darkMode: ensured.darkMode,
          navMode: ensured.navMode,
          brightness: ensured.brightness,
          volume: ensured.volume,
          wifiEnabled: ensured.wifiEnabled,
          bluetoothEnabled: ensured.bluetoothEnabled,
          cellularEnabled: ensured.cellularEnabled,
          dndEnabled: ensured.dndEnabled,
          airplaneMode: ensured.airplaneMode,
          flashlightOn: ensured.flashlightOn,
          autoRotate: ensured.autoRotate,
          batteryLevel: ensured.batteryLevel,
          weatherCity: ensured.weatherCity,
          weatherUnit: ensured.weatherUnit,
        });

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
          onSimDirectory: setSimDirectory,
          onThreads: setThreads,
          onNotes: setNotes,
          onAlarms: setAlarms,
          onContacts: setContacts,
          onEvents: setEvents,
          onPhotos: setPhotos,
        });
      } catch (err) {
        console.error('Failed loading user phone profile:', err);
        setAuthError('Could not activate SIM profile right now.');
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
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      console.error('Sign-in error:', err);
      setAuthError('Sign-in was cancelled or blocked by popup settings.');
      setAuthLoading(false);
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

  const handleCompleteSetup = async (displayName: string) => {
    if (!user) return;
    await updateUserProfile(
      user.uid,
      {
        displayName,
        setupComplete: true,
        ...settings,
      },
      profile?.phoneDigits
    );
    setProfile((prev) => (prev ? { ...prev, displayName, setupComplete: true } : prev));
    setActiveApp('home');
  };

  const handleRerunSetup = () => {
    if (!user) return;
    setActiveApp('home');
    setProfile((prev) => (prev ? { ...prev, setupComplete: false } : prev));
    updateUserProfile(user.uid, { setupComplete: false }).catch(console.error);
  };

  const handleUpdateDisplayName = (name: string) => {
    if (!user) return;
    updateUserProfile(user.uid, { displayName: name }, profile?.phoneDigits).catch(console.error);
  };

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
      <main className="min-h-screen w-full flex items-center justify-center p-3 sm:p-5 bg-[#E6ECF4] dark:bg-[#06080D] transition-colors">
        <PhoneSimulator
          settings={settings}
          profile={profile}
          simDirectory={simDirectory}
          threads={threads}
          guestMode={guestMode}
          authLoading={authLoading}
          authError={authError}
          activeApp={activeApp}
          onChangeApp={setActiveApp}
          onSignIn={handleSignIn}
          onEnterGuest={() => setGuestMode(true)}
          onSignOut={handleSignOut}
          onCompleteSetup={handleCompleteSetup}
          onRerunSetup={handleRerunSetup}
          onUpdateDisplayName={handleUpdateDisplayName}
          onUpdateSettings={handleUpdateSettings}
          notes={notes}
          alarms={alarms}
          contacts={contacts}
          events={events}
          photos={photos}
          onAddNote={handleAddNote}
          onUpdateNote={handleUpdateNote}
          onDeleteNote={handleDeleteNote}
          onAddAlarm={handleAddAlarm}
          onToggleAlarm={handleToggleAlarm}
          onDeleteAlarm={handleDeleteAlarm}
          onAddContact={handleAddContact}
          onToggleContactFavorite={handleToggleContactFav}
          onDeleteContact={handleDeleteContact}
          onAddEvent={handleAddEvent}
          onDeleteEvent={handleDeleteEvent}
          onCapturePhoto={handleCapturePhoto}
          onTogglePhotoFavorite={handleTogglePhotoFav}
          onDeletePhoto={handleDeletePhoto}
        />
      </main>
    </ErrorBoundary>
  );
}
