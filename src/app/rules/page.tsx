'use client';

import { useEffect, useState } from 'react';
import { RaceReturn } from '@/components/RaceReturn';
import { ruleFromSearch } from './rule-from-search';
import { legacyPick } from '@/lib/languages';
import { ruleScenarios, type RuleScenario } from '@/data/rules';
import { ruleVisuals, sailingVisuals } from '@/data/sailing-visuals';
import { SchematicThumb, SubjectPicture } from '@/components/visuals/SubjectVisuals';
import { UI_TERMS } from '@/lib/product/ui-terms';
import { useI18n } from '@/lib/i18n';
import ContentFooterNav from '@/components/ContentFooterNavLoader';
import CoursesSection from './CoursesSection';

// ============================================================================
// Scenario illustrations - pure SVG on paper, in the palette of the shared
// schematics (src/lib/learning/drawing-kit.ts, "paper"): the dark navy box
// with neon boats was a second style beside the paper drawings (audit
// 2026-11-28, finding 9). The paper does not follow the theme, so neither do
// these colours. Labels are 8-9 units in a 200-unit picture, at least 12 px in
// the 320 px column (or the full phone width).
// ============================================================================
const P = { paper: '#fffefa', ink: '#123247', muted: '#607583', wind: '#006ea6', good: '#006d70', bad: '#c62f2f', sand: '#8a6100', other: '#ffffff', blue: '#1b68c4' };

function Boat({ x, y, rot = 0, color = P.other, label }: { x: number; y: number; rot?: number; color?: string; label?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform={`rotate(${rot})`}>
        <path d="M0,-10 Q5,0 3,8 L-3,8 Q-5,0 0,-10 Z" fill={color} stroke={P.ink} strokeWidth="0.8" />
        {/* Sail */}
        <path d="M0,-6 Q3,-2 2,4 L0,4 Z" fill="#ffffff" stroke={P.ink} strokeWidth="0.5" />
      </g>
      {/* The label stays level under the boat, whatever its heading. */}
      {label && <text x="0" y="20" textAnchor="middle" fontSize="8" fontWeight="600" fill={color === P.other ? P.ink : color}>{label}</text>}
    </g>
  );
}

function WindArrow({ x, y, length = 40 }: { x: number; y: number; length?: number }) {
  const { tp } = useI18n();
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={y + length} stroke={P.wind} strokeWidth="1.5" />
      <polygon points={`${x - 3},${y + length - 5} ${x + 3},${y + length - 5} ${x},${y + length}`} fill={P.wind} />
      <text x={x} y={y - 5} textAnchor="middle" fontSize="9" fill={P.wind}>{tp('ветер', 'wind', 'wiatr', { es: 'viento', fr: 'vent', de: 'Wind', it: 'vento' })}</text>
    </g>
  );
}

function PortVsStarboard() {
  const { tp } = useI18n();
  return (
    <svg viewBox="0 0 200 140" className="w-full h-auto">
      <WindArrow x={100} y={10} length={30} />
      <Boat x={140} y={85} rot={-45} color={P.good} label={tp('правый галс ✓', 'starboard ✓', 'prawy hals ✓', { es: 'estribor ✓', fr: 'tribord ✓', de: 'Steuerbord ✓', it: 'mure a dritta ✓' })} />
      <Boat x={60} y={85} rot={45} color={P.bad} label={tp('левый галс ✗', 'port ✗', 'lewy hals ✗', { es: 'babor ✗', fr: 'bâbord ✗', de: 'Backbord ✗', it: 'mure a sinistra ✗' })} />
      <path d="M 75 80 Q 100 60 125 80" fill="none" stroke={P.sand} strokeWidth="1" strokeDasharray="3,3" />
    </svg>
  );
}

function WindwardLeeward() {
  // Both on same tack (starboard - wind from top-right). Heading roughly west-ish.
  // Windward = closer to wind = upper boat. Leeward = farther from wind = lower boat.
  const { tp } = useI18n();
  return (
    <svg viewBox="0 0 200 140" className="w-full h-auto">
      <WindArrow x={100} y={10} length={25} />
      <Boat x={130} y={55} rot={-70} color={P.bad} label={tp('наветренный ✗', 'windward ✗', 'nawietrzny ✗', { es: 'barlovento ✗', fr: 'au vent ✗', de: 'Luv ✗', it: 'sopravvento ✗' })} />
      <Boat x={70} y={95} rot={-70} color={P.good} label={tp('подветренный ✓', 'leeward ✓', 'zawietrzny ✓', { es: 'sotavento ✓', fr: 'sous le vent ✓', de: 'Lee ✓', it: 'sottovento ✓' })} />
      <path d="M 95 75 L 55 90" fill="none" stroke={P.muted} strokeWidth="0.5" strokeDasharray="2,2" />
    </svg>
  );
}

