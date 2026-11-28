// ============================================================================
// Trainer catalog - the single source of truth for drill / scenario / mission
// METADATA across platforms (docs/design/SIMULATORS.md roadmap #5).
//
// One entry per exercise: stable id, kind, which platforms ship it, and the
// localized title + goal in all 7 languages. Check/scoring LOGIC stays
// platform-local, keyed by these ids:
//   - web Trainer (V3): src/features/simulator-v3/runtime/scenario-presets.ts
//     imports this file directly and attaches UiState templates + evaluate().
//   - the app shows the same Trainer page; mobile/scripts/sync-content.ts
//     still emits this catalog as mobile/src/data/drills.json for the
//     lesson links (mobile/src/bootcamp/lesson-drill-map.ts).
//
// `params` are the pure-data numbers each exercise is built around (target
// angles, hold seconds). The steering drills read theirs from here, so the
// goal text and the check cannot disagree.
//
// mobile/scripts/sync-content.mjs bundles this file with esbuild (aliases
// resolve), so it may import plain constants such as the no-go number.
// ============================================================================

import { NO_GO_HALF_DEG } from "@/lib/sailing-physics/constants";

/** Close-hauled window of the steering drills: from the no-go edge (the shared
 * NO_GO_HALF_DEG, ADR-0021) to 8 degrees freer. The Trainer reads it from the
 * params below (scenario-presets.ts catalogParam). */
const CLOSE_HAULED_MIN = NO_GO_HALF_DEG;
const CLOSE_HAULED_MAX = NO_GO_HALF_DEG + 8;
/** "The edge of the no-go zone": the first 4 degrees outside it. */
const NO_GO_EDGE_MAX = NO_GO_HALF_DEG + 4;
/** Amplitude of the Trainer's wind shift (sailing-lab/runtime/wind.ts
 * SHIFT_AMPLITUDE_DEG; steering-drills.test.ts keeps them equal). */
const SHIFT_DEG = 12;

/** All 7 languages required - the catalog is the one place text must be
 *  complete (enforced by src/features/simulator-v3/runtime/trainer-catalog.test.ts). */
export interface TrainerText {
  ru: string;
  en: string;
  pl: string;
  es: string;
  fr: string;
  de: string;
  it: string;
}

export type TrainerEntryKind = 'drill' | 'scenario' | 'mission';

export type TrainerPlatform = 'web' | 'mobile';

export interface TrainerCatalogEntry {
  id: string;
  kind: TrainerEntryKind;
  platforms: TrainerPlatform[];
  title: TrainerText;
  /** For scenarios this is the one-line summary; for drills/missions the goal/hint. */
  goal: TrainerText;
  params?: Record<string, number>;
}

