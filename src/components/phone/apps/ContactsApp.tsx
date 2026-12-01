import { useState } from 'react';
import { MessageSquare, Phone, Plus, Search, Star, Trash2, X } from 'lucide-react';
import {
  ACCENT_PALETTES,
  type PhoneContact,
  type PhoneSettingsState,
  type SimDirectoryEntry,
} from '../../../types/phone';

interface ContactsAppProps {
  settings: PhoneSettingsState;
  currentUid: string | null;
  contacts: PhoneContact[];
  simDirectory: SimDirectoryEntry[];
  onAddContact: (c: Omit<PhoneContact, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => void;
  onToggleFavorite: (id: string, favorite: boolean) => void;
  onDeleteContact: (id: string) => void;
  onCallContact: (phone: string) => void;
  onMessageUser: (recipient: SimDirectoryEntry) => void;
}

export function ContactsApp({
  settings,
  currentUid,
  contacts,
  simDirectory,
  onAddContact,
  onToggleFavorite,
  onDeleteContact,
  onCallContact,
  onMessageUser,
}: ContactsAppProps) {
  const [tab, setTab] = useState<'contacts' | 'directory'>('contacts');
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  const isDark = settings.darkMode;
  const accent = ACCENT_PALETTES[settings.accentColor];

  const filteredContacts = contacts
    .filter(
      (c) =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.phone.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => Number(b.favorite) - Number(a.favorite));

  const otherSimUsers = simDirectory.filter(
    (entry) =>
      entry.uid !== currentUid &&
      (entry.displayName.toLowerCase().includes(search.toLowerCase()) ||
        entry.phoneNumber.toLowerCase().includes(search.toLowerCase()))
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    onAddContact({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      favorite: false,
    });
    setName('');
    setPhone('');
    setEmail('');
    setAdding(false);
  };

  return (
    <div
      className={`h-full flex flex-col ${
        isDark ? 'bg-[#0F131A] text-slate-100' : 'bg-white text-slate-900'
      }`}
    >
      <div className="px-4 pt-3 pb-2.5 border-b border-slate-200/70 dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">Contacts</h2>
          {tab === 'contacts' && (
            <button
              type="button"
              onClick={() => setAdding((v) => !v)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center gap-1 ${accent.primaryBg} text-white cursor-pointer`}
            >
              {adding ? <X className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
              <span>{adding ? 'Close' : 'Add'}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('contacts')}
            className={`py-1 text-[11px] font-medium rounded-md cursor-pointer ${
              tab === 'contacts'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500'
            }`}
          >
            My Contacts
          </button>
          <button
            type="button"
            onClick={() => setTab('directory')}
            className={`py-1 text-[11px] font-medium rounded-md cursor-pointer ${
              tab === 'directory'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500'
            }`}
          >
            SIM Directory
          </button>
        </div>
      </div>

      {adding && tab === 'contacts' && (
        <form
          onSubmit={handleSubmit}
          className="p-3 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200/70 dark:border-slate-800 space-y-2"
        >
          <input
            type="text"
            required
            placeholder="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none"
          />
          <input
            type="text"
            required
            placeholder="Phone number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={32}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none"
          />
          <input
            type="email"
            placeholder="Email (optional)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={120}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none"
          />
          <button
            type="submit"
            className="w-full py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
          >
            Save Contact
          </button>
        </form>
      )}

      <div className="px-4 py-2">
        <div className="flex items-center gap-2 px-3 h-8 rounded-full bg-slate-100 dark:bg-slate-800">
          <Search className="w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tab === 'contacts' ? 'Search contacts...' : 'Search SIM users...'}
            className="w-full bg-transparent text-xs focus:outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto phone-scroll divide-y divide-slate-100 dark:divide-slate-800/80 px-4">
        {tab === 'contacts' ? (
          filteredContacts.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">No contacts saved.</div>
          ) : (
            filteredContacts.map((contact) => {
              const simMatch = simDirectory.find(
                (s) => s.phoneDigits === contact.phone.replace(/\D/g, '')
              );
              return (
                <div key={contact.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-full ${accent.softBg} ${accent.textClass} text-xs font-semibold flex items-center justify-center shrink-0`}
                    >
                      {contact.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{contact.name}</div>
                      <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate tabular-nums">
                        {contact.phone}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(contact.id, !contact.favorite)}
                      aria-label="Toggle favorite"
                      className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          contact.favorite ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onCallContact(contact.phone)}
                      aria-label={`Call ${contact.name}`}
                      className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-emerald-600 cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </button>
                    {simMatch && (
                      <button
                        type="button"
                        onClick={() => onMessageUser(simMatch)}
                        aria-label={`Message ${contact.name}`}
                        className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-600 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteContact(contact.id)}
                      aria-label={`Delete ${contact.name}`}
                      className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )
        ) : otherSimUsers.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">
            {currentUid
              ? 'No other SIM users online yet.'
              : 'Sign in to view active SIM users.'}
          </div>
        ) : (
          otherSimUsers.map((u) => (
            <div key={u.uid} className="py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">{u.displayName}</div>
                <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                  {u.phoneNumber}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onAddContact({
                      name: u.displayName,
                      phone: u.phoneNumber,
                      email: '',
                      favorite: false,
                    })
                  }
                  className="px-2 py-1 text-[10px] rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => onMessageUser(u)}
                  aria-label={`Text ${u.displayName}`}
                  className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-600 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onCallContact(u.phoneNumber)}
                  aria-label={`Call ${u.displayName}`}
                  className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-emerald-600 cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
