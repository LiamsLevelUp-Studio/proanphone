import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Download,
  FlipHorizontal2,
  Grid3x3,
  Heart,
  Image as ImageIcon,
  QrCode,
  RefreshCw,
  SwitchCamera,
  Timer,
  Trash2,
  Upload,
  VideoOff,
  Wallpaper,
  X,
} from 'lucide-react';
import {
  ACCENT_PALETTES,
  SCENE_IMAGES,
  type AppId,
  type GalleryPhoto,
  type PhoneSettingsState,
} from '../../../types/phone';
import { compressImageFileToDataUrl } from '../../../utils/imageImport';
import { RealPhoneTransferModal } from '../RealPhoneTransferModal';

interface CameraAppProps {
  settings: PhoneSettingsState;
  photos: GalleryPhoto[];
  cameraAllowed?: boolean;
  onCapturePhoto: (photo: Omit<GalleryPhoto, 'id' | 'ownerId' | 'createdAt'>) => void;
  onOpenApp: (app: AppId) => void;
}

const SCENES: Array<'city' | 'alpine' | 'prism' | 'luma' | 'studio'> = [
  'city',
  'alpine',
  'prism',
  'luma',
  'studio',
];
const LENSES: GalleryPhoto['lens'][] = ['0.5x', '1x', '3x'];
const FILTERS: GalleryPhoto['filter'][] = ['natural', 'vivid', 'mono', 'warm'];

function getFilterCssClass(filter: GalleryPhoto['filter']): string {
  switch (filter) {
    case 'vivid':
      return 'saturate-150 contrast-110';
    case 'mono':
      return 'grayscale contrast-125';
    case 'warm':
      return 'sepia-[0.35] saturate-125';
    default:
      return '';
  }
}

function getCanvasFilterString(filter: GalleryPhoto['filter']): string {
  switch (filter) {
    case 'vivid':
      return 'saturate(1.45) contrast(1.08)';
    case 'mono':
      return 'grayscale(1) contrast(1.22)';
    case 'warm':
      return 'sepia(0.32) saturate(1.22)';
    default:
      return 'none';
  }
}

function getLensScaleClass(lens: GalleryPhoto['lens']): string {
  switch (lens) {
    case '0.5x':
      return 'scale-100';
    case '3x':
      return 'scale-150';
    default:
      return 'scale-115';
  }
}

function getZoomFactor(lens: GalleryPhoto['lens']): number {
  switch (lens) {
    case '3x':
      return 2.0;
    case '1x':
      return 1.15;
    default:
      return 1;
  }
}

function playShutterClick(volume: number) {
  if (volume <= 0) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1100, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.045);
    gain.gain.setValueAtTime(Math.min(0.12, (volume / 100) * 0.1), ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.055);
    window.setTimeout(() => ctx.close().catch(() => {}), 150);
  } catch {
    // Ignore audio context block
  }
}

function encodeBoundedJpeg(sourceCanvas: HTMLCanvasElement, maxChars = 380000): string {
  let quality = 0.82;
  let dataUrl = sourceCanvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > maxChars && quality > 0.36) {
    quality -= 0.12;
    dataUrl = sourceCanvas.toDataURL('image/jpeg', quality);
  }
  if (dataUrl.length > maxChars) {
    const scale = 0.72;
    const small = document.createElement('canvas');
    small.width = Math.max(1, Math.round(sourceCanvas.width * scale));
    small.height = Math.max(1, Math.round(sourceCanvas.height * scale));
    const sctx = small.getContext('2d');
    if (sctx) {
      sctx.drawImage(sourceCanvas, 0, 0, small.width, small.height);
      dataUrl = small.toDataURL('image/jpeg', 0.72);
    }
  }
  return dataUrl;
}

