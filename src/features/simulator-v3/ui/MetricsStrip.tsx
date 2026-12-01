'use client';

import { paceColor, type SimulationModel, type TpFn, type UiState } from './shared';

// ---------------------------------------------------------------------------
// Metrics strip (4 chips)
// ---------------------------------------------------------------------------

/** `dense`: the phone's instrument card in a corner of the scene (package 32, game screen): two by two, smaller figures. */
export function MetricsStrip({ ui, sim, tp, dense = false }: { ui: UiState; sim: SimulationModel; tp: TpFn; dense?: boolean }) {
  const heelAbs = Math.abs(sim.result.state.heel);
  // Percent of the best speed for this wind and course, not a trim grade.
  const trimColor = paceColor(sim, 'var(--text-primary)');
  const heelColor =
    heelAbs > 28 ? 'var(--danger)' : heelAbs > 22 ? 'var(--warning)' : 'var(--text-primary)';

  return (
    <div
      className={`grid shrink-0 gap-0 mx-2 lg:mx-0 rounded-xl overflow-hidden ${dense ? 'grid-cols-2 mt-1.5' : 'grid-cols-4 mt-2 lg:mt-3'}`}
      style={{ background: 'color-mix(in srgb, var(--bg-secondary) 60%, transparent)', border: '1px solid var(--border-subtle)' }}
    >
      <MetricChip
        label={tp('СКОРОСТЬ', 'SPEED', 'PRĘDKOŚĆ', {
          es: 'VELOCIDAD',
          fr: 'VITESSE',
          de: 'FAHRT',
          it: 'VELOCITÀ',
        })}
        value={sim.result.state.boatSpeed.toFixed(1)}
        unit={tp('уз', 'kts', 'kn', { es: 'kn', fr: 'kn', de: 'kn', it: 'kn' })}
        color="var(--text-primary)"
        dense={dense}
      />
      <MetricChip
        label={tp('КРЕН', 'HEEL', 'PRZECHYŁ', {
          es: 'ESCORA',
          fr: 'GÎTE',
          de: 'KRÄNGUNG',
          it: 'SBANDAM.',
        })}
        value={Math.round(heelAbs).toString()}
        unit="°"
        color={heelColor}
        divider
        dense={dense}
      />
      <MetricChip
        // Apparent wind angle, in words: a Russian page has no "AWA" (audit 2026-11-28, finding 14).
        // The masthead pennant (вымпел) shows the apparent wind: one short word that fits the phone card.
        label={tp('ВЫМПЕЛ', 'APP. WIND', 'WIATR POZ.', {
          es: 'VIENTO AP.',
          fr: 'VENT APP.',
          de: 'SCHEINWIND',
          it: 'VENTO APP.',
        })}
        value={Math.round(Math.abs(sim.result.diag.awa)).toString()}
        unit="°"
        color="var(--text-primary)"
        divider={!dense}
        dense={dense}
      />
      <MetricChip
        label={ui.mainTrim ? tp('ТВИСТ', 'TWIST', 'SKRĘT', { es: 'TORSIÓN', fr: 'VRILLAGE', de: 'TWIST', it: 'SVERGOL.' }) : tp('ПОТЕНЦИАЛ', 'POTENTIAL', 'POTENCJAŁ', {
          es: 'POTENCIAL',
          fr: 'POTENTIEL',
          de: 'POTENZIAL',
          it: 'POTENZIALE',
        })}
        value={ui.mainTrim ? (sim.session.live.mainTwist * 20).toFixed(1) : sim.trimScore.toString()}
        unit={ui.mainTrim ? "°" : "%"}
        color={ui.mainTrim ? "var(--text-primary)" : trimColor}
        divider
        dense={dense}
        testId="trainer-trim-score"
      />
    </div>
  );
}

function MetricChip({
  label,
  value,
  unit,
  color,
  divider,
  dense,
  testId,
}: {
  label: string;
  value: string;
  unit: string;
  color: string;
  divider?: boolean;
  dense?: boolean;
  testId?: string;
}) {
  return (
    <div className={`relative ${dense ? 'px-1.5 py-1.5' : 'px-2 py-2 sm:px-3 sm:py-3'}`} data-testid={testId}>
      {divider && (
        <div
          className="absolute left-0 top-2 bottom-2 w-px"
          style={{ background: 'rgba(139, 167, 184, 0.18)' }}
        />
      )}
      {/* One line on the phone card: a two-line label made the card taller and it covered the scene's
          TW label in the top view (check:ui, audit 2026-11-28). Without the wide tracking the longest
          label of the seven languages ("SCHEINWIND", "ПОТЕНЦИАЛ") fits a 360 px screen. */}
      <div className={`text-xs uppercase text-[var(--text-muted)] font-bold ${dense ? 'tracking-normal whitespace-nowrap' : 'tracking-wider'}`}>
        {label}
      </div>
      <div className="mt-0.5 flex items-baseline gap-1">
        <span
          className="text-xl sm:text-3xl font-black font-mono tabular-nums leading-none"
          style={{ color }}
        >
          {value}
        </span>
        <span className="text-xs text-[var(--text-muted)] font-semibold">{unit}</span>
      </div>
    </div>
  );
}
