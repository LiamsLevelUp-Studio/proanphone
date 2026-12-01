import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocsFromServer,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  FACTORY_SETTINGS,
  normalizePhoneSettings,
  type CalendarEvent,
  type GalleryPhoto,
  type PhoneAlarm,
  type PhoneContact,
  type PhoneNote,
  type PhoneSettingsState,
  type SimDirectoryEntry,
  type SmsMessage,
  type SmsThread,
  type UserProfile,
} from '../types/phone';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

function safeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function normalizePhoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `1${digits}`;
  return digits;
}

function formatSimNumberFromDigits(digits: string): string {
  const clean = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits.slice(-10);
  if (clean.length === 10) {
    return `+1 (${clean.slice(0, 3)}) ${clean.slice(3, 6)}-${clean.slice(6)}`;
  }
  return `+1 ${digits}`;
}

async function allocateUniqueSimNumber(uid: string): Promise<{ phoneDigits: string; phoneNumber: string }> {
  // Derive deterministic candidate from UID hash first, retry randomly if collision
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }

  for (let attempt = 0; attempt < 8; attempt++) {
    const mid = 200 + ((hash + attempt * 137) % 799);
    const tail = 1000 + ((Math.floor(hash / 799) + attempt * 911 + Math.floor(Math.random() * (attempt > 0 ? 8999 : 1))) % 8999);
    const phoneDigits = `1555${String(mid).padStart(3, '0')}${String(tail).padStart(4, '0')}`;
    const existingSim = await getDoc(doc(db, 'simDirectory', phoneDigits));
    if (!existingSim.exists() || existingSim.data()?.uid === uid) {
      return {
        phoneDigits,
        phoneNumber: formatSimNumberFromDigits(phoneDigits),
      };
    }
  }

  const fallbackDigits = `1555${String(Math.floor(2000000 + Math.random() * 7999999))}`;
  return {
    phoneDigits: fallbackDigits,
    phoneNumber: formatSimNumberFromDigits(fallbackDigits),
  };
}

