import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ImagePlus,
  LogIn,
  Send,
  Smartphone,
  Upload,
} from 'lucide-react';
import type { GalleryPhoto, UserProfile } from '../../types/phone';
import { compressImageFileToDataUrl } from '../../utils/imageImport';

interface MobilePhotoSenderProps {
  profile: UserProfile | null;
  authLoading: boolean;
  authError: string | null;
  initialTarget: 'both' | 'home' | 'lock' | 'photos';
  onSignIn: () => void;
  onSendPhoto: (photo: Omit<GalleryPhoto, 'id' | 'ownerId' | 'createdAt'>) => Promise<void> | void;
  onBackToPhone: () => void;
}

export function MobilePhotoSender({
  profile,
  authLoading,
  authError,
  initialTarget,
  onSignIn,
  onSendPhoto,
  onBackToPhone,
}: MobilePhotoSenderProps) {
  const [target, setTarget] = useState<'both' | 'home' | 'lock' | 'photos'>(initialTarget);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState('Phone Photo');
  const [processing, setProcessing] = useState(false);
  const [sending, setSending] = useState(false);
  const [sentDone, setSentDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    setSentDone(false);
    setProcessing(true);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setPreviewUrl(compressed);
      const clean = file.name.replace(/\.[^.]+$/, '').slice(0, 48) || 'Phone Photo';
      setFileName(clean);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not read image.');
    } finally {
      setProcessing(false);
    }
  };

  const handleSend = async () => {
    if (!previewUrl || !profile) return;
    setSending(true);
    setErrorMsg(null);
    try {
      const capturedLabel =
        target === 'both'
          ? 'Wall:Both'
          : target === 'home'
            ? 'Wall:Home'
            : target === 'lock'
              ? 'Wall:Lock'
              : 'From Phone';

      await onSendPhoto({
        title: fileName,
        lens: '1x',
        filter: 'natural',
        scene: 'upload',
        favorite: false,
        capturedLabel,
        imageData: previewUrl,
      });
      setSentDone(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setErrorMsg(
        msg.includes('size') || msg.includes('validated')
          ? 'Photo was too large to sync. Try picking a smaller photo.'
          : 'Could not send photo. Make sure you are signed into the same Google account and connected to the internet.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0C1018] text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#151B26] border border-slate-800 p-5 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-base font-semibold">Send Photo to AuraOS</h1>
              <p className="text-xs text-slate-400">iPhone & Android Photo Bridge</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onBackToPhone}
            className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Open Phone</span>
          </button>
        </div>

        {!profile ? (
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-3">
            <p className="text-xs text-slate-300 leading-relaxed">
              Sign in with the same Google account you use on your computer to send photos straight
              from your iPhone or Android gallery to your virtual phone wallpaper.
            </p>
            {authError && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 p-2.5 text-xs text-rose-300">
                {authError}
              </div>
            )}
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignIn}
              className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{authLoading ? 'Connecting...' : 'Sign in with Google'}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 px-3.5 py-2.5 flex items-center justify-between text-xs">
              <span className="text-slate-400">Sending to</span>
              <span className="font-medium truncate max-w-[200px]">
                {profile.displayName} ({profile.phoneNumber})
              </span>
            </div>

            <label className="block w-full rounded-2xl border-2 border-dashed border-slate-700 hover:border-blue-500 bg-slate-900/50 p-5 text-center cursor-pointer transition-colors">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
              {previewUrl ? (
                <div className="space-y-3">
                  <img
                    src={previewUrl}
                    alt="Selected phone photo"
                    className="max-h-56 mx-auto rounded-xl object-contain"
                  />
                  <div className="text-xs text-blue-400 font-medium inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Tap to choose a different photo</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 py-4">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-600/20 text-blue-400 flex items-center justify-center">
                    <ImagePlus className="w-6 h-6" />
                  </div>
                  <div className="text-sm font-semibold">
                    {processing ? 'Preparing image...' : 'Tap to Choose Photo'}
                  </div>
                  <p className="text-xs text-slate-400">
                    iPhone: Photo Library · Android: Gallery / Photos
                  </p>
                </div>
              )}
            </label>

            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-300">After sending:</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'both', label: 'Home & Lock Wallpaper' },
                    { id: 'home', label: 'Home Wallpaper' },
                    { id: 'lock', label: 'Lock Wallpaper' },
                    { id: 'photos', label: 'Save to Photos Only' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTarget(opt.id)}
                    className={`px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                      target === opt.id
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                        : 'border-slate-800 bg-slate-900/60 text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 p-2.5 text-xs text-rose-300">
                {errorMsg}
              </div>
            )}

            {sentDone ? (
              <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/30 p-3.5 text-center space-y-2">
                <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-300">
                  <Check className="w-4 h-4" />
                  <span>Sent to Your Virtual Phone</span>
                </div>
                <p className="text-xs text-slate-300">
                  Check your computer screen—your photo is now in Photos
                  {target !== 'photos' ? ' and applied as wallpaper' : ''}.
                </p>
              </div>
            ) : (
              <button
                type="button"
                disabled={!previewUrl || sending || processing}
                onClick={handleSend}
                className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{sending ? 'Sending...' : 'Send Photo to AuraOS'}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
