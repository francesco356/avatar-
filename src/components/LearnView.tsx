import { Play, Volume2 } from 'lucide-react';
import { LESSONS, LessonItem } from '../data/catalog';

interface LearnViewProps {
  avatarName: string;
  onStartDemo: (action: LessonItem['demoAction']) => void;
  onReadSteps: (lesson: LessonItem) => void;
}

export function LearnView({ avatarName, onStartDemo, onReadSteps }: LearnViewProps) {
  return (
    <div className="space-y-8">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-accent">Guida audio e video interattiva</p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900 dark:text-white text-balance">
          Impara a usare il telefono con {avatarName}
        </h1>
        <p className="mt-3 text-base text-stone-600 dark:text-stone-300 leading-relaxed">
          Scegli una lezione: l’avatar ti mostra sullo schermo dove cliccare con il dito virtuale e ti spiega ogni passaggio ad alta voce, con calma.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {LESSONS.map((lesson, index) => (
          <div
            key={lesson.id}
            className="flex flex-col justify-between rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 sm:p-7"
          >
            <div>
              <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                <span className="font-mono font-medium">0{index + 1}</span>
                <span aria-hidden="true">·</span>
                <span>{lesson.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span>{lesson.duration}</span>
              </div>
              <h2 className="mt-2 font-display text-xl sm:text-2xl font-semibold text-stone-900 dark:text-white leading-snug">
                {lesson.title}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed">
                {lesson.description}
              </p>

              <ol className="mt-4 space-y-2 border-t border-stone-200/80 dark:border-white/10 pt-4 text-sm text-stone-700 dark:text-stone-200">
                {lesson.steps.map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-semibold text-accent mt-1 tabular-nums">
                      {i + 1}.
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onStartDemo(lesson.demoAction)}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold whitespace-nowrap"
              >
                <Play className="h-4 w-4" />
                <span>Avvia prova guidata</span>
              </button>

              <button
                type="button"
                onClick={() => onReadSteps(lesson)}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl border border-stone-300 dark:border-white/20 px-4 text-sm font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-white/10 whitespace-nowrap"
              >
                <Volume2 className="h-4 w-4" />
                <span>Ascolta spiegazione</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
