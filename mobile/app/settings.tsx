import { controlSoundCopy } from "../../src/features/trainer-controls/sound-copy";
import { Stack, useRouter } from 'expo-router';
import { diagnosticCopy, diagnosticText } from '../../src/lib/diagnostic-copy';
import Constants from 'expo-constants';
import * as Application from 'expo-application';
import { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAnalyticsConsent } from '../src/persistence/analytics-consent';
import { useAnalyticsClient } from '../src/analytics/context';
import { useI18n } from '../src/i18n/context';
import { ENABLED_LANGUAGES } from '../src/i18n/languages';
import { Button, Card, Icon, Screen, Text, Wordmark } from '../src/design-system/components';
import { colors, radii, spacing } from '../src/design-system/tokens';
import { useRaceHistory } from '../src/persistence/race-history';
import { BOOTCAMP_PROGRESS_KEYS, useBootcampProgress } from '../src/persistence/bootcamp';
import { QUIZ_RESULTS_KEY, useBootcampQuiz } from '../src/persistence/bootcamp-quiz';
import { passedLessonIds } from '../src/bootcamp/status';
import { useChecklistProgress, itemKey } from '../src/persistence/checklist';
import { checklistSections, bootcampLessons } from '../src/data';
import {
  type DistanceUnit,
  type SpeedUnit,
  type WindSpeedUnit,
  distanceUnitLabel,
  speedUnitLabel,
  windSpeedUnitLabel,
  useUnits,
} from '../src/persistence/units';
import { useControlPrefs } from '../src/persistence/controls';
import { RaceHelmChoice } from '../src/game/RaceHelmChoice';
import { UI_TERMS } from '../../src/lib/product/catalog';
import { HELM_CONTROL_TERMS } from '../../src/data/helm-assist-copy';
import { clearNativeRegattaData } from '../src/persistence/clear-native-data';
import { useAdsSettingsHint } from '../src/ads/strings';
import { ADS_DEMO_ENABLED } from '../src/config/ads-demo';
import { recordNativeDiagnostic } from '../src/diagnostics/journal';

const SUPPORT_EMAIL = 'support@gtframe.io';

/**
 * Settings screen.
 *
 * Sprint 1 shipped only the language picker.
 * Sprint 10 adds:
 *   - Units section (speed / wind speed / distance with tap-to-cycle).
 *   - Data section (race-history export + clear, bootcamp / checklist
 *     reset, and a destructive "clear everything" with two-step confirm).
 */
