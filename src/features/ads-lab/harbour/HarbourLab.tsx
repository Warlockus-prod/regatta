'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { Group } from "three";
import { useI18n } from "@/lib/i18n";
import { VENUES } from "../../../data/venues/venues";
import { ADS_BOARD_EVENT, postBoardMessage, type AdsBoardFeed } from "../../../lib/ads-board";
import type { Language } from "../../../lib/product/catalog";
import { RegattaScene } from "../../simulator-3d/RegattaScene";
import { NEUTRAL_YACHT } from "../../simulator-3d/types";
import { adsCopy } from "../../../lib/ads-copy";
import type { BoardCreative } from "../FloatingBoard";
import { harbourCopy } from "./copy";
import { HarbourCamera } from "./HarbourCamera";
import { HarbourFront, SponsorCourse } from "./HarbourFront";
import { HarbourMeter } from "./HarbourMeter";
import { HARBOUR_POSES, HARBOUR_VIEWS, SPONSORED_POSE, placeReadings, type HarbourPlaceId, type HarbourSurfaceId, type HarbourViewId, type SurfaceReading } from "./harbour-plan";
import styles from "./HarbourLab.module.css";

export type HarbourMode = "harbour" | "sponsored";

const OPEN_WATER = VENUES.find(venue => venue.id === "open");
const PLACE_COPY: Record<HarbourPlaceId, keyof typeof harbourCopy> = {
  bridge: "placeBridge", billboard: "placeBillboard", shops: "placeShops", cafe: "placeCafe", bus: "placeBus", kiosk: "placeKiosk",
};
const VIEW_TEXT: Record<HarbourViewId, keyof typeof harbourCopy> = {
  approach: "approachText", bridge: "bridgeText", town: "townText", promenade: "promenadeText",
};
const START_SECONDS = 60;
/** Technical figures only for places big enough to matter (a third of the 1.5% rule), so the meter keeps the scene in view. */
const FIGURES_SHARE = 0.005;
const percent = (value: number, lang: Language) => `${(value * 100).toFixed(1).replace(".", lang === "en" ? "." : ",")}%`;

/** The list of places over the scene. Owns its state: five readings a second never re-render the Canvas. */
function PlacesMeter({ lang, tech, feed, channelRef }: { lang: Language; tech: boolean; feed: AdsBoardFeed | null; channelRef: RefObject<((readings: readonly SurfaceReading[]) => void) | null> }) {
  const [readings, setReadings] = useState<readonly SurfaceReading[]>([]);
  useLayoutEffect(() => {
    channelRef.current = setReadings;
    return () => { channelRef.current = null; };
  }, [channelRef]);
  const places = placeReadings(readings);
  const counted = places.filter(place => place.status === "counted").length;
  const ssp = !feed ? harbourCopy.sspNone[lang] : feed.status === "loading" ? harbourCopy.sspLoading[lang] : feed.status === "filled" ? harbourCopy.sspFilled[lang] : harbourCopy.sspLocal[lang];
  return <section className={styles.meter} data-testid="harbour-meter" aria-label={harbourCopy.meter[lang]}>
    <header><strong>{harbourCopy.meter[lang]}</strong><span>{harbourCopy.total[lang]}: {counted} / {places.length}</span></header>
    <ul data-tech={tech}>{places.map(place => {
      const label = harbourCopy[PLACE_COPY[place.id]][lang];
      const status = place.status === "counted" ? harbourCopy.counted[lang] : place.status === "viewable" ? harbourCopy.inView[lang] : harbourCopy.out[lang];
      return <li key={place.id} data-state={place.status} aria-label={`${label}: ${status}`}>
        <span>{label}</span><b aria-hidden="true">{place.status === "counted" ? "✓" : `${place.streak}/5`}</b>
        {tech && place.lead && place.lead.visibleShare >= FIGURES_SHARE ? <small>{percent(place.lead.visibleShare, lang)} {harbourCopy.share[lang]} · {Math.round(place.lead.angleDeg)}° · {harbourCopy.blocked[lang]} {Math.round(place.lead.occluded * 100)}% · {Math.round(place.lead.distance)} {adsCopy.metres[lang]}</small> : null}
      </li>;
    })}</ul>
    {tech ? <p>{ssp}</p> : null}
  </section>;
}

