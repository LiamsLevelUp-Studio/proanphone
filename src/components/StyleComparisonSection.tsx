import { Check } from 'lucide-react';
import type { OsStyle } from '../types/phone';

interface StyleComparisonSectionProps {
  currentStyle: OsStyle;
  onSelectStyle: (style: OsStyle) => void;
}

export function StyleComparisonSection({
  currentStyle,
  onSelectStyle,
}: StyleComparisonSectionProps) {
  const styles: {
    id: OsStyle;
    kicker: string;
    title: string;
    summary: string;
    highlights: string[];
    actionLabel: string;
  }[] = [
    {
      id: 'pixel',
      kicker: 'Material You · Circular Geometry',
      title: 'Google Pixel Style',
      summary:
        'Soft pill controls, two-line stacked lock screen clock, At a Glance weather and alarm bar, and dynamic tonal surfaces.',
      highlights: [
        'Circular app icons and full-pill Search dock',
        'Two-column pill Quick Settings shade with curved sliders',
        'Two-line stacked lock screen clock with fingerprint ring',
      ],
      actionLabel: 'Apply Pixel Style',
    },
    {
      id: 'samsung',
      kicker: 'One UI · Squircle Geometry',
      title: 'Samsung Galaxy Style',
      summary:
        'Crisp squircle icons, dual-pane weather and clock home widget, slide-out Edge Panel shortcuts, and compact One UI quick toggles.',
      highlights: [
        'Squircle app icons with glassmorphic bottom dock',
        'Slide-out Edge Panel handle for instant multitasking',
        'One UI circular quick-action cluster and notification stack',
      ],
      actionLabel: 'Apply Samsung Style',
    },
  ];

  return (
    <section
      id="styles"
      className="py-16 sm:py-24 border-t border-slate-200/80 dark:border-slate-800/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            01. Android Skins
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            Switch between Pixel and Samsung One UI in a single tap.
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Every surface on the device—lock screen clock, home widgets, icon geometry, quick
            settings shade, and edge panels—adapts immediately.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {styles.map((item) => {
            const active = currentStyle === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-6 sm:p-8 flex flex-col justify-between transition-colors ${
                  active
                    ? 'border-blue-600 dark:border-blue-500 bg-white dark:bg-slate-900'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <span>{item.kicker}</span>
                    {active && (
                      <span className="inline-flex items-center gap-1 font-medium text-blue-600 dark:text-blue-400">
                        <Check className="w-3.5 h-3.5" />
                        Active
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.summary}
                  </p>

                  <ul className="mt-5 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                    {item.highlights.map((line) => (
                      <li key={line} className="flex items-start gap-2.5">
                        <span className="mt-2 w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7 pt-5 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onSelectStyle(item.id)}
                    className={`px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90'
                    }`}
                  >
                    {active ? 'Currently Active' : item.actionLabel}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
