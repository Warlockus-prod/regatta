// ============================================================================
// Trainer catalog - the single source of truth for drill / scenario / mission
// METADATA across platforms (docs/design/SIMULATORS.md roadmap #5).
//
// One entry per exercise: stable id, kind, which platforms ship it, and the
// localized title + goal in all 7 languages. Check/scoring LOGIC stays
// platform-local, keyed by these ids:
//   - web Trainer (V3): src/features/simulator-v3/runtime/scenario-presets.ts
//     imports this file directly and attaches UiState templates + evaluate().
//   - native Trainer: mobile/scripts/sync-content.ts emits this catalog as
//     mobile/src/data/drills.json; mobile/src/simulator/missions.ts reads the
//     synced copy for title/goal text and keeps check()/marks/scoring local.
//
// `params` are the pure-data numbers each exercise is built around (target
// angles, hold seconds, par times). They MIRROR the platform runtime values
// for reference and future logic unification; the runtimes keep their own
// literals until the shared-package extraction (ADR-0003) lands.
//
// mobile/scripts/sync-content.mjs bundles this file with esbuild (aliases
// resolve), so it may import plain constants such as the no-go number.
// ============================================================================

import { NO_GO_HALF_DEG } from "@/lib/sailing-physics/constants";

/** Close-hauled window of the native drills: from the no-go edge (the shared
 * NO_GO_HALF_DEG, ADR-0021) to 8 degrees freer. The native trainer reads it
 * from the synced catalog (mobile/src/simulator/missions.ts catalogParam). */