/** Sponsor HUD: the cup, the race of the series and the countdown to the start. */
function SponsorHud({ lang, tech }: { lang: Language; tech: boolean }) {
  const [left, setLeft] = useState(START_SECONDS);
  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft(value => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return <>
    <div className={styles.hud}>
      <div className={styles.hudRow}>
        <span className={styles.cup}><i aria-hidden="true" />{harbourCopy.cup[lang]}</span>
        <span className={styles.clock} role="timer" aria-live="off">{left > 0 ? `${harbourCopy.start[lang]} ${clock}` : harbourCopy.started[lang]}</span>
      </div>
      <span className={styles.host}>{harbourCopy.raceOf[lang]} · {harbourCopy.host[lang]} · {harbourCopy.ad[lang]}</span>
    </div>
    <section className={styles.card}>
      <h1>{harbourCopy.sponsoredTitle[lang]}</h1>
      <p>{harbourCopy.sponsoredText[lang]}</p>
      {tech ? <p className={styles.tech}>{harbourCopy.direct[lang]}</p> : null}
    </section>
  </>;
}

/**
 * Settings > Ads, the harbour (owner 2026-12-02): the yacht arrives at a town with ads
 * on a bridge, rooftops, shop signs, a café, buses and a kiosk. Every surface counts its
 * own views; the billboard alone may show the SSP's image, which the app fetches and
 * hands over like the floating board's. In "sponsored" mode the same harbour hosts a
 * sponsor's race: a direct deal, no ad request. Never shown outside the Ads section.
 */
export default function HarbourLab({ mode, tech }: { mode: HarbourMode; tech: boolean }) {
  const { lang } = useI18n();
  const sponsored = mode === "sponsored";
  const yacht = useRef({ ...NEUTRAL_YACHT, heading: 90, mainHoisted: true });
  const world = useRef<Group>(null);
  const [view, setView] = useState<HarbourViewId>("approach");
  // Each press of a view is a new shot, so pressing the current view brings its frame back.
  const [shot, setShot] = useState(0);
  const showView = useCallback((id: HarbourViewId) => { setView(id); setShot(value => value + 1); }, []);
  // The gesture hint stays until the first turn or zoom, then gives the scene its room back.
  const [tried, setTried] = useState(false);
  const onFree = useCallback(() => setTried(true), []);
  const [feed, setFeed] = useState<AdsBoardFeed | null>(null);
  const channel = useRef<((readings: readonly SurfaceReading[]) => void) | null>(null);
  const pose = sponsored ? SPONSORED_POSE : HARBOUR_POSES[view];

  useEffect(() => {
    if (sponsored) return;
    const receive = (event: Event) => setFeed((event as CustomEvent<AdsBoardFeed>).detail);
    window.addEventListener(ADS_BOARD_EVENT, receive);
    postBoardMessage("ready");
    return () => window.removeEventListener(ADS_BOARD_EVENT, receive);
  }, [sponsored]);
  const billboard = useMemo<BoardCreative | null>(() => feed?.status === "filled" ? { id: feed.id, src: feed.src, width: feed.width, height: feed.height } : null, [feed]);
  const onReadings = useCallback((readings: readonly SurfaceReading[]) => channel.current?.(readings), []);
  const onCounted = useCallback((_surface: HarbourSurfaceId, creative: string, ssp: boolean) => { if (ssp) postBoardMessage("viewable", creative); }, []);
  const onImageReady = useCallback((adId: string) => { postBoardMessage("loaded", adId); }, []);

  return <main className={styles.lab}>
    <section className={styles.scene}>
      <RegattaScene stateRef={yacht} venue={OPEN_WATER} maxDpr={1.5} showFlow={false}
        loadingLabel={adsCopy.loading[lang]} sceneLabel={sponsored ? harbourCopy.sponsoredLabel[lang] : harbourCopy.sceneLabel[lang]} errorLabel={adsCopy.error[lang]} retryLabel={adsCopy.retry[lang]}
        cameraRig={<HarbourCamera pose={pose} shot={shot} worldRef={world} onFree={onFree} />}>
        {/* The sponsor's course stands outside the moving harbour (metres from the yacht) but
            inside the meter's context, so its flags are painted in the page's language. */}
        <HarbourMeter lang={lang} billboard={sponsored ? null : billboard} onReadings={onReadings} onCounted={onCounted} onImageReady={onImageReady}>
          <group ref={world}>
            <HarbourFront sponsored={sponsored} />
          </group>
          {sponsored ? <SponsorCourse /> : null}
        </HarbourMeter>
      </RegattaScene>
    </section>
    {sponsored ? <SponsorHud lang={lang} tech={tech} /> : <>
      <PlacesMeter lang={lang} tech={tech} feed={feed} channelRef={channel} />
      <nav className={styles.dock} aria-label={harbourCopy.views[lang]}>
        <p><strong>{harbourCopy[view][lang]}.</strong> {harbourCopy[VIEW_TEXT[view]][lang]}</p>
        {tried ? null : <p className={styles.hint}>{harbourCopy.free[lang]}</p>}
        <div className={styles.views}>{HARBOUR_VIEWS.map(id => <button type="button" key={id} aria-pressed={view === id} onClick={() => showView(id)}>{harbourCopy[id][lang]}</button>)}</div>
      </nav>
    </>}
  </main>;
}