export function CameraApp({
  settings,
  photos,
  cameraAllowed = true,
  onCapturePhoto,
  onOpenApp,
}: CameraAppProps) {
  const [sourceMode, setSourceMode] = useState<'live' | 'scene'>('live');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('user');
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [mirror, setMirror] = useState(true);
  const [gridOn, setGridOn] = useState(true);
  const [timerSec, setTimerSec] = useState<0 | 3 | 10>(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [lens, setLens] = useState<GalleryPhoto['lens']>('1x');
  const [filter, setFilter] = useState<GalleryPhoto['filter']>('natural');
  const [flash, setFlash] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [streamStatus, setStreamStatus] = useState<
    'starting' | 'active' | 'denied' | 'unavailable' | 'blocked_privacy'
  >('starting');
  const [streamErrorMsg, setStreamErrorMsg] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const countdownRef = useRef<number | null>(null);

  const scene = SCENES[sceneIdx];
  const sceneMeta = SCENE_IMAGES[scene];
  const latestPhoto = photos[0] || null;
  const latestThumb = latestPhoto?.imageData || (latestPhoto ? SCENE_IMAGES[latestPhoto.scene]?.url : null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startLiveCamera = useCallback(async () => {
    if (!cameraAllowed) {
      stopStream();
      setStreamStatus('blocked_privacy');
      setStreamErrorMsg('Camera access is turned off in Settings > Security & privacy.');
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setStreamStatus('unavailable');
      setStreamErrorMsg('Your browser or environment does not support live camera access.');
      return;
    }

    stopStream();
    setStreamStatus('starting');
    setStreamErrorMsg(null);

    const videoConstraints: MediaTrackConstraints = selectedDeviceId
      ? {
          deviceId: { exact: selectedDeviceId },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        }
      : {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        };

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: false,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }

      setStreamStatus('active');

      if (navigator.mediaDevices.enumerateDevices) {
        const all = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        const cams = all.filter((d) => d.kind === 'videoinput');
        setVideoDevices(cams);
      }
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setStreamStatus('denied');
        setStreamErrorMsg('Camera permission was denied. Allow access in your browser bar or use Studio Scenes.');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setStreamStatus('unavailable');
        setStreamErrorMsg('No webcam or phone camera was detected on this device.');
      } else {
        setStreamStatus('unavailable');
        setStreamErrorMsg('Could not open camera right now. Try retrying or switch to Studio Scenes.');
      }
    }
  }, [cameraAllowed, facingMode, selectedDeviceId, stopStream]);

  useEffect(() => {
    if (sourceMode === 'live') {
      startLiveCamera();
    } else {
      stopStream();
    }
    return () => {
      stopStream();
    };
  }, [sourceMode, startLiveCamera, stopStream]);

  useEffect(() => {
    return () => {
      if (countdownRef.current) window.clearInterval(countdownRef.current);
    };
  }, []);

  const captureFrameNow = useCallback(() => {
    setFlash(true);
    playShutterClick(settings.volume);
    window.setTimeout(() => setFlash(false), 180);

    const capturedLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (sourceMode === 'live' && streamStatus === 'active' && videoRef.current) {
      const video = videoRef.current;
      if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
        setStreamErrorMsg('Camera is still warming up. Tap shutter again in a moment.');
        return;
      }

      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const zoom = getZoomFactor(lens);

      const cropW = Math.round(vw / zoom);
      const cropH = Math.round(vh / zoom);
      const sx = Math.round((vw - cropW) / 2);
      const sy = Math.round((vh - cropH) / 2);

      const maxEdge = 720;
      const scale = Math.min(1, maxEdge / Math.max(cropW, cropH));
      const outW = Math.max(1, Math.round(cropW * scale));
      const outH = Math.max(1, Math.round(cropH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        ctx.save();
        ctx.filter = getCanvasFilterString(filter);
        if (mirror) {
          ctx.translate(outW, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(video, sx, sy, cropW, cropH, 0, 0, outW, outH);
        ctx.restore();

        const imageData = encodeBoundedJpeg(canvas);
        if (imageData.length < 100) {
          return;
        }

        onCapturePhoto({
          title: `Photo ${capturedLabel}`,
          lens,
          filter,
          scene: 'camera',
          favorite: false,
          capturedLabel,
          imageData,
        });
        setSavedToast(true);
        window.setTimeout(() => setSavedToast(false), 1400);
        return;
      }
    }

    onCapturePhoto({
      title: `${sceneMeta.label} (${lens})`,
      lens,
      filter,
      scene,
      favorite: false,
      capturedLabel,
    });
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1400);
  }, [filter, lens, mirror, onCapturePhoto, scene, sceneMeta.label, settings.volume, sourceMode, streamStatus]);

  const handleShutterClick = () => {
    if (countdown !== null) return;
    if (timerSec === 0) {
      captureFrameNow();
      return;
    }
    let remaining: number = timerSec;
    setCountdown(remaining);
    countdownRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (countdownRef.current) {
          window.clearInterval(countdownRef.current);
          countdownRef.current = null;
        }
        setCountdown(null);
        captureFrameNow();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  };

  const handleFlipCamera = () => {
    if (videoDevices.length > 1) {
      const currentIdx = videoDevices.findIndex((d) => d.deviceId === selectedDeviceId);
      const next = videoDevices[(currentIdx + 1) % videoDevices.length];
      setSelectedDeviceId(next.deviceId);
      return;
    }
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
    setSelectedDeviceId('');
    setFacingMode(nextFacing);
    setMirror(nextFacing === 'user');
  };

  return (
    <div className="h-full flex flex-col bg-black text-white select-none">
      {/* Top Camera Toolbar */}
      <div className="px-3 py-2 bg-black/90 flex items-center justify-between gap-2 text-[10px]">
        <div className="flex items-center gap-1 bg-white/10 p-0.5 rounded-full">
          <button
            type="button"
            onClick={() => setSourceMode('live')}
            className={`px-2.5 py-1 rounded-full font-medium cursor-pointer transition-colors ${
              sourceMode === 'live' ? 'bg-amber-400 text-slate-950 font-semibold' : 'text-white/80'
            }`}
          >
            Camera
          </button>
          <button
            type="button"
            onClick={() => setSourceMode('scene')}
            className={`px-2.5 py-1 rounded-full font-medium cursor-pointer transition-colors ${
              sourceMode === 'scene' ? 'bg-amber-400 text-slate-950 font-semibold' : 'text-white/80'
            }`}
          >
            Scenes
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTimerSec((t) => (t === 0 ? 3 : t === 3 ? 10 : 0))}
            aria-label="Camera timer"
            className={`px-2 py-1 rounded-full flex items-center gap-1 cursor-pointer ${
              timerSec > 0 ? 'bg-amber-400 text-slate-950 font-semibold' : 'bg-white/10 text-white/85'
            }`}
          >
            <Timer className="w-3 h-3" />
            <span>{timerSec === 0 ? 'Off' : `${timerSec}s`}</span>
          </button>
          <button
            type="button"
            onClick={() => setGridOn((g) => !g)}
            aria-label="Toggle grid"
            className={`p-1.5 rounded-full cursor-pointer ${
              gridOn ? 'bg-white/25 text-white' : 'bg-white/10 text-white/60'
            }`}
          >
            <Grid3x3 className="w-3.5 h-3.5" />
          </button>
          {sourceMode === 'live' && (
            <button
              type="button"
              onClick={() => setMirror((m) => !m)}
              aria-label="Toggle mirror"
              className={`p-1.5 rounded-full cursor-pointer ${
                mirror ? 'bg-white/25 text-white' : 'bg-white/10 text-white/60'
              }`}
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Viewfinder */}
      <div className="relative flex-1 overflow-hidden bg-[#080A0F]">
        {sourceMode === 'live' ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              onLoadedMetadata={() => {
                videoRef.current?.play().catch(() => {});
              }}
              className={`w-full h-full object-cover transition-transform duration-300 ${getFilterCssClass(
                filter
              )}`}
              style={{
                transform: `${mirror ? 'scaleX(-1) ' : ''}scale(${getZoomFactor(lens)})`,
              }}
            />

            {streamStatus !== 'active' && (
              <div className="absolute inset-0 bg-[#0A0D14] flex flex-col items-center justify-center p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
                  {streamStatus === 'starting' ? (
                    <RefreshCw className="w-5 h-5 animate-spin text-amber-400" />
                  ) : (
                    <VideoOff className="w-5 h-5 text-rose-400" />
                  )}
                </div>
                <div className="space-y-1 max-w-[230px]">
                  <div className="text-xs font-semibold">
                    {streamStatus === 'starting'
                      ? 'Starting Camera...'
                      : streamStatus === 'blocked_privacy'
                        ? 'Camera Blocked by Privacy'
                        : 'Camera Permission Needed'}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {streamErrorMsg || 'Allow webcam or phone camera access to capture real photos.'}
                  </p>
                </div>
                {streamStatus !== 'starting' && (
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    {streamStatus !== 'blocked_privacy' && (
                      <button
                        type="button"
                        onClick={startLiveCamera}
                        className="px-3.5 py-2 rounded-full bg-amber-400 text-slate-950 text-[11px] font-semibold cursor-pointer"
                      >
                        Allow Camera
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSourceMode('scene')}
                      className="px-3.5 py-2 rounded-full bg-white/12 text-white text-[11px] font-medium cursor-pointer"
                    >
                      Use Scenes
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <img
            src={sceneMeta.url}
            alt={sceneMeta.label}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover transition-transform duration-300 ${getLensScaleClass(
              lens
            )} ${getFilterCssClass(filter)}`}
          />
        )}

        {/* Rule-of-Thirds Grid */}
        {gridOn && (
          <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
            <div className="border-r border-b border-white/15" />
            <div className="border-r border-b border-white/15" />
            <div className="border-b border-white/15" />
            <div className="border-r border-b border-white/15" />
            <div className="border-r border-b border-white/15" />
            <div className="border-b border-white/15" />
            <div className="border-r border-white/15" />
            <div className="border-r border-white/15" />
            <div />
          </div>
        )}

        {/* Countdown Overlay */}
        {countdown !== null && (
          <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
            <span className="font-display text-6xl font-bold text-white drop-shadow-lg tabular-nums">
              {countdown}
            </span>
          </div>
        )}

        {/* Saved Feedback */}
        {savedToast && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md text-[10px] font-medium text-emerald-300 flex items-center gap-1 border border-white/15">
            <Check className="w-3 h-3" />
            <span>Saved to Photos</span>
          </div>
        )}

        {sourceMode === 'scene' && (
          <button
            type="button"
            onClick={() => setSceneIdx((i) => (i + 1) % SCENES.length)}
            className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-[10px] font-medium border border-white/15 cursor-pointer"
          >
            Scene: {sceneMeta.label}
          </button>
        )}

        {/* Shutter Flash */}
        {flash && <div className="pointer-events-none absolute inset-0 bg-white/90" />}

        {/* Bottom Lens Selector */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/60 backdrop-blur-md rounded-full px-2 py-1 border border-white/15">
          {LENSES.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLens(l)}
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold cursor-pointer transition-colors ${
                lens === l ? 'bg-amber-400 text-slate-950' : 'text-white/80 hover:text-white'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Strip & Controls */}
      <div className="bg-[#0B0D11] px-4 py-3 space-y-3">
        <div className="flex items-center justify-center gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-2.5 py-1 rounded-full text-[10px] capitalize cursor-pointer transition-colors ${
                filter === f ? 'bg-white text-slate-950 font-semibold' : 'bg-white/10 text-slate-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between px-4">
          <button
            type="button"
            onClick={() => onOpenApp('gallery')}
            aria-label="Open Photos"
            className="w-11 h-11 rounded-full overflow-hidden bg-white/15 border border-white/25 flex items-center justify-center hover:opacity-85 cursor-pointer"
          >
            {latestThumb ? (
              <img
                src={latestThumb}
                alt="Latest photo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <ImageIcon className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleShutterClick}
            disabled={sourceMode === 'live' && streamStatus !== 'active'}
            aria-label="Take photo"
            className="w-14 h-14 rounded-full border-4 border-white flex items-center justify-center active:scale-90 transition-transform cursor-pointer disabled:opacity-40"
          >
            <span className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-black">
              <Camera className="w-4 h-4" />
            </span>
          </button>

          {sourceMode === 'live' ? (
            <button
              type="button"
              onClick={handleFlipCamera}
              aria-label="Switch camera"
              className="w-11 h-11 rounded-full bg-white/12 flex items-center justify-center hover:bg-white/20 cursor-pointer"
            >
              <SwitchCamera className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSceneIdx((i) => (i + 1) % SCENES.length)}
              className="px-3 py-2 rounded-full bg-white/12 text-[10px] font-medium hover:bg-white/20 cursor-pointer"
            >
              Next Scene
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface GalleryAppProps {
  settings: PhoneSettingsState;
  photos: GalleryPhoto[];
  isSignedIn?: boolean;
  onCapturePhoto?: (photo: Omit<GalleryPhoto, 'id' | 'ownerId' | 'createdAt'>) => void;
  onToggleFavorite: (id: string, favorite: boolean) => void;
  onDeletePhoto: (id: string) => void;
  onSetWallpaper?: (imageUrl: string, target: 'home' | 'lock' | 'both') => void;
  onOpenCamera?: () => void;
  onSyncPhotos?: () => Promise<void>;
  onSignIn?: () => void;
}

export function GalleryApp({
  settings,
  photos,
  isSignedIn = false,
  onCapturePhoto,
  onToggleFavorite,
  onDeletePhoto,
  onSetWallpaper,
  onOpenCamera,
  onSyncPhotos,
  onSignIn,
}: GalleryAppProps) {
  const [selected, setSelected] = useState<GalleryPhoto | null>(null);
  const [tab, setTab] = useState<'all' | 'camera' | 'favorites'>('all');
  const [wallpaperTargetOpen, setWallpaperTargetOpen] = useState(false);
  const [wallpaperSavedMsg, setWallpaperSavedMsg] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [phoneModalOpen, setPhoneModalOpen] = useState(false);

  const isDark = settings.darkMode;
  const accent = ACCENT_PALETTES[settings.accentColor] ?? ACCENT_PALETTES.cobalt;

  const getPhotoSrc = (photo: GalleryPhoto) =>
    photo.imageData || (SCENE_IMAGES[photo.scene] ?? SCENE_IMAGES.city).url;

  const filteredPhotos = photos.filter((p) => {
    if (tab === 'favorites') return p.favorite;
    if (tab === 'camera') return Boolean(p.imageData) || p.scene === 'camera' || p.scene === 'upload';
    return true;
  });

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onCapturePhoto) return;
    setUploadError(null);
    try {
      const imageData = await compressImageFileToDataUrl(file);
      const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 48) || 'Imported Photo';
      onCapturePhoto({
        title: cleanName,
        lens: '1x',
        filter: 'natural',
        scene: 'upload',
        favorite: false,
        capturedLabel: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        imageData,
      });
    } catch {
      setUploadError('Could not read that image file.');
    }
  };

  if (selected) {
    const active = photos.find((p) => p.id === selected.id) || selected;
    const activeSrc = getPhotoSrc(active);
    const applyWallpaper = (target: 'home' | 'lock' | 'both') => {
      if (!onSetWallpaper) return;
      onSetWallpaper(activeSrc, target);
      setWallpaperTargetOpen(false);
      setWallpaperSavedMsg(
        target === 'both'
          ? 'Applied to Home & Lock screen'
          : target === 'home'
            ? 'Applied to Home screen'
            : 'Applied to Lock screen'
      );
      window.setTimeout(() => setWallpaperSavedMsg(null), 1800);
    };

    return (
      <div className="h-full flex flex-col bg-black text-white">
        <div className="px-3 py-2.5 flex items-center justify-between bg-black/80">
          <button
            type="button"
            onClick={() => {
              setWallpaperTargetOpen(false);
              setSelected(null);
            }}
            aria-label="Close photo"
            className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="text-xs font-medium truncate px-2">{active.title}</div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleFavorite(active.id, !active.favorite)}
              aria-label="Favorite photo"
              className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
            >
              <Heart
                className={`w-4 h-4 ${
                  active.favorite ? 'fill-rose-500 text-rose-500' : 'text-white'
                }`}
              />
            </button>
            <a
              href={activeSrc}
              download={`${active.title.replace(/[^a-zA-Z0-9_-]+/g, '_')}.jpg`}
              aria-label="Download photo"
              className="p-1.5 rounded-full hover:bg-white/15 text-white cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={() => {
                onDeletePhoto(active.id);
                setSelected(null);
              }}
              aria-label="Delete photo"
              className="p-1.5 rounded-full hover:bg-white/15 text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="relative flex-1 flex items-center justify-center overflow-hidden p-2">
          <img
            src={activeSrc}
            alt={active.title}
            referrerPolicy="no-referrer"
            className={`max-h-full w-full object-contain rounded-lg ${
              active.imageData ? '' : getFilterCssClass(active.filter)
            }`}
          />

          {wallpaperSavedMsg && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-slate-900/90 border border-white/15 text-[11px] font-medium text-emerald-300 flex items-center gap-1.5 whitespace-nowrap">
              <Check className="w-3.5 h-3.5" />
              <span>{wallpaperSavedMsg}</span>
            </div>
          )}
        </div>

        {wallpaperTargetOpen && (
          <div className="mx-3 mb-2 p-2.5 rounded-2xl bg-slate-900 border border-white/15 flex items-center justify-between gap-1.5">
            <span className="text-[10px] text-slate-300 pl-1">Set as wallpaper:</span>
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'home', label: 'Home' },
                  { id: 'lock', label: 'Lock' },
                  { id: 'both', label: 'Both' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => applyWallpaper(opt.id)}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[10px] font-semibold cursor-pointer"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="px-4 py-2.5 text-[11px] text-slate-400 flex items-center justify-between font-mono tabular-nums border-t border-white/10">
          <span>
            {active.lens} · {active.filter} · {active.capturedLabel}
          </span>
          {onSetWallpaper && (
            <button
              type="button"
              onClick={() => setWallpaperTargetOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/12 text-white font-sans text-[11px] font-medium hover:bg-white/20 cursor-pointer"
            >
              <Wallpaper className="w-3 h-3" />
              <span>Wallpaper</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative h-full flex flex-col ${
        isDark ? 'bg-[#0F131A] text-slate-100' : 'bg-white text-slate-900'
      }`}
    >
      <div className="px-4 pt-3 pb-2.5 border-b border-slate-200/70 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold">Photos</h2>
            <p className="text-[10px] font-mono tabular-nums text-slate-400">
              {photos.length} items
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {onCapturePhoto && (
              <>
                <button
                  type="button"
                  onClick={() => setPhoneModalOpen(true)}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <QrCode className="w-3 h-3" />
                  <span>From Phone</span>
                </button>
                <label className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImportFile}
                    className="sr-only"
                  />
                  <Upload className="w-3 h-3" />
                  <span>Import</span>
                </label>
              </>
            )}
            {onOpenCamera && (
              <button
                type="button"
                onClick={onOpenCamera}
                aria-label="Open Camera"
                className={`p-2 rounded-xl ${accent.primaryBg} text-white cursor-pointer`}
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
          {(
            [
              { id: 'all', label: 'All Photos' },
              { id: 'camera', label: 'Camera' },
              { id: 'favorites', label: 'Favorites' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex-1 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                tab === t.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {uploadError && (
          <div className="text-[11px] text-rose-500">{uploadError}</div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto phone-scroll p-3">
        {filteredPhotos.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-xs text-slate-400">
              {tab === 'favorites'
                ? 'No favorite photos yet.'
                : tab === 'camera'
                  ? 'Take a photo with your camera/webcam or import one.'
                  : 'No photos yet. Open Camera to capture your first shot.'}
            </p>
            {onOpenCamera && (
              <button
                type="button"
                onClick={onOpenCamera}
                className={`px-3.5 py-2 rounded-xl ${accent.primaryBg} text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Open Camera</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {filteredPhotos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setSelected(photo)}
                className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 text-left cursor-pointer"
              >
                <img
                  src={getPhotoSrc(photo)}
                  alt={photo.title}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${
                    photo.imageData ? '' : getFilterCssClass(photo.filter)
                  } group-hover:scale-105 transition-transform duration-200`}
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-2 text-white">
                  <div className="text-[10px] font-medium truncate">{photo.title}</div>
                </div>
                {photo.favorite && (
                  <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500 absolute top-2 right-2" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <RealPhoneTransferModal
        open={phoneModalOpen}
        isDark={isDark}
        isSignedIn={isSignedIn}
        accentBg={accent.primaryBg}
        target="both"
        photos={photos}
        onClose={() => setPhoneModalOpen(false)}
        onImportPhoto={(dataUrl, fileName, target) => {
          onCapturePhoto?.({
            title: fileName,
            lens: '1x',
            filter: 'natural',
            scene: 'upload',
            favorite: false,
            capturedLabel: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            imageData: dataUrl,
          });
          onSetWallpaper?.(dataUrl, target);
        }}
        onReceiveRemoteWallpaper={onSetWallpaper}
        onSyncPhotos={onSyncPhotos}
        onSignIn={onSignIn}
      />
    </div>
  );
}