export default function Settings() {
  const { tp, lang, setLang } = useI18n();
  const adsHint = useAdsSettingsHint();
  const router = useRouter();
  const version = Constants.expoConfig?.version ?? 'dev';
  const buildNumber =
    Constants.expoConfig?.ios?.buildNumber ??
    Constants.expoConfig?.android?.versionCode ??
    '?';

  const [privacyOpen, setPrivacyOpen] = useState(false);

  const title = tp('Настройки', 'Settings', 'Ustawienia', {
    es: 'Ajustes',
    fr: 'Réglages',
    de: 'Einstellungen',
    it: 'Impostazioni',
  });

  const langSectionLabel = tp('Язык', 'Language', 'Język', {
    es: 'Idioma',
    fr: 'Langue',
    de: 'Sprache',
    it: 'Lingua',
  });

  const unitsSectionLabel = tp('Единицы', 'Units', 'Jednostki', {
    es: 'Unidades',
    fr: 'Unités',
    de: 'Einheiten',
    it: 'Unità',
  });

  const aboutSectionLabel = tp('О приложении', 'About', 'O aplikacji', {
    es: 'Acerca de',
    fr: 'À propos',
    de: 'Über die App',
    it: 'Informazioni',
  });

  const versionLabel = tp('Версия', 'Version', 'Wersja', {
    es: 'Versión',
    fr: 'Version',
    de: 'Version',
    it: 'Versione',
  });

  const privacySectionLabel = tp(
    'Приватность',
    'Privacy',
    'Prywatność',
    {
      es: 'Privacidad',
      fr: 'Confidentialité',
      de: 'Datenschutz',
      it: 'Privacy',
    },
  );

  const dataSectionLabel = tp('Данные', 'Data', 'Dane', {
    es: 'Datos',
    fr: 'Données',
    de: 'Daten',
    it: 'Dati',
  });

  const privacyRowLabel = tp(
    'Политика конфиденциальности',
    'Privacy policy',
    'Polityka prywatności',
    {
      es: 'Política de privacidad',
      fr: 'Politique de confidentialité',
      de: 'Datenschutzerklärung',
      it: 'Informativa sulla privacy',
    },
  );

  const supportRowLabel = tp(
    'Поддержка',
    'Support',
    'Pomoc techniczna',
    {
      es: 'Soporte',
      fr: 'Assistance',
      de: 'Support',
      it: 'Supporto',
    },
  );

  const analyticsLabel = tp(
    'Анонимная аналитика',
    'Anonymous analytics',
    'Anonimowa analityka',
    {
      es: 'Analítica anónima',
      fr: 'Statistiques anonymes',
      de: 'Anonyme Analyse',
      it: 'Statistiche anonime',
    },
  );

  const analyticsHelp = tp(
    'Помогает улучшать приложение: просмотры экранов и события гонки, без привязки к тебе и без межсервисного трекинга. Можно выключить в любой момент.',
    'Helps improve the app: screen views and race events, not linked to you and never used for cross-app tracking. You can turn it off anytime.',
    'Pomaga ulepszać aplikację: odsłony ekranów i zdarzenia z wyścigów, bez powiązania z tobą i bez śledzenia między aplikacjami. Możesz to wyłączyć w każdej chwili.',
    {
      es: 'Ayuda a mejorar la app: pantallas vistas y eventos de regata, sin vincularlos a ti y sin rastreo entre apps. Puedes desactivarla cuando quieras.',
      fr: 'Elles aident à améliorer l\'app : écrans consultés et événements de course, sans lien avec toi ni suivi entre applications. Tu peux les désactiver à tout moment.',
      de: 'Hilft, die App zu verbessern: Bildschirmaufrufe und Rennereignisse, nicht mit dir verknüpft und ohne App-übergreifendes Tracking. Jederzeit abschaltbar.',
      it: 'Aiutano a migliorare l\'app: schermate visualizzate ed eventi di regata, senza collegamenti a te né tracciamento tra app. Puoi disattivarle quando vuoi.',
    },
  );

  const { enabled: analyticsOn, ready: analyticsReady, setEnabled: setAnalyticsOn } =
    useAnalyticsConsent();
  const analyticsClient = useAnalyticsClient();
  const toggleAnalytics = useCallback(
    (next: boolean) => {
      setAnalyticsOn(next);
      try {
        if (next) analyticsClient?.optIn();
        else analyticsClient?.optOut();
      } catch {
        /* best-effort; the stored choice is the source of truth */
      }
    },
    [analyticsClient, setAnalyticsOn],
  );

  const supportHint = tp(
    `${SUPPORT_EMAIL} - откроется твой почтовый клиент`,
    `${SUPPORT_EMAIL} - opens your mail app`,
    `${SUPPORT_EMAIL} - otworzy aplikację pocztową`,
    {
      es: `${SUPPORT_EMAIL} - abrirá tu app de correo`,
      fr: `${SUPPORT_EMAIL} - ouvre ta messagerie`,
      de: `${SUPPORT_EMAIL} - öffnet deine Mail-App`,
      it: `${SUPPORT_EMAIL} - apre la tua app di posta`,
    },
  );

  const mailErrorTitle = tp(
    'Не получилось открыть почту',
    'Could not open mail app',
    'Nie można otworzyć poczty',
    {
      es: 'No se pudo abrir el correo',
      fr: 'Impossible d\'ouvrir la messagerie',
      de: 'Mail-App lässt sich nicht öffnen',
      it: 'Impossibile aprire la posta',
    },
  );
  const mailErrorBody = tp(
    `Напиши на ${SUPPORT_EMAIL} вручную и укажи версию ${version}.`,
    `Write to ${SUPPORT_EMAIL} manually and mention version ${version}.`,
    `Wyślij e-mail na ${SUPPORT_EMAIL} i podaj wersję ${version}.`,
    {
      es: `Escribe a ${SUPPORT_EMAIL} desde tu correo e indica la versión ${version}.`,
      fr: `Écris directement à ${SUPPORT_EMAIL} en indiquant la version ${version}.`,
      de: `Schreib direkt an ${SUPPORT_EMAIL} und nenne die Version ${version}.`,
      it: `Scrivi direttamente a ${SUPPORT_EMAIL} e indica la versione ${version}.`,
    },
  );

  const openSupportMail = async () => {
    const subject = `Week to Regatta v${version} feedback`;
    const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`;
    try {
      const ok = await Linking.canOpenURL(url);
      if (!ok) {
        Alert.alert(mailErrorTitle, mailErrorBody);
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert(mailErrorTitle, mailErrorBody);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text variant="muted" style={styles.sectionLabel}>
          {langSectionLabel.toUpperCase()}
        </Text>
        <View style={styles.langList}>
          {ENABLED_LANGUAGES.map((langMeta) => {
            const isSelected = langMeta.id === lang;
            const langA11y = tp(
              `Выбрать язык: ${langMeta.nativeName}`,
              `Select language: ${langMeta.name}`,
              `Wybierz język: ${langMeta.nativeName}`,
              {
                es: `Elegir idioma: ${langMeta.nativeName}`,
                fr: `Choisir la langue : ${langMeta.nativeName}`,
                de: `Sprache wählen: ${langMeta.nativeName}`,
                it: `Scegli la lingua: ${langMeta.nativeName}`,
              },
            );
            return (
              <Card
                key={langMeta.id}
                onPress={() => setLang(langMeta.id)}
                style={[styles.langCard, isSelected && styles.langCardSelected]}
                accessibilityRole="button"
                accessibilityLabel={langA11y}
                accessibilityState={{ selected: isSelected }}
              >
                <View style={styles.langRow}>
                  <View style={styles.langText}>
                    <Text variant="subtitle">{langMeta.nativeName}</Text>
                    <Text variant="caption">{langMeta.name}</Text>
                  </View>
                  {isSelected ? (
                    <Icon name="check" size={18} color={colors.accentCyan} />
                  ) : null}
                </View>
              </Card>
            );
          })}
        </View>

        <Text
          variant="muted"
          style={[styles.sectionLabel, styles.sectionLabelGap]}
        >
          {unitsSectionLabel.toUpperCase()}
        </Text>
        <UnitsSection />

        <TrainersSection />
        <RaceSection />

        <Card onPress={() => router.push("/diagnostics")} style={[styles.privacyCard, styles.sectionLabelGap]} accessibilityLabel={diagnosticText(diagnosticCopy.title, lang)}>
          <Text variant="subtitle">{diagnosticText(diagnosticCopy.title, lang)}</Text>
          <Text variant="caption">{diagnosticText(diagnosticCopy.intro, lang)}</Text>
        </Card>

        <Text
          variant="muted"
          style={[styles.sectionLabel, styles.sectionLabelGap]}
        >
          {aboutSectionLabel.toUpperCase()}
        </Text>
        <Card style={styles.aboutCard}>
          <Wordmark size="m" style={styles.aboutWordmark} />
          <Text variant="caption" style={styles.aboutLine}>
            {versionLabel} {version} (build {buildNumber})
          </Text>
        </Card>

        <Text
          variant="muted"
          style={[styles.sectionLabel, styles.sectionLabelGap]}
        >
          {privacySectionLabel.toUpperCase()}
        </Text>
        <View style={styles.privacyList}>
          <Card
            onPress={() => setPrivacyOpen(true)}
            style={styles.privacyCard}
            accessibilityLabel={privacyRowLabel}
          >
            <View style={styles.privacyRow}>
              <Text variant="subtitle">{privacyRowLabel}</Text>
              <Text variant="accent" style={styles.chevron}>{'>'}</Text>
            </View>
          </Card>
          <Card
            onPress={() => { void openSupportMail(); }}
            style={styles.privacyCard}
            accessibilityLabel={supportRowLabel}
          >
            <View style={styles.privacyRow}>
              <View style={styles.privacyText}>
                <Text variant="subtitle">{supportRowLabel}</Text>
                <Text variant="caption" style={styles.privacyHint}>
                  {supportHint}
                </Text>
              </View>
              <Text variant="accent" style={styles.chevron}>{'>'}</Text>
            </View>
          </Card>
          <Card style={styles.privacyCard} accessibilityLabel={analyticsLabel}>
            <View style={styles.privacyRow}>
              <View style={styles.privacyText}>
                <Text variant="subtitle">{analyticsLabel}</Text>
                <Text variant="caption" style={styles.privacyHint}>
                  {analyticsHelp}
                </Text>
              </View>
              <Switch
                value={analyticsOn}
                onValueChange={toggleAnalytics}
                disabled={!analyticsReady}
                trackColor={{ true: colors.accentCyan, false: 'rgba(18, 50, 71, 0.16)' }}
                ios_backgroundColor="rgba(18, 50, 71, 0.16)"
                thumbColor="#ffffff"
                accessibilityLabel={analyticsLabel}
              />
            </View>
          </Card>
        </View>

        <Text
          variant="muted"
          style={[styles.sectionLabel, styles.sectionLabelGap]}
        >
          {dataSectionLabel.toUpperCase()}
        </Text>
        <DataSection />

        {/* Ads is the last entry of Settings (owner 2026-11-03), only in builds with the Ads section. */}
        {ADS_DEMO_ENABLED ? (
          <Card onPress={() => { recordNativeDiagnostic({ type: "navigation", surface: "ads", action: "request", outcome: "accepted", source: "native", from: "settings", to: "ads" }); router.push("/ads"); }} style={[styles.privacyCard, styles.sectionLabelGap]} accessibilityLabel="Ads">
            <Text variant="subtitle">Ads</Text>
            <Text variant="caption">{adsHint}</Text>
          </Card>
        ) : null}

        {/* Version footer: makes "which build am I on?" answerable at a
            glance (user feedback 2026-07-08 - TestFlight testers could not
            tell an old build from a new one inside the app). */}
        <Text variant="muted" style={styles.versionFooter}>
          {`Week to Regatta ${Application.nativeApplicationVersion ?? '?'} (${Application.nativeBuildVersion ?? '?'})`}
        </Text>
      </ScrollView>
      <PrivacyModal visible={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </Screen>
  );
}

// ---------------------------------------------------------------------------
//  Race section (package 13): the race's helm control, the same row as the
//  race hub and the race's own settings (src/persistence/race-helm.ts).
// ---------------------------------------------------------------------------

function RaceSection() {
  const { lang } = useI18n();
  return (
    <>
      <Text variant="muted" style={[styles.sectionLabel, styles.sectionLabelGap]}>
        {UI_TERMS.raceSection[lang].toUpperCase()}
      </Text>
      <View style={styles.privacyList}>
        <Card style={styles.privacyCard}>
          <RaceHelmChoice />
        </Card>
      </View>
    </>
  );
}

// ---------------------------------------------------------------------------
//  Trainers section: sliders or wheels, wheel click sound. The same record
//  as the web trainers' own settings sheet (src/persistence/controls.ts).
// ---------------------------------------------------------------------------

function TrainersSection() {
  const { tp, lang } = useI18n();
  const { prefs, ready, patch } = useControlPrefs();
  const title = tp('Тренажеры', 'Trainers', 'Trenażery', { es: 'Simuladores', fr: 'Simulateurs', de: 'Trainer', it: 'Simulatori' });
  const modeLabel = tp('Управление', 'Controls', 'Sterowanie', { es: 'Controles', fr: 'Commandes', de: 'Steuerung', it: 'Comandi' });
  // Package 13: the shared words (HELM_CONTROL_TERMS), the same as the race's helm choice.
  const sliders = HELM_CONTROL_TERMS.sliders[lang];
  const wheels = HELM_CONTROL_TERMS.wheels[lang];
  const modeHint = tp(
    'Штурвалы: большой руль по центру, по бокам стаксель-шкот и гика-шкот. Остальное настраивается шестеренкой в тренажере.',
    'Wheels: a big helm in the middle, the jib sheet and the mainsheet at the sides. Everything else is under the gear button in the trainer.',
    'Koła: duży ster pośrodku, po bokach szot foka i szot grota. Resztę ustawisz w trenażerze pod ikoną zębatki.',
    {
      es: 'Ruedas: un timón grande en el centro y, a los lados, la escota de foque y la de mayor. El resto se ajusta con el botón del engranaje del simulador.',
      fr: "Roues : une grande barre au centre, l'écoute de foc et l'écoute de grand-voile sur les côtés. Le reste se règle avec le bouton en forme de roue dentée du simulateur.",
      de: 'Räder: ein großes Steuer in der Mitte, Fock- und Großschot an den Seiten. Den Rest stellst du über das Zahnrad im Trainer ein.',
      it: "Ruote: un grande timone al centro, ai lati la scotta del fiocco e quella della randa. Il resto si regola con l'icona dell'ingranaggio nel simulatore.",
    },
  );
  const soundLabel = controlSoundCopy.label[lang];
  const soundHint = controlSoundCopy.note[lang];
  return (
    <>
      <Text variant="muted" style={[styles.sectionLabel, styles.sectionLabelGap]}>
        {title.toUpperCase()}
      </Text>
      <View style={styles.privacyList}>
        <Card style={styles.privacyCard}>
          <Text variant="subtitle">{modeLabel}</Text>
          <View style={styles.modeRow} accessibilityRole="radiogroup" accessibilityLabel={modeLabel}>
            {([['sliders', sliders], ['wheels', wheels]] as const).map(([value, label]) => {
              const selected = prefs.mode === value;
              return (
                <Pressable
                  key={value}
                  disabled={!ready}
                  onPress={() => patch({ mode: value })}
                  accessibilityRole="radio"
                  accessibilityState={{ selected, disabled: !ready }}
                  style={[styles.modeOption, selected && styles.modeOptionSelected]}
                >
                  <Text variant={selected ? 'accent' : 'body'}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text variant="caption" style={styles.privacyHint}>{modeHint}</Text>
        </Card>
        <Card style={styles.privacyCard} accessibilityLabel={soundLabel}>
          <View style={styles.privacyRow}>
            <View style={styles.privacyText}>
              <Text variant="subtitle">{soundLabel}</Text>
              <Text variant="caption" style={styles.privacyHint}>{soundHint}</Text>
            </View>
            <Switch
              value={prefs.sound}
              onValueChange={(sound) => patch({ sound })}
              disabled={!ready}
              trackColor={{ true: colors.accentCyan, false: 'rgba(18, 50, 71, 0.16)' }}
              ios_backgroundColor="rgba(18, 50, 71, 0.16)"
              thumbColor="#ffffff"
              accessibilityLabel={soundLabel}
            />
          </View>
        </Card>
      </View>
    </>
  );
}

// ---------------------------------------------------------------------------
//  Units section
// ---------------------------------------------------------------------------

function UnitsSection() {
  const { tp } = useI18n();
  const {
    units,
    setSpeedUnit,
    setWindSpeedUnit,
    setDistanceUnit,
    cycleSpeed,
    cycleWindSpeed,
    cycleDistance,
  } = useUnits();

  const speedRowLabel = tp('Скорость', 'Speed', 'Prędkość', {
    es: 'Velocidad',
    fr: 'Vitesse',
    de: 'Geschwindigkeit',
    it: 'Velocità',
  });

  const windSpeedRowLabel = tp(
    'Скорость ветра',
    'Wind speed',
    'Prędkość wiatru',
    {
      es: 'Velocidad del viento',
      fr: 'Vitesse du vent',
      de: 'Windgeschwindigkeit',
      it: 'Velocità del vento',
    },
  );

  const distanceRowLabel = tp('Дистанция', 'Distance', 'Odległość', {
    es: 'Distancia',
    fr: 'Distance',
    de: 'Entfernung',
    it: 'Distanza',
  });

  const speedHint = tp(
    'Узлы по умолчанию. Тапни, чтобы переключить.',
    'Knots by default. Tap to switch.',
    'Domyślnie węzły. Stuknij, aby zmienić.',
    {
      es: 'Nudos por defecto. Toca para cambiar.',
      fr: 'Nœuds par défaut. Touche pour changer.',
      de: 'Standardmäßig Knoten. Zum Umschalten tippen.',
      it: 'Predefinito: nodi. Tocca per cambiare.',
    },
  );

  const windSpeedHint = tp(
    'Узлы, м/с или Бофорт.',
    'Knots, m/s, or Beaufort.',
    'Węzły, m/s lub skala Beauforta.',
    {
      es: 'Nudos, m/s o Beaufort.',
      fr: 'Nœuds, m/s ou Beaufort.',
      de: 'Knoten, m/s oder Beaufort.',
      it: 'Nodi, m/s o Beaufort.',
    },
  );

  const distanceHint = tp(
    'Морские мили или километры.',
    'Nautical miles or kilometers.',
    'Mile morskie lub kilometry.',
    {
      es: 'Millas náuticas o kilómetros.',
      fr: 'Milles nautiques ou kilomètres.',
      de: 'Seemeilen oder Kilometer.',
      it: 'Miglia nautiche o chilometri.',
    },
  );

  const speedFullName = (u: SpeedUnit) =>
    u === 'mps'
      ? tp('м/с', 'm/s', 'm/s', { es: 'm/s', fr: 'm/s', de: 'm/s', it: 'm/s' })
      : tp('узлы', 'knots', 'węzły', {
          es: 'nudos',
          fr: 'nœuds',
          de: 'Knoten',
          it: 'nodi',
        });

  const windSpeedFullName = (u: WindSpeedUnit) => {
    if (u === 'mps') {
      return tp('м/с', 'm/s', 'm/s', { es: 'm/s', fr: 'm/s', de: 'm/s', it: 'm/s' });
    }
    if (u === 'beaufort') {
      return tp('Бофорт', 'Beaufort', 'skala Beauforta', {
        es: 'Beaufort',
        fr: 'Beaufort',
        de: 'Beaufort',
        it: 'Beaufort',
      });
    }
    return tp('узлы', 'knots', 'węzły', {
      es: 'nudos',
      fr: 'nœuds',
      de: 'Knoten',
      it: 'nodi',
    });
  };

  const distanceFullName = (u: DistanceUnit) =>
    u === 'km'
      ? tp('км', 'km', 'km', { es: 'km', fr: 'km', de: 'km', it: 'km' })
      : tp('мор. мили', 'nautical miles', 'mile morskie', {
          es: 'millas náuticas',
          fr: 'milles nautiques',
          de: 'Seemeilen',
          it: 'miglia nautiche',
        });

  const cycleA11y = (rowLabel: string, currentValue: string) =>
    tp(
      `${rowLabel}: ${currentValue}. Тап - переключить.`,
      `${rowLabel}: ${currentValue}. Tap to cycle.`,
      `${rowLabel}: ${currentValue}. Stuknij, aby zmienić.`,
      {
        es: `${rowLabel}: ${currentValue}. Toca para cambiar.`,
        fr: `${rowLabel} : ${currentValue}. Touche pour changer.`,
        de: `${rowLabel}: ${currentValue}. Zum Wechseln tippen.`,
        it: `${rowLabel}: ${currentValue}. Tocca per cambiare.`,
      },
    );

  // Long-press lets power users open a system Alert with named options
  // (full-name labels). Tap is the fast path (cycle), long-press is the
  // discoverable path. Both end in the same persistent state.
  const longPressTitle = tp('Выбрать единицу', 'Pick a unit', 'Wybierz jednostkę', {
    es: 'Elige una unidad',
    fr: 'Choisir une unité',
    de: 'Einheit wählen',
    it: 'Scegli l\'unità',
  });
  const cancelLabel = tp('Отмена', 'Cancel', 'Anuluj', {
    es: 'Cancelar',
    fr: 'Annuler',
    de: 'Abbrechen',
    it: 'Annulla',
  });

  const promptSpeed = useCallback(() => {
    Alert.alert(longPressTitle, speedRowLabel, [
      { text: speedFullName('kt'), onPress: () => setSpeedUnit('kt') },
      { text: speedFullName('mps'), onPress: () => setSpeedUnit('mps') },
      { text: cancelLabel, style: 'cancel' },
    ]);
  }, [longPressTitle, speedRowLabel, speedFullName, cancelLabel, setSpeedUnit]);

  const promptWindSpeed = useCallback(() => {
    Alert.alert(longPressTitle, windSpeedRowLabel, [
      { text: windSpeedFullName('kt'), onPress: () => setWindSpeedUnit('kt') },
      { text: windSpeedFullName('mps'), onPress: () => setWindSpeedUnit('mps') },
      { text: windSpeedFullName('beaufort'), onPress: () => setWindSpeedUnit('beaufort') },
      { text: cancelLabel, style: 'cancel' },
    ]);
  }, [
    longPressTitle,
    windSpeedRowLabel,
    windSpeedFullName,
    cancelLabel,
    setWindSpeedUnit,
  ]);

  const promptDistance = useCallback(() => {
    Alert.alert(longPressTitle, distanceRowLabel, [
      { text: distanceFullName('nm'), onPress: () => setDistanceUnit('nm') },
      { text: distanceFullName('km'), onPress: () => setDistanceUnit('km') },
      { text: cancelLabel, style: 'cancel' },
    ]);
  }, [
    longPressTitle,
    distanceRowLabel,
    distanceFullName,
    cancelLabel,
    setDistanceUnit,
  ]);

  return (
    <View style={styles.privacyList}>
      <UnitRow
        label={speedRowLabel}
        hint={speedHint}
        chip={speedUnitLabel(units.speed)}
        a11y={cycleA11y(speedRowLabel, speedFullName(units.speed))}
        onPress={cycleSpeed}
        onLongPress={promptSpeed}
      />
      <UnitRow
        label={windSpeedRowLabel}
        hint={windSpeedHint}
        chip={windSpeedUnitLabel(units.windSpeed)}
        a11y={cycleA11y(windSpeedRowLabel, windSpeedFullName(units.windSpeed))}
        onPress={cycleWindSpeed}
        onLongPress={promptWindSpeed}
      />
      <UnitRow
        label={distanceRowLabel}
        hint={distanceHint}
        chip={distanceUnitLabel(units.distance)}
        a11y={cycleA11y(distanceRowLabel, distanceFullName(units.distance))}
        onPress={cycleDistance}
        onLongPress={promptDistance}
      />
    </View>
  );
}

interface UnitRowProps {
  label: string;
  hint: string;
  chip: string;
  a11y: string;
  onPress: () => void;
  onLongPress: () => void;
}

function UnitRow({ label, hint, chip, a11y, onPress, onLongPress }: UnitRowProps) {
  return (
    <Card
      onPress={onPress}
      style={styles.privacyCard}
      accessibilityRole="button"
      accessibilityLabel={a11y}
    >
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        accessibilityRole="button"
        accessibilityLabel={a11y}
      >
        <View style={styles.privacyRow}>
          <View style={styles.privacyText}>
            <Text variant="subtitle">{label}</Text>
            <Text variant="caption" style={styles.privacyHint}>{hint}</Text>
          </View>
          <View style={styles.unitChip}>
            <Text variant="accent" style={styles.unitChipLabel}>{chip}</Text>
          </View>
        </View>
      </Pressable>
    </Card>
  );
}

// ---------------------------------------------------------------------------
//  Data section
// ---------------------------------------------------------------------------

function DataSection() {
  const { tp } = useI18n();
  const { races, ready: racesReady, clear: clearRaces } = useRaceHistory();
  const {
    completedIds: bootcampViewed,
    doneIds: bootcampMarked,
    lastViewedLessonId,
    ready: bootcampProgressReady,
  } = useBootcampProgress();
  const { results: quizResults, ready: quizReady } = useBootcampQuiz();
  const bootcampReady = bootcampProgressReady && quizReady;
  const {
    checkedIds: checklistChecked,
    ready: checklistReady,
    reset: resetChecklist,
  } = useChecklistProgress();

  const racesCount = races.length;
  const totalLessons = bootcampLessons.length;
  // Passed with evidence (quiz passed, or marked done where there is no quiz);
  // merely opened lessons do not count. See src/bootcamp/status.ts.
  const lessonsDone = passedLessonIds({
    viewedIds: bootcampViewed,
    doneIds: bootcampMarked,
    quizResults,
    lastViewedLessonId,
  }).size;
  const totalChecklistItems = useMemo(
    () =>
      checklistSections.reduce((acc, sec) => {
        const items =
          ((sec as { itemsEn?: unknown }).itemsEn as unknown[] | undefined) ?? [];
        return acc + items.length;
      }, 0),
    [],
  );
  const checklistCount = checklistChecked.size;

  // ----- labels -----

  const cancelLabel = tp('Отмена', 'Cancel', 'Anuluj', {
    es: 'Cancelar',
    fr: 'Annuler',
    de: 'Abbrechen',
    it: 'Annulla',
  });

  const racesRowLabel = tp(
    'История гонок',
    'Race history',
    'Historia wyścigów',
    {
      es: 'Historial de regatas',
      fr: 'Historique des courses',
      de: 'Rennverlauf',
      it: 'Storico delle regate',
    },
  );

  const racesCountLabel = tp(
    `Сохранено гонок: ${racesCount}`,
    `${racesCount} ${racesCount === 1 ? 'race' : 'races'} saved`,
    `Zapisane wyścigi: ${racesCount}`,
    {
      es: `Regatas guardadas: ${racesCount}`,
      fr: `Courses enregistrées : ${racesCount}`,
      de: `Gespeicherte Rennen: ${racesCount}`,
      it: `Regate salvate: ${racesCount}`,
    },
  );

  const exportLabel = tp('Экспорт', 'Export', 'Eksportuj', {
    es: 'Exportar',
    fr: 'Exporter',
    de: 'Exportieren',
    it: 'Esporta',
  });

  const clearLabel = tp('Очистить', 'Clear', 'Wyczyść', {
    es: 'Borrar',
    fr: 'Effacer',
    de: 'Löschen',
    it: 'Cancella',
  });

  const clearRacesConfirmTitle = tp(
    'Удалить историю гонок?',
    'Clear race history?',
    'Usunąć historię wyścigów?',
    {
      es: '¿Borrar el historial de regatas?',
      fr: 'Effacer l\'historique des courses ?',
      de: 'Rennverlauf löschen?',
      it: 'Cancellare lo storico delle regate?',
    },
  );

  const clearRacesConfirmBody = tp(
    `Будут удалены все сохраненные гонки (${racesCount}). Это нельзя отменить.`,
    `All saved races (${racesCount}) will be deleted. This cannot be undone.`,
    `Wszystkie zapisane wyścigi (${racesCount}) zostaną usunięte. Tego nie da się cofnąć.`,
    {
      es: `Se borrarán todas las regatas guardadas (${racesCount}). No se puede deshacer.`,
      fr: `Toutes les courses enregistrées (${racesCount}) seront supprimées. C'est irréversible.`,
      de: `Alle gespeicherten Rennen (${racesCount}) werden gelöscht. Das lässt sich nicht rückgängig machen.`,
      it: `Tutte le regate salvate (${racesCount}) verranno eliminate. Non si può annullare.`,
    },
  );

  const exportEmptyTitle = tp(
    'Пока нечего экспортировать',
    'Nothing to export yet',
    'Na razie nie ma czego eksportować',
    {
      es: 'Aún no hay nada que exportar',
      fr: 'Rien à exporter pour l\'instant',
      de: 'Noch nichts zu exportieren',
      it: 'Ancora niente da esportare',
    },
  );

  const exportEmptyBody = tp(
    'Сначала закончи хотя бы одну гонку.',
    'Finish at least one race first.',
    'Najpierw ukończ przynajmniej jeden wyścig.',
    {
      es: 'Termina al menos una regata primero.',
      fr: 'Termine d\'abord au moins une course.',
      de: 'Beende zuerst mindestens ein Rennen.',
      it: 'Completa prima almeno una regata.',
    },
  );

  const okLabel = tp('OK', 'OK', 'OK', { es: 'OK', fr: 'OK', de: 'OK', it: 'OK' });

  const exportFailTitle = tp(
    'Не удалось экспортировать',
    'Export failed',
    'Eksport się nie udał',
    {
      es: 'Error al exportar',
      fr: 'Échec de l\'exportation',
      de: 'Export fehlgeschlagen',
      it: 'Esportazione non riuscita',
    },
  );

  const exportFailBody = tp(
    'Поделиться не получилось. Попробуй позже.',
    'Could not share the file. Try again later.',
    'Nie udało się udostępnić pliku. Spróbuj później.',
    {
      es: 'No se pudo compartir el archivo. Inténtalo más tarde.',
      fr: 'Impossible de partager le fichier. Réessaie plus tard.',
      de: 'Teilen fehlgeschlagen. Versuch es später noch einmal.',
      it: 'Condivisione non riuscita. Riprova più tardi.',
    },
  );

  const handleExport = async () => {
    if (racesCount === 0) {
      Alert.alert(exportEmptyTitle, exportEmptyBody, [{ text: okLabel }]);
      return;
    }
    const payload = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      app: 'Week to Regatta',
      version: Constants.expoConfig?.version ?? 'dev',
      races,
    };
    try {
      await Share.share({
        title: 'Week to Regatta race history',
        message: JSON.stringify(payload, null, 2),
      });
    } catch {
      Alert.alert(exportFailTitle, exportFailBody, [{ text: okLabel }]);
    }
  };

  const handleClearRaces = () => {
    if (racesCount === 0) {
      return;
    }
    Alert.alert(clearRacesConfirmTitle, clearRacesConfirmBody, [
      { text: cancelLabel, style: 'cancel' },
      {
        text: clearLabel,
        style: 'destructive',
        onPress: () => { void clearRaces(); },
      },
    ]);
  };

  // ----- bootcamp -----

  const bootcampRowLabel = tp(
    'Прогресс Bootcamp',
    'Bootcamp progress',
    'Postęp w Bootcampie',
    {
      es: 'Progreso del Bootcamp',
      fr: 'Progression du Bootcamp',
      de: 'Bootcamp-Fortschritt',
      it: 'Progressi del Bootcamp',
    },
  );

  const bootcampCountLabel = tp(
    `${lessonsDone} из ${totalLessons} уроков`,
    `${lessonsDone} of ${totalLessons} lessons complete`,
    `${lessonsDone} z ${totalLessons} lekcji`,
    {
      es: `${lessonsDone} de ${totalLessons} lecciones`,
      fr: `${lessonsDone} sur ${totalLessons} leçons`,
      de: `${lessonsDone} von ${totalLessons} Lektionen`,
      it: `${lessonsDone} su ${totalLessons} lezioni`,
    },
  );

  const resetProgressLabel = tp('Сбросить прогресс', 'Reset progress', 'Zresetuj postęp', {
    es: 'Reiniciar progreso',
    fr: 'Réinitialiser',
    de: 'Fortschritt zurücksetzen',
    it: 'Azzera i progressi',
  });

  const resetBootcampConfirmTitle = tp(
    'Сбросить Bootcamp?',
    'Reset Bootcamp?',
    'Zresetować Bootcamp?',
    {
      es: '¿Reiniciar el Bootcamp?',
      fr: 'Réinitialiser le Bootcamp ?',
      de: 'Bootcamp zurücksetzen?',
      it: 'Azzerare il Bootcamp?',
    },
  );

  const resetBootcampConfirmBody = tp(
    'Все отметки уроков будут стерты.',
    'All lesson completion ticks will be cleared.',
    'Wszystkie oznaczenia ukończonych lekcji znikną.',
    {
      es: 'Se borrarán todas las marcas de lecciones completadas.',
      fr: 'Toutes les coches des leçons terminées seront effacées.',
      de: 'Alle Häkchen bei den Lektionen werden gelöscht.',
      it: 'Tutte le spunte delle lezioni verranno cancellate.',
    },
  );

  const handleResetBootcamp = () => {
    Alert.alert(resetBootcampConfirmTitle, resetBootcampConfirmBody, [
      { text: cancelLabel, style: 'cancel' },
      {
        text: resetProgressLabel,
        style: 'destructive',
        onPress: () => {
          // The hook does not expose a reset; clear the storage rows
          // directly. The next mount will re-hydrate as empty.
          void AsyncStorage.multiRemove([...BOOTCAMP_PROGRESS_KEYS, QUIZ_RESULTS_KEY]);
        },
      },
    ]);
  };

  // ----- checklist -----

  const checklistRowLabel = tp(
    'Прогресс чек-листа',
    'Checklist progress',
    'Postęp checklisty',
    {
      es: 'Progreso de la lista',
      fr: 'Progression de la liste',
      de: 'Checklisten-Fortschritt',
      it: 'Progressi della checklist',
    },
  );

  const checklistCountLabel = tp(
    `${checklistCount} из ${totalChecklistItems} пунктов`,
    `${checklistCount} of ${totalChecklistItems} items checked`,
    `${checklistCount} z ${totalChecklistItems} pozycji`,
    {
      es: `${checklistCount} de ${totalChecklistItems} puntos`,
      fr: `${checklistCount} sur ${totalChecklistItems} points`,
      de: `${checklistCount} von ${totalChecklistItems} Punkten`,
      it: `${checklistCount} su ${totalChecklistItems} voci`,
    },
  );

  const resetChecklistConfirmTitle = tp(
    'Сбросить чек-лист?',
    'Reset checklist?',
    'Zresetować checklistę?',
    {
      es: '¿Reiniciar la lista?',
      fr: 'Réinitialiser la liste ?',
      de: 'Checkliste zurücksetzen?',
      it: 'Azzerare la checklist?',
    },
  );

  const resetChecklistConfirmBody = tp(
    'Все отметки удалятся, текст останется.',
    'All ticks will be cleared. The content stays.',
    'Wszystkie zaznaczenia znikną, a treść zostanie.',
    {
      es: 'Se borrarán todas las marcas. El contenido se mantiene.',
      fr: 'Toutes les coches seront effacées. Le contenu reste.',
      de: 'Alle Häkchen werden gelöscht. Der Inhalt bleibt.',
      it: 'Tutte le spunte verranno cancellate. Il testo resta.',
    },
  );

  // touch the helper so unused-import lint stays clean for downstream
  void itemKey;

  const resetLabel = tp('Сбросить', 'Reset', 'Zresetuj', {
    es: 'Reiniciar',
    fr: 'Réinitialiser',
    de: 'Zurücksetzen',
    it: 'Azzera',
  });

  const handleResetChecklist = () => {
    Alert.alert(resetChecklistConfirmTitle, resetChecklistConfirmBody, [
      { text: cancelLabel, style: 'cancel' },
      {
        text: resetLabel,
        style: 'destructive',
        onPress: () => { resetChecklist(); },
      },
    ]);
  };

  // ----- clear-all -----

  const clearAllLabel = tp(
    'Очистить все данные',
    'Clear all data',
    'Wyczyść wszystkie dane',
    {
      es: 'Borrar todos los datos',
      fr: 'Effacer toutes les données',
      de: 'Alle Daten löschen',
      it: 'Cancella tutti i dati',
    },
  );

  const clearAllHint = tp(
    'Сотрет язык, прогресс, единицы и историю.',
    'Wipes language, progress, units, and history.',
    'Usuwa język, postęp, jednostki i historię.',
    {
      es: 'Borra idioma, progreso, unidades e historial.',
      fr: 'Supprime la langue, la progression, les unités et l\'historique.',
      de: 'Löscht Sprache, Fortschritt, Einheiten und Verlauf.',
      it: 'Cancella lingua, progressi, unità e storico.',
    },
  );

  const clearAllStep1Title = tp(
    'Удалить все данные?',
    'Clear all data?',
    'Usunąć wszystkie dane?',
    {
      es: '¿Borrar todos los datos?',
      fr: 'Effacer toutes les données ?',
      de: 'Alle Daten löschen?',
      it: 'Cancellare tutti i dati?',
    },
  );

  const clearAllStep1Body = tp(
    'Будут стерты прогресс, история гонок, единицы измерения и язык.',
    'Will erase progress, race history, unit preferences, and language.',
    'Zostaną usunięte: postęp, historia wyścigów, jednostki i język.',
    {
      es: 'Se borrarán el progreso, el historial de regatas, las unidades y el idioma.',
      fr: 'La progression, l\'historique des courses, les unités et la langue seront effacés.',
      de: 'Fortschritt, Rennverlauf, Einheiten und Sprache werden gelöscht.',
      it: 'Verranno cancellati progressi, storico delle regate, unità e lingua.',
    },
  );

  const continueLabel = tp('Продолжить', 'Continue', 'Kontynuuj', {
    es: 'Continuar',
    fr: 'Continuer',
    de: 'Weiter',
    it: 'Continua',
  });

  const clearAllStep2Title = tp(
    'Это нельзя отменить',
    'This cannot be undone',
    'Tego nie da się cofnąć',
    {
      es: 'Esto no se puede deshacer',
      fr: 'Cette action est irréversible',
      de: 'Das lässt sich nicht rückgängig machen',
      it: 'Non si può annullare',
    },
  );

  const clearAllStep2Body = tp(
    'Тапни «Удалить все», чтобы подтвердить.',
    'Tap "Delete all" to confirm.',
    'Stuknij "Usuń wszystko", aby potwierdzić.',
    {
      es: 'Toca "Borrar todo" para confirmar.',
      fr: 'Touche "Tout effacer" pour confirmer.',
      de: 'Tippe auf "Alles löschen", um zu bestätigen.',
      it: 'Tocca "Elimina tutto" per confermare.',
    },
  );

  const deleteAllLabel = tp('Удалить все', 'Delete all', 'Usuń wszystko', {
    es: 'Borrar todo',
    fr: 'Tout effacer',
    de: 'Alles löschen',
    it: 'Elimina tutto',
  });

  const clearAllDoneTitle = tp('Готово', 'Done', 'Gotowe', {
    es: 'Listo',
    fr: 'Terminé',
    de: 'Fertig',
    it: 'Fatto',
  });

  const clearAllDoneBody = tp(
    'Все локальные данные приложения удалены.',
    'All local app data has been removed.',
    'Wszystkie lokalne dane aplikacji zostały usunięte.',
    {
      es: 'Se eliminaron todos los datos locales de la app.',
      fr: 'Toutes les données locales de l\'app ont été supprimées.',
      de: 'Alle lokalen App-Daten wurden entfernt.',
      it: 'Tutti i dati locali dell\'app sono stati rimossi.',
    },
  );
  const clearAllErrorTitle = tp('Очистка не подтверждена', 'Clear not confirmed', 'Usunięcie niepotwierdzone', {
    es: 'Borrado sin confirmar', fr: 'Suppression non confirmée', de: 'Löschen nicht bestätigt', it: 'Eliminazione non confermata',
  });
  const clearAllErrorBody = tp(
    'Не удалось подтвердить удаление всех данных. Перезапусти приложение и повтори попытку.',
    'Could not confirm removal of all data. Restart the app and try again.',
    'Nie udało się potwierdzić usunięcia wszystkich danych. Uruchom aplikację ponownie i spróbuj jeszcze raz.', {
      es: 'No se pudo confirmar el borrado de todos los datos. Reinicia la app e inténtalo de nuevo.',
      fr: "Impossible de confirmer la suppression de toutes les données. Redémarre l'app et réessaie.",
      de: 'Das Löschen aller Daten konnte nicht bestätigt werden. App neu starten und erneut versuchen.',
      it: "Impossibile confermare l'eliminazione di tutti i dati. Riavvia l'app e riprova.",
    },
  );

  const handleClearAll = () => {
    Alert.alert(clearAllStep1Title, clearAllStep1Body, [
      { text: cancelLabel, style: 'cancel' },
      {
        text: continueLabel,
        onPress: () => {
          Alert.alert(clearAllStep2Title, clearAllStep2Body, [
            { text: cancelLabel, style: 'cancel' },
            {
              text: deleteAllLabel,
              style: 'destructive',
              onPress: () => { void wipeAllRegattaKeys(clearAllDoneTitle, clearAllDoneBody, okLabel, clearAllErrorTitle, clearAllErrorBody); },
            },
          ]);
        },
      },
    ]);
  };

  return (
    <View style={styles.privacyList}>
      <Card style={styles.privacyCard} accessibilityLabel={racesRowLabel}>
        <View style={styles.dataHeader}>
          <View style={styles.privacyText}>
            <Text variant="subtitle">{racesRowLabel}</Text>
            <Text variant="caption" style={styles.privacyHint}>
              {racesReady ? racesCountLabel : '...'}
            </Text>
          </View>
        </View>
        <View style={styles.dataActions}>
          <View style={styles.dataActionHalf}>
            <Button
              onPress={() => { void handleExport(); }}
              variant="secondary"
              disabled={!racesReady || racesCount === 0}
            >
              {exportLabel}
            </Button>
          </View>
          <View style={styles.dataActionHalf}>
            <Button
              onPress={handleClearRaces}
              variant="ghost"
              disabled={!racesReady || racesCount === 0}
            >
              {clearLabel}
            </Button>
          </View>
        </View>
      </Card>

      <Card style={styles.privacyCard} accessibilityLabel={bootcampRowLabel}>
        <View style={styles.dataHeader}>
          <View style={styles.privacyText}>
            <Text variant="subtitle">{bootcampRowLabel}</Text>
            <Text variant="caption" style={styles.privacyHint}>
              {bootcampReady ? bootcampCountLabel : '...'}
            </Text>
          </View>
        </View>
        <View style={styles.dataActions}>
          <Button
            onPress={handleResetBootcamp}
            variant="ghost"
            disabled={!bootcampReady || (lessonsDone === 0 && bootcampViewed.size === 0 && Object.keys(quizResults).length === 0)}
          >
            {resetProgressLabel}
          </Button>
        </View>
      </Card>

      <Card style={styles.privacyCard} accessibilityLabel={checklistRowLabel}>
        <View style={styles.dataHeader}>
          <View style={styles.privacyText}>
            <Text variant="subtitle">{checklistRowLabel}</Text>
            <Text variant="caption" style={styles.privacyHint}>
              {checklistReady ? checklistCountLabel : '...'}
            </Text>
          </View>
        </View>
        <View style={styles.dataActions}>
          <Button
            onPress={handleResetChecklist}
            variant="ghost"
            disabled={!checklistReady || checklistCount === 0}
          >
            {resetLabel}
          </Button>
        </View>
      </Card>

      <Card
        style={[styles.privacyCard, styles.dangerCard]}
        accessibilityLabel={clearAllLabel}
      >
        <View style={styles.dataHeader}>
          <View style={styles.privacyText}>
            <Text variant="subtitle" style={styles.dangerLabel}>
              {clearAllLabel}
            </Text>
            <Text variant="caption" style={styles.privacyHint}>
              {clearAllHint}
            </Text>
          </View>
        </View>
        <View style={styles.dataActions}>
          <Button onPress={handleClearAll} variant="ghost">
            {clearAllLabel}
          </Button>
        </View>
      </Card>
    </View>
  );
}

