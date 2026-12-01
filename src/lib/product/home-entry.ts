import { words } from "./catalog";

/**
 * Package 9 (audit K1, K2): the first entry of the site and the app.
 *
 * A new visitor sees one value line, the photo of a bay with yachts, ONE
 * primary action ("Start from scratch") and a quieter "Go straight to a
 * race". The radio (SRC) and motorboat (sternik) courses are separate, quieter
 * entrances below (owner decision R-14: the core user is a beginner before the
 * first week on a yacht).
 *
 * "Continue" replaces the start only after a meaningful step: a passed theory
 * check or a completed lesson. Opening a page, a lesson or another course is
 * not one, so a curious look at /sternik never takes over the home.
 *
 * No platform or React dependencies: the website home (src/app/page.tsx) and
 * the app home (mobile/app/index.tsx through mobile/src/home/copy.ts) use the
 * same words and the same rule.
 */

/** Evidence of a meaningful step, counted by each platform from its storage. */
export interface StepEvidence {
  /** "From scratch" lessons with a passed check (web) or passed / marked done (app). */
  lessonsPassed: number;
  /** Sail course lessons whose theory check was answered correctly. */
  sailChecksPassed: number;
}

export function hasMeaningfulStep(evidence: StepEvidence): boolean {
  return evidence.lessonsPassed > 0 || evidence.sailChecksPassed > 0;
}

/**
 * The local photo of the home (the drone shot of a bay, the app's Home has the same one: owner
 * 2026-11-04). Audit 2026-11-28, finding 6: the site's home and its Race tab showed the same race
 * frame; the Race tab has its own frame now (hub-scenes.ts).
 */
export const HOME_PHOTO_WEB = "/design-v3/home-hero.webp";
export const HOME_PHOTO_SIZE = { width: 1200, height: 675 } as const;

export const homeEntryCopy = {
  value: words(
    "Научись ходить под парусом за неделю",
    "Learn to sail in a week",
    "Naucz się żeglować w tydzień",
    "Aprende a navegar a vela en una semana",
    "Apprends la voile en une semaine",
    "Segeln lernen in einer Woche",
    "Impara ad andare a vela in una settimana",
  ),
  valueDetail: words(
    "Короткие уроки, тренажёр на настоящей физике и гонка с соперниками.",
    "Short lessons, a simulator built on real sailing physics and races against rivals.",
    "Krótkie lekcje, symulator oparty na prawdziwej fizyce żeglowania i regaty z rywalami.",
    "Lecciones cortas, un simulador con física real de vela y regatas contra rivales.",
    "Des leçons courtes, un simulateur fondé sur la vraie physique de la voile et des courses contre des adversaires.",
    "Kurze Lektionen, ein Simulator mit echter Segelphysik und Rennen gegen Gegner.",
    "Lezioni brevi, un simulatore con la vera fisica della vela e regate contro avversari.",
  ),
  startFromScratch: words("Начать с нуля", "Start from scratch", "Zacznij od zera", "Empezar desde cero", "Commencer de zéro", "Bei null anfangen", "Inizia da zero"),
  straightToRace: words("Сразу в гонку", "Go straight to a race", "Od razu do wyścigu", "Directo a una regata", "Directement en course", "Direkt ins Rennen", "Subito in regata"),
  photoAlt: words("Яхты на якоре в заливе, вид с дрона", "Yachts at anchor in a bay, seen from a drone", "Jachty na kotwicy w zatoce, widok z drona", "Yates fondeados en una bahía, vistos desde un dron", "Voiliers au mouillage dans une baie, vus d'un drone", "Yachten vor Anker in einer Bucht, von einer Drohne aus", "Yacht all'ancora in una baia, visti da un drone"),
  examQuestion: words("Готовишься к экзамену?", "Preparing for an exam?", "Przygotowujesz się do egzaminu?", "¿Preparas un examen?", "Tu prépares un examen ?", "Bereitest du dich auf eine Prüfung vor?", "Ti prepari a un esame?"),
};
