import { useState } from 'react';
import { Camera, Heart, Image as ImageIcon, Trash2, X } from 'lucide-react';
import {
  SCENE_IMAGES,
  type AppId,
  type GalleryPhoto,
  type PhoneSettingsState,
} from '../../../types/phone';

interface CameraAppProps {
  settings: PhoneSettingsState;
  onCapturePhoto: (photo: Omit<GalleryPhoto, 'id' | 'ownerId' | 'createdAt'>) => void;
  onOpenApp: (app: AppId) => void;
}

const SCENES: GalleryPhoto['scene'][] = ['city', 'alpine', 'prism', 'pixel', 'studio'];
const LENSES: GalleryPhoto['lens'][] = ['0.5x', '1x', '3x'];
const FILTERS: GalleryPhoto['filter'][] = ['natural', 'vivid', 'mono', 'warm'];

function getFilterClass(filter: GalleryPhoto['filter']): string {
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

function getLensScale(lens: GalleryPhoto['lens']): string {
  switch (lens) {
    case '0.5x':
      return 'scale-100';
    case '3x':
      return 'scale-150';
    default:
      return 'scale-115';
  }
}

export function CameraApp({ onCapturePhoto, onOpenApp }: CameraAppProps) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [lens, setLens] = useState<GalleryPhoto['lens']>('1x');
  const [filter, setFilter] = useState<GalleryPhoto['filter']>('natural');
  const [flash, setFlash] = useState(false);

  const scene = SCENES[sceneIdx];
  const sceneMeta = SCENE_IMAGES[scene];

  const handleShutter = () => {
    setFlash(true);
    window.setTimeout(() => setFlash(false), 180);
    onCapturePhoto({
      title: `${sceneMeta.label} (${lens})`,
      lens,
      filter,
      scene,
      favorite: false,
      capturedLabel: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
  };

  return (
    <div className="h-full flex flex-col bg-black text-white select-none">
      {/* Viewfinder */}
      <div className="relative flex-1 overflow-hidden">
        <img
          src={sceneMeta.url}
          alt={sceneMeta.label}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover transition-transform duration-300 ${getLensScale(
            lens
          )} ${getFilterClass(filter)}`}
        />
        {/* Subtle Rule-of-Thirds Grid */}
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

        {/* Shutter flash */}
        {flash && <div className="absolute inset-0 bg-white/85 transition-opacity" />}

        {/* Top Scene Switcher */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSceneIdx((i) => (i + 1) % SCENES.length)}
            className="px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md text-[10px] font-medium border border-white/15 cursor-pointer"
          >
            Scene: {sceneMeta.label}
          </button>
          <span className="px-2 py-1 rounded-full bg-black/55 backdrop-blur-md font-mono text-[10px] tabular-nums">
            {lens} · {filter}
          </span>
        </div>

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
            aria-label="Open Gallery"
            className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center hover:bg-white/25 cursor-pointer"
          >
            <ImageIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleShutter}
            aria-label="Take photo"
            className="w-14 h-14 rounded-full border-4 border-white flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
          >
            <span className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-black">
              <Camera className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSceneIdx((i) => (i + 1) % SCENES.length)}
            className="px-2.5 py-1.5 rounded-xl bg-white/10 text-[10px] font-medium hover:bg-white/20 cursor-pointer"
          >
            Next Scene
          </button>
        </div>
      </div>
    </div>
  );
}

interface GalleryAppProps {
  settings: PhoneSettingsState;
  photos: GalleryPhoto[];
  onToggleFavorite: (id: string, favorite: boolean) => void;
  onDeletePhoto: (id: string) => void;
}

export function GalleryApp({
  settings,
  photos,
  onToggleFavorite,
  onDeletePhoto,
}: GalleryAppProps) {
  const [selected, setSelected] = useState<GalleryPhoto | null>(null);
  const isDark = settings.darkMode;

  if (selected) {
    const active = photos.find((p) => p.id === selected.id) || selected;
    return (
      <div className="h-full flex flex-col bg-black text-white">
        <div className="px-3 py-2.5 flex items-center justify-between bg-black/80">
          <button
            type="button"
            onClick={() => setSelected(null)}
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
        <div className="flex-1 flex items-center justify-center overflow-hidden p-2">
          <img
            src={SCENE_IMAGES[active.scene].url}
            alt={active.title}
            referrerPolicy="no-referrer"
            className={`max-h-full w-full object-contain rounded-lg ${getFilterClass(
              active.filter
            )}`}
          />
        </div>
        <div className="px-4 py-2.5 text-[11px] text-slate-400 flex items-center justify-between font-mono tabular-nums">
          <span>
            {active.lens} · {active.filter}
          </span>
          <span>{active.capturedLabel}</span>
        </div>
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
        <h2 className="font-display text-base font-semibold">Gallery</h2>
        <span className="text-[11px] font-mono tabular-nums text-slate-400">
          {photos.length} photos
        </span>
      </div>

      <div className="flex-1 overflow-y-auto phone-scroll p-3">
        {photos.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No photos yet. Open Camera to capture your first shot.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {photos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setSelected(photo)}
                className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 text-left cursor-pointer"
              >
                <img
                  src={SCENE_IMAGES[photo.scene].url}
                  alt={photo.title}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${getFilterClass(
                    photo.filter
                  )} group-hover:scale-105 transition-transform duration-200`}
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
    </div>
  );
}
