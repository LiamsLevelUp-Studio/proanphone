import { ArrowUpRight } from 'lucide-react';
import { SCENE_IMAGES, type AppId } from '../types/phone';

interface FeaturesBentoSectionProps {
  onLaunchApp: (app: AppId) => void;
}

export function FeaturesBentoSection({ onLaunchApp }: FeaturesBentoSectionProps) {
  return (
    <section
      id="features"
      className="py-16 sm:py-24 border-t border-slate-200/80 dark:border-slate-800/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            02. Full Phone Capabilities
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            Twelve working Android apps inside one live device.
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Click any capability below to jump directly into that app on the phone simulator.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Marquee Card 1 (2 columns) */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 flex flex-col justify-between">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Camera · Lenses · Gallery
                </div>
                <h3 className="mt-2 font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  01. Multi-Lens Camera & Photo Vault
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Switch between 0.5x ultra-wide, 1x main, and 3x telephoto framing with Natural,
                  Vivid, Monochrome, and Warm filters. Every shot saves to your Gallery.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onLaunchApp('camera')}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <span>Open Camera</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onLaunchApp('gallery')}
                    className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    View Gallery
                  </button>
                </div>
              </div>

              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
                <img
                  src={SCENE_IMAGES.city.url}
                  alt="Architectural sample photo from the Android camera module"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Card 2 */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Dialer · SMS · Directory
              </div>
              <h3 className="mt-2 font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                02. Calls, Messages & Contacts
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Place calls with DTMF keypad tones and an active call timer, send threaded SMS
                messages, and manage starred contacts.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onLaunchApp('dialer')}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Phone
              </button>
              <button
                type="button"
                onClick={() => onLaunchApp('messages')}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Messages
              </button>
              <button
                type="button"
                onClick={() => onLaunchApp('contacts')}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Contacts
              </button>
            </div>
          </div>

          {/* Card 3 */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Notes · Clock · Calendar
              </div>
              <h3 className="mt-2 font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                03. Daily Productivity Suite
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Pin color-tagged notes, schedule alarms alongside world clocks and a lap stopwatch,
                and organize dates on your monthly calendar.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onLaunchApp('notes')}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Notes
              </button>
              <button
                type="button"
                onClick={() => onLaunchApp('clock')}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Clock
              </button>
              <button
                type="button"
                onClick={() => onLaunchApp('calendar')}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Calendar
              </button>
            </div>
          </div>

          {/* Card 4 (2 columns) */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Quick Settings · Weather · Music · Calculator
              </div>
              <h3 className="mt-2 font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                04. Hardware Controls, Weather & Ambient Audio
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
                Pull down the status bar for Wi-Fi, 5G, Bluetooth, Flashlight, Do Not Disturb,
                Airplane Mode, and brightness sliders—or launch the Weather, Music, Calculator, and
                deep System Settings apps.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onLaunchApp('weather')}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Weather
              </button>
              <button
                type="button"
                onClick={() => onLaunchApp('music')}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Music Player
              </button>
              <button
                type="button"
                onClick={() => onLaunchApp('calculator')}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Calculator
              </button>
              <button
                type="button"
                onClick={() => onLaunchApp('settings')}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition-opacity cursor-pointer"
              >
                Device Settings
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
