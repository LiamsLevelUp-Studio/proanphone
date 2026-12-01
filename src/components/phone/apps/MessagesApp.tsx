import { useMemo, useState } from 'react';
import { ArrowLeft, Plus, Send, Trash2 } from 'lucide-react';
import {
  ACCENT_PALETTES,
  type PhoneContact,
  type PhoneMessage,
  type PhoneSettingsState,
} from '../../../types/phone';

interface MessagesAppProps {
  settings: PhoneSettingsState;
  messages: PhoneMessage[];
  contacts: PhoneContact[];
  initialRecipient?: { name: string; phone: string } | null;
  onSendMessage: (msg: Omit<PhoneMessage, 'id' | 'ownerId' | 'createdAt'>) => void;
  onDeleteMessage: (id: string) => void;
}

const AUTO_REPLIES = [
  'Got it! Looks clean on this screen.',
  'Sounds good — catch up shortly.',
  'Synced and saved. Let me know when you are ready.',
  'Just saw your message! Switching over now.',
];

export function MessagesApp({
  settings,
  messages,
  contacts,
  initialRecipient,
  onSendMessage,
  onDeleteMessage,
}: MessagesAppProps) {
  const [selectedContact, setSelectedContact] = useState<{ name: string; phone: string } | null>(
    initialRecipient || null
  );
  const [draft, setDraft] = useState('');
  const [composingNew, setComposingNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const isDark = settings.darkMode;
  const accent = ACCENT_PALETTES[settings.accentColor];

  const threads = useMemo(() => {
    const map = new Map<string, { name: string; phone: string; items: PhoneMessage[] }>();
    messages.forEach((m) => {
      const key = m.contactName;
      if (!map.has(key)) {
        map.set(key, { name: m.contactName, phone: m.contactPhone, items: [] });
      }
      map.get(key)!.items.push(m);
    });
    return Array.from(map.values());
  }, [messages]);

  const activeThreadMessages = selectedContact
    ? messages.filter((m) => m.contactName === selectedContact.name)
    : [];

  const handleSend = () => {
    const text = draft.trim();
    if (!text || !selectedContact) return;
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    onSendMessage({
      contactName: selectedContact.name,
      contactPhone: selectedContact.phone,
      sender: 'me',
      text,
      timestampLabel: nowLabel,
    });
    setDraft('');

    const replyTarget = selectedContact;
    window.setTimeout(() => {
      const reply = AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)];
      onSendMessage({
        contactName: replyTarget.name,
        contactPhone: replyTarget.phone,
        sender: 'them',
        text: reply,
        timestampLabel: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    }, 850);
  };

  if (selectedContact) {
    return (
      <div
        className={`h-full flex flex-col ${
          isDark ? 'bg-[#0F131A] text-slate-100' : 'bg-white text-slate-900'
        }`}
      >
        <div className="px-3 py-2.5 border-b border-slate-200/70 dark:border-slate-800 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedContact(null)}
            aria-label="Back to conversations"
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="text-xs font-semibold truncate">{selectedContact.name}</div>
            <div className="text-[10px] font-mono text-slate-400 truncate tabular-nums">
              {selectedContact.phone}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto phone-scroll p-3 space-y-2.5">
          {activeThreadMessages.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              Start an SMS conversation with {selectedContact.name}.
            </p>
          ) : (
            activeThreadMessages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === 'me' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`group relative max-w-[82%] px-3 py-2 text-xs rounded-2xl ${
                    m.sender === 'me'
                      ? `${accent.primaryBg} text-white rounded-br-sm`
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-sm'
                  }`}
                >
                  <p className="leading-relaxed break-words">{m.text}</p>
                  <button
                    type="button"
                    onClick={() => onDeleteMessage(m.id)}
                    aria-label="Delete message"
                    className="opacity-0 group-hover:opacity-100 absolute -top-2 -right-2 w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center text-[10px] cursor-pointer transition-opacity"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </div>
                <span className="text-[9px] text-slate-400 mt-0.5 px-1 font-mono tabular-nums">
                  {m.timestampLabel}
                </span>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-2.5 border-t border-slate-200/70 dark:border-slate-800 flex items-center gap-2"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Text message..."
            maxLength={500}
            className="flex-1 h-9 px-3 text-xs rounded-full bg-slate-100 dark:bg-slate-800 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Send message"
            className={`w-9 h-9 rounded-full ${accent.primaryBg} text-white flex items-center justify-center disabled:opacity-40 cursor-pointer`}
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    );
  }

  return (
    <div
      className={`h-full flex flex-col ${
        isDark ? 'bg-[#0F131A] text-slate-100' : 'bg-white text-slate-900'
      }`}
    >
      <div className="px-4 pt-3 pb-2.5 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
        <h2 className="font-display text-base font-semibold">Messages</h2>
        <button
          type="button"
          onClick={() => setComposingNew((v) => !v)}
          className={`px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center gap-1 ${accent.primaryBg} text-white cursor-pointer`}
        >
          <Plus className="w-3 h-3" />
          <span>New</span>
        </button>
      </div>

      {composingNew && (
        <div className="p-3 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200/70 dark:border-slate-800 space-y-2">
          <div className="text-[11px] font-semibold">Start conversation</div>
          {contacts.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {contacts.slice(0, 4).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setComposingNew(false);
                    setSelectedContact({ name: c.name, phone: c.phone });
                  }}
                  className="px-2 py-1 text-[10px] rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-1.5">
            <input
              type="text"
              placeholder="Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-1/2 px-2 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none"
            />
            <input
              type="text"
              placeholder="Phone"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              className="w-1/2 px-2 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              if (!newName.trim()) return;
              setSelectedContact({
                name: newName.trim(),
                phone: newPhone.trim() || '+1 (415) 555-0100',
              });
              setComposingNew(false);
              setNewName('');
              setNewPhone('');
            }}
            className="w-full py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
          >
            Open Chat
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto phone-scroll divide-y divide-slate-100 dark:divide-slate-800/80 px-4">
        {threads.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No messages yet. Tap New to start a thread.
          </div>
        ) : (
          threads.map((thread) => {
            const last = thread.items[thread.items.length - 1];
            return (
              <button
                key={thread.name}
                type="button"
                onClick={() => setSelectedContact({ name: thread.name, phone: thread.phone })}
                className="w-full py-3 flex items-center gap-3 text-left hover:opacity-80 cursor-pointer"
              >
                <span
                  className={`w-9 h-9 rounded-full ${accent.softBg} ${accent.textClass} font-semibold text-xs flex items-center justify-center shrink-0`}
                >
                  {thread.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold truncate">{thread.name}</span>
                    <span className="text-[10px] text-slate-400 font-mono tabular-nums">
                      {last?.timestampLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {last?.sender === 'me' ? `You: ${last.text}` : last?.text}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
