import { useEffect, useState, type ReactNode } from "react";
import { Stack, useRouter, type Href } from "expo-router";
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { destinations, searchDestinations, sections, type Destination, type Section } from "../../../src/lib/product/catalog";
import { copy } from "../../../src/lib/product/copy";
import { HUB_SCENES, learnRowThumb } from "../../../src/lib/product/hub-scenes";
import { sailLessons } from "../../../src/data/sailing-lab/course";
import { SUBJECT_PICTURE_ASSETS } from "../learning/subject-pictures.generated";
import { useI18n } from "../i18n/context";
import { Button, ListRow, Screen, Text } from "../design-system/components";
import { colors, radii, shadow } from "../design-system/tokens";
import { dailySettings } from "../../../src/lib/daily-challenge";
import { useLearningSnapshot } from "../home/useLearningSnapshot";
import { checkedOf, homeCopy, passedOf, racesSaved } from "../home/copy";
import { passedLessonIds } from "../bootcamp/status";
import { bootcampLessons } from "../data";
import { RaceModeChoice, VenuePicker } from "../game/VenuePicker";
import { RaceSetupPanel } from "./RaceSetupPanel";
import { RaceHubMedal, hubMedalCourse } from "./RaceHubMedal";
import { RaceHubNextStep, hubRacedBefore, useRaceHubRows } from "./RaceHubNextStep";
import { raceHomeView } from "../../../src/lib/race-next-step";
import { useVenue } from "../persistence/venue";
import { DEFAULT_HUB_SETUP, hubRaceHref, hubSetupSummary, type HubRaceSetup } from "./race-setup";
import { readHubSetup, writeHubSetup } from "../persistence/race-hub-setup";
import { raceCopy } from "../game/copy";
import { RACE_INTRO_TITLE } from "../../../src/data/race-intro-title";

/** Package 32, stage C: the frame of each tab (src/lib/product/hub-scenes.ts; the website shows the same ones).
 * Audit 2026-11-28, finding 6: Race has its own 2:1 frame like the others, with no unexplained pink sector,
 * and the shorter frame keeps the mode's note above the pinned Play on a phone. */
const hubScenes = { learn: require("../../assets/design/hub-learn.jpg"), practice: require("../../assets/design/hub-practice.jpg"), race: require("../../assets/design/hub-race.jpg"), library: require("../../assets/design/hub-menu.jpg") };
/** Width over height of the hub frames; mobile/__tests__/race-hub-scene.test.tsx reads the files. */
export const HUB_SCENE_RATIO = 960 / 480;
/** F5: the race page opened only for its intro (raceEntryQuery forwards the flag). */
export const RACE_INTRO_HREF = "/game?intro=1";

/**
 * A tab hub. Learn, Practice and Race list their own section. The Menu tab
 * (`section="library"`, served at /menu; /library redirects there) is the
 * whole catalog: search, the learner's progress, then every native
 * destination once, grouped. Hubs have a large in-content title and grouped
 * rows on white cards; the bottom tab bar is the way between them.
 *
 * The status bar area stays a fixed paper strip (Screen pads it, outside the
 * scroll view), so rows never scroll under the clock and the system icons.
 *
 * The Race hub is the race lobby of the app (M1-1, M1-6): a frame of the real
 * race scene, the setup it plays named in one line, and one primary "Play"
 * pinned under the scroll above the tab bar (F1). Package 9 (audit B10): Play
 * starts with the last used setup (saved on every change); the choices
 * (preset, level and wind or mission, then mode and venue) open under
 * "Change". The easy preset is named "first race" only until this device has
 * raced. The setup goes to the race in the route, so the race's own menu and
 * briefing never ask for it again.
 */