function sanitizeUserSettings(
  partial: Partial<PhoneSettingsState & { displayName: string; bio: string; setupComplete: boolean }>
) {
  const clean: Record<string, unknown> = {};
  if (partial.displayName !== undefined) {
    const trimmed = partial.displayName.trim().slice(0, 80);
    if (trimmed.length >= 1) clean.displayName = trimmed;
  }
  if (partial.bio !== undefined) {
    clean.bio = partial.bio.slice(0, 240);
  }
  if (typeof partial.setupComplete === 'boolean') {
    clean.setupComplete = partial.setupComplete;
  }
  if (partial.osStyle === 'luma' || partial.osStyle === 'kore') {
    clean.osStyle = partial.osStyle;
  }
  if (
    partial.deviceFinish === 'obsidian' ||
    partial.deviceFinish === 'porcelain' ||
    partial.deviceFinish === 'cobalt' ||
    partial.deviceFinish === 'sage'
  ) {
    clean.deviceFinish = partial.deviceFinish;
  }
  if (
    partial.wallpaperId === 'luma-silk' ||
    partial.wallpaperId === 'kore-prism' ||
    partial.wallpaperId === 'alpine-dusk'
  ) {
    clean.wallpaperId = partial.wallpaperId;
  }
  if (
    partial.accentColor === 'sage' ||
    partial.accentColor === 'cobalt' ||
    partial.accentColor === 'amber' ||
    partial.accentColor === 'slate'
  ) {
    clean.accentColor = partial.accentColor;
  }
  if (typeof partial.darkMode === 'boolean') clean.darkMode = partial.darkMode;
  if (partial.navMode === 'gestures' || partial.navMode === 'buttons') {
    clean.navMode = partial.navMode;
  }
  if (typeof partial.brightness === 'number') {
    clean.brightness = clamp(partial.brightness, 10, 100);
  }
  if (typeof partial.volume === 'number') {
    clean.volume = clamp(partial.volume, 0, 100);
  }
  if (typeof partial.wifiEnabled === 'boolean') clean.wifiEnabled = partial.wifiEnabled;
  if (typeof partial.bluetoothEnabled === 'boolean') clean.bluetoothEnabled = partial.bluetoothEnabled;
  if (typeof partial.cellularEnabled === 'boolean') clean.cellularEnabled = partial.cellularEnabled;
  if (typeof partial.dndEnabled === 'boolean') clean.dndEnabled = partial.dndEnabled;
  if (typeof partial.airplaneMode === 'boolean') clean.airplaneMode = partial.airplaneMode;
  if (typeof partial.flashlightOn === 'boolean') clean.flashlightOn = partial.flashlightOn;
  if (typeof partial.autoRotate === 'boolean') clean.autoRotate = partial.autoRotate;
  if (typeof partial.batteryLevel === 'number') {
    clean.batteryLevel = clamp(partial.batteryLevel, 1, 100);
  }
  if (partial.weatherCity !== undefined) {
    const city = partial.weatherCity.trim().slice(0, 60);
    if (city.length >= 1) clean.weatherCity = city;
  }
  if (partial.weatherUnit === 'C' || partial.weatherUnit === 'F') {
    clean.weatherUnit = partial.weatherUnit;
  }
  return clean;
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (snap.exists()) {
    const raw = snap.data() as Partial<UserProfile> & Record<string, unknown>;
    const normalizedSettings = normalizePhoneSettings(raw);
    const displayName = (
      typeof raw.displayName === 'string' && raw.displayName.trim()
        ? raw.displayName
        : user.displayName || user.email?.split('@')[0] || 'Aura User'
    )
      .trim()
      .slice(0, 80);
    const email = (
      typeof raw.email === 'string' && raw.email.length >= 3
        ? raw.email
        : user.email || 'user@example.com'
    ).slice(0, 160);
    const bio =
      typeof raw.bio === 'string' ? raw.bio.slice(0, 240) : 'Activated Aura SIM card.';

    const hasValidSim =
      typeof raw.phoneNumber === 'string' &&
      raw.phoneNumber.trim().length > 0 &&
      typeof raw.phoneDigits === 'string' &&
      /^[0-9]+$/.test(raw.phoneDigits);

    if (!hasValidSim) {
      // Migrate legacy profile created prior to SIM & setupComplete schema
      const { phoneDigits, phoneNumber } = await allocateUniqueSimNumber(user.uid);
      const migratedProfile: UserProfile = {
        uid: user.uid,
        displayName,
        email,
        bio,
        phoneNumber,
        phoneDigits,
        setupComplete: false,
        ...normalizedSettings,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await deleteDoc(userRef);
        const batch = writeBatch(db);
        batch.set(userRef, migratedProfile);
        batch.set(doc(db, 'simDirectory', phoneDigits), {
          phoneDigits,
          phoneNumber,
          uid: user.uid,
          displayName,
          active: true,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, userPath);
      }

      return migratedProfile;
    }

    const phoneDigits = raw.phoneDigits as string;
    const phoneNumber = raw.phoneNumber as string;
    const needsSettingsRepair =
      typeof raw.setupComplete !== 'boolean' ||
      raw.osStyle !== normalizedSettings.osStyle ||
      raw.deviceFinish !== normalizedSettings.deviceFinish ||
      raw.wallpaperId !== normalizedSettings.wallpaperId ||
      raw.accentColor !== normalizedSettings.accentColor;

    const cleanProfile: UserProfile = {
      uid: user.uid,
      displayName,
      email,
      bio,
      phoneNumber,
      phoneDigits,
      setupComplete: typeof raw.setupComplete === 'boolean' ? raw.setupComplete : false,
      ...normalizedSettings,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
    };

    if (needsSettingsRepair) {
      await updateDoc(userRef, {
        ...normalizedSettings,
        setupComplete: cleanProfile.setupComplete,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    // Ensure SIM entry exists
    const simRef = doc(db, 'simDirectory', phoneDigits);
    const simSnap = await getDoc(simRef).catch(() => null);
    if (!simSnap || !simSnap.exists()) {
      await setDoc(simRef, {
        phoneDigits,
        phoneNumber,
        uid: user.uid,
        displayName,
        active: true,
        createdAt: serverTimestamp(),
      }).catch(() => {});
    }

    return cleanProfile;
  }

  const displayName = (user.displayName || user.email?.split('@')[0] || 'Aura User')
    .trim()
    .slice(0, 80);
  const email = (user.email || 'user@example.com').slice(0, 160);
  const { phoneDigits, phoneNumber } = await allocateUniqueSimNumber(user.uid);

  const initialProfile: UserProfile = {
    uid: user.uid,
    displayName,
    email,
    bio: 'Activated Aura SIM card.',
    phoneNumber,
    phoneDigits,
    setupComplete: false,
    ...FACTORY_SETTINGS,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(userRef, initialProfile);

    batch.set(doc(db, 'simDirectory', phoneDigits), {
      phoneDigits,
      phoneNumber,
      uid: user.uid,
      displayName,
      active: true,
      createdAt: serverTimestamp(),
    });

    const welcomeNoteId = safeId('note');
    batch.set(doc(db, 'users', user.uid, 'notes', welcomeNoteId), {
      id: welcomeNoteId,
      ownerId: user.uid,
      title: 'My SIM Card Number',
      body: `Your active SIM number is ${phoneNumber}. Open Messages to text other users by their SIM number.`,
      color: 'cobalt',
      pinned: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const alarmId = safeId('alarm');
    batch.set(doc(db, 'users', user.uid, 'alarms', alarmId), {
      id: alarmId,
      ownerId: user.uid,
      time: '07:30',
      label: 'Morning Briefing',
      enabled: true,
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const photoId = safeId('photo');
    batch.set(doc(db, 'users', user.uid, 'photos', photoId), {
      id: photoId,
      ownerId: user.uid,
      title: 'Pavilion Golden Hour',
      lens: '1x',
      filter: 'natural',
      scene: 'city',
      favorite: true,
      capturedLabel: 'Saved Capture',
      createdAt: serverTimestamp(),
    });

    const eventId = safeId('event');
    batch.set(doc(db, 'users', user.uid, 'events', eventId), {
      id: eventId,
      ownerId: user.uid,
      title: 'SIM Activated',
      date: new Date().toISOString().slice(0, 10),
      time: '09:00',
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  return initialProfile;
}

export async function updateUserProfile(
  uid: string,
  partial: Partial<PhoneSettingsState & { displayName: string; bio: string; setupComplete: boolean }>,
  phoneDigitsForDirectory?: string
): Promise<void> {
  const path = `users/${uid}`;
  const clean = sanitizeUserSettings(partial);
  if (Object.keys(clean).length === 0) return;

  try {
    await updateDoc(doc(db, 'users', uid), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
    if (clean.displayName && phoneDigitsForDirectory) {
      await updateDoc(doc(db, 'simDirectory', phoneDigitsForDirectory), {
        displayName: clean.displayName,
      }).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function lookupSimByPhone(phoneInput: string): Promise<SimDirectoryEntry | null> {
  const digits = normalizePhoneDigits(phoneInput);
  if (!digits) return null;
  const path = `simDirectory/${digits}`;
  try {
    const snap = await getDoc(doc(db, 'simDirectory', digits));
    if (!snap.exists()) return null;
    return snap.data() as SimDirectoryEntry;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function getCanonicalThreadId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('__');
}

export async function sendRealSmsMessage(params: {
  sender: UserProfile;
  recipient: SimDirectoryEntry;
  text: string;
}): Promise<string> {
  const { sender, recipient, text } = params;
  const cleanText = text.trim().slice(0, 500);
  if (!cleanText || sender.uid === recipient.uid) return '';

  const sorted = [
    { uid: sender.uid, phone: sender.phoneNumber, name: sender.displayName },
    { uid: recipient.uid, phone: recipient.phoneNumber, name: recipient.displayName },
  ].sort((a, b) => a.uid.localeCompare(b.uid));

  const threadId = `${sorted[0].uid}__${sorted[1].uid}`;
  const msgId = safeId('sms');
  const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const threadRef = doc(db, 'smsThreads', threadId);
  const msgRef = doc(db, 'smsThreads', threadId, 'messages', msgId);

  try {
    const existingThread = await getDoc(threadRef);
    const batch = writeBatch(db);

    if (!existingThread.exists()) {
      batch.set(threadRef, {
        id: threadId,
        p1Uid: sorted[0].uid,
        p2Uid: sorted[1].uid,
        p1Phone: sorted[0].phone,
        p2Phone: sorted[1].phone,
        p1Name: sorted[0].name,
        p2Name: sorted[1].name,
        lastText: cleanText,
        lastSenderUid: sender.uid,
        lastTimestampLabel: nowLabel,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(threadRef, {
        lastText: cleanText,
        lastSenderUid: sender.uid,
        lastTimestampLabel: nowLabel,
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(msgRef, {
      id: msgId,
      threadId,
      p1Uid: sorted[0].uid,
      p2Uid: sorted[1].uid,
      senderUid: sender.uid,
      senderName: sender.displayName,
      senderPhone: sender.phoneNumber,
      text: cleanText,
      timestampLabel: nowLabel,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return threadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `smsThreads/${threadId}`);
  }
}

export async function removeSmsMessage(threadId: string, messageId: string): Promise<void> {
  const path = `smsThreads/${threadId}/messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'smsThreads', threadId, 'messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface SubscriptionCallbacks {
  onProfile: (profile: UserProfile) => void;
  onSimDirectory: (entries: SimDirectoryEntry[]) => void;
  onThreads: (threads: SmsThread[]) => void;
  onNotes: (notes: PhoneNote[]) => void;
  onAlarms: (alarms: PhoneAlarm[]) => void;
  onContacts: (contacts: PhoneContact[]) => void;
  onEvents: (events: CalendarEvent[]) => void;
  onPhotos: (photos: GalleryPhoto[]) => void;
}

function getTimestampMillis(ts: unknown): number {
  if (ts && typeof (ts as { toMillis?: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function subscribeUserPhoneData(
  uid: string,
  callbacks: SubscriptionCallbacks
): () => void {
  const unsubs: Unsubscribe[] = [];
  let p1Threads: SmsThread[] = [];
  let p2Threads: SmsThread[] = [];

  const emitMergedThreads = () => {
    const map = new Map<string, SmsThread>();
    [...p1Threads, ...p2Threads].forEach((t) => map.set(t.id, t));
    callbacks.onThreads(Array.from(map.values()));
  };

  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const raw = snap.data() as Partial<UserProfile> & Record<string, unknown>;
          const normalized = normalizePhoneSettings(raw);
          callbacks.onProfile({
            uid: typeof raw.uid === 'string' ? raw.uid : uid,
            displayName: typeof raw.displayName === 'string' ? raw.displayName : 'Aura User',
            email: typeof raw.email === 'string' ? raw.email : '',
            bio: typeof raw.bio === 'string' ? raw.bio : '',
            phoneNumber: typeof raw.phoneNumber === 'string' ? raw.phoneNumber : '',
            phoneDigits: typeof raw.phoneDigits === 'string' ? raw.phoneDigits : '',
            setupComplete: Boolean(raw.setupComplete),
            ...normalized,
            createdAt: raw.createdAt,
            updatedAt: raw.updatedAt,
          });
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'simDirectory'), where('active', '==', true)),
      (snap) => {
        callbacks.onSimDirectory(snap.docs.map((d) => d.data() as SimDirectoryEntry));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'simDirectory')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'smsThreads'), where('p1Uid', '==', uid)),
      (snap) => {
        p1Threads = snap.docs.map((d) => d.data() as SmsThread);
        emitMergedThreads();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'smsThreads')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'smsThreads'), where('p2Uid', '==', uid)),
      (snap) => {
        p2Threads = snap.docs.map((d) => d.data() as SmsThread);
        emitMergedThreads();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'smsThreads')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'notes'), where('ownerId', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as PhoneNote);
        list.sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
        callbacks.onNotes(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/notes`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'alarms'), where('ownerId', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as PhoneAlarm);
        list.sort((a, b) => (a.time || '').localeCompare(b.time || ''));
        callbacks.onAlarms(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/alarms`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'contacts'), where('ownerId', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as PhoneContact);
        list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        callbacks.onContacts(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/contacts`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'events'), where('ownerId', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as CalendarEvent);
        list.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
        callbacks.onEvents(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/events`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'photos'), where('ownerId', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as GalleryPhoto);
        list.sort((a, b) => {
          const diff = getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
          if (diff !== 0) return diff;
          return (b.id || '').localeCompare(a.id || '');
        });
        callbacks.onPhotos(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/photos`)
    )
  );

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

export async function fetchUserPhotosFromServer(uid: string): Promise<GalleryPhoto[]> {
  const path = `users/${uid}/photos`;
  try {
    const snap = await getDocsFromServer(
      query(collection(db, 'users', uid, 'photos'), where('ownerId', '==', uid))
    );
    const list = snap.docs.map((d) => d.data() as GalleryPhoto);
    list.sort((a, b) => {
      const diff = getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
      if (diff !== 0) return diff;
      return (b.id || '').localeCompare(a.id || '');
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeThreadMessages(
  threadId: string,
  onMessages: (messages: SmsMessage[]) => void
): () => void {
  const currentUid = auth.currentUser?.uid;
  const parts = threadId.split('__');
  const filterField =
    currentUid && parts.length === 2 ? (parts[0] === currentUid ? 'p1Uid' : 'p2Uid') : null;

  const q =
    currentUid && filterField
      ? query(collection(db, 'smsThreads', threadId, 'messages'), where(filterField, '==', currentUid))
      : query(collection(db, 'smsThreads', threadId, 'messages'));

  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as SmsMessage);
      list.sort((a, b) => getTimestampMillis(a.createdAt) - getTimestampMillis(b.createdAt));
      onMessages(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, `smsThreads/${threadId}/messages`)
  );
}

// Notes CRUD
export async function createNote(
  uid: string,
  note: Omit<PhoneNote, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const id = safeId('note');
  const path = `users/${uid}/notes/${id}`;
  const title = note.title.trim().slice(0, 120);
  const body = note.body.trim().slice(0, 2000);
  if (!title && !body) return;

  try {
    await setDoc(doc(db, 'users', uid, 'notes', id), {
      id,
      ownerId: uid,
      title,
      body,
      color: note.color,
      pinned: Boolean(note.pinned),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateNote(
  uid: string,
  noteId: string,
  updates: Partial<Pick<PhoneNote, 'title' | 'body' | 'color' | 'pinned'>>
): Promise<void> {
  const path = `users/${uid}/notes/${noteId}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.title !== undefined) clean.title = updates.title.slice(0, 120);
  if (updates.body !== undefined) clean.body = updates.body.slice(0, 2000);
  if (updates.color !== undefined) clean.color = updates.color;
  if (updates.pinned !== undefined) clean.pinned = Boolean(updates.pinned);

  try {
    await updateDoc(doc(db, 'users', uid, 'notes', noteId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeNote(uid: string, noteId: string): Promise<void> {
  const path = `users/${uid}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Alarms CRUD
export async function createAlarm(
  uid: string,
  alarm: Omit<PhoneAlarm, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const id = safeId('alarm');
  const path = `users/${uid}/alarms/${id}`;
  const timeMatch = /^([01]\d|2[0-3]):[0-5]\d$/.test(alarm.time) ? alarm.time : '08:00';
  try {
    await setDoc(doc(db, 'users', uid, 'alarms', id), {
      id,
      ownerId: uid,
      time: timeMatch,
      label: alarm.label.trim().slice(0, 60),
      enabled: Boolean(alarm.enabled),
      days: alarm.days.slice(0, 7).map((d) => d.slice(0, 10)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleAlarmDoc(uid: string, alarmId: string, enabled: boolean): Promise<void> {
  const path = `users/${uid}/alarms/${alarmId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'alarms', alarmId), {
      enabled,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeAlarm(uid: string, alarmId: string): Promise<void> {
  const path = `users/${uid}/alarms/${alarmId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'alarms', alarmId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Contacts CRUD
export async function createContact(
  uid: string,
  contact: Omit<PhoneContact, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const id = safeId('contact');
  const path = `users/${uid}/contacts/${id}`;
  const name = contact.name.trim().slice(0, 80);
  const phone = contact.phone.trim().slice(0, 32);
  if (!name || !phone) return;
  try {
    await setDoc(doc(db, 'users', uid, 'contacts', id), {
      id,
      ownerId: uid,
      name,
      phone,
      email: contact.email.trim().slice(0, 120),
      favorite: Boolean(contact.favorite),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleContactFavorite(
  uid: string,
  contactId: string,
  favorite: boolean
): Promise<void> {
  const path = `users/${uid}/contacts/${contactId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'contacts', contactId), {
      favorite,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeContact(uid: string, contactId: string): Promise<void> {
  const path = `users/${uid}/contacts/${contactId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'contacts', contactId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Calendar Events CRUD
export async function createCalendarEvent(
  uid: string,
  evt: Omit<CalendarEvent, 'id' | 'ownerId' | 'createdAt'>
): Promise<void> {
  const id = safeId('event');
  const path = `users/${uid}/events/${id}`;
  const title = evt.title.trim().slice(0, 100);
  if (!title) return;
  const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(evt.date)
    ? evt.date
    : new Date().toISOString().slice(0, 10);
  try {
    await setDoc(doc(db, 'users', uid, 'events', id), {
      id,
      ownerId: uid,
      title,
      date: dateValid,
      time: evt.time.trim().slice(0, 20) || '12:00',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeCalendarEvent(uid: string, eventId: string): Promise<void> {
  const path = `users/${uid}/events/${eventId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'events', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Gallery Photos CRUD
const ALLOWED_SCENES = new Set(['camera', 'upload', 'city', 'alpine', 'prism', 'luma', 'studio']);

export async function createGalleryPhoto(
  uid: string,
  photo: Omit<GalleryPhoto, 'id' | 'ownerId' | 'createdAt'>,
  explicitId?: string
): Promise<string> {
  const cleanExplicit =
    explicitId && /^[a-zA-Z0-9_-]{1,128}$/.test(explicitId) ? explicitId : null;
  const id = cleanExplicit || safeId('photo');
  const path = `users/${uid}/photos/${id}`;
  const validScene = ALLOWED_SCENES.has(photo.scene) ? photo.scene : 'camera';
  let safeImageData: string | undefined;
  if (photo.imageData !== undefined) {
    if (
      typeof photo.imageData === 'string' &&
      photo.imageData.length >= 24 &&
      photo.imageData.length <= 440000 &&
      /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo.imageData)
    ) {
      safeImageData = photo.imageData;
    } else {
      throw new Error('Image could not be validated or exceeded upload size limit.');
    }
  }

  const payload: Record<string, unknown> = {
    id,
    ownerId: uid,
    title: photo.title.trim().slice(0, 80) || 'Captured Photo',
    lens: photo.lens,
    filter: photo.filter,
    scene: validScene,
    favorite: Boolean(photo.favorite),
    capturedLabel: photo.capturedLabel.slice(0, 40) || 'Just now',
    createdAt: serverTimestamp(),
  };

  if (safeImageData) {
    payload.imageData = safeImageData;
  }

  try {
    await setDoc(doc(db, 'users', uid, 'photos', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
  return id;
}

export async function togglePhotoFavorite(
  uid: string,
  photoId: string,
  favorite: boolean
): Promise<void> {
  const path = `users/${uid}/photos/${photoId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'photos', photoId), { favorite });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeGalleryPhoto(uid: string, photoId: string): Promise<void> {
  const path = `users/${uid}/photos/${photoId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'photos', photoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
