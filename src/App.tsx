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
  fetchUserPhotosFromServer,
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
  deleteLocalPhoto,
  loadLocalPhotos,
  saveLocalPhoto,
  updateLocalPhotoFavorite,
} from './services/localPhotoStore';
import {
  FACTORY_SETTINGS,
  GUEST_SAMPLE_ALARMS,
  GUEST_SAMPLE_CONTACTS,
  GUEST_SAMPLE_EVENTS,
  GUEST_SAMPLE_NOTES,
  GUEST_SAMPLE_PHOTOS,
  normalizePhoneSettings,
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
import { MobilePhotoSender } from './components/phone/MobilePhotoSender';

export default function App() {
  const [sendMode, setSendMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('send') === '1';
  });
  const [initialSendTarget] = useState<'both' | 'home' | 'lock' | 'photos'>(() => {
    if (typeof window === 'undefined') return 'both';
    const t = new URLSearchParams(window.location.search).get('target');
    return t === 'home' || t === 'lock' || t === 'photos' ? t : 'both';
  });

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
  const localPhotosRef = useRef<GalleryPhoto[]>([]);
  const remotePhotosRef = useRef<GalleryPhoto[]>([]);

  const mergePhotoLists = (localList: GalleryPhoto[], remoteList: GalleryPhoto[]): GalleryPhoto[] => {
    const remoteIds = new Set(remoteList.map((p) => p.id));
    const localById = new Map(localList.map((p) => [p.id, p]));
    const unsyncedLocal = localList.filter((p) => !remoteIds.has(p.id));
    const mergedRemote = remoteList.map((p) => {
      const localMatch = localById.get(p.id);
      if (!p.imageData && localMatch?.imageData) {
        return { ...p, imageData: localMatch.imageData };
      }
      return p;
    });
    const combined = [...unsyncedLocal, ...mergedRemote];
    combined.sort((a, b) => {
      const ta =
        a.createdAt && typeof (a.createdAt as { toMillis?: () => number }).toMillis === 'function'
          ? (a.createdAt as { toMillis: () => number }).toMillis()
          : 0;
      const tb =
        b.createdAt && typeof (b.createdAt as { toMillis?: () => number }).toMillis === 'function'
          ? (b.createdAt as { toMillis: () => number }).toMillis()
          : 0;
      if (tb !== ta) return tb - ta;
      return (b.id || '').localeCompare(a.id || '');
    });
    return combined;
  };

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
      localPhotosRef.current = [];
      remotePhotosRef.current = [];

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
        const guestSaved = await loadLocalPhotos('guest');
        localPhotosRef.current = guestSaved;
        setPhotos(guestSaved.length > 0 ? [...guestSaved, ...GUEST_SAMPLE_PHOTOS] : GUEST_SAMPLE_PHOTOS);
        setActiveApp('home');
        setAuthLoading(false);
        return;
      }

      setGuestMode(false);

      const savedLocal = await loadLocalPhotos(nextUser.uid);
      localPhotosRef.current = savedLocal;
      if (savedLocal.length > 0) {
        setPhotos(savedLocal);
      }

      try {
        const ensured = await ensureUserProfile(nextUser);
        const normalizedEnsured = normalizePhoneSettings(ensured as unknown as Record<string, unknown>);
        setProfile({ ...ensured, ...normalizedEnsured });
        setSettings(normalizedEnsured);

        unsubRef.current = subscribeUserPhoneData(nextUser.uid, {
          onProfile: (p) => {
            const normalizedProfile = normalizePhoneSettings(p as unknown as Record<string, unknown>);
            setProfile({ ...p, ...normalizedProfile });
            setSettings(normalizedProfile);
          },
          onSimDirectory: setSimDirectory,
          onThreads: setThreads,
          onNotes: setNotes,
          onAlarms: setAlarms,
          onContacts: setContacts,
          onEvents: setEvents,
          onPhotos: (remoteList) => {
            remotePhotosRef.current = remoteList;
            setPhotos(mergePhotoLists(localPhotosRef.current, remoteList));
          },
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
    const cleanSettings = normalizePhoneSettings(settings as unknown as Record<string, unknown>);
    await updateUserProfile(
      user.uid,
      {
        displayName,
        setupComplete: true,
        ...cleanSettings,
      },
      profile?.phoneDigits
    );
    setSettings(cleanSettings);
    setProfile((prev) =>
      prev ? { ...prev, ...cleanSettings, displayName, setupComplete: true } : prev
    );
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
    const scope = user ? user.uid : 'guest';
    const photoId = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`.replace(
      /[^a-zA-Z0-9_-]/g,
      ''
    );
    const savedPhoto: GalleryPhoto = {
      ...photo,
      id: photoId,
      ownerId: scope,
    };

    localPhotosRef.current = [savedPhoto, ...localPhotosRef.current.filter((p) => p.id !== photoId)];
    setPhotos((prev) => [savedPhoto, ...prev.filter((p) => p.id !== photoId)]);
    saveLocalPhoto(scope, savedPhoto).catch(() => {});

    if (user) {
      createGalleryPhoto(user.uid, photo, photoId).catch((err) => {
        console.warn('Cloud photo sync fallback to local storage:', err);
      });
    }
  };

  const handleRemoteSendPhoto = async (
    photo: Omit<GalleryPhoto, 'id' | 'ownerId' | 'createdAt'>
  ) => {
    if (!user) throw new Error('Sign in required');
    const photoId = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`.replace(
      /[^a-zA-Z0-9_-]/g,
      ''
    );
    await createGalleryPhoto(user.uid, photo, photoId);
    const savedPhoto: GalleryPhoto = {
      ...photo,
      id: photoId,
      ownerId: user.uid,
    };
    localPhotosRef.current = [savedPhoto, ...localPhotosRef.current.filter((p) => p.id !== photoId)];
    setPhotos((prev) => [savedPhoto, ...prev.filter((p) => p.id !== photoId)]);
    saveLocalPhoto(user.uid, savedPhoto).catch(() => {});
  };

  const handleTogglePhotoFav = (id: string, favorite: boolean) => {
    const scope = user ? user.uid : 'guest';
    localPhotosRef.current = localPhotosRef.current.map((p) =>
      p.id === id ? { ...p, favorite } : p
    );
    setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, favorite } : p)));
    updateLocalPhotoFavorite(scope, id, favorite).catch(() => {});

    if (user) {
      togglePhotoFavorite(user.uid, id, favorite).catch(() => {});
    }
  };

  const handleDeletePhoto = (id: string) => {
    const scope = user ? user.uid : 'guest';
    localPhotosRef.current = localPhotosRef.current.filter((p) => p.id !== id);
    remotePhotosRef.current = remotePhotosRef.current.filter((p) => p.id !== id);
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    deleteLocalPhoto(scope, id).catch(() => {});

    if (user) {
      removeGalleryPhoto(user.uid, id).catch(() => {});
    }
  };

  const handleSyncPhotosFromServer = async () => {
    if (!user) return;
    try {
      const remoteList = await fetchUserPhotosFromServer(user.uid);
      remotePhotosRef.current = remoteList;
      setPhotos(mergePhotoLists(localPhotosRef.current, remoteList));
    } catch (err) {
      console.warn('Manual photo sync check failed:', err);
    }
  };

  if (sendMode) {
    return (
      <ErrorBoundary>
        <MobilePhotoSender
          profile={profile}
          authLoading={authLoading}
          authError={authError}
          initialTarget={initialSendTarget}
          onSignIn={handleSignIn}
          onSendPhoto={handleRemoteSendPhoto}
          onBackToPhone={() => {
            if (typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              url.searchParams.delete('send');
              url.searchParams.delete('target');
              window.history.replaceState({}, '', url.toString());
            }
            setSendMode(false);
          }}
        />
      </ErrorBoundary>
    );
  }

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
          onSyncPhotos={handleSyncPhotosFromServer}
        />
      </main>
    </ErrorBoundary>
  );
}