export function ProductHub({ section }: { section: Exclude<Section, "home">; menu?: boolean }) {
  const { lang } = useI18n();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [raceSetup, setRaceSetup] = useState<HubRaceSetup>(DEFAULT_HUB_SETUP);
  const [changing, setChanging] = useState(false);
  useEffect(() => {
    if (section !== "race") return;
    let active = true;
    readHubSetup().then(saved => { if (active) setRaceSetup(saved); });
    return () => { active = false; };
  }, [section]);
  const changeSetup = (next: HubRaceSetup) => { setRaceSetup(next); writeHubSetup(next); };
  const startRace = () => router.push(hubRaceHref(raceSetup) as Href);
  const daily = dailySettings(new Date().toISOString().slice(0, 10));
  // M4-6: the one next-step card of the Race hub, the record and the progress.
  const { mode, venue } = useVenue();
  const rows = useRaceHubRows(section === "race");
  // F1: once this device has raced, the easy preset is "Easy race" and the
  // start says "Start the race", not "Start your first race". Until the
  // storage read settles the words stay neutral (no "first race" flash).
  const racedBefore = hubRacedBefore(rows);
  // The mode has its own switch under the frame (owner, TestFlight 81), so the line names the course and the venue;
  // the Play hint still reads all three.
  const setupLine = `${hubSetupSummary(raceSetup, racedBefore, lang)} · ${venue.name[lang]}`;
  const setupSummary = `${hubSetupSummary(raceSetup, racedBefore, lang)} · ${raceCopy[mode][lang]} · ${venue.name[lang]}`;
  const home = section === "race" ? raceHomeView({ ...rows, course: hubMedalCourse(raceSetup), mode, now: new Date(), inDaily: false }) : null;
  const isMenu = section === "library";
  const current = sections.find(s => s.id === section)!;
  const title = isMenu ? copy.menu[lang] : current.title[lang];
  const visible = isMenu ? searchDestinations(query, lang, "native") : destinations.filter(d => d.section === section && d.native && !(section === "race" && d.id === "solo"));
  const sectionTitle = (id: Section) => sections.find(s => s.id === id)!.title[lang];
  const groups = isMenu ? [
    { id: "sailing", title: copy.sailing[lang], entries: visible.filter(d => d.section === "learn" && !d.certificate) },
    { id: "exam", title: copy.exam[lang], entries: visible.filter(d => d.certificate) },
    { id: "practice", title: sectionTitle("practice"), entries: visible.filter(d => d.section === "practice") },
    { id: "race", title: sectionTitle("race"), entries: visible.filter(d => d.section === "race") },
    { id: "library", title: sectionTitle("library"), entries: visible.filter(d => d.section === "library" && d.id !== "settings") },
    { id: "app", title: homeCopy.appGroup[lang], entries: visible.filter(d => d.id === "settings") },
  ] : section === "learn" ? [
    { id: "sailing", title: copy.sailing[lang], entries: visible.filter(d => !d.certificate) },
    { id: "exam", title: copy.exam[lang], entries: visible.filter(d => d.certificate) },
  ] : [{ id: section, title: "", entries: visible }];
  // Audit 2026-11-28, finding 8: on the Learn tab each sailing course has its picture, like the lessons inside.
  const thumbOf = (entry: Destination) => {
    const picture = section === "learn" ? learnRowThumb(entry.id) : null;
    return picture ? SUBJECT_PICTURE_ASSETS[picture.subject] : undefined;
  };
  const row = (entry: Destination, index: number, count: number) => <ListRow key={entry.id} noBorder={index === count - 1}
    title={entry.title[lang]} caption={entry.detail?.[lang]} thumb={thumbOf(entry)}
    badge={entry.online ? copy.online[lang] : undefined} onPress={() => router.push(entry.native as Href)} />;
  return <Screen>
    <Stack.Screen options={{ title, headerShown: false, animation: "fade" }} />
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      <Text variant="title" accessibilityRole="header" style={styles.title}>{title}</Text>
      {!isMenu && <Text style={styles.intro}>{current.description[lang]}</Text>}
      {/* Package 32, stage C: Learn, Practice and the Menu open with a frame of the 3D scene, as Race does.
          The frame sizes the picture (see the note at the Race frame below). Hidden while the Menu searches. */}
      {section !== "race" && !query.trim() && <View style={styles.hubScene} testID="hub-scene">
        <Image source={hubScenes[section]} style={styles.scene} resizeMode="cover" accessible accessibilityRole="image" accessibilityLabel={HUB_SCENES[section].alt[lang]} accessibilityIgnoresInvertColors />
      </View>}
      {home && <RaceHubNextStep view={home} setup={raceSetup} onOpen={href => router.push(href as Href)} />}
      {section === "race" && <View style={styles.play}>
        {/* Package 32 (owner: "the picture is crooked"): the frame sizes the picture, never the file.
            React Native puts a required asset's own width and height before the style, so an
            Image with only width and aspectRatio came out 688 pt tall and ran off the right edge. */}
        <View style={styles.sceneFrame} testID="race-hub-scene">
          <Image source={hubScenes.race} style={styles.scene} resizeMode="cover" accessible accessibilityRole="image" accessibilityLabel={HUB_SCENES.race.alt[lang]} accessibilityIgnoresInvertColors />
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summary} testID="race-hub-summary">{setupLine}</Text>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: changing }} onPress={() => setChanging(v => !v)} hitSlop={8}
            style={({ pressed }) => [styles.change, pressed && styles.changePressed]}>
            <Text style={styles.changeText}>{homeCopy.change[lang]}</Text>
          </Pressable>
        </View>
        <RaceModeChoice />
      </View>}
      {section === "race" && changing && <RaceSetupPanel value={raceSetup} onChange={changeSetup} racedBefore={racedBefore} />}
      {section === "race" && changing && <VenuePicker />}
      {section === "race" && home?.step?.kind !== "medal" && <RaceHubMedal setup={raceSetup} />}
      {isMenu && <View style={styles.search}>
        <View style={styles.field}>
          <Svg width={18} height={18} viewBox="0 0 18 18" accessibilityElementsHidden importantForAccessibility="no">
            <Circle cx={7.5} cy={7.5} r={5.5} stroke={colors.textSecondary} strokeWidth={1.8} fill="none" />
            <Path d="m11.8 11.8 4.2 4.2" stroke={colors.textSecondary} strokeWidth={1.8} strokeLinecap="round" />
          </Svg>
          <TextInput accessibilityLabel={copy.search[lang]} placeholder={copy.hint[lang]} placeholderTextColor={colors.textMuted} value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" style={styles.input} />
        </View>
        {query ? <Button variant="ghost" onPress={() => setQuery("")}>{copy.clear[lang]}</Button> : null}
      </View>}
      {groups.filter(g => g.entries.length).map(group => <Group key={group.id} title={group.title}>
        {group.entries.map((entry, index) => row(entry, index, group.entries.length))}
      </Group>)}
      {isMenu && !query.trim() && <MyProgress />}
      {!visible.length && <Text accessibilityLiveRegion="polite" style={styles.empty}>{copy.empty[lang]}</Text>}
      {section === "race" && <Group title="">
        {home?.step?.kind !== "daily" && <ListRow title={copy.daily[lang]} caption={daily.day} onPress={() => router.push(`/game?daily=${daily.day}`)} />}
        {/* F5: the race intro on request (the race's own lobby, with its entry, is not in the app). */}
        <ListRow noBorder title={RACE_INTRO_TITLE[lang]} onPress={() => router.push(RACE_INTRO_HREF as Href)} />
      </Group>}
    </ScrollView>
    {/* F1: the one start stays on screen above the tab bar, whatever is open
        above it. Package 9: it is "Play", with the setup named in the hub. */}
    {section === "race" && <View style={styles.startBar} testID="race-hub-start-bar">
      <View style={styles.startInner}><Button size="large" onPress={startRace} accessibilityHint={setupSummary}>{homeCopy.play[lang]}</Button></View>
    </View>}
  </Screen>;
}

