import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Check, LogIn, LogOut, RotateCcw } from 'lucide-react';
import { WALLPAPERS, type PhoneSettingsState, type UserProfile } from '../types/phone';

interface ProfileSyncSectionProps {
  user: User | null;
  profile: UserProfile | null;
  settings: PhoneSettingsState;
  counts: {
    notes: number;
    alarms: number;
    contacts: number;
    messages: number;
    events: number;
    photos: number;
  };
  onSignIn: () => void;
  onSignOut: () => void;
  onSaveProfileDetails: (displayName: string, bio: string) => Promise<void>;
  onResetDefaults: () => Promise<void>;
}

export function ProfileSyncSection({
  user,
  profile,
  settings,
  counts,
  onSignIn,
  onSignOut,
  onSaveProfileDetails,
  onResetDefaults,
}: ProfileSyncSectionProps) {
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setBio(profile.bio);
    } else {
      setDisplayName('');
      setBio('');
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSaving(true);
    try {
      await onSaveProfileDetails(displayName.trim(), bio.trim());
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      id="profile"
      className="py-16 sm:py-24 border-t border-slate-200/80 dark:border-slate-800/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            03. Account & Persistence
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            Your saved phone, visible only when signed in.
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Sign in with Google to save your chosen Android skin, wallpaper, notes, alarms,
            contacts, messages, events, and photos. Signing out clears all personal items from view
            until you sign back in.
          </p>
        </div>

        <div className="mt-10">
          {!user ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="max-w-xl">
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Signed out · Clean Guest State
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  No personal profile data is loaded or shown right now. Sign in to load your saved
                  phone configuration and keep every change you make across sessions.
                </p>
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="px-5 py-3 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In with Google</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Editable Profile Form */}
              <form
                onSubmit={handleSave}
                className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                      {profile?.displayName || user.displayName || 'Your Profile'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {user.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Display Name
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </label>
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Active Phone Setup
                    </span>
                    <div className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300">
                      {settings.osStyle === 'samsung' ? 'Samsung One UI' : 'Google Pixel'} ·{' '}
                      {WALLPAPERS[settings.wallpaperId].name}
                    </div>
                  </div>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Profile Bio
                  </span>
                  <textarea
                    rows={2}
                    maxLength={240}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {savedNotice && <Check className="w-3.5 h-3.5" />}
                    <span>{saving ? 'Saving...' : savedNotice ? 'Profile Saved' : 'Save Profile'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onResetDefaults}
                    className="px-3.5 py-2 text-xs font-medium rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Phone Settings</span>
                  </button>
                </div>
              </form>

              {/* Saved Data Summary */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Saved Device Data
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Persisted across sessions for your account
                  </p>
                </div>

                <dl className="mt-6 grid grid-cols-2 gap-4">
                  {[
                    { label: 'Notes', value: counts.notes },
                    { label: 'Alarms', value: counts.alarms },
                    { label: 'Contacts', value: counts.contacts },
                    { label: 'Messages', value: counts.messages },
                    { label: 'Events', value: counts.events },
                    { label: 'Photos', value: counts.photos },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40"
                    >
                      <dt className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</dt>
                      <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {stat.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