const CLOSE_HAULED_MIN = NO_GO_HALF_DEG;
const CLOSE_HAULED_MAX = NO_GO_HALF_DEG + 8;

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
  // Native Trainer drills (mobile/src/simulator/missions.ts keeps check()).
  // --------------------------------------------------------------------------
  {
    // Id stays 'twa45' (lesson links, progress); the window starts at the
    // no-go edge (NO_GO_HALF_DEG, ADR-0021), not inside it (expert review B1).
    id: 'twa45',
    kind: 'drill',
    platforms: ['mobile'],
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
      ru: `Бейдевинд у границы мёртвой зоны: TWA ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}°.`,
      en: `Close-hauled at the edge of the no-go zone: TWA ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}°.`,
      pl: `Bajdewind na granicy kąta martwego: TWA ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}°.`,
      es: `Ceñida en el borde de la zona muerta: TWA ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}°.`,
      fr: `Au près, au bord de la zone morte : TWA ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}°.`,
      de: `Hoch am Wind am Rand des toten Winkels: TWA ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}°.`,
      it: `Bolina al bordo dell'angolo morto: TWA ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}°.`,
    },
    params: { targetSec: 30, twaMinDeg: CLOSE_HAULED_MIN, twaMaxDeg: CLOSE_HAULED_MAX },
  },
  {
    id: 'noGo',
    kind: 'drill',
    platforms: ['mobile'],
    title: {
      ru: 'Не заходи в мёртвую зону',
      en: 'Stay out of the no-go zone',
      pl: 'Nie wchodź w kąt martwy',
      es: 'No entres en la zona muerta',
      fr: 'Reste hors de la zone morte',
      de: 'Bleib aus dem toten Winkel',
      it: "Resta fuori dall'angolo morto",
    },
    goal: {
      ru: `60 секунд вне мёртвой зоны: не ближе ${NO_GO_HALF_DEG}° к ветру.`,
      en: `60 seconds outside the no-go zone: no closer than ${NO_GO_HALF_DEG}° to the wind.`,
      pl: `60 sekund poza kątem martwym: nie bliżej niż ${NO_GO_HALF_DEG}° do wiatru.`,
      es: `60 segundos fuera de la zona muerta: a no menos de ${NO_GO_HALF_DEG}° del viento.`,
      fr: `60 secondes hors de la zone morte : pas plus près que ${NO_GO_HALF_DEG}° du vent.`,
      de: `60 Sekunden außerhalb des toten Winkels: nicht höher als ${NO_GO_HALF_DEG}° zum Wind.`,
      it: `60 secondi fuori dall'angolo morto: non più vicino di ${NO_GO_HALF_DEG}° al vento.`,
    },
    params: { targetSec: 60, minTwaDeg: NO_GO_HALF_DEG },
  },
  {
    id: 'reach90',
    kind: 'drill',
    platforms: ['mobile'],
    title: {
      ru: 'Галфвинд 90 град на скорость',
      en: 'Beam reach 90° for max speed',
      pl: 'Półwiatr 90° na prędkość',
      es: 'Través a 90° a toda velocidad',
      fr: 'Travers à 90° à pleine vitesse',
      de: 'Halber Wind 90° auf Tempo',
      it: 'Traverso a 90° a tutta velocità',
    },
    goal: {
      ru: 'Держи TWA около 90 град и подбирай шкоты до высокого TRIM.',
      en: 'Keep TWA near 90° and trim the sheets for a high TRIM.',
      pl: 'Trzymaj TWA blisko 90° i dobieraj szoty, aż TRIM będzie wysoki.',
      es: 'Mantén el TWA cerca de 90° y ajusta las escotas hasta un TRIM alto.',
      fr: 'Garde un TWA proche de 90° et règle les écoutes pour un TRIM élevé.',
      de: 'Halte TWA nahe 90° und trimme die Schoten auf einen hohen TRIM.',
      it: 'Tieni il TWA vicino a 90° e regola le scotte fino a un TRIM alto.',
    },
    params: { targetSec: 30, twaMinDeg: 80, twaMaxDeg: 100, trimTargetPct: 70 },
  },
  {
    id: 'shiftReact',
    kind: 'drill',
    platforms: ['mobile'],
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
      ru: `Ветер ходит каждые 10 сек. Держи бейдевинд, TWA ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}°, на новом галсе.`,
      en: `Wind shifts every 10 s. Hold close-hauled, TWA ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}°, on the new tack.`,
      pl: `Wiatr zmienia kierunek co 10 s. Trzymaj bajdewind, TWA ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}°, na nowym halsie.`,
      es: `El viento rola cada 10 s. Mantén la ceñida, TWA ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}°, con la nueva amura.`,
      fr: `Le vent bascule toutes les 10 s. Tiens le près, TWA ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}°, sur le nouveau bord.`,
      de: `Der Wind dreht alle 10 s. Halte hoch am Wind, TWA ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}°, auf dem neuen Bug.`,
      it: `Il vento ruota ogni 10 s. Tieni la bolina, TWA ${CLOSE_HAULED_MIN}-${CLOSE_HAULED_MAX}°, sulle nuove mure.`,
    },
    params: { targetSec: 60, twaMinDeg: CLOSE_HAULED_MIN, twaMaxDeg: CLOSE_HAULED_MAX },
  },
  {
    id: 'gustTrim',
    kind: 'drill',
    platforms: ['mobile'],
    title: {
      ru: 'Триммингуй порывы',
      en: 'Trim through the gusts',
      pl: 'Trymuj w podmuchach',
      es: 'Trima en las rachas',
      fr: 'Règle dans les rafales',
      de: 'Trimme durch die Böen',
      it: 'Regola nelle raffiche',
    },
    goal: {
      ru: 'Авто-trim выключен. В порыв отдай шкот, удержи TRIM выше 75.',
      en: 'AUTO TRIM off. Ease the sheet in the gust, keep TRIM above 75.',
      pl: 'AUTO TRIM wyłączony. W podmuchu poluzuj szot i utrzymaj TRIM powyżej 75.',
      es: 'AUTO TRIM desactivado. En la racha lasca la escota y mantén el TRIM por encima de 75.',
      fr: "AUTO TRIM coupé. Dans la rafale, choque l'écoute et garde le TRIM au-dessus de 75.",
      de: 'AUTO TRIM aus. In der Böe die Schot fieren und TRIM über 75 halten.',
      it: 'AUTO TRIM spento. Nella raffica lasca la scotta e tieni il TRIM sopra 75.',
    },
    params: { targetSec: 60, trimTargetPct: 75 },
  },
  {
    id: 'noGoRecovery',
    kind: 'drill',
    platforms: ['mobile'],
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
      ru: 'Нос в ветер. Увались и разгонись до 4 узлов за 30 сек.',
      en: 'Bow into the wind. Bear away and accelerate to 4 kn in 30 s.',
      pl: 'Dziób w linii wiatru. Odpadnij i rozpędź się do 4 węzłów w 30 s.',
      es: 'Proa al viento. Arriba y acelera hasta 4 nudos en 30 s.',
      fr: "Étrave face au vent. Abats et accélère jusqu'à 4 nœuds en 30 s.",
      de: 'Bug im Wind. Fall ab und beschleunige in 30 s auf 4 kn.',
      it: 'Prua al vento. Poggia e accelera fino a 4 nodi in 30 s.',
    },
    params: { targetSec: 30, speedTargetKn: 4 },
  },

  // --------------------------------------------------------------------------
  // Native Trainer missions (mark courses; marks + scoring stay in
  // mobile/src/simulator/missions.ts).
  // --------------------------------------------------------------------------
  {
    id: 'windwardReturn',
    kind: 'mission',
    platforms: ['mobile'],
    title: {
      ru: 'Обогни верхний знак',
      en: 'Round the windward mark',
      pl: 'Okrąż znak nawietrzny',
      es: 'Rodea la baliza de barlovento',
      fr: 'Contourne la bouée au vent',
      de: 'Runde die Luvtonne',
      it: 'Gira la boa di bolina',
    },
    goal: {
      ru: 'Старт - верхний знак - финиш. Лавируй до знака.',
      en: 'Start, windward mark, finish. Tack up to the mark.',
      pl: 'Start, znak nawietrzny, meta. Halsuj do znaku.',
      es: 'Salida, baliza de barlovento, llegada. Barloventea hasta la baliza.',
      fr: "Départ, bouée au vent, arrivée. Louvoie jusqu'à la bouée.",
      de: 'Start, Luvtonne, Ziel. Kreuze zur Tonne hoch.',
      it: 'Partenza, boa di bolina, arrivo. Bordeggia fino alla boa.',
    },
    params: { parSec: 90 },
  },
  {
    id: 'beamRun',
    kind: 'mission',
    platforms: ['mobile'],
    title: {
      ru: 'Галфвинд через канал',
      en: 'Beam reach across the channel',
      pl: 'Półwiatrem w poprzek kanału',
      es: 'De través cruzando el canal',
      fr: 'Traversée du chenal au travers',
      de: 'Mit halbem Wind über den Kanal',
      it: 'Traversata del canale al traverso',
    },
    goal: {
      ru: 'Старт слева, знак справа - один галс на галфвинде.',
      en: 'Start left, mark right. One leg on a beam reach.',
      pl: 'Start z lewej, znak z prawej: jeden hals półwiatrem.',
      es: 'Salida a la izquierda, baliza a la derecha: un solo bordo de través.',
      fr: 'Départ à gauche, bouée à droite : un seul bord au travers.',
      de: 'Start links, Tonne rechts: ein Schlag mit halbem Wind.',
      it: 'Partenza a sinistra, boa a destra: un solo bordo al traverso.',
    },
    params: { parSec: 60 },
  },
  {
    id: 'tackTwice',
    kind: 'mission',
    platforms: ['mobile'],
    title: {
      ru: 'Лавировка до знака',
      en: 'Tack twice to the mark',
      pl: 'Dwa zwroty do znaku',
      es: 'Dos viradas hasta la baliza',
      fr: "Deux virements jusqu'à la bouée",
      de: 'Zweimal wenden bis zur Tonne',
      it: 'Due virate fino alla boa',
    },
    goal: {
      ru: 'Лево, право, верх - три ноги до финиша.',
      en: 'Port, starboard, top. Three legs to the finish.',
      pl: 'Lewy hals, prawy hals, góra: trzy odcinki do mety.',
      es: 'Babor, estribor, arriba: tres tramos hasta la llegada.',
      fr: "Bâbord, tribord, en haut : trois bords jusqu'à l'arrivée.",
      de: 'Backbord, Steuerbord, oben: drei Schläge bis ins Ziel.',
      it: "Sinistra, dritta, su: tre lati fino all'arrivo.",
    },
    params: { parSec: 110 },
  },
];