export const trainerCatalog: TrainerCatalogEntry[] = [
  // --------------------------------------------------------------------------
  // Web Trainer (V3) scenarios - named starting conditions, no win/fail logic.
  // --------------------------------------------------------------------------
  {
    id: 'beam-healthy',
    kind: 'scenario',
    platforms: ['web'],
    title: {
      ru: 'Галф, спокойно',
      en: 'Beam reach, clean',
      pl: 'Półwiatr, spokojnie',
      es: 'Través, tranquilo',
      fr: 'Travers, tranquille',
      de: 'Halber Wind, ruhig',
      it: 'Traverso, tranquillo',
    },
    goal: {
      ru: '12 узлов, оптимум. Почувствуй, как должно быть.',
      en: '12 kn beam reach, optimum trim. Feel the baseline.',
      pl: '12 węzłów, optymalny trym. Poczuj, jak powinno być.',
      es: '12 nudos de través, trimado óptimo. Siente cómo debe ser.',
      fr: '12 nœuds au travers, réglage optimal. Sens comment ça doit être.',
      de: '12 kn halber Wind, optimaler Trimm. Spür, wie es sein soll.',
      it: '12 nodi al traverso, regolazione ottimale. Senti come dovrebbe essere.',
    },
  },
  {
    id: 'overpowered',
    kind: 'scenario',
    platforms: ['web'],
    title: {
      ru: 'Перегруз',
      en: 'Overpowered',
      pl: 'Za dużo żagla',
      es: 'Pasado de vela',
      fr: 'Surtoilé',
      de: 'Zu viel Segel',
      it: 'Troppa tela',
    },
    goal: {
      ru: '20 узлов, острый курс, риф не взят. Что будешь делать?',
      en: '20 kn close-hauled, no reef. Too much sail up: your move.',
      pl: '20 węzłów, bajdewind, bez refu. Co zrobisz?',
      es: '20 nudos de ceñida, sin rizo. Demasiada vela arriba: tú decides.',
      fr: '20 nœuds au près, pas de ris. Trop de toile : à toi de jouer.',
      de: '20 kn hoch am Wind, kein Reff. Zu viel Segel oben: Du bist dran.',
      it: '20 nodi di bolina, senza terzaroli. Troppa tela a riva: tocca a te.',
    },
  },
  {
    id: 'main-overtrim',
    kind: 'scenario',
    platforms: ['web'],
    title: {
      ru: 'Грот перебран',
      en: 'Main overtrimmed',
      pl: 'Grot przebrany',
      es: 'Mayor sobrecazada',
      fr: 'GV trop bordée',
      de: 'Groß zu dicht',
      it: 'Randa troppo cazzata',
    },
    goal: {
      ru: '12 узлов галф. Грот выбран слишком сильно, поток сорвётся.',
      en: '12 kn beam reach. Main sheeted in too hard: the flow is about to stall.',
      pl: '12 węzłów, półwiatr. Grot wybrany za mocno: zaraz nastąpi oderwanie przepływu.',
      es: '12 nudos de través. Mayor cazada a tope: el flujo está a punto de desprenderse.',
      fr: "12 nœuds au travers. GV bordée à bloc : l'écoulement va décrocher.",
      de: '12 kn halber Wind. Groß zu dicht geholt: Die Strömung reißt gleich ab.',
      it: '12 nodi al traverso. Randa cazzata a ferro: il flusso sta per staccarsi.',
    },
  },
  {
    id: 'bad-slot',
    kind: 'scenario',
    platforms: ['web'],
    title: {
      ru: 'Плохой слот',
      en: 'Bad slot',
      pl: 'Zła szczelina',
      es: 'Mala ranura',
      fr: 'Mauvaise fente',
      de: 'Schlechter Spalt',
      it: 'Fessura sbagliata',
    },
    goal: {
      ru: '14 узлов, стаксель душит грот. Открой слот.',
      en: '14 kn, jib is choking the main. Open the slot.',
      pl: '14 węzłów, fok dusi grota. Otwórz szczelinę.',
      es: '14 nudos, el foque ahoga la mayor. Abre la ranura.',
      fr: '14 nœuds, le foc étouffe la GV. Ouvre la fente.',
      de: '14 kn, die Fock erstickt das Groß. Öffne den Spalt.',
      it: '14 nodi, il fiocco soffoca la randa. Apri la fessura.',
    },
  },

  // --------------------------------------------------------------------------
  // Web Trainer (V3) drills - goal-driven exercises with win/fail evaluation.
  // --------------------------------------------------------------------------
  {
    id: 'hold-trim',
    kind: 'drill',
    platforms: ['web'],
    title: {
      ru: 'Держи трим',
      en: 'Hold trim',
      pl: 'Utrzymaj trym',
      es: 'Mantén el trim',
      fr: 'Maintiens le trim',
      de: 'Halte den Trimm',
      it: 'Tieni il trim',
    },
    goal: {
      ru: 'Настрой паруса так, чтобы потенциал был не ниже 85% десять секунд подряд: лодка идет почти так же быстро, как с лучшим тримом.',
      en: 'Trim the sails to keep the potential at 85% or above for ten straight seconds: the boat is almost as fast as with the best trim.',
      pl: 'Ustaw żagle tak, by potencjał nie spadał poniżej 85% przez dziesięć sekund z rzędu: jacht płynie prawie tak szybko jak przy najlepszym trymie.',
      es: 'Ajusta las velas para mantener el potencial en el 85% o más durante diez segundos seguidos: el barco va casi tan rápido como con el mejor trimado.',
      fr: "Règle les voiles pour garder le potentiel à 85% ou plus pendant dix secondes de suite: le bateau va presque aussi vite qu'avec le meilleur réglage.",
      de: 'Trimme die Segel so, dass das Potenzial zehn Sekunden am Stück bei 85% oder mehr bleibt: Das Boot ist fast so schnell wie mit dem besten Trimm.',
      it: "Regola le vele per tenere il potenziale all'85% o più per dieci secondi di fila: la barca va quasi veloce come con la regolazione migliore.",
    },
    params: { timeLimitSec: 40, holdSec: 10, trimTargetPct: 85 },
  },
  {
    id: 'recover-stall',
    kind: 'drill',
    platforms: ['web'],
    title: {
      ru: 'Выход из срыва',
      en: 'Recover from stall',
      pl: 'Wyjście z oderwania',
      es: 'Recupera el flujo',
      fr: 'Sors du décrochage',
      de: 'Strömungsabriss beheben',
      it: 'Esci dallo stallo',
    },
    goal: {
      ru: 'Выведи грот из срыва и удерживай трим 70%+ пять секунд.',
      en: 'Recover the main from stall and hold trim 70%+ for 5 seconds.',
      pl: 'Wyprowadź grot z oderwania przepływu i trzymaj trym 70%+ przez 5 sekund.',
      es: 'Saca la mayor del desprendimiento y mantén el trim en 70%+ durante 5 segundos.',
      fr: 'Sors la GV du décrochage et maintiens le trim à 70%+ pendant 5 secondes.',
      de: 'Hol das Groß aus dem Strömungsabriss und halte den Trimm 5 Sekunden bei 70%+.',
      it: 'Porta la randa fuori dallo stallo e tieni il trim al 70%+ per 5 secondi.',
    },
    params: { timeLimitSec: 30, holdSec: 5, trimTargetPct: 70 },
  },
  {
    id: 'reduce-heel',
    kind: 'drill',
    platforms: ['web'],
    title: {
      ru: 'Убери крен',
      en: 'Reduce heel',
      pl: 'Zmniejsz przechył',
      es: 'Reduce la escora',
      fr: 'Réduis la gîte',
      de: 'Krängung verringern',
      it: 'Riduci lo sbandamento',
    },
    goal: {
      ru: 'Удержи крен меньше 20° пять секунд. Риф или ослабление?',
      en: 'Hold heel under 20° for 5 seconds. Reef or ease?',
      pl: 'Utrzymaj przechył poniżej 20° przez 5 sekund. Ref czy luzowanie szotu?',
      es: 'Mantén la escora por debajo de 20° durante 5 segundos. ¿Tomar un rizo o lascar?',
      fr: 'Garde la gîte sous 20° pendant 5 secondes. Prendre un ris ou choquer ?',
      de: 'Halte die Krängung 5 Sekunden unter 20°. Reffen oder fieren?',
      it: 'Tieni lo sbandamento sotto i 20° per 5 secondi. Terzarolare o lascare?',
    },
    params: { timeLimitSec: 35, holdSec: 5, maxHeelDeg: 20 },
  },

  // --------------------------------------------------------------------------
  // Steering drills: the exercises of the old native trainer, now run by the
  // web Trainer (scenario-presets.ts helmDrills) so the app has one trainer
  // (audit 2026-11-28, finding 10). The goal text prints these params, and
  // the check reads the same params. The three mark missions of that screen
  // went with it: the race practises marks.
  // --------------------------------------------------------------------------
  {
    id: 'noGo',
    kind: 'drill',
    platforms: ['web'],
    title: {
      ru: 'Граница мёртвой зоны',
      en: 'The edge of the no-go zone',
      pl: 'Granica kąta martwego',
      es: 'El borde de la zona muerta',
      fr: 'La limite de la zone morte',
      de: 'Die Grenze des toten Winkels',
      it: "Il limite dell'angolo morto",
    },
    goal: {
      ru: `Приводись с галфвинда до мёртвой зоны: держи ${NO_GO_HALF_DEG}-${NO_GO_EDGE_MAX}° к ветру 10 секунд, не заходя внутрь.`,
      en: `Head up from a beam reach to the no-go zone: hold ${NO_GO_HALF_DEG}-${NO_GO_EDGE_MAX}° to the wind for 10 seconds without going inside.`,
      pl: `Ostrz z półwiatru aż do kąta martwego: trzymaj ${NO_GO_HALF_DEG}-${NO_GO_EDGE_MAX}° do wiatru przez 10 sekund, nie wchodząc w niego.`,
      es: `Orza desde el través hasta la zona muerta: mantén ${NO_GO_HALF_DEG}-${NO_GO_EDGE_MAX}° al viento durante 10 segundos sin entrar en ella.`,
      fr: `Lofe depuis le travers jusqu'à la zone morte : tiens ${NO_GO_HALF_DEG}-${NO_GO_EDGE_MAX}° du vent pendant 10 secondes sans y entrer.`,
      de: `Luve vom halben Wind bis zum toten Winkel: halte ${NO_GO_HALF_DEG}-${NO_GO_EDGE_MAX}° zum Wind 10 Sekunden lang, ohne hineinzufahren.`,
      it: `Orza dal traverso fino all'angolo morto: tieni ${NO_GO_HALF_DEG}-${NO_GO_EDGE_MAX}° dal vento per 10 secondi senza entrarci.`,
    },
    params: { timeLimitSec: 45, holdSec: 10, twaMinDeg: NO_GO_HALF_DEG, twaMaxDeg: NO_GO_EDGE_MAX },
  },
  {
    // Id stays 'twa45' (lesson links, progress); the window starts at the
    // no-go edge (NO_GO_HALF_DEG, ADR-0021), not inside it (expert review B1).
    id: 'twa45',
    kind: 'drill',
    platforms: ['web'],
    title: {
      ru: 'Держи бейдевинд',
      en: 'Hold close-hauled',
      pl: 'Trzymaj bajdewind',
      es: 'Mantén la ceñida',
      fr: 'Tiens le près',
      de: 'Halte hoch am Wind',
      it: 'Tieni la bolina',
    },
    goal: {
      ru: `Приведись с галфвинда в бейдевинд, ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}° к ветру, и выбери шкоты: потенциал не ниже 80% 20 секунд.`,
      en: `Head up from a beam reach to close-hauled, ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}° to the wind, and sheet in: potential 80% or more for 20 seconds.`,
      pl: `Ostrz z półwiatru do bajdewindu, ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}° do wiatru, i wybierz szoty: potencjał co najmniej 80% przez 20 sekund.`,
      es: `Orza del través a la ceñida, ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}° al viento, y caza las escotas: potencial del 80% o más durante 20 segundos.`,
      fr: `Lofe du travers au près, ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}° du vent, et borde les écoutes : potentiel d'au moins 80% pendant 20 secondes.`,
      de: `Luve vom halben Wind auf hoch am Wind, ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}° zum Wind, und hol die Schoten dicht: Potenzial ab 80% für 20 Sekunden.`,
      it: `Orza dal traverso alla bolina, ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}° dal vento, e cazza le scotte: potenziale almeno 80% per 20 secondi.`,
    },
    params: { timeLimitSec: 60, holdSec: 20, twaMinDeg: CLOSE_HAULED_MIN, twaMaxDeg: CLOSE_HAULED_MAX, trimTargetPct: 80 },
  },
  {
    id: 'reach90',
    kind: 'drill',
    platforms: ['web'],
    title: {
      ru: 'Галфвинд 90° на скорость',
      en: 'Beam reach 90° for max speed',
      pl: 'Półwiatr 90° na prędkość',
      es: 'Través a 90° a toda velocidad',
      fr: 'Travers à 90° à pleine vitesse',
      de: 'Halber Wind 90° auf Tempo',
      it: 'Traverso a 90° a tutta velocità',
    },
    goal: {
      ru: 'С курса 45° к ветру увались до 80-100° и потрави шкоты: потенциал не ниже 85% 15 секунд.',
      en: 'From 45° to the wind, bear away to 80-100° and ease the sheets: potential 85% or more for 15 seconds.',
      pl: 'Z kursu 45° do wiatru odpadnij do 80-100° i poluzuj szoty: potencjał co najmniej 85% przez 15 sekund.',
      es: 'Desde 45° al viento, arriba hasta 80-100° y lasca las escotas: potencial del 85% o más durante 15 segundos.',
      fr: "Depuis 45° du vent, abats jusqu'à 80-100° et choque les écoutes : potentiel d'au moins 85% pendant 15 secondes.",
      de: 'Fall von 45° zum Wind auf 80-100° ab und fier die Schoten: Potenzial ab 85% für 15 Sekunden.',
      it: 'Da 45° dal vento poggia fino a 80-100° e lasca le scotte: potenziale almeno 85% per 15 secondi.',
    },
    params: { timeLimitSec: 45, holdSec: 15, twaMinDeg: 80, twaMaxDeg: 100, trimTargetPct: 85 },
  },
  {
    id: 'shiftReact',
    kind: 'drill',
    platforms: ['web'],
    title: {
      ru: 'Реагируй на заход',
      en: 'React to the shift',
      pl: 'Reaguj na zmianę wiatru',
      es: 'Reacciona a la rolada',
      fr: 'Réagis à la bascule',
      de: 'Reagiere auf den Dreher',
      it: 'Reagisci al salto di vento',
    },
    goal: {
      ru: `Ветер плавно заходит до ${SHIFT_DEG}° в каждую сторону. Следуй за ним рулём: ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}° к ветру 40 секунд подряд.`,
      en: `The wind swings up to ${SHIFT_DEG}° each way. Follow it with the helm: ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}° to the wind for 40 seconds in a row.`,
      pl: `Wiatr odkręca do ${SHIFT_DEG}° w każdą stronę. Podążaj za nim sterem: ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}° do wiatru przez 40 sekund bez przerwy.`,
      es: `El viento rola hasta ${SHIFT_DEG}° a cada lado. Síguelo con el timón: ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}° al viento durante 40 segundos seguidos.`,
      fr: `Le vent bascule jusqu'à ${SHIFT_DEG}° de chaque côté. Suis-le à la barre : ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}° du vent pendant 40 secondes d'affilée.`,
      de: `Der Wind dreht bis zu ${SHIFT_DEG}° nach jeder Seite. Folge ihm mit dem Ruder: ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}° zum Wind 40 Sekunden am Stück.`,
      it: `Il vento ruota fino a ${SHIFT_DEG}° per lato. Seguilo con il timone: ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}° dal vento per 40 secondi di fila.`,
    },
    params: { timeLimitSec: 100, holdSec: 40, twaMinDeg: CLOSE_HAULED_MIN, twaMaxDeg: CLOSE_HAULED_MAX, shiftDeg: SHIFT_DEG },
  },
  {
    id: 'gustTrim',
    kind: 'drill',
    platforms: ['web'],
    title: {
      ru: 'Порывы: работай гротом',
      en: 'Trim through the gusts',
      pl: 'Trymuj w podmuchach',
      es: 'Trima en las rachas',
      fr: 'Règle dans les rafales',
      de: 'Trimme durch die Böen',
      it: 'Regola nelle raffiche',
    },
    goal: {
      ru: 'Порывы до +45%. В порыв потрави грот, чтобы крен был меньше 30°, после выбери обратно: потенциал не ниже 75%, 40 секунд подряд.',
      en: 'Gusts up to +45%. Ease the main in a gust to keep the heel under 30°, then sheet back in: potential 75% or more, 40 seconds in a row.',
      pl: 'Podmuchy do +45%. W podmuchu poluzuj grot, żeby przechył był mniejszy niż 30°, potem wybierz z powrotem: potencjał co najmniej 75%, 40 sekund bez przerwy.',
      es: 'Rachas de hasta +45%. En la racha lasca la mayor para escorar menos de 30° y luego vuelve a cazar: potencial del 75% o más, 40 segundos seguidos.',
      fr: "Rafales jusqu'à +45%. Dans la rafale, choque la grand-voile pour gîter moins de 30°, puis reborde : potentiel d'au moins 75%, 40 secondes d'affilée.",
      de: 'Böen bis +45%. In der Böe das Großsegel fieren, damit die Krängung unter 30° bleibt, dann wieder dichtholen: Potenzial ab 75%, 40 Sekunden am Stück.',
      it: 'Raffiche fino a +45%. Nella raffica lasca la randa per sbandare meno di 30°, poi cazza di nuovo: potenziale almeno 75%, 40 secondi di fila.',
    },
    params: { timeLimitSec: 100, holdSec: 40, maxHeelDeg: 30, trimTargetPct: 75 },
  },
  {
    id: 'noGoRecovery',
    kind: 'drill',
    platforms: ['web'],
    title: {
      ru: 'Выход из мёртвой зоны',
      en: 'Recover from no-go',
      pl: 'Wyjście z kąta martwego',
      es: 'Sal de la zona muerta',
      fr: 'Sors de la zone morte',
      de: 'Raus aus dem toten Winkel',
      it: "Esci dall'angolo morto",
    },
    goal: {
      ru: 'Нос в ветер, яхта стоит. Увались и разгонись до 4 узлов за 30 секунд.',
      en: 'Bow into the wind, the boat has stopped. Bear away and reach 4 kn within 30 seconds.',
      pl: 'Dziób w linii wiatru, jacht stoi. Odpadnij i rozpędź się do 4 węzłów w 30 sekund.',
      es: 'Proa al viento, el barco está parado. Arriba y alcanza 4 nudos en 30 segundos.',
      fr: 'Étrave face au vent, le bateau est arrêté. Abats et atteins 4 nœuds en 30 secondes.',
      de: 'Bug im Wind, das Boot steht. Fall ab und komm in 30 Sekunden auf 4 kn.',
      it: 'Prua al vento, la barca è ferma. Poggia e arriva a 4 nodi in 30 secondi.',
    },
    params: { timeLimitSec: 30, holdSec: 1, speedTargetKn: 4 },
  },
];