function Overtaking() {
  const { tp } = useI18n();
  return (
    <svg viewBox="0 0 200 140" className="w-full h-auto">
      <WindArrow x={30} y={10} length={20} />
      <Boat x={120} y={50} rot={0} color={P.good} label={tp('впереди', 'ahead', 'z przodu', { es: 'delante', fr: 'devant', de: 'voraus', it: 'davanti' })} />
      <Boat x={100} y={100} rot={0} color={P.bad} label={tp('обгоняющий', 'overtaker', 'wyprzedzający', { es: 'el que alcanza', fr: 'le rattrapant', de: 'Überholer', it: 'chi raggiunge' })} />
      <path d="M 105 95 Q 115 75 120 60" fill="none" stroke={P.sand} strokeWidth="1" strokeDasharray="3,3" markerEnd="url(#arr)" />
      <defs>
        <marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><polygon points="0,0 6,3 0,6" fill={P.sand} /></marker>
      </defs>
      <text x="100" y="130" textAnchor="middle" fontSize="9" fill={P.muted}>{tp('обгоняющий уступает', 'overtaker gives way', 'wyprzedzający ustępuje', { es: 'el que alcanza se aparta', fr: "le rattrapant s'écarte", de: 'Überholer weicht aus', it: 'chi raggiunge si tiene discosto' })}</text>
    </svg>
  );
}

function MarkRoom() {
  const { tp } = useI18n();
  return (
    <svg viewBox="0 0 200 140" className="w-full h-auto">
      <circle cx="100" cy="50" r="8" fill={P.sand} stroke={P.ink} strokeWidth="1" />
      <text x="100" y="35" textAnchor="middle" fontSize="8" fill={P.sand}>{tp('знак', 'mark', 'znak', { es: 'baliza', fr: 'bouée', de: 'Bahnmarke', it: 'boa' })}</text>
      <circle cx="100" cy="50" r="35" fill="none" stroke={P.sand} strokeWidth="0.8" strokeDasharray="2,2" opacity="0.6" />
      <Boat x={80} y={90} rot={-45} color={P.good} label={tp('внутренняя ✓', 'inside ✓', 'wewnętrzna ✓', { es: 'interior ✓', fr: 'intérieur ✓', de: 'innen ✓', it: 'interna ✓' })} />
      <Boat x={50} y={100} rot={-45} color={P.bad} label={tp('внешняя', 'outside', 'zewnętrzna', { es: 'exterior', fr: 'extérieur', de: 'außen', it: 'esterna' })} />
      <text x="100" y="130" textAnchor="middle" fontSize="8" fill={P.muted}>{tp('внешняя даёт место', 'outside gives room', 'zewnętrzna daje miejsce', { es: 'la exterior da espacio', fr: "l'extérieur donne de la place", de: 'außen gibt Raum', it: "l'esterna dà spazio" })}</text>
    </svg>
  );
}

function Crossing() {
  const { tp } = useI18n();
  return (
    <svg viewBox="0 0 200 140" className="w-full h-auto">
      <WindArrow x={100} y={10} length={20} />
      <Boat x={45} y={90} rot={45} color={P.good} label={tp('я', 'me', 'ja', { es: 'yo', fr: 'moi', de: 'ich', it: 'io' })} />
      <Boat x={155} y={90} rot={-45} color={P.bad} label={tp('соперник', 'opponent', 'rywal', { es: 'rival', fr: 'adversaire', de: 'Gegner', it: 'avversario' })} />
      <line x1="55" y1="82" x2="145" y2="82" stroke={P.muted} strokeWidth="0.5" strokeDasharray="2,2" />
      <text x="100" y="65" textAnchor="middle" fontSize="11" fill={P.sand} fontWeight="600">?</text>
      <text x="100" y="130" textAnchor="middle" fontSize="8" fill={P.muted}>{tp('избегай контакта!', 'avoid contact!', 'unikaj kontaktu!', { es: '¡evita el contacto!', fr: 'évite le contact !', de: 'Kontakt vermeiden!', it: 'evita il contatto!' })}</text>
    </svg>
  );
}

function StartLine() {
  const { tp } = useI18n();
  return (
    <svg viewBox="0 0 200 140" className="w-full h-auto">
      <WindArrow x={100} y={5} length={20} />
      <line x1="20" y1="60" x2="180" y2="60" stroke={P.sand} strokeWidth="2" strokeDasharray="4,3" />
      <circle cx="20" cy="60" r="5" fill={P.sand} />
      <circle cx="180" cy="60" r="5" fill={P.sand} />
      <text x="100" y="52" textAnchor="middle" fontSize="9" fill={P.sand} fontWeight="600">{tp('СТАРТ', 'START', 'START', { es: 'SALIDA', fr: 'DÉPART', de: 'START', it: 'PARTENZA' })}</text>
      <Boat x={55} y={100} rot={-30} color={P.good} />
      <Boat x={85} y={105} rot={25} color={P.other} />
      <Boat x={120} y={100} rot={-15} color={P.sand} />
      <Boat x={155} y={105} rot={20} color={P.blue} />
      <text x="100" y="130" textAnchor="middle" fontSize="8" fill={P.muted}>{tp('разгон + чистый ветер', 'speed + clear air', 'rozpęd + czysty wiatr', { es: 'velocidad + aire limpio', fr: 'vitesse + air propre', de: 'Fahrt + freier Wind', it: 'velocità + aria pulita' })}</text>
    </svg>
  );
}

