'use client';

import { type TpFn } from '../shared';

export type ModeKind = 'free' | 'drill' | 'scenario';

// ---------------------------------------------------------------------------
// ModeBar - three-way tab at the top of the V3 surface to switch between:
// - Free Sail (open sandbox, what V3 has always been)
// - Drills (guided time-limited tasks, one concept each)
// - Scenarios (named starting conditions, no win/fail)
// ---------------------------------------------------------------------------

export function ModeBar({
  active,
  onChange,
  tp,
}: {
  active: ModeKind;
  onChange: (m: ModeKind) => void;
  tp: TpFn;
}) {
  const btn = (m: ModeKind, label: string) => (
    <button
      key={m}
      aria-pressed={active === m}
      onClick={() => onChange(m)}
      // Each tab takes the width its word needs (flex-auto, not three equal thirds): in the
      // narrow desktop column "Упражнения", "Scenariusze" and "Escenarios" were cut off.
      className="flex-auto min-w-0 min-h-11 px-1.5 py-2 text-xs font-bold uppercase tracking-wide whitespace-nowrap rounded-md border transition"
      style={{
        borderColor:
          active === m ? 'var(--accent-cyan)' : 'rgba(139, 167, 184, 0.22)',
        background:
          active === m ? 'var(--accent-cyan)' : 'transparent',
        color: active === m ? 'var(--accent-ink)' : 'var(--text-secondary)',
      }}
    >
      {label}
    </button>
  );

  return (
    <div
      className="flex gap-1 px-2 py-1.5 rounded-lg"
      style={{
        background: 'color-mix(in srgb, var(--bg-secondary) 55%, transparent)',
        border: '1px solid rgba(0, 212, 255, 0.12)',
      }}
    >
      {btn(
        'free',
        tp('Свободно', 'Free Sail', 'Swobodnie', {
          es: 'Libre',
          fr: 'Libre',
          de: 'Frei',
          it: 'Libera',
        }),
      )}
      {btn(
        'drill',
        tp('Упражнения', 'Drills', 'Ćwiczenia', {
          es: 'Ejercicios',
          fr: 'Exercices',
          de: 'Übungen',
          it: 'Esercizi',
        }),
      )}
      {btn(
        'scenario',
        tp('Сценарии', 'Scenarios', 'Scenariusze', {
          es: 'Escenarios',
          fr: 'Scénarios',
          de: 'Szenarien',
          it: 'Scenari',
        }),
      )}
    </div>
  );
}
