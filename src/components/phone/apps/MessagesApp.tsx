import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Copy, Plus, Search, Send, Trash2 } from 'lucide-react';
import {
  getCanonicalThreadId,
  lookupSimByPhone,
  removeSmsMessage,
  sendRealSmsMessage,
  subscribeThreadMessages,
} from '../../../services/phoneSync';
import {
  ACCENT_PALETTES,
  type PhoneSettingsState,
  type SimDirectoryEntry,
  type SmsMessage,
  type SmsThread,
  type UserProfile,
} from '../../../types/phone';

interface MessagesAppProps {
  settings: PhoneSettingsState;
  profile: UserProfile | null;
  threads: SmsThread[];
  simDirectory: SimDirectoryEntry[];
  initialRecipient?: SimDirectoryEntry | null;
  onRequestSignIn: () => void;
}

export function MessagesApp({
  settings,
  profile,
  threads,
  simDirectory,
  initialRecipient,
  onRequestSignIn,
}: MessagesAppProps) {
  const [activeRecipient, setActiveRecipient] = useState<SimDirectoryEntry | null>(
    initialRecipient || null
  );
  const [messages, setMessages] = useState<SmsMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [composingNew, setComposingNew] = useState(false);
  const [numberLookup, setNumberLookup] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [copiedSim, setCopiedSim] = useState(false);

  const isDark = settings.darkMode;
  const accent = ACCENT_PALETTES[settings.accentColor];

  useEffect(() => {
    if (initialRecipient) {
      setActiveRecipient(initialRecipient);
    }
  }, [initialRecipient]);

  useEffect(() => {
    if (!profile || !activeRecipient) {
      setMessages([]);
      return;
    }
    const threadId = getCanonicalThreadId(profile.uid, activeRecipient.uid);
    const unsub = subscribeThreadMessages(threadId, setMessages);
    return () => unsub();
  }, [profile?.uid, activeRecipient?.uid]);

  if (!profile) {
    return (
      <div
        className={`h-full flex flex-col justify-between p-5 ${
          isDark ? 'bg-[#0F131A] text-slate-100' : 'bg-white text-slate-900'
        }`}
      >
        <div>
          <h2 className="font-display text-base font-semibold">Messages</h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">SIM SMS Service</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-5 text-center space-y-3">
          <div className="text-xs font-semibold">No Active SIM Card</div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Sign in to activate your SIM card, receive your phone number, and text other users in
            real time.
          </p>
          <button
            type="button"
            onClick={onRequestSignIn}
            className={`w-full py-2.5 rounded-xl ${accent.primaryBg} text-white text-xs font-semibold cursor-pointer`}
          >
            Sign In & Activate SIM
          </button>
        </div>

        <div />
      </div>
    );
  }

  const otherUsers = simDirectory.filter((entry) => entry.uid !== profile.uid);

  const handleCopySim = () => {
    navigator.clipboard?.writeText(profile.phoneNumber).catch(() => {});
    setCopiedSim(true);
    window.setTimeout(() => setCopiedSim(false), 1500);
  };

  const handleLookupNumber = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    if (!numberLookup.trim()) return;
    const found = await lookupSimByPhone(numberLookup);
    if (!found) {
      setLookupError('No active SIM user found with that number.');
      return;
    }
    if (found.uid === profile.uid) {
      setLookupError('That is your own SIM number. Pick another user below.');
      return;
    }
    setActiveRecipient(found);
    setComposingNew(false);
    setNumberLookup('');
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeRecipient || settings.airplaneMode) return;
    setDraft('');
    await sendRealSmsMessage({
      sender: profile,
      recipient: activeRecipient,
      text,
    });
  };

  if (activeRecipient) {
    const threadId = getCanonicalThreadId(profile.uid, activeRecipient.uid);
    return (
      <div
        className={`h-full flex flex-col ${
          isDark ? 'bg-[#0F131A] text-slate-100' : 'bg-white text-slate-900'
        }`}
      >
        <div className="px-3 py-2.5 border-b border-slate-200/70 dark:border-slate-800 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveRecipient(null)}
            aria-label="Back to conversations"
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="text-xs font-semibold truncate">{activeRecipient.displayName}</div>
            <div className="text-[10px] font-mono text-slate-400 truncate tabular-nums">
              {activeRecipient.phoneNumber}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto phone-scroll p-3 space-y-2.5">
          {messages.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              Send an SMS to {activeRecipient.displayName} ({activeRecipient.phoneNumber}).
            </p>
          ) : (
            messages.map((m) => {
              const isMe = m.senderUid === profile.uid;
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`group relative max-w-[82%] px-3 py-2 text-xs rounded-2xl ${
                      isMe
                        ? `${accent.primaryBg} text-white rounded-br-sm`
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-sm'
                    }`}
                  >
                    <p className="leading-relaxed break-words">{m.text}</p>
                    {isMe && (
                      <button
                        type="button"
                        onClick={() => removeSmsMessage(threadId, m.id).catch(console.error)}
                        aria-label="Delete message"
                        className="opacity-0 group-hover:opacity-100 absolute -top-2 -right-2 w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center text-[10px] cursor-pointer transition-opacity"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                  <span className="text-[9px] text-slate-400 mt-0.5 px-1 font-mono tabular-nums">
                    {m.timestampLabel}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {settings.airplaneMode && (
          <div className="px-3 py-1 text-[10px] text-amber-500 text-center">
            Airplane mode is on — turn it off to send SMS.
          </div>
        )}

        <form
          onSubmit={handleSend}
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
            disabled={!draft.trim() || settings.airplaneMode}
            aria-label="Send SMS"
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
      <div className="px-4 pt-3 pb-2.5 border-b border-slate-200/70 dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">Messages</h2>
          <button
            type="button"
            onClick={() => {
              setLookupError(null);
              setComposingNew((v) => !v);
            }}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center gap-1 ${accent.primaryBg} text-white cursor-pointer`}
          >
            <Plus className="w-3 h-3" />
            <span>New Text</span>
          </button>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-100 dark:bg-slate-800/80 px-3 py-1.5 text-[11px]">
          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
            My SIM: {profile.phoneNumber}
          </span>
          <button
            type="button"
            onClick={handleCopySim}
            className="inline-flex items-center gap-1 text-[10px] font-medium text-blue-600 dark:text-blue-400 cursor-pointer"
          >
            {copiedSim ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            <span>{copiedSim ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {composingNew && (
        <div className="p-3 bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200/70 dark:border-slate-800 space-y-2.5">
          <form onSubmit={handleLookupNumber} className="flex gap-1.5">
            <div className="flex-1 flex items-center gap-1.5 px-2.5 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <Search className="w-3 h-3 text-slate-400 shrink-0" />
              <input
                type="text"
                value={numberLookup}
                onChange={(e) => setNumberLookup(e.target.value)}
                placeholder="Enter SIM number (555...)"
                className="w-full bg-transparent text-xs focus:outline-none font-mono"
              />
            </div>
            <button
              type="submit"
              className="px-3 h-8 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[11px] font-semibold cursor-pointer"
            >
              Find
            </button>
          </form>

          {lookupError && <p className="text-[11px] text-rose-500">{lookupError}</p>}

          <div className="space-y-1">
            <div className="text-[10px] font-medium text-slate-500">
              Active SIM Users ({otherUsers.length})
            </div>
            {otherUsers.length === 0 ? (
              <p className="text-[11px] text-slate-400">
                No other users registered yet. Sign in with another account in a second window to
                text live!
              </p>
            ) : (
              <div className="max-h-28 overflow-y-auto phone-scroll space-y-1">
                {otherUsers.map((u) => (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={() => {
                      setActiveRecipient(u);
                      setComposingNew(false);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-left hover:border-blue-500 cursor-pointer"
                  >
                    <span className="text-xs font-medium truncate">{u.displayName}</span>
                    <span className="text-[10px] font-mono text-slate-400 tabular-nums shrink-0 ml-2">
                      {u.phoneNumber}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto phone-scroll divide-y divide-slate-100 dark:divide-slate-800/80 px-4">
        {threads.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-xs text-slate-400">No SMS conversations yet.</p>
            <p className="text-[11px] text-slate-500">
              Tap <span className="font-semibold">New Text</span> to enter a SIM number or select
              another user.
            </p>
          </div>
        ) : (
          threads.map((thread) => {
            const otherIsP2 = thread.p1Uid === profile.uid;
            const peerName = otherIsP2 ? thread.p2Name : thread.p1Name;
            const peerPhone = otherIsP2 ? thread.p2Phone : thread.p1Phone;
            const peerUid = otherIsP2 ? thread.p2Uid : thread.p1Uid;

            return (
              <button
                key={thread.id}
                type="button"
                onClick={() =>
                  setActiveRecipient({
                    uid: peerUid,
                    displayName: peerName,
                    phoneNumber: peerPhone,
                    phoneDigits: peerPhone.replace(/\D/g, ''),
                    active: true,
                  })
                }
                className="w-full py-3 flex items-center gap-3 text-left hover:opacity-80 cursor-pointer"
              >
                <span
                  className={`w-9 h-9 rounded-full ${accent.softBg} ${accent.textClass} font-semibold text-xs flex items-center justify-center shrink-0`}
                >
                  {peerName.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold truncate">{peerName}</span>
                    <span className="text-[10px] text-slate-400 font-mono tabular-nums">
                      {thread.lastTimestampLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {thread.lastSenderUid === profile.uid
                      ? `You: ${thread.lastText}`
                      : thread.lastText}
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