function CollisionAvoid() {
  const { tp } = useI18n();
  return (
    <svg viewBox="0 0 200 140" className="w-full h-auto">
      <Boat x={70} y={70} rot={45} color={P.bad} />
      <Boat x={130} y={70} rot={-45} color={P.bad} />
      <path d="M100 34 L111 53 L89 53 Z" fill="none" stroke={P.bad} strokeWidth="1.6" strokeLinejoin="round" />
      <text x="100" y="50.5" textAnchor="middle" fontSize="11" fontWeight="700" fill={P.bad}>!</text>
      <text x="100" y="110" textAnchor="middle" fontSize="9" fill={P.sand}>{tp('увалиться / затормозить', 'bear away / slow down', 'odpadnij / zwolnij', { es: 'arribar / frenar', fr: 'abattre / ralentir', de: 'abfallen / langsamer werden', it: 'poggiare / rallentare' })}</text>
      <text x="100" y="125" textAnchor="middle" fontSize="8" fill={P.muted}>{tp('безопасность > правота', 'safety > being right', 'bezpieczeństwo > racja', { es: 'seguridad > tener razón', fr: 'sécurité > avoir raison', de: 'Sicherheit > Rechthaben', it: 'sicurezza > aver ragione' })}</text>
    </svg>
  );
}

function Penalty() {
  const { tp } = useI18n();
  return (
    <svg viewBox="0 0 200 140" className="w-full h-auto">
      <WindArrow x={30} y={10} length={20} />
      <path d="M 100 30 A 30 30 0 1 1 100 90 A 30 30 0 1 1 100 30" fill="none" stroke={P.sand} strokeWidth="1.5" strokeDasharray="4,3" />
      <Boat x={100} y={30} rot={0} color={P.bad} label="1" />
      <Boat x={130} y={60} rot={90} color={P.other} label="2" />
      <Boat x={100} y={90} rot={180} color={P.other} label="3" />
      <Boat x={70} y={60} rot={-90} color={P.good} label="4" />
      <text x="100" y="125" textAnchor="middle" fontSize="8" fill={P.muted}>{tp('360° = оверштаг + фордевинд', 'one turn = tack + gybe', '360° = zwrot przez sztag + przez rufę', { es: 'una vuelta = virada + trasluchada', fr: 'un tour = virement + empannage', de: 'eine Drehung = Wende + Halse', it: 'un giro = virata + strambata' })}</text>
    </svg>
  );
}

const SVG_MAP: Record<RuleScenario['svg'], () => React.ReactElement> = {
  'port-vs-starboard': PortVsStarboard,
  'windward-leeward': WindwardLeeward,
  overtaking: Overtaking,
  'mark-room': MarkRoom,
  crossing: Crossing,
  'start-line': StartLine,
  'collision-avoid': CollisionAvoid,
  penalty: Penalty,
};

// ============================================================================
// Page
// ============================================================================

