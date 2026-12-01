import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  ImagePlus,
  LogIn,
  QrCode,
  RefreshCw,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import type { GalleryPhoto } from '../../types/phone';
import { compressImageFileToDataUrl } from '../../utils/imageImport';

interface RealPhoneTransferModalProps {
  open: boolean;
  isDark: boolean;
  isSignedIn: boolean;
  accentBg: string;
  target: 'both' | 'home' | 'lock';
  photos: GalleryPhoto[];
  onClose: () => void;
  onImportPhoto: (dataUrl: string, fileName: string, target: 'both' | 'home' | 'lock') => void;
  onReceiveRemoteWallpaper?: (imageUrl: string, target: 'both' | 'home' | 'lock') => void;
  onSyncPhotos?: () => Promise<void>;
  onSignIn?: () => void;
}

export function RealPhoneTransferModal({
  open,
  isDark,
  isSignedIn,
  accentBg,
  target,
  photos,
  onClose,
  onImportPhoto,
  onReceiveRemoteWallpaper,
  onSyncPhotos,
  onSignIn,
}: RealPhoneTransferModalProps) {
  const [tab, setTab] = useState<'device' | 'qr'>('qr');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [checkingNow, setCheckingNow] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receivedMsg, setReceivedMsg] = useState<string | null>(null);
  const initialTopPhotoIdRef = useRef<string | null>(null);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?send=1&target=${target}`
      : '';

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setReceivedMsg(null);
    initialTopPhotoIdRef.current = photos[0]?.id || null;
  }, [open]);

  useEffect(() => {
    if (!open || tab !== 'qr' || !shareUrl) return;
    QRCode.toDataURL(shareUrl, {
      width: 200,
      margin: 2,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(null));
  }, [open, tab, shareUrl]);

  useEffect(() => {
    if (!open || tab !== 'qr' || !isSignedIn || !onSyncPhotos) return;
    onSyncPhotos();
    const id = window.setInterval(() => {
      onSyncPhotos();
    }, 4000);
    return () => window.clearInterval(id);
  }, [open, tab, isSignedIn, onSyncPhotos]);

  // Detect newly arrived photo while QR modal is open
  useEffect(() => {
    if (!open || tab !== 'qr' || photos.length === 0) return;
    const newest = photos[0];
    if (newest && newest.id !== initialTopPhotoIdRef.current && newest.imageData) {
      initialTopPhotoIdRef.current = newest.id;
      const inferredTarget: 'both' | 'home' | 'lock' =
        newest.capturedLabel === 'Wall:Home'
          ? 'home'
          : newest.capturedLabel === 'Wall:Lock'
            ? 'lock'
            : target;
      if (onReceiveRemoteWallpaper) {
        onReceiveRemoteWallpaper(newest.imageData, inferredTarget);
      }
      setReceivedMsg(`Received "${newest.title}" & applied!`);
    }
  }, [open, tab, photos, target, onReceiveRemoteWallpaper]);

  if (!open) return null;

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    setProcessing(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 48) || 'Phone Photo';
      onImportPhoto(dataUrl, cleanName, target);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not read image.');
    } finally {
      setProcessing(false);
    }
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard restriction
    }
  };

  return (
    <div className="absolute inset-0 z-40 bg-black/65 backdrop-blur-sm flex items-end justify-center p-2">
      <div
        className={`w-full rounded-3xl p-4 space-y-3 shadow-2xl border max-h-[92%] overflow-y-auto phone-scroll ${
          isDark
            ? 'bg-[#151A23] text-slate-100 border-slate-800'
            : 'bg-white text-slate-900 border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-blue-500" />
            <h3 className="font-display text-sm font-semibold">Import from Real Phone</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => setTab('qr')}
            className={`py-1.5 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer ${
              tab === 'qr'
                ? 'bg-white dark:bg-slate-700 font-semibold shadow-xs'
                : 'text-slate-500'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Scan on Phone</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('device')}
            className={`py-1.5 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer ${
              tab === 'device'
                ? 'bg-white dark:bg-slate-700 font-semibold shadow-xs'
                : 'text-slate-500'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>This Device</span>
          </button>
        </div>

        {tab === 'qr' ? (
          <div className="space-y-2.5 text-center">
            {!isSignedIn ? (
              <div className="rounded-2xl bg-slate-100 dark:bg-slate-800/70 p-3.5 space-y-2.5 text-left">
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  Sign in first so photos sent from your real iPhone or Android sync wirelessly to
                  this phone. Or switch to <span className="font-semibold">This Device</span> to
                  upload directly.
                </p>
                {onSignIn && (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className={`w-full h-9 rounded-xl ${accentBg} text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer`}
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In to Connect Phone</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                {qrDataUrl && (
                  <div className="inline-block p-2 rounded-2xl bg-white border border-slate-200 shadow-xs">
                    <img
                      src={qrDataUrl}
                      alt="Scan with iPhone or Android camera"
                      className="w-36 h-36 block"
                    />
                  </div>
                )}

                <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1 text-left bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-3">
                  <div>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      1. iPhone & Android:
                    </span>{' '}
                    Point your real phone’s Camera at the QR code and tap the link.
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">2.</span>{' '}
                    Sign in with the same Google account and pick a photo from your Photo Library /
                    Gallery.
                  </div>
                </div>

                {receivedMsg ? (
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 py-2 px-3 text-[11px] font-medium text-emerald-600 dark:text-emerald-300 flex items-center justify-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <span>{receivedMsg}</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-400">Waiting for photo...</span>
                    <div className="flex items-center gap-1.5">
                      {onSyncPhotos && (
                        <button
                          type="button"
                          onClick={async () => {
                            setCheckingNow(true);
                            await onSyncPhotos();
                            setCheckingNow(false);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className={`w-3 h-3 ${checkingNow ? 'animate-spin' : ''}`} />
                          <span>Check Now</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                        <span>{copied ? 'Copied' : 'Copy Link'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <label className="block w-full rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 p-4 text-center cursor-pointer transition-colors">
              <input
                type="file"
                accept="image/*"
                onChange={handleFilePick}
                className="sr-only"
              />
              <div className="w-10 h-10 mx-auto rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-2">
                <ImagePlus className="w-5 h-5" />
              </div>
              <div className="text-xs font-semibold">
                {processing ? 'Preparing photo...' : 'Choose Photo from This Device'}
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                On iPhone: tap Photo Library · On Android: tap Gallery / Photos
              </p>
            </label>

            {errorMsg && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-2 text-[11px] text-rose-500 text-center">
                {errorMsg}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
