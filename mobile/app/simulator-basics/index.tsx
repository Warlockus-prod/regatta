import { Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useI18n } from '../../src/i18n/context';
import { TRAINER_NAMES } from '../../../src/lib/product/trainer-names';
import { legacyPick } from '../../src/i18n/languages';
import { Button, Screen, Text } from '../../src/design-system/components';
import { colors, radii, shadow, spacing } from '../../src/design-system/tokens';
import { AppSurface, appStackOptions } from '../../src/design-system/surface';
import { BasicsRadar } from '../../src/simulator-basics/BasicsRadar';
import {
  angleToWind,
  bandFor,
  boomAngleDeg,
  normalize360,
  speedPotential,
  tackOf,
} from '../../src/simulator-basics/logic';

// ============================================================================
// Basics simulator - Step 1 for complete beginners. Mobile twin of the web
// `/simulator` page: fixed wind from the top, one boat, one control (turn).
// No trim, no physics loop - the point of sail and speed potential derive
// purely from the angle between the bow and the wind.
// ============================================================================

const HINT_KEY = 'regatta.basics.hint.v1';

function SimulatorBasicsScreen() {
  const { tp, lang } = useI18n();
  const { width: winW, height: winH } = useWindowDimensions();

  const [heading, setHeading] = useState(90);
  const [showHint, setShowHint] = useState(false);

  // ---- derived state ------------------------------------------------------
  const twa = angleToWind(heading);
  const twaRound = Math.round(twa);
  const band = bandFor(twa);
  const tack = tackOf(heading);
  const speedPct = Math.round(speedPotential(twa) * 100);
  const bandName = legacyPick(band, 'name', lang);
  const bandDescription = legacyPick(band, 'description', lang);

  // ---- scene geometry -----------------------------------------------------
  // The picture is the site's "Learn to steer" radar (BasicsRadar, shared palette
  // and geometry in src/lib/basics-radar.ts); the finger steers around its centre.
  const size = Math.min(winW - spacing.lg * 2, Math.max(240, winH * 0.42), 380);
  const cx = size / 2;
  const cy = size / 2;

  // ---- interaction --------------------------------------------------------
  const steerTo = useCallback(
    (x: number, y: number) => {
      const dx = x - cx;
      const dy = y - cy;
      if (dx === 0 && dy === 0) return;
      setHeading(normalize360((Math.atan2(dx, -dy) * 180) / Math.PI));
    },
    [cx, cy],
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .minDistance(0)
        .onBegin((e) => steerTo(e.x, e.y))
        .onChange((e) => steerTo(e.x, e.y)),
    [steerTo],
  );

  // Light haptic when the point-of-sail band changes (trainer convention).
  const prevBandRef = useRef(band.id);
  useEffect(() => {
    if (prevBandRef.current === band.id) return;
    prevBandRef.current = band.id;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, [band.id]);

  // ---- first-open hint ----------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(HINT_KEY)
      .then((v) => {
        if (!cancelled && v == null) setShowHint(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const dismissHint = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
    setShowHint(false);
    AsyncStorage.setItem(HINT_KEY, '1').catch(() => {});
  }, []);

  // ---- strings ------------------------------------------------------------
  const title = TRAINER_NAMES.basics[lang];
  const windLabel = tp('ВЕТЕР', 'WIND', 'WIATR', {
    es: 'VIENTO', fr: 'VENT', de: 'WIND', it: 'VENTO',
  });
  const angleLabel = tp('Угол к ветру', 'Angle to wind', 'Kąt do wiatru', {
    es: 'Ángulo al viento', fr: 'Angle au vent', de: 'Winkel zum Wind', it: 'Angolo al vento',
  });
  const speedLabel = tp('Потенциал скорости', 'Speed potential', 'Potencjał prędkości', {
    es: 'Potencial de velocidad', fr: 'Potentiel de vitesse', de: 'Fahrtpotenzial', it: 'Potenziale di velocità',
  });
  const tackLabel =
    tack === 'starboard'
      ? tp('Правый галс', 'Starboard tack', 'Prawy hals', {
          es: 'Amurado a estribor', fr: 'Tribord amures', de: 'Steuerbordbug', it: 'Mure a dritta',
        })
      : tp('Левый галс', 'Port tack', 'Lewy hals', {
          es: 'Amurado a babor', fr: 'Bâbord amures', de: 'Backbordbug', it: 'Mure a sinistra',
        });
  const intoWindLabel = tp('В левентик', 'Into wind', 'Dziobem do wiatru', {
    es: 'Proa al viento', fr: 'Face au vent', de: 'In den Wind', it: 'Prua al vento',
  });
  const resetLabel = tp('Сброс (90°)', "Reset (90°)", 'Reset (90°)', {es:"Restablecer (90°)", fr:"Réinitialiser (90°)", de:"Zurücksetzen (90°)", it:"Ripristina (90°)"});
  const headingWord = tp('Курс', 'Heading', 'Kurs', {
    es: 'Rumbo', fr: 'Cap', de: 'Kurs', it: 'Rotta',
  });
  const dragHint = tp(
    'Тяни по сцене, чтобы повернуть лодку',
    'Drag on the scene to turn the boat',
    'Przeciągnij po scenie, aby obrócić łódkę',
    { es: 'Arrastra en la escena para girar el barco', fr: 'Glisse sur la scène pour tourner le bateau', de: 'Ziehe auf der Szene, um das Boot zu drehen', it: 'Trascina sulla scena per girare la barca' },
  );
  const sceneA11yLabel = `${angleLabel}: ${twaRound}°. ${bandName}. ${tackLabel}. ${headingWord} ${Math.round(heading)}°. ${dragHint}.`;

  const hintTitle = tp('Как это работает', 'How it works', 'Jak to działa', {
    es: 'Cómo funciona', fr: 'Comment ça marche', de: 'So funktioniert es', it: 'Come funziona',
  });
  const hintSteps = [
    tp(
      'Тяни пальцем по кругу - лодка повернется за ним.',
      'Drag anywhere on the circle - the boat turns toward your finger.',
      'Przeciągnij palcem po kole, a łódka obróci się za nim.',
      { es: 'Arrastra el dedo por el círculo: el barco girará hacia él.', fr: 'Fais glisser ton doigt sur le cercle : le bateau tourne vers lui.', de: 'Ziehe den Finger über den Kreis: Das Boot dreht sich dorthin.', it: 'Trascina il dito sul cerchio: la barca girerà verso di lui.' },
    ),
    tp(
      'Красный сектор - мертвая зона: против ветра паруса не работают.',
      'The red wedge is the no-go zone - sails cannot drive the boat there.',
      'Czerwony sektor to kąt martwy: pod wiatr żagle nie pracują.',
      { es: 'El sector rojo es la zona muerta: contra el viento las velas no trabajan.', fr: 'Le secteur rouge est la zone morte : face au vent, les voiles ne portent pas.', de: 'Der rote Sektor ist der tote Winkel: Gegen den Wind ziehen die Segel nicht.', it: "Il settore rosso è l'angolo morto: controvento le vele non spingono." },
    ),
    tp(
      'Следи за шкалой скорости: галфвинд - самый быстрый курс.',
      'Watch the speed bar - beam reach is the fastest course.',
      'Obserwuj pasek prędkości: półwiatr to najszybszy kurs.',
      { es: 'Observa la barra de velocidad: el través es el rumbo más rápido.', fr: "Regarde la barre de vitesse : le travers est l'allure la plus rapide.", de: 'Beobachte den Geschwindigkeitsbalken: Halber Wind ist der schnellste Kurs.', it: "Guarda la barra della velocità: il traverso è l'andatura più veloce." },
    ),
  ];
  const gotItLabel = tp('Понятно', 'Got it', 'Rozumiem', {
    es: 'Entendido', fr: 'Compris', de: 'Verstanden', it: 'Capito',
  });

  // ---- render --------------------------------------------------------------
  return (
    <Screen noTopInset>
      <Stack.Screen options={{ ...appStackOptions, title }} />
      <View style={styles.content}>
        <GestureDetector gesture={pan}>
          <View
            style={[styles.scene, { width: size, height: size }]}
            accessible
            accessibilityLabel={sceneA11yLabel}
          >
            <BasicsRadar
              size={size}
              heading={heading}
              twa={twa}
              tack={tack}
              sailDeg={boomAngleDeg(twa)}
              speed={speedPct / 100}
              courseColor={band.color}
              windLabel={windLabel}
            />
          </View>
        </GestureDetector>

        {/* readouts */}
        <View style={styles.readoutRow}>
          <View>
            <Text style={styles.bigAngle}>{`${twaRound}°`}</Text>
            <Text variant="caption">{angleLabel}</Text>
          </View>
          <View style={styles.readoutRight}>
            <View style={styles.tackPill}>
              <Text variant="caption" style={styles.tackText}>{tackLabel}</Text>
            </View>
            <View style={styles.speedTrack}>
              <View style={[styles.speedFill, { width: `${speedPct}%` }]} />
            </View>
            <Text variant="caption">{`${speedLabel}: ${speedPct}%`}</Text>
          </View>
        </View>

        {/* point of sail card */}
        <View style={styles.posCard}>
          <View style={styles.posHeader}>
            <View style={[styles.posDot, { backgroundColor: band.color }]} />
            <Text variant="subtitle">{bandName}</Text>
          </View>
          <Text variant="caption">{bandDescription}</Text>
        </View>

        {/* actions */}
        <View style={styles.buttonRow}>
          <View style={styles.buttonCell}>
            <Button
              variant="secondary"
              accessibilityLabel={intoWindLabel}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setHeading(0);
              }}
            >
              {intoWindLabel}
            </Button>
          </View>
          <View style={styles.buttonCell}>
            <Button
              variant="secondary"
              accessibilityLabel={resetLabel}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setHeading(90);
              }}
            >
              {resetLabel}
            </Button>
          </View>
        </View>
      </View>

      {/* first-open hint overlay */}
      {showHint && (
        <View style={styles.hintBackdrop}>
          <View style={styles.hintCard}>
            <Text variant="subtitle" style={styles.hintTitle}>{hintTitle}</Text>
            {hintSteps.map((step, i) => (
              <View key={i} style={styles.hintRow}>
                <View style={styles.hintBadge}>
                  <Text variant="caption" style={styles.hintBadgeText}>{i + 1}</Text>
                </View>
                <Text variant="caption" style={styles.hintStepText}>{step}</Text>
              </View>
            ))}
            <Button onPress={dismissHint} accessibilityLabel={gotItLabel}>
              {gotItLabel}
            </Button>
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  // A top view on the paper page is a deep-water card, as in every trainer.
  scene: {
    alignSelf: 'center',
    borderRadius: radii.lg,
    overflow: 'hidden',
  },
  readoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  bigAngle: {
    color: colors.accentCyan,
    fontSize: 46,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  readoutRight: {
    flex: 1,
    gap: spacing.xs,
    alignItems: 'flex-end',
  },
  tackPill: {
    backgroundColor: colors.surfaceCyanFaint,
    borderColor: colors.borderCyanSoft,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  tackText: {
    color: colors.accentCyan,
    fontWeight: '600',
  },
  speedTrack: {
    alignSelf: 'stretch',
    height: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.bgSecondary,
    borderWidth: 1,
    borderColor: colors.borderCyanFaint,
    overflow: 'hidden',
  },
  speedFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.accentCyan,
  },
  posCard: {
    backgroundColor: colors.bgCard,
    borderColor: colors.borderCyanFaint,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    minHeight: 104,
    ...shadow.card,
  },
  posHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  posDot: {
    width: 10,
    height: 10,
    borderRadius: radii.pill,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 'auto',
  },
  buttonCell: {
    flex: 1,
  },
  hintBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 22, 40, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  hintCard: {
    alignSelf: 'stretch',
    backgroundColor: colors.bgCard,
    borderColor: colors.borderCyanSoft,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.lg,
    ...shadow.sheet,
  },
  hintTitle: {
    textAlign: 'center',
  },
  hintRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  hintBadge: {
    width: 22,
    height: 22,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceCyanSoft,
    borderColor: colors.borderCyanStrong,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintBadgeText: {
    color: colors.accentCyan,
    fontWeight: '700',
    lineHeight: 15,
  },
  hintStepText: {
    flex: 1,
  },
});

/** Activity chrome follows the same day surface as its History entry. */
export default function SimulatorBasicsScreenRoute() {
  return <AppSurface><SimulatorBasicsScreen /></AppSurface>;
}