export default function RulesPage() {
  const { lang, tp, tl } = useI18n();
  const [openId, setOpenId] = useState<string | null>(ruleScenarios[0].id);
  const [linkedId, setLinkedId] = useState<string | null>(null);
  // M4-2: the race debrief links one card (?rule=<id>); open it and bring it
  // into view after mount, so the server render stays the default.
  useEffect(() => {
    const id = ruleFromSearch(window.location.search);
    if (!id) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- post-mount read of ?rule= so the server render stays the default
    setOpenId(id);
    setLinkedId(id);
    requestAnimationFrame(() => document.getElementById(`rule-${id}`)?.scrollIntoView({ block: 'start' }));
  }, []);

  // Pick field per lang. Each word in the reader's language (audit 2026-11-28, finding 14).
  const pickTitle = (r: RuleScenario) => legacyPick(r, 'title', lang);
  const pickScene = (r: RuleScenario) => legacyPick(r, 'scene', lang);
  const pickQuestion = (r: RuleScenario) => legacyPick(r, 'question', lang);
  const pickAnswer = (r: RuleScenario) => legacyPick(r, 'answer', lang);
  const pickWhy = (r: RuleScenario) => legacyPick(r, 'why', lang);
  const pickPractice = (r: RuleScenario) => legacyPick(r, 'inPractice', lang);

  return (
    <div className="page-enter max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <RaceReturn />
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold mb-2">
          {tp(
            'Правила на воде',
            'Rules on the water',
            'Zasady na wodzie',
            {
              es: 'Reglas en el agua',
              fr: "Règles sur l'eau",
              de: 'Regeln auf dem Wasser',
              it: 'Regole in acqua',
            },
          )}
        </h1>
        <p className="text-[var(--text-secondary)] leading-relaxed max-w-2xl">
          {tp(
            'Две системы правил: RRS (гоночные правила World Sailing, действуют только между гонщиками на дистанции) и МППСС-72 (международные правила предупреждения столкновений, действуют ВСЕГДА для каждого судна). Знать надо обе.',
            'Two rule systems: RRS (World Sailing racing rules, apply only between racing boats on the course) and COLREGS / IRPCS (International Regulations for Preventing Collisions at Sea, apply ALWAYS to every vessel). Both are essential.',
            'Dwa systemy przepisów: RRS (przepisy regatowe World Sailing, obowiązują tylko między jachtami ścigającymi się na trasie) i MPZZM / COLREG (międzynarodowe przepisy o zapobieganiu zderzeniom na morzu, obowiązują ZAWSZE każdą jednostkę). Trzeba znać oba.',
            {
              es: 'Dos sistemas de reglas: RRS (reglas de regata de World Sailing, solo se aplican entre barcos que compiten en el recorrido) y RIPA / COLREG (Reglamento Internacional para Prevenir los Abordajes, se aplica SIEMPRE a toda embarcación). Hay que conocer los dos.',
              fr: "Deux systèmes de règles : RRS (règles de course de World Sailing, qui ne s'appliquent qu'entre bateaux en course sur le parcours) et RIPAM / COLREG (Règlement international pour prévenir les abordages en mer, qui s'applique TOUJOURS à tout navire). Il faut connaître les deux.",
              de: 'Zwei Regelwerke: RRS (Wettfahrtregeln von World Sailing, gelten nur zwischen Booten, die auf der Bahn Regatta segeln) und KVR / COLREG (Internationale Regeln zur Verhütung von Zusammenstößen auf See, gelten IMMER für jedes Fahrzeug). Du musst beide kennen.',
              it: 'Due sistemi di regole: RRS (regole di regata di World Sailing, valgono solo tra le barche in regata sul percorso) e COLREG (Regolamento internazionale per prevenire gli abbordi in mare, valgono SEMPRE per ogni imbarcazione). Bisogna conoscerli entrambi.',
            },
          )}
        </p>
      </div>

      {/* --- RRS section --- */}
      <div className="mb-6 flex items-center gap-3">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold"
             style={{ background: 'rgba(255, 170, 0, 0.12)', border: '1px solid rgba(255, 170, 0, 0.28)', color: 'var(--warning)' }}>
          RRS
        </div>
        <h2 className="text-base sm:text-lg font-semibold">
          {tp('Гоночные правила (World Sailing)', 'Racing Rules of Sailing', 'Przepisy Regatowe Żeglarstwa (World Sailing)', { es: 'Reglamento de Regatas a Vela (World Sailing)', fr: 'Règles de course à la voile (World Sailing)', de: 'Wettfahrtregeln Segeln (World Sailing)', it: 'Regole di regata della vela (World Sailing)' })}
        </h2>
      </div>

      {/* Scenario cards - RRS */}
      <div className="space-y-3 mb-10">
        {ruleScenarios.filter((r) => r.source !== 'colregs').map((r) => {
          const isOpen = openId === r.id;
          const SvgComp = SVG_MAP[r.svg];
          return (
            <div
              key={r.id}
              id={`rule-${r.id}`}
              className="card overflow-hidden transition-all scroll-mt-20"
              style={{ borderColor: isOpen ? 'rgba(255, 170, 0, 0.3)' : undefined }}
            >
              <button
                onClick={() => setOpenId(isOpen ? null : r.id)}
                className="w-full flex items-center justify-between gap-3 p-4 sm:p-5 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Package 32, stage C: the card's drawing as the row's thumbnail. */}
                  <SchematicThumb visuals={sailingVisuals(r.svg)} />
                  <div className="min-w-0">
                    <div className="text-base sm:text-lg font-semibold break-words">{pickTitle(r)}</div>
                  </div>
                </div>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`shrink-0 text-[var(--text-muted)] transition-transform ${isOpen ? 'rotate-180' : ''}`}
                >
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>

              {isOpen && (
                <div className="px-4 sm:px-5 pb-5 grid grid-cols-1 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)] gap-5">
                  {/* Illustration */}
                  <div className="space-y-2">
                  <div className="rounded-lg p-2 border border-[var(--border-subtle)]" style={{ background: P.paper }}>
                    <SvgComp />
                    <div className="text-xs text-center mt-1" style={{ color: P.muted }}>
                      {tp('схематично, не в масштабе', 'schematic, not to scale', 'schematycznie, nie w skali', { es: 'esquemático, no a escala', fr: "schématique, pas à l'échelle", de: 'schematisch, nicht maßstabsgetreu', it: 'schematico, non in scala' })}
                    </div>
                  </div>
                  {/* Package 32: the same situation in the race scene, beside the diagram. */}
                  <SubjectPicture visuals={ruleVisuals(r)} name={pickTitle(r)} label={UI_TERMS.visualOnWater[lang]} />
                  </div>

                  {/* Content */}
                  <div className="space-y-4 text-sm">
                    <div>
                      <div className="text-xs uppercase tracking-wider text-[var(--text-muted)] mb-1">
                        {tp('Сцена', 'Scene', 'Scena', { es: 'Escena', fr: 'Scène', de: 'Szene', it: 'Scena' })}
                      </div>
                      <p className="text-[var(--text-secondary)]">{pickScene(r)}</p>
                    </div>

                    <div className="p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
                      <div className="text-xs uppercase tracking-wider mb-1 text-[var(--text-secondary)]">
                        {tp('Вопрос → Ответ', 'Question → Answer', 'Pytanie → Odpowiedź', { es: 'Pregunta → Respuesta', fr: 'Question → Réponse', de: 'Frage → Antwort', it: 'Domanda → Risposta' })}
                      </div>
                      <p className="font-medium mb-2">{pickQuestion(r)}</p>
                      <p className="text-[var(--text-primary)]">{pickAnswer(r)}</p>
                    </div>

                    <div>
                      <div className="text-xs uppercase tracking-wider text-[var(--text-muted)] mb-1">
                        {tp('Почему', 'Why', 'Dlaczego', { es: 'Por qué', fr: 'Pourquoi', de: 'Warum', it: 'Perché' })}
                      </div>
                      <p className="text-[var(--text-secondary)]">{pickWhy(r)}</p>
                    </div>

                    <div className="p-3 rounded-lg" style={{ background: 'rgba(68, 255, 136, 0.05)', border: '1px solid rgba(68, 255, 136, 0.15)' }}>
                      <div className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--success)' }}>
                        {tp('На практике', 'In practice', 'W praktyce', { es: 'En la práctica', fr: 'En pratique', de: 'In der Praxis', it: 'In pratica' })}
                      </div>
                      <p className="text-[var(--text-primary)]">{pickPractice(r)}</p>
                    </div>

                    {lang !== 'en' && (
                    <details className="text-xs text-[var(--text-muted)]">
                      <summary className="cursor-pointer min-h-11 flex items-center hover:text-[var(--text-secondary)]">
                        {tl({ ru: 'Этот разбор на английском', en: 'In English', pl: 'Ten opis po angielsku', es: 'Esta explicación en inglés', fr: 'Cette explication en anglais', de: 'Diese Erklärung auf Englisch', it: 'Questa spiegazione in inglese' })}
                      </summary>
                      <div className="mt-2 space-y-2 pl-2 border-l border-[rgba(139,167,184,0.2)]">
                        <p><strong>Scene:</strong> {r.sceneEn}</p>
                        <p><strong>Q:</strong> {r.questionEn}</p>
                        <p><strong>A:</strong> {r.answerEn}</p>
                        <p><strong>Why:</strong> {r.whyEn}</p>
                        <p><strong>In practice:</strong> {r.inPracticeEn}</p>
                      </div>
                    </details>
                    )}
                    {/* M4-2: the card a race debrief opened offers the way back right here. */}
                    {linkedId === r.id && <RaceReturn />}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* --- COLREGS section --- */}
      <div className="mb-6 flex items-center gap-3">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold"
             style={{ background: 'rgba(0, 212, 255, 0.12)', border: '1px solid rgba(0, 212, 255, 0.28)', color: 'var(--accent-cyan)' }}>
          {tp('COLREGS / МППСС-72', 'COLREGS / IRPCS', 'COLREG / MPZZM', { es: 'COLREG / RIPA', fr: 'COLREG / RIPAM', de: 'COLREG / KVR', it: 'COLREG' })}
        </div>
        <h2 className="text-base sm:text-lg font-semibold">
          {tp(
            'Международные правила предупреждения столкновений',
            'International Regulations for Preventing Collisions at Sea',
            'Międzynarodowe przepisy o zapobieganiu zderzeniom na morzu',
            {
              es: 'Reglamento Internacional para Prevenir los Abordajes',
              fr: 'Règlement international pour prévenir les abordages en mer',
              de: 'Internationale Regeln zur Verhütung von Zusammenstößen auf See',
              it: 'Regolamento internazionale per prevenire gli abbordi in mare',
            },
          )}
        </h2>
      </div>
      <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-5 max-w-2xl">
        {tp(
          'RRS действуют только во время гонки между гонщиками. В остальных случаях (выход из порта, прогулка, встреча с моторным судном) работают МППСС-72. Их обязан знать любой у штурвала.',
          'RRS applies only during a race between racing boats. Everywhere else (leaving harbor, cruising, meeting a power vessel), COLREGS / IRPCS applies. Every helmsman must know them.',
          'RRS obowiązują tylko podczas wyścigu, między jachtami, które się ścigają. W innych sytuacjach (wyjście z portu, rejs, spotkanie z jednostką motorową) obowiązuje MPZZM. Musi je znać każdy, kto stoi za sterem.',
          {
            es: 'Las RRS solo se aplican durante una regata, entre barcos que compiten. En todos los demás casos (salir de puerto, navegar de paseo, cruzarse con un barco a motor) rige el RIPA. Todo timonel debe conocerlo.',
            fr: "Les RRS ne s'appliquent que pendant une course, entre bateaux qui courent. Partout ailleurs (sortie de port, balade, rencontre avec un navire à moteur), c'est le RIPAM qui s'applique. Tout barreur doit le connaître.",
            de: 'Die RRS gelten nur während einer Wettfahrt zwischen Booten, die Regatta segeln. Überall sonst (Hafenausfahrt, Törn, Begegnung mit einem Motorboot) gelten die KVR. Jeder am Ruder muss sie kennen.',
            it: 'Le RRS valgono solo durante una regata, tra le barche che competono. In tutti gli altri casi (uscita dal porto, crociera, incontro con un mezzo a motore) valgono le COLREG. Ogni timoniere deve conoscerle.',
          },
        )}
      </p>

      <div className="space-y-3 mb-10">
        {ruleScenarios.filter((r) => r.source === 'colregs').map((r) => {
          const isOpen = openId === r.id;
          const SvgComp = SVG_MAP[r.svg];
          return (
            <div
              key={r.id}
              id={`rule-${r.id}`}
              className="card overflow-hidden transition-all scroll-mt-20"
              style={{ borderColor: isOpen ? 'rgba(0, 212, 255, 0.3)' : undefined }}
            >
              <button
                onClick={() => setOpenId(isOpen ? null : r.id)}
                className="w-full flex items-center justify-between gap-3 p-4 sm:p-5 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Package 32, stage C: the card's drawing as the row's thumbnail. */}
                  <SchematicThumb visuals={sailingVisuals(r.svg)} />
                  <div className="min-w-0">
                    <div className="text-base sm:text-lg font-semibold break-words">{pickTitle(r)}</div>
                  </div>
                </div>
                <svg
                  width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round"
                  className={`shrink-0 text-[var(--text-muted)] transition-transform ${isOpen ? 'rotate-180' : ''}`}
                >
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>

              {isOpen && (
                <div className="px-4 sm:px-5 pb-5 grid grid-cols-1 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)] gap-5">
                  <div className="space-y-2">
                  <div className="rounded-lg p-2 border border-[var(--border-subtle)]" style={{ background: P.paper }}>
                    <SvgComp />
                    <div className="text-xs text-center mt-1" style={{ color: P.muted }}>
                      {tp('схематично, не в масштабе', 'schematic, not to scale', 'schematycznie, nie w skali', { es: 'esquemático, no a escala', fr: "schématique, pas à l'échelle", de: 'schematisch, nicht maßstabsgetreu', it: 'schematico, non in scala' })}
                    </div>
                  </div>
                  {/* Package 32: the same situation in the race scene, beside the diagram. */}
                  <SubjectPicture visuals={ruleVisuals(r)} name={pickTitle(r)} label={UI_TERMS.visualOnWater[lang]} />
                  </div>
                  <div className="space-y-4 text-sm">
                    <div>
                      <div className="text-xs uppercase tracking-wider text-[var(--text-muted)] mb-1">
                        {tp('Сцена', 'Scene', 'Scena', { es: 'Escena', fr: 'Scène', de: 'Szene', it: 'Scena' })}
                      </div>
                      <p className="text-[var(--text-secondary)]">{pickScene(r)}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
                      <div className="text-xs uppercase tracking-wider mb-1 text-[var(--text-secondary)]">
                        {tp('Вопрос → Ответ', 'Question → Answer', 'Pytanie → Odpowiedź', { es: 'Pregunta → Respuesta', fr: 'Question → Réponse', de: 'Frage → Antwort', it: 'Domanda → Risposta' })}
                      </div>
                      <p className="font-medium mb-2">{pickQuestion(r)}</p>
                      <p className="text-[var(--text-primary)] whitespace-pre-line">{pickAnswer(r)}</p>
                    </div>
                    <div>
                      <div className="text-xs uppercase tracking-wider text-[var(--text-muted)] mb-1">
                        {tp('Почему', 'Why', 'Dlaczego', { es: 'Por qué', fr: 'Pourquoi', de: 'Warum', it: 'Perché' })}
                      </div>
                      <p className="text-[var(--text-secondary)]">{pickWhy(r)}</p>
                    </div>
                    <div className="p-3 rounded-lg" style={{ background: 'rgba(68, 255, 136, 0.05)', border: '1px solid rgba(68, 255, 136, 0.15)' }}>
                      <div className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--success)' }}>
                        {tp('На практике', 'In practice', 'W praktyce', { es: 'En la práctica', fr: 'En pratique', de: 'In der Praxis', it: 'In pratica' })}
                      </div>
                      <p className="text-[var(--text-primary)]">{pickPractice(r)}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* COLREGS official links - language-aware */}
      <div className="mb-10 p-5 card" style={{ background: 'rgba(0, 212, 255, 0.04)', borderColor: 'rgba(0, 212, 255, 0.2)' }}>
        <p className="text-sm text-[var(--text-secondary)] mb-3">
          <span className="font-semibold text-[var(--text-primary)]">
            {tp('Официальный текст МППСС-72:', 'Official COLREGS text:', 'Oficjalny tekst MPZZM (COLREG):', { es: 'Texto oficial del RIPA:', fr: 'Texte officiel du RIPAM :', de: 'Offizieller KVR-Text:', it: 'Testo ufficiale delle COLREG:' })}
          </span>{' '}
          {tp(
            'принят Международной морской организацией (IMO) в 1972, действует во всех странах-подписантах. Обновлялись несколько раз, текущая редакция включает поправки 2007.',
            'adopted by the International Maritime Organization (IMO) in 1972, binding in all signatory countries. Amended several times, current edition includes 2007 revisions.',
            'przepisy przyjęte przez Międzynarodową Organizację Morską (IMO) w 1972 r., obowiązują we wszystkich państwach-sygnatariuszach. Były kilkakrotnie nowelizowane, obecna wersja zawiera poprawki z 2007 r.',
            {
              es: 'adoptado por la Organización Marítima Internacional (OMI) en 1972, vinculante en todos los países signatarios. Enmendado varias veces, la edición actual incluye las enmiendas de 2007.',
              fr: "adopté par l'Organisation maritime internationale (OMI) en 1972, il s'applique dans tous les pays signataires. Il a été modifié plusieurs fois ; la version actuelle inclut les amendements de 2007.",
              de: '1972 von der Internationalen Seeschifffahrts-Organisation (IMO) angenommen, verbindlich in allen Unterzeichnerstaaten. Mehrfach geändert, die aktuelle Fassung enthält die Änderungen von 2007.',
              it: "adottate dall'Organizzazione marittima internazionale (IMO) nel 1972, vincolanti in tutti i paesi firmatari. Emendate più volte, l'edizione attuale include le modifiche del 2007.",
            },
          )}
        </p>
        {lang === 'ru' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            <a href="https://fps30.ru/images/biblioteka/MPPSS-72.pdf" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              МППСС-72 PDF (рус.) ↓
            </a>
            <a href="https://www.imo.org/en/OurWork/Safety/Pages/Preventing-Collisions.aspx" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              IMO оригинал (англ.) →
            </a>
          </div>
        )}
        {lang === 'en' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            <a href="https://www.imo.org/en/OurWork/Safety/Pages/Preventing-Collisions.aspx" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              IMO official text →
            </a>
            <a href="https://www.navcen.uscg.gov/sites/default/files/pdf/navRules/navrules.pdf" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              US Navigation Rules PDF ↓
            </a>
          </div>
        )}
        {lang === 'pl' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            <a href="https://pya.org.pl/polski-zwiazek-zeglarski/page/przepisy-zeglarskie/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              Polski Związek Żeglarski →
            </a>
            <a href="https://www.imo.org/en/OurWork/Safety/Pages/Preventing-Collisions.aspx" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              Tekst oryginalny IMO (ang.) →
            </a>
          </div>
        )}
        {lang === 'es' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            <a href="https://rfev.es/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              Real Federación Española de Vela →
            </a>
            <a href="https://www.imo.org/en/OurWork/Safety/Pages/Preventing-Collisions.aspx" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              Texto original de la OMI (ingl.) →
            </a>
          </div>
        )}
        {lang === 'fr' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            <a href="https://www.ffvoile.fr/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              Fédération Française de Voile →
            </a>
            <a href="https://www.imo.org/en/OurWork/Safety/Pages/Preventing-Collisions.aspx" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              Texte original de l&apos;OMI (angl.) →
            </a>
          </div>
        )}
        {lang === 'de' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            <a href="https://www.dsv.org/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              Deutscher Segler-Verband →
            </a>
            <a href="https://www.imo.org/en/OurWork/Safety/Pages/Preventing-Collisions.aspx" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              IMO-Originaltext (engl.) →
            </a>
          </div>
        )}
        {lang === 'it' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            <a href="https://www.federvela.it/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              Federazione Italiana Vela →
            </a>
            <a href="https://www.imo.org/en/OurWork/Safety/Pages/Preventing-Collisions.aspx" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              Testo originale IMO (ingl.) →
            </a>
          </div>
        )}
      </div>

      <div className="mt-10 p-5 card" style={{ background: 'rgba(255, 170, 0, 0.04)', borderColor: 'rgba(255, 170, 0, 0.2)' }}>
        <p className="text-sm text-[var(--text-secondary)] mb-3">
          <span className="font-semibold text-[var(--text-primary)]">
            {tp('Официальный текст RRS:', 'Official RRS text:', 'Oficjalny tekst RRS:', { es: 'Texto oficial de las RRS:', fr: 'Texte officiel des RRS :', de: 'Offizieller RRS-Text:', it: 'Testo ufficiale delle RRS:' })}
          </span>{' '}
          {tp(
            'Racing Rules of Sailing 2025-2028, выпускается World Sailing, действует с 1 января 2025 до 31 декабря 2028. То, что выше - упрощённая версия для входа в тему.',
            'Racing Rules of Sailing 2025-2028, published by World Sailing, in force from 1 January 2025 to 31 December 2028. The scenarios above are a simplified intro to the topic.',
            'Racing Rules of Sailing 2025-2028, wydawane przez World Sailing, obowiązują od 1 stycznia 2025 do 31 grudnia 2028 r. Scenariusze powyżej to uproszczony wstęp do tematu.',
            {
              es: 'Racing Rules of Sailing 2025-2028, publicadas por World Sailing, en vigor del 1 de enero de 2025 al 31 de diciembre de 2028. Los escenarios anteriores son una introducción simplificada al tema.',
              fr: 'Racing Rules of Sailing 2025-2028, publiées par World Sailing, en vigueur du 1er janvier 2025 au 31 décembre 2028. Les scénarios ci-dessus sont une introduction simplifiée au sujet.',
              de: 'Racing Rules of Sailing 2025-2028, herausgegeben von World Sailing, gültig vom 1. Januar 2025 bis 31. Dezember 2028. Die Szenarien oben sind eine vereinfachte Einführung ins Thema.',
              it: "Racing Rules of Sailing 2025-2028, pubblicate da World Sailing, in vigore dal 1° gennaio 2025 al 31 dicembre 2028. Gli scenari qui sopra sono un'introduzione semplificata al tema.",
            },
          )}
        </p>
        {lang === 'ru' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
            <a href="https://www.sailing.org/racingrules/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              World Sailing (офиц.) →
            </a>
            <a href="https://vfps.ru/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              ВФПС РФ (рус.) →
            </a>
            <a href="https://www.asiansailing.org/wp-content/uploads/2024/07/RRS-2025-2028-Final.pdf" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              RRS 2025-2028 PDF ↓
            </a>
          </div>
        )}
        {lang === 'en' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
            <a href="https://www.sailing.org/racingrules/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              World Sailing (official) →
            </a>
            <a href="https://www.ussailing.org/competition/rules-officiating/the-racing-rules-of-sailing-2025-2028/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              US Sailing + prescr. →
            </a>
            <a href="https://www.asiansailing.org/wp-content/uploads/2024/07/RRS-2025-2028-Final.pdf" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              RRS 2025-2028 PDF ↓
            </a>
          </div>
        )}
        {lang === 'pl' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
            <a href="https://www.sailing.org/racingrules/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              World Sailing (oficjalne) →
            </a>
            <a href="https://pya.org.pl/polski-zwiazek-zeglarski/page/przepisy-zeglarskie/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              PZZ / PYA (pol.) →
            </a>
            <a href="https://www.asiansailing.org/wp-content/uploads/2024/07/RRS-2025-2028-Final.pdf" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              RRS 2025-2028 PDF (ang.) ↓
            </a>
          </div>
        )}
        {lang === 'es' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
            <a href="https://www.sailing.org/racingrules/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              World Sailing (oficial) →
            </a>
            <a href="https://rfev.es/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              RFEV (esp.) →
            </a>
            <a href="https://www.asiansailing.org/wp-content/uploads/2024/07/RRS-2025-2028-Final.pdf" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              RRS 2025-2028 PDF (ingl.) ↓
            </a>
          </div>
        )}
        {lang === 'fr' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
            <a href="https://www.sailing.org/racingrules/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              World Sailing (officiel) →
            </a>
            <a href="https://www.ffvoile.fr/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              FFVoile (fr.) →
            </a>
            <a href="https://www.asiansailing.org/wp-content/uploads/2024/07/RRS-2025-2028-Final.pdf" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              RRS 2025-2028 PDF (angl.) ↓
            </a>
          </div>
        )}
        {lang === 'de' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
            <a href="https://www.sailing.org/racingrules/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              World Sailing (offiziell) →
            </a>
            <a href="https://www.dsv.org/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              DSV (dt.) →
            </a>
            <a href="https://www.asiansailing.org/wp-content/uploads/2024/07/RRS-2025-2028-Final.pdf" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              RRS 2025-2028 PDF (engl.) ↓
            </a>
          </div>
        )}
        {lang === 'it' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
            <a href="https://www.sailing.org/racingrules/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              World Sailing (ufficiale) →
            </a>
            <a href="https://www.federvela.it/" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              Federvela (it.) →
            </a>
            <a href="https://www.asiansailing.org/wp-content/uploads/2024/07/RRS-2025-2028-Final.pdf" target="_blank" rel="noopener noreferrer"
               className="px-3 py-3 rounded-lg border text-center transition hover:text-[var(--accent-cyan)]"
               style={{ borderColor: 'rgba(0, 212, 255, 0.3)', color: 'var(--accent-cyan)' }}>
              RRS 2025-2028 PDF (ingl.) ↓
            </a>
          </div>
        )}
        <p className="text-xs text-[var(--text-muted)] mt-3 text-center">
          {tp(
            'Если один из сайтов не открывается - попробуй следующий. Официальный текст одинаковый.',
            'If one of the sites is down - try the next one. The official text is identical.',
            'Jeśli któraś strona się nie otwiera, spróbuj następnej. Oficjalny tekst jest wszędzie ten sam.',
            {
              es: 'Si uno de los sitios no abre, prueba el siguiente. El texto oficial es el mismo.',
              fr: "Si l'un des sites ne s'ouvre pas, essaie le suivant. Le texte officiel est identique.",
              de: 'Wenn eine der Seiten nicht lädt, probier die nächste. Der offizielle Text ist derselbe.',
              it: 'Se uno dei siti non si apre, prova il successivo. Il testo ufficiale è identico.',
            },
          )}
        </p>
      </div>

      {/* The licence courses, after the rules this page is for (audit: they used to
          stand above the first rule card). */}
      <CoursesSection />

      <ContentFooterNav page="/rules" />
    </div>
  );
}
