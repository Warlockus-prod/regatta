'use client';

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { destinations, sections } from "@/lib/product/catalog";
import { copy } from "@/lib/product/copy";
import { HUB_SCENES, HUB_SCENE_SIZE, learnRowThumb, type HubSceneId } from "@/lib/product/hub-scenes";
import { raceHubCopy, raceSetupSummary } from "@/lib/product/race-hub";
import { DEFAULT_LAST_RACE_SETUP, raceSetupHref, readLastRaceSetup, type LastRaceSetup } from "@/lib/race-last-setup";
import { RACE_MODE_LABELS } from "@/app/game/race-mode-labels";
import styles from "./Product.module.css";

/** The race mode row the race page keeps (src/app/game/race-prefs.ts RACE_MODE_KEY). */
const RACE_MODE_KEY = "regatta.race.mode.v1";

export default function ProductHub({ section }: { section: "learn" | "practice" | "race" }) {
  const { lang } = useI18n();
  const current = sections.find(s => s.id === section)!;
  // Package 9 (audit B10): the Race hub plays the solo race itself, so it is not a row.
  const visible = destinations.filter(d => d.section === section && d.web && !(section === "race" && d.id === "solo"));
  const groups = section === "learn" ? [
      { id: "sailing", title: copy.sailing[lang], entries: visible.filter(d => !d.certificate) },
      { id: "exam", title: copy.exam[lang], entries: visible.filter(d => d.certificate) },
    ] : [{ id: section, title: "", entries: visible }];
  return <div className={styles.page}>
    <header className={styles.header}>
      <h1 className={styles.title}>{current.title[lang]}</h1>
      <p className={styles.intro}>{current.description[lang]}</p>
    </header>
    {section === "race" ? <RacePlay lang={lang} /> : <HubScene id={section} lang={lang} />}
    <div className={section === "learn" ? styles.groupsGrid : undefined}>
      {groups.filter(g => g.entries.length).map(group => <section key={group.id} className={styles.section}>
        {group.title && <h2 className={styles.sectionTitle}>{group.title}</h2>}
        <div className={styles.list}>{group.entries.map((entry) => <Link className={styles.row} key={entry.id} href={entry.web!}>
          <RowThumb id={section === "learn" ? entry.id : null} />
          <div className={styles.rowText}><strong>{entry.title[lang]}</strong>{entry.detail && <p className={styles.description}>{entry.detail[lang]}</p>}</div>
          <span className={styles.arrow} aria-hidden="true">→</span>
        </Link>)}</div>
      </section>)}
      {!visible.length && <p className={styles.description}>{copy.empty[lang]}</p>}
    </div>
  </div>;
}

/** Audit 2026-11-28, finding 8: a sailing course row of the Learn tab shows its picture, as the lessons inside do. */
function RowThumb({ id }: { id: string | null }) {
  const picture = id ? learnRowThumb(id) : null;
  if (!picture) return null;
  // eslint-disable-next-line @next/next/no-img-element -- a small local frame of the 3D scene, decorative: the title names the row
  return <img className={styles.rowThumb} src={picture.src} width={56} height={56} alt="" loading="lazy" decoding="async" data-testid="row-thumb" />;
}

/** Package 32, stage C: the frame of the real 3D scene a tab opens with (Race has its own beside "Play"). */
export function HubScene({ id, lang }: { id: HubSceneId; lang: keyof typeof HUB_SCENES.learn.alt }) {
  const scene = HUB_SCENES[id];
  return <figure className={styles.hubScene} data-testid="hub-scene">
    {/* eslint-disable-next-line @next/next/no-img-element -- one local still of the 3D scene */}
    <img src={scene.web} width={HUB_SCENE_SIZE.width} height={HUB_SCENE_SIZE.height} alt={scene.alt[lang]} decoding="async" />
  </figure>;
}

/**
 * One "Play" with the last used settings (they are named under it), the
 * choices behind "Change" (the race lobby, filled in with the same setup), and
 * a frame of the real race scene instead of a bay photo.
 */
function RacePlay({ lang }: { lang: keyof typeof RACE_MODE_LABELS.simple }) {
  const [setup, setSetup] = useState<LastRaceSetup>(DEFAULT_LAST_RACE_SETUP);
  const [mode, setMode] = useState<"simple" | "pro">("simple");
  useEffect(() => {
    const timer = setTimeout(() => {
      let storage: Storage | null = null;
      try { storage = localStorage; } catch { /* blocked storage: the first race */ }
      setSetup(readLastRaceSetup(storage));
      try { setMode(storage?.getItem(RACE_MODE_KEY) === "pro" ? "pro" : "simple"); } catch { /* simple */ }
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  return <section className={styles.play} aria-labelledby="race-play-summary">
    <figure className={styles.playScene}>
      {/* eslint-disable-next-line @next/next/no-img-element -- one local still of the race scene */}
      <img src={HUB_SCENES.race.web} width={HUB_SCENE_SIZE.width} height={HUB_SCENE_SIZE.height} alt={HUB_SCENES.race.alt[lang]} decoding="async" />
    </figure>
    <div className={styles.playActions}>
      <p className={styles.playSummary} id="race-play-summary" data-testid="race-play-summary">{raceSetupSummary(setup, lang)} · {RACE_MODE_LABELS[mode][lang]}</p>
      <Link className={styles.primary} data-action="primary" href={raceSetupHref(setup, true)}>{raceHubCopy.play[lang]}<span aria-hidden="true">→</span></Link>
      <Link className={styles.secondary} href={raceSetupHref(setup, false)}>{raceHubCopy.change[lang]}</Link>
    </div>
  </section>;
}
