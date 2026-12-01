import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  FACTORY_SETTINGS,
  type CalendarEvent,
  type GalleryPhoto,
  type PhoneAlarm,
  type PhoneContact,
  type PhoneMessage,
  type PhoneNote,
  type PhoneSettingsState,
  type UserProfile,
} from '../types/phone';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

function safeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function sanitizeUserSettings(partial: Partial<PhoneSettingsState & { displayName: string; bio: string }>) {
  const clean: Record<string, unknown> = {};
  if (partial.displayName !== undefined) {
    const trimmed = partial.displayName.trim().slice(0, 80);
    if (trimmed.length >= 1) clean.displayName = trimmed;
  }
  if (partial.bio !== undefined) {
    clean.bio = partial.bio.slice(0, 240);
  }
  if (partial.osStyle === 'pixel' || partial.osStyle === 'samsung') {
    clean.osStyle = partial.osStyle;
  }
  if (
    partial.deviceFinish === 'obsidian' ||
    partial.deviceFinish === 'porcelain' ||
    partial.deviceFinish === 'titanium-blue' ||
    partial.deviceFinish === 'sage'
  ) {
    clean.deviceFinish = partial.deviceFinish;
  }
  if (
    partial.wallpaperId === 'pixel-abstract' ||
    partial.wallpaperId === 'samsung-prism' ||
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
    return snap.data() as UserProfile;
  }

  const displayName = (user.displayName || user.email?.split('@')[0] || 'Android User')
    .trim()
    .slice(0, 80);
  const email = (user.email || 'user@example.com').slice(0, 160);

  const initialProfile: UserProfile = {
    uid: user.uid,
    displayName,
    email,
    bio: 'Synced Android workspace across Pixel and Galaxy layouts.',
    ...FACTORY_SETTINGS,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(userRef, initialProfile);

    const welcomeNoteId = safeId('note');
    batch.set(doc(db, 'users', user.uid, 'notes', welcomeNoteId), {
      id: welcomeNoteId,
      ownerId: user.uid,
      title: 'Saved to Your Profile',
      body: 'Every note, alarm, contact, photo, and OS style choice is saved to your personal cloud profile. Signing out clears this view until you sign back in.',
      color: 'cobalt',
      pinned: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const alarmId = safeId('alarm');
    batch.set(doc(db, 'users', user.uid, 'alarms', alarmId), {
      id: alarmId,
      ownerId: user.uid,
      time: '07:00',
      label: 'Weekday Focus',
      enabled: true,
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const contactId = safeId('contact');
    batch.set(doc(db, 'users', user.uid, 'contacts', contactId), {
      id: contactId,
      ownerId: user.uid,
      name: 'Elena Vance',
      phone: '+1 (415) 555-0184',
      email: 'elena.vance@example.com',
      favorite: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const msgId = safeId('msg');
    batch.set(doc(db, 'users', user.uid, 'messages', msgId), {
      id: msgId,
      ownerId: user.uid,
      contactName: 'Elena Vance',
      contactPhone: '+1 (415) 555-0184',
      sender: 'them',
      text: 'Welcome back! Your synced messages and device preferences are ready.',
      timestampLabel: '09:30',
      createdAt: serverTimestamp(),
    });

    const photoId = safeId('photo');
    batch.set(doc(db, 'users', user.uid, 'photos', photoId), {
      id: photoId,
      ownerId: user.uid,
      title: 'Pavilion Architecture',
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
      title: 'Personal Device Sync Active',
      date: new Date().toISOString().slice(0, 10),
      time: '10:00',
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
  partial: Partial<PhoneSettingsState & { displayName: string; bio: string }>
): Promise<void> {
  const path = `users/${uid}`;
  const clean = sanitizeUserSettings(partial);
  if (Object.keys(clean).length === 0) return;

  try {
    await updateDoc(doc(db, 'users', uid), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resetUserPhoneSettings(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...FACTORY_SETTINGS,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface SubscriptionCallbacks {
  onProfile: (profile: UserProfile) => void;
  onNotes: (notes: PhoneNote[]) => void;
  onAlarms: (alarms: PhoneAlarm[]) => void;
  onContacts: (contacts: PhoneContact[]) => void;
  onMessages: (messages: PhoneMessage[]) => void;
  onEvents: (events: CalendarEvent[]) => void;
  onPhotos: (photos: GalleryPhoto[]) => void;
}

export function subscribeUserPhoneData(
  uid: string,
  callbacks: SubscriptionCallbacks
): () => void {
  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          callbacks.onProfile(snap.data() as UserProfile);
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'notes'), orderBy('createdAt', 'desc')),
      (snap) => {
        callbacks.onNotes(snap.docs.map((d) => d.data() as PhoneNote));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/notes`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'alarms'), orderBy('time', 'asc')),
      (snap) => {
        callbacks.onAlarms(snap.docs.map((d) => d.data() as PhoneAlarm));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/alarms`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'contacts'), orderBy('name', 'asc')),
      (snap) => {
        callbacks.onContacts(snap.docs.map((d) => d.data() as PhoneContact));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/contacts`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'messages'), orderBy('createdAt', 'asc')),
      (snap) => {
        callbacks.onMessages(snap.docs.map((d) => d.data() as PhoneMessage));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/messages`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'events'), orderBy('date', 'asc')),
      (snap) => {
        callbacks.onEvents(snap.docs.map((d) => d.data() as CalendarEvent));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/events`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'photos'), orderBy('createdAt', 'desc')),
      (snap) => {
        callbacks.onPhotos(snap.docs.map((d) => d.data() as GalleryPhoto));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/photos`)
    )
  );

  return () => {
    unsubs.forEach((fn) => fn());
  };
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

// Messages CRUD
export async function createMessage(
  uid: string,
  msg: Omit<PhoneMessage, 'id' | 'ownerId' | 'createdAt'>
): Promise<void> {
  const id = safeId('msg');
  const path = `users/${uid}/messages/${id}`;
  const text = msg.text.trim().slice(0, 500);
  if (!text) return;
  try {
    await setDoc(doc(db, 'users', uid, 'messages', id), {
      id,
      ownerId: uid,
      contactName: msg.contactName.trim().slice(0, 80) || 'Contact',
      contactPhone: msg.contactPhone.trim().slice(0, 32) || '+1 555-0100',
      sender: msg.sender,
      text,
      timestampLabel: msg.timestampLabel.slice(0, 30),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeMessage(uid: string, messageId: string): Promise<void> {
  const path = `users/${uid}/messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'messages', messageId));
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
export async function createGalleryPhoto(
  uid: string,
  photo: Omit<GalleryPhoto, 'id' | 'ownerId' | 'createdAt'>
): Promise<void> {
  const id = safeId('photo');
  const path = `users/${uid}/photos/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'photos', id), {
      id,
      ownerId: uid,
      title: photo.title.trim().slice(0, 80) || 'Captured Photo',
      lens: photo.lens,
      filter: photo.filter,
      scene: photo.scene,
      favorite: Boolean(photo.favorite),
      capturedLabel: photo.capturedLabel.slice(0, 40),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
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
