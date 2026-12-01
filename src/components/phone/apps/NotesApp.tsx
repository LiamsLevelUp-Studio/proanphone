import { useState } from 'react';
import { Pin, Plus, Trash2, X } from 'lucide-react';
import {
  ACCENT_PALETTES,
  type PhoneNote,
  type PhoneSettingsState,
} from '../../../types/phone';

interface NotesAppProps {
  settings: PhoneSettingsState;
  notes: PhoneNote[];
  onAddNote: (note: Omit<PhoneNote, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateNote: (
    id: string,
    updates: Partial<Pick<PhoneNote, 'title' | 'body' | 'color' | 'pinned'>>
  ) => void;
  onDeleteNote: (id: string) => void;
}

const NOTE_COLORS: Record<PhoneNote['color'], string> = {
  default: 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700',
  sage: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60',
  amber: 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/60',
  cobalt: 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800/60',
};

export function NotesApp({
  settings,
  notes,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
}: NotesAppProps) {
  const [composing, setComposing] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [color, setColor] = useState<PhoneNote['color']>('default');

  const isDark = settings.darkMode;
  const accent = ACCENT_PALETTES[settings.accentColor];

  const sortedNotes = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned));

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !body.trim()) return;
    onAddNote({
      title: title.trim() || 'Untitled Note',
      body: body.trim(),
      color,
      pinned: false,
    });
    setTitle('');
    setBody('');
    setColor('default');
    setComposing(false);
  };

  return (
    <div
      className={`h-full flex flex-col ${
        isDark ? 'bg-[#0F131A] text-slate-100' : 'bg-white text-slate-900'
      }`}
    >
      <div className="px-4 pt-3 pb-2.5 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
        <h2 className="font-display text-base font-semibold">Notes</h2>
        <button
          type="button"
          onClick={() => setComposing((v) => !v)}
          className={`px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center gap-1 ${accent.primaryBg} text-white cursor-pointer`}
        >
          {composing ? <X className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
          <span>{composing ? 'Cancel' : 'New'}</span>
        </button>
      </div>

      {composing && (
        <form
          onSubmit={handleSave}
          className="p-3 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200/70 dark:border-slate-800 space-y-2"
        >
          <input
            type="text"
            placeholder="Note title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            className="w-full px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none"
          />
          <textarea
            rows={3}
            placeholder="Write your note..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={2000}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none resize-none"
          />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {(['default', 'sage', 'amber', 'cobalt'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Color ${c}`}
                  className={`w-5 h-5 rounded-full border ${
                    c === 'default'
                      ? 'bg-slate-300'
                      : c === 'sage'
                        ? 'bg-emerald-500'
                        : c === 'amber'
                          ? 'bg-amber-400'
                          : 'bg-blue-500'
                  } ${color === c ? 'ring-2 ring-offset-1 ring-slate-900 dark:ring-white' : ''} cursor-pointer`}
                />
              ))}
            </div>
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
            >
              Save
            </button>
          </div>
        </form>
      )}

      <div className="flex-1 overflow-y-auto phone-scroll p-3 space-y-2.5">
        {sortedNotes.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No notes yet. Tap New to create one.
          </div>
        ) : (
          sortedNotes.map((note) => (
            <div
              key={note.id}
              className={`rounded-2xl border p-3 ${NOTE_COLORS[note.color]}`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-xs font-semibold leading-snug">{note.title}</h3>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onUpdateNote(note.id, { pinned: !note.pinned })}
                    aria-label="Pin note"
                    className={`p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer ${
                      note.pinned ? accent.textClass : 'text-slate-400'
                    }`}
                  >
                    <Pin className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteNote(note.id)}
                    aria-label="Delete note"
                    className="p-1 rounded text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
              {note.body && (
                <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
                  {note.body}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