/**
 * Removes every AsyncStorage key with the `regatta.` prefix except the
 * analytics choice. Wiping that row would turn an opted-out user's analytics
 * back on at the next launch (the default is on). We do not call PostHog
 * `reset()` either: it clears the stored opt-out and resumes capture.
 * Best-effort: any individual key that fails to remove is ignored so a single
 * bad row does not abort the wipe.
 */
async function wipeAllRegattaKeys(
  doneTitle: string,
  doneBody: string,
  okLabel: string,
  errorTitle: string,
  errorBody: string,
): Promise<void> {
  try {
    await clearNativeRegattaData();
  } catch {
    Alert.alert(errorTitle, errorBody, [{ text: okLabel }]);
    return;
  }
  Alert.alert(doneTitle, doneBody, [{ text: okLabel }]);
}

// ---------------------------------------------------------------------------
//  Privacy modal (unchanged from sprint 1)
// ---------------------------------------------------------------------------

interface PrivacyModalProps {
  visible: boolean;
  onClose: () => void;
}

function PrivacyModal({ visible, onClose }: PrivacyModalProps) {
  const { tp, tl } = useI18n();

  const heading = tp(
    'Политика конфиденциальности',
    'Privacy policy',
    'Polityka prywatności',
    {
      es: 'Política de privacidad',
      fr: 'Politique de confidentialité',
      de: 'Datenschutzerklärung',
      it: 'Informativa sulla privacy',
    },
  );

  const closeLabel = tp('Закрыть', 'Close', 'Zamknij', {
    es: 'Cerrar',
    fr: 'Fermer',
    de: 'Schließen',
    it: 'Chiudi',
  });

  const intro = tp(
    'Week to Regatta уважает твою приватность. Приложение не отслеживает тебя между сервисами и не собирает данные, которые тебя идентифицируют.',
    'Week to Regatta respects your privacy. The app does not track you across services and does not collect data that identifies you personally.',
    'Week to Regatta szanuje twoją prywatność. Aplikacja nie śledzi cię między usługami i nie zbiera danych, które pozwalają cię zidentyfikować.',
    {
      es: 'Week to Regatta respeta tu privacidad. La app no te rastrea entre servicios y no recopila datos que te identifiquen personalmente.',
      fr: 'Week to Regatta respecte ta vie privée. L\'application ne te suit pas d\'un service à l\'autre et ne collecte aucune donnée permettant de t\'identifier.',
      de: 'Week to Regatta respektiert deine Privatsphäre. Die App verfolgt dich nicht über Dienste hinweg und sammelt keine Daten, die dich persönlich identifizieren.',
      it: 'Week to Regatta rispetta la tua privacy. L\'app non ti traccia tra servizi diversi e non raccoglie dati che possano identificarti.',
    },
  );

  // Honest disclosure of the anonymous PostHog product analytics that the app
  // actually ships (key in app.json -> analyticsEnabled true). Matches the
  // ASC App Privacy label "Data Collected: Analytics / Product Interaction,
  // not linked to identity, not used for tracking" and NSPrivacyTracking=false.
  const noAnalytics = tp(
    'Приложение отправляет анонимную продуктовую аналитику в PostHog: просмотры экранов и ключевые события (например, старт и финиш гонки), помеченные языком и версией приложения. Эти данные не привязаны к твоей личности и никогда не используются для межсервисного трекинга.',
    'The app sends anonymous product analytics to PostHog: screen views and key events (such as race start and finish), tagged with your app language and version. This data is not linked to your identity and is never used for cross-app tracking.',
    'Aplikacja wysyła anonimowe dane analityczne do PostHog: odsłony ekranów i kluczowe zdarzenia (np. start i metę wyścigu), oznaczone językiem i wersją aplikacji. Te dane nie są powiązane z twoją tożsamością i nigdy nie służą do śledzenia między aplikacjami.',
    {
      es: 'La app envía analítica de producto anónima a PostHog: pantallas vistas y eventos clave (como la salida y la llegada de una regata), etiquetados con el idioma y la versión de la app. Estos datos no se vinculan a tu identidad y nunca se usan para rastrearte entre apps.',
      fr: 'L\'application envoie des statistiques d\'usage anonymes à PostHog : écrans consultés et événements clés (comme le départ et l\'arrivée d\'une course), associés à la langue et à la version de l\'app. Ces données ne sont pas liées à ton identité et ne servent jamais au suivi entre applications.',
      de: 'Die App sendet anonyme Produktanalysen an PostHog: Bildschirmaufrufe und wichtige Ereignisse (z. B. Start und Zieldurchgang eines Rennens), versehen mit App-Sprache und -Version. Diese Daten sind nicht mit deiner Identität verknüpft und werden nie für App-übergreifendes Tracking verwendet.',
      it: 'L\'app invia statistiche d\'uso anonime a PostHog: schermate visualizzate ed eventi chiave (come partenza e arrivo di una regata), contrassegnati con la lingua e la versione dell\'app. Questi dati non sono collegati alla tua identità e non vengono mai usati per il tracciamento tra app.',
    },
  );

  const localOnly = tp(
    'Прогресс по урокам и язык интерфейса хранятся только локально на твоем устройстве (AsyncStorage). Ты можешь очистить их в любой момент через системные настройки приложения.',
    'Lesson progress and your language preference live only locally on your device (AsyncStorage). You can clear them anytime via the system app settings.',
    'Postępy w lekcjach i wybrany język są zapisane wyłącznie lokalnie na twoim urządzeniu (AsyncStorage). Możesz je usunąć w dowolnej chwili w ustawieniach systemowych aplikacji.',
    {
      es: 'El progreso de las lecciones y el idioma de la interfaz se guardan solo en tu dispositivo (AsyncStorage). Puedes borrarlos cuando quieras desde los ajustes del sistema.',
      fr: 'La progression des leçons et la langue de l\'interface sont stockées uniquement sur ton appareil (AsyncStorage). Tu peux les effacer à tout moment dans les réglages système de l\'app.',
      de: 'Lernfortschritt und Spracheinstellung werden ausschließlich lokal auf deinem Gerät gespeichert (AsyncStorage). Du kannst sie jederzeit über die Systemeinstellungen der App löschen.',
      it: 'I progressi delle lezioni e la lingua dell\'interfaccia restano solo in locale sul tuo dispositivo (AsyncStorage). Puoi cancellarli in qualsiasi momento dalle impostazioni di sistema dell\'app.',
    },
  );

  // What leaves the device over the network. Keep in step with the network
  // list in mobile/asc-metadata/PRIVACY_POLICY.md: gallery and course pages
  // (weektoregatta.com), video thumbnails (img.youtube.com), Ask and the AI
  // coach (our /api/ai-chat and /api/coach, answered by OpenAI), online voice
  // answers (/api/radio-transcribe and /api/radio-voice). Build 59 bundled SRC
  // recognition, typed Sternik and solo coaching stay local. Website oral voice and
  // the live multiplayer room (nickname shown to the room, result stored with
  // the nickname and the random session id).
  const network = tp(
    "С версии 1.7.0, сборка 59, встроенный SRC распознает английские передачи на устройстве при наличии модели; аудио не отправляется и не сохраняется. При отсутствии модели можно проверить введенный текст офлайн. Одиночная гонка и ее разбор тоже локальны. Встроенный Sternik работает офлайн на польском; ответы для устной практики вводятся текстом, без микрофона. Галерея и онлайн-курсы используют weektoregatta.com, превью видео - YouTube. Вопросы в «Спросить», голосовые ответы в онлайн-рации и устной практике sternik на сайте идут через наш сервер в OpenAI. В старых сборках так же работает AI-разбор гонки и распознавание SRC. В мультиплеере участники видят твой ник, а результат хранится с ним и случайным идентификатором сессии.",
    "From version 1.7.0, build 59, bundled SRC recognizes English transmissions on device when a model is available; audio is not sent or saved. Without a model you can check typed text offline. Solo racing and its review are also local. Bundled Sternik works offline in Polish; oral-practice answers are typed, without the microphone. Gallery and online courses use weektoregatta.com, video thumbnails use YouTube. Ask questions, online radio voice answers and website sternik oral answers go through our server to OpenAI. Older builds also use it for AI race review and SRC recognition. In multiplayer, participants see your nickname and the result is stored with it and a random session id.",
    "Od wersji 1.7.0, kompilacja 59, wbudowany SRC rozpoznaje angielskie komunikaty na urządzeniu, jeśli jest dostępny model; dźwięk nie jest wysyłany ani zapisywany. Bez modelu można sprawdzić wpisany tekst offline. Wyścig solo i jego analiza też są lokalne. Wbudowany Sternik działa offline po polsku; odpowiedzi w treningu ustnym wpisujesz, bez mikrofonu. Galeria i kursy online korzystają z weektoregatta.com, miniatury filmów z YouTube. Pytania w Zapytaj, głos w radiu online i internetowe odpowiedzi ustne na sternika trafiają przez nasz serwer do OpenAI. Starsze kompilacje używają go także do analizy AI wyścigu i rozpoznawania SRC. W multiplayerze uczestnicy widzą twój nick, a wynik jest zapisany z nim i losowym identyfikatorem sesji.",
    {
      es: "Desde la versión 1.7.0, compilación 59, el SRC integrado reconoce transmisiones en inglés en el dispositivo si hay un modelo disponible; el audio no se envía ni se guarda. Sin modelo puedes comprobar texto escrito sin conexión. La regata individual y su análisis también son locales. Sternik integrado funciona sin conexión en polaco; las respuestas de práctica oral se escriben, sin micrófono. La galería y los cursos en línea usan weektoregatta.com; las miniaturas, YouTube. Las preguntas de Preguntar, las respuestas de voz de la radio en línea y las orales de sternik en el sitio web pasan por nuestro servidor hasta OpenAI. Las compilaciones anteriores también lo usan para el análisis de regata con IA y el reconocimiento SRC. En multijugador, los participantes ven tu apodo y el resultado se guarda con él y un identificador de sesión aleatorio.",
      fr: "À partir de la version 1.7.0, build 59, le SRC intégré reconnaît les transmissions en anglais sur l'appareil si un modèle est disponible ; l'audio n'est ni envoyé ni enregistré. Sans modèle, tu peux vérifier un texte saisi hors ligne. La course solo et son analyse sont aussi locales. Sternik intégré fonctionne hors ligne en polonais ; les réponses aux exercices oraux sont saisies, sans microphone. La galerie et les cours en ligne utilisent weektoregatta.com, les miniatures vidéo YouTube. Les questions de Demander, les réponses vocales de la radio en ligne et les réponses orales sternik du site passent par notre serveur jusqu'à OpenAI. Les anciens builds l'utilisent aussi pour l'analyse IA de course et la reconnaissance SRC. En multijoueur, les participants voient ton pseudo et le résultat est conservé avec lui et un identifiant de session aléatoire.",
      de: "Ab Version 1.7.0, Build 59, erkennt der integrierte SRC-Kurs englische Funksprüche auf dem Gerät, wenn ein Modell verfügbar ist; das Audio wird weder gesendet noch gespeichert. Ohne Modell kannst du eingegebenen Text offline prüfen. Solorennen und Auswertung laufen ebenfalls lokal. Der integrierte Sternik-Kurs läuft offline auf Polnisch; Antworten für die mündliche Prüfung werden ohne Mikrofon eingetippt. Galerie und Online-Kurse nutzen weektoregatta.com, Videovorschauen YouTube. Fragen im Assistenten, Sprachantworten im Online-Funktrainer und mündliche sternik-Antworten auf der Website gehen über unseren Server an OpenAI. Ältere Builds nutzen es auch für KI-Rennauswertung und SRC-Erkennung. Im Mehrspielermodus sehen die Teilnehmer deinen Spitznamen; das Ergebnis wird damit und mit einer zufälligen Sitzungs-ID gespeichert.",
      it: "Dalla versione 1.7.0, build 59, il SRC integrato riconosce le trasmissioni in inglese sul dispositivo se è disponibile un modello; l'audio non viene inviato né salvato. Senza modello puoi verificare un testo scritto offline. Anche la regata in solitaria e la sua analisi sono locali. Sternik integrato funziona offline in polacco; le risposte delle esercitazioni orali vengono scritte, senza microfono. Galleria e corsi online usano weektoregatta.com, le anteprime video YouTube. Le domande in Chiedi, le risposte vocali della radio online e quelle orali sternik sul sito passano dal nostro server a OpenAI. Le build precedenti lo usano anche per l'analisi IA della regata e il riconoscimento SRC. In multiplayer, i partecipanti vedono il tuo nickname e il risultato viene conservato con esso e un identificativo di sessione casuale.",
    },
  );

  // The Ads section (Settings -> Ads, from 1.7.1). Keep in step with the "Ads"
  // section of mobile/asc-metadata/PRIVACY_POLICY.md and the iPhone box of
  // src/app/privacy/page.tsx. Shown only in builds that have the section.
  const ads = tl({
    ru: 'Реклама есть только в разделе Ads в конце Настроек. Запрос уходит, только когда ты открываешь экран формата: через VOX SDK 1 компании Hybrid Adtech к Hybrid SSP. Он содержит идентификатор рекламного места, идентификатор приложения (com.icoffio.regatta, также в виде веб-адреса на его основе), тип, производителя и модель устройства, систему и ее версию, размер экрана, язык приложения и смещение часового пояса; IP-адрес сервер видит, как при любом соединении. Рекламного идентификатора (IDFA), имени и контактов в запросе нет, отслеживания нет. Реклама не персонализирована. Переключатель аналитики эти запросы не затрагивает.',
    en: 'Ads appear only in the Ads section at the end of Settings. A request is sent only when you open a format screen, through VOX SDK 1 by Hybrid Adtech to Hybrid SSP. It carries the ad placement id, the app identifier (com.icoffio.regatta, also as a web address made from it), device type, manufacturer and model, operating system and version, screen size, app language and time-zone offset; the server sees the IP address, as with any connection. No advertising identifier (IDFA), no name or contact details, no tracking. The ads are not personalised. The analytics switch does not cover these requests.',
    pl: 'Reklamy są tylko w sekcji Ads na końcu Ustawień. Żądanie wychodzi tylko wtedy, gdy otworzysz ekran formatu: przez VOX SDK 1 firmy Hybrid Adtech do Hybrid SSP. Zawiera identyfikator miejsca reklamowego, identyfikator aplikacji (com.icoffio.regatta, także jako adres internetowy utworzony na jego podstawie), typ, producenta i model urządzenia, system i jego wersję, rozmiar ekranu, język aplikacji i przesunięcie strefy czasowej; adres IP serwer widzi jak przy każdym połączeniu. Bez identyfikatora reklamowego (IDFA), imienia i danych kontaktowych, bez śledzenia. Reklamy nie są spersonalizowane. Przełącznik analityki nie obejmuje tych żądań.',
    es: 'Solo hay anuncios en la sección Ads, al final de Ajustes. La solicitud solo se envía cuando abres la pantalla de un formato, a través de VOX SDK 1 de Hybrid Adtech a Hybrid SSP. Lleva el identificador del espacio publicitario, el identificador de la app (com.icoffio.regatta, también como dirección web creada a partir de él), el tipo, el fabricante y el modelo del dispositivo, el sistema y su versión, el tamaño de pantalla, el idioma de la app y la diferencia de zona horaria; el servidor ve la dirección IP, como en cualquier conexión. Sin identificador de publicidad (IDFA), sin nombre ni contacto, sin seguimiento. Los anuncios no son personalizados. El interruptor de analítica no afecta a estas solicitudes.',
    fr: "La publicité n'apparaît que dans la section Ads, à la fin des Réglages. Une requête ne part que lorsque tu ouvres l'écran d'un format, via VOX SDK 1 de Hybrid Adtech vers Hybrid SSP. Elle contient l'identifiant de l'emplacement publicitaire, l'identifiant de l'app (com.icoffio.regatta, aussi sous la forme d'une adresse web construite à partir de celui-ci), le type, le fabricant et le modèle de l'appareil, le système et sa version, la taille de l'écran, la langue de l'app et le décalage horaire ; le serveur voit l'adresse IP, comme pour toute connexion. Pas d'identifiant publicitaire (IDFA), ni nom ni coordonnées, aucun suivi. Les publicités ne sont pas personnalisées. Le bouton des statistiques ne concerne pas ces requêtes.",
    de: 'Werbung gibt es nur im Bereich Ads am Ende der Einstellungen. Eine Anfrage geht nur raus, wenn du den Bildschirm eines Formats öffnest, über VOX SDK 1 von Hybrid Adtech an Hybrid SSP. Sie enthält die ID des Werbeplatzes, die App-ID (com.icoffio.regatta, auch als daraus gebildete Webadresse), Typ, Hersteller und Modell des Geräts, System und Version, Bildschirmgröße, App-Sprache und Zeitzonenversatz; der Server sieht die IP-Adresse wie bei jeder Verbindung. Keine Werbe-ID (IDFA), kein Name, keine Kontaktdaten, kein Tracking. Die Werbung ist nicht personalisiert. Der Analyse-Schalter betrifft diese Anfragen nicht.',
    it: "La pubblicità compare solo nella sezione Ads, alla fine delle Impostazioni. Una richiesta parte solo quando apri la schermata di un formato, tramite VOX SDK 1 di Hybrid Adtech verso Hybrid SSP. Contiene l'identificativo dello spazio pubblicitario, l'identificativo dell'app (com.icoffio.regatta, anche come indirizzo web ricavato da esso), tipo, produttore e modello del dispositivo, sistema e versione, dimensioni dello schermo, lingua dell'app e differenza di fuso orario; il server vede l'indirizzo IP, come in ogni connessione. Nessun identificativo pubblicitario (IDFA), nessun nome o contatto, nessun tracciamento. Gli annunci non sono personalizzati. L'interruttore delle statistiche non riguarda queste richieste.",
  });

  const webNote = tp(
    'У сайта weektoregatta.com есть собственный раздел приватности. Мобильное приложение использует те же базовые принципы.',
    'The website weektoregatta.com has its own privacy section. The mobile app uses the same baseline.',
    'Strona weektoregatta.com ma własną sekcję o prywatności. Aplikacja mobilna stosuje te same zasady.',
    {
      es: 'El sitio weektoregatta.com tiene su propia sección de privacidad. La app móvil sigue los mismos principios.',
      fr: 'Le site weektoregatta.com a sa propre section confidentialité. L\'application mobile applique les mêmes principes.',
      de: 'Die Website weektoregatta.com hat einen eigenen Datenschutzbereich. Die mobile App folgt denselben Grundsätzen.',
      it: 'Il sito weektoregatta.com ha una propria sezione sulla privacy. L\'app mobile segue gli stessi principi.',
    },
  );

  const contact = tp(
    `Вопросы по приватности: ${SUPPORT_EMAIL}.`,
    `Privacy questions: ${SUPPORT_EMAIL}.`,
    `Pytania o prywatność: ${SUPPORT_EMAIL}.`,
    {
      es: `Preguntas sobre privacidad: ${SUPPORT_EMAIL}.`,
      fr: `Questions sur la confidentialité : ${SUPPORT_EMAIL}.`,
      de: `Datenschutzfragen: ${SUPPORT_EMAIL}.`,
      it: `Domande sulla privacy: ${SUPPORT_EMAIL}.`,
    },
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      transparent
      statusBarTranslucent
    >
      <View style={privacyStyles.backdrop}>
        <View style={privacyStyles.sheet}>
          <View style={privacyStyles.header}>
            <Text variant="title">{heading}</Text>
            <Pressable
              onPress={onClose}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={closeLabel}
              style={({ pressed }) => [
                privacyStyles.closeBtn,
                pressed && privacyStyles.closePressed,
              ]}
            >
              <Text variant="accent">{closeLabel}</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={privacyStyles.body}>
            <Text variant="body" style={privacyStyles.para}>{intro}</Text>
            <Text variant="body" style={privacyStyles.para}>{noAnalytics}</Text>
            <Text variant="body" style={privacyStyles.para}>{localOnly}</Text>
            <Text variant="body" style={privacyStyles.para}>{network}</Text>
            {ADS_DEMO_ENABLED ? <Text variant="body" style={privacyStyles.para}>{ads}</Text> : null}
            <Text variant="body" style={privacyStyles.para}>{webNote}</Text>
            <Text variant="caption" style={privacyStyles.contact}>{contact}</Text>
          </ScrollView>
          <View style={privacyStyles.footer}>
            <Button onPress={onClose} variant="secondary">{closeLabel}</Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  versionFooter: {
    textAlign: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
    fontSize: 12,
    opacity: 0.7,
  },
  scroll: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.2,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  sectionLabelGap: {
    marginTop: spacing.xl,
  },
  langList: {
    gap: spacing.sm,
  },
  aboutCard: {
    paddingVertical: spacing.md,
  },
  aboutWordmark: {
    marginBottom: 4,
  },
  aboutLine: {
    marginTop: 2,
  },
  langCard: {
    paddingVertical: spacing.md,
  },
  langCardSelected: {
    borderColor: colors.accentCyan,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  langText: {
    flex: 1,
  },
  check: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 1,
  },
  privacyList: {
    gap: spacing.sm,
  },
  privacyCard: {
    paddingVertical: spacing.md,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  privacyText: {
    flex: 1,
    paddingRight: spacing.md,
  },
  privacyHint: {
    marginTop: 2,
  },
  modeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  modeOption: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderCyanFaint,
    backgroundColor: colors.bgSecondary,
  },
  modeOptionSelected: {
    borderColor: colors.accentCyan,
  },
  chevron: {
    fontSize: 18,
    fontWeight: '700',
  },
  unitChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceCyanFaint,
    borderWidth: 1,
    borderColor: colors.borderCyanSoft,
  },
  unitChipLabel: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  dataHeader: {
    marginBottom: spacing.sm,
  },
  dataActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dataActionHalf: {
    flex: 1,
  },
  dangerCard: {
    borderColor: 'rgba(179, 38, 30, 0.35)',
    marginTop: spacing.md,
  },
  dangerLabel: {
    color: colors.danger,
  },
});

const privacyStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 50, 71, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.bgSecondary,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderColor: colors.borderCyanFaint,
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    maxHeight: '92%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  closeBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
  },
  closePressed: {
    opacity: 0.7,
  },
  body: {
    paddingBottom: spacing.lg,
  },
  para: {
    marginBottom: spacing.md,
  },
  contact: {
    marginTop: spacing.sm,
  },
  footer: {
    marginTop: spacing.sm,
  },
});