/**
 * Counts from this device only, each named for what it counts. It sits after
 * the catalog and starts collapsed, so the Menu opens on its sections even
 * with the largest text.
 */
function MyProgress() {
  const { lang } = useI18n();
  const snapshot = useLearningSnapshot();
  const [open, setOpen] = useState(false);
  if (!snapshot) return null;
  const passed = passedLessonIds(snapshot.bootcamp).size;
  const rows = [
    { key: "bootcamp", title: destinations.find(d => d.id === "course")!.title[lang], value: passedOf(passed, bootcampLessons.length)[lang] },
    { key: "sails", title: destinations.find(d => d.id === "sails")!.title[lang], value: checkedOf(snapshot.sail.checked.length, sailLessons.length)[lang] },
    { key: "races", title: sections.find(s => s.id === "race")!.title[lang], value: racesSaved(snapshot.races)[lang] },
  ];
  return <View style={styles.group}>
    <View style={styles.groupShadow}><View style={styles.groupCard}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(v => !v)}
        style={({ pressed }) => [styles.progressHead, pressed && styles.progressHeadPressed]}>
        <Text style={styles.progressHeadText}>{homeCopy.myProgress[lang]}</Text>
        <Svg width={14} height={8} viewBox="0 0 14 8" style={open ? styles.chevronOpen : undefined} accessibilityElementsHidden importantForAccessibility="no">
          <Path d="M1.5 1.5 7 6.5l5.5-5" stroke={colors.textMuted} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Pressable>
      {open && <View style={styles.progressBody}>
        {rows.map(r => <View key={r.key} style={styles.progressRow} accessible accessibilityLabel={`${r.title}. ${r.value}`}>
          <Text style={styles.progressTitle}>{r.title}</Text>
          <Text style={styles.progressValue}>{r.value}</Text>
        </View>)}
        <Text style={styles.progressNote}>{homeCopy.onDevice[lang]}</Text>
      </View>}
    </View></View>
  </View>;
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return <View style={styles.group}>
    {title ? <Text style={styles.groupTitle} accessibilityRole="header">{title}</Text> : null}
    <View style={styles.groupShadow}><View style={styles.groupCard}>{children}</View></View>
  </View>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32, gap: 20, maxWidth: 820, width: "100%", alignSelf: "center" },
  startBar: { paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "rgba(18, 50, 71, 0.12)", backgroundColor: colors.bgPrimary },
  startInner: { maxWidth: 780, width: "100%", alignSelf: "center" },
  title: { minHeight: 40 },
  play: { gap: 10 },
  // The frame has the file's own proportion (hub-race.jpg is 960x480), so nothing is cropped.
  sceneFrame: { width: "100%", aspectRatio: HUB_SCENE_RATIO, borderRadius: radii.card, overflow: "hidden", backgroundColor: colors.sand },
  hubScene: { width: "100%", aspectRatio: HUB_SCENE_RATIO, borderRadius: radii.card, overflow: "hidden", backgroundColor: colors.sand, marginBottom: 16 },
  scene: { width: "100%", height: "100%" },
  summaryRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 12 },
  summary: { flexShrink: 1, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  change: { minHeight: 44, minWidth: 44, justifyContent: "center", paddingHorizontal: 4 },
  changePressed: { opacity: 0.7 },
  changeText: { fontSize: 15, fontWeight: "600", color: colors.accentCyan },
  intro: { color: colors.textSecondary, fontSize: 16, lineHeight: 24, marginTop: -8 },
  group: { gap: 8 },
  groupTitle: { fontSize: 15, lineHeight: 20, fontWeight: "600", color: colors.textSecondary, paddingHorizontal: 4 },
  groupShadow: { backgroundColor: colors.bgCard, borderRadius: radii.card, ...shadow.card },
  groupCard: { borderRadius: radii.card, overflow: "hidden" },
  search: { gap: 4 },
  field: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(18, 50, 71, 0.18)", backgroundColor: colors.bgCard, borderRadius: radii.control, paddingHorizontal: 14 },
  input: { flex: 1, paddingVertical: 12, fontSize: 16, color: colors.textPrimary },
  empty: { color: colors.textSecondary },
  progressHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 52, paddingHorizontal: 16, paddingVertical: 14 },
  progressHeadPressed: { backgroundColor: colors.bgCardHover },
  progressHeadText: { fontSize: 16, lineHeight: 22, fontWeight: "600", color: colors.textPrimary, flexShrink: 1 },
  chevronOpen: { transform: [{ rotate: "180deg" }] },
  progressBody: { gap: 12, paddingHorizontal: 16, paddingBottom: 16, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderCyanFaint, paddingTop: 14 },
  progressRow: { gap: 2 },
  progressTitle: { fontSize: 15, lineHeight: 20, fontWeight: "600", color: colors.textPrimary },
  progressValue: { fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  progressNote: { fontSize: 13, lineHeight: 18, color: colors.textMuted },
});
