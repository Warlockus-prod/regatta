import * as Application from 'expo-application';
import { useEffect } from 'react';
import { Alert, Linking, Platform } from 'react-native';
import { AnalyticsEvent } from '../analytics/events';
import { useAnalytics } from '../analytics/use-analytics';
import { appDistribution } from '../analytics/distribution';
import { useI18n } from '../i18n/context';
import { fetchUpdateManifest, readDismissed, rememberDismissed, shouldOffer } from './android-update';

const START_DELAY_MS = 4000;
let checkedThisLaunch = false;

/**
 * Once per launch, a few seconds after start: the Android APK asks the site for the newest
 * APK and offers the download (android-update.ts). Nothing on iOS or in a Google Play build,
 * where the store updates the app.
 */
export function AndroidUpdateCheck() {
  const { tl } = useI18n();
  const { capture } = useAnalytics();

  useEffect(() => {
    if (Platform.OS !== 'android' || appDistribution() !== 'android-apk' || checkedThisLaunch) return;
    checkedThisLaunch = true;
    let alive = true;
    const timer = setTimeout(() => {
      void (async () => {
        const manifest = await fetchUpdateManifest();
        const current = Number(Application.nativeBuildVersion);
        if (!alive || !manifest || !shouldOffer(manifest, current, await readDismissed(), Date.now())) return;
        const props = { update_from: current, update_to: manifest.versionCode };
        capture(AnalyticsEvent.AppUpdateOffered, props);
        Alert.alert(
          tl({ ru: 'Есть новая версия', en: 'A new version is out', pl: 'Jest nowa wersja', es: 'Hay una versión nueva', fr: 'Une nouvelle version est disponible', de: 'Eine neue Version ist da', it: 'È uscita una nuova versione' }),
          tl({
            ru: `Week to Regatta ${manifest.versionName}. Скачайте файл и установите его поверх этой версии: прогресс сохранится.`,
            en: `Week to Regatta ${manifest.versionName}. Download the file and install it over this version: your progress stays.`,
            pl: `Week to Regatta ${manifest.versionName}. Pobierz plik i zainstaluj go na tej wersji: postępy zostaną zachowane.`,
            es: `Week to Regatta ${manifest.versionName}. Descarga el archivo e instálalo sobre esta versión: tu progreso se conserva.`,
            fr: `Week to Regatta ${manifest.versionName}. Téléchargez le fichier et installez-le par-dessus cette version : votre progression est conservée.`,
            de: `Week to Regatta ${manifest.versionName}. Lade die Datei herunter und installiere sie über diese Version: Dein Fortschritt bleibt erhalten.`,
            it: `Week to Regatta ${manifest.versionName}. Scarica il file e installalo sopra questa versione: i tuoi progressi restano.`,
          }),
          [
            {
              text: tl({ ru: 'Позже', en: 'Later', pl: 'Później', es: 'Más tarde', fr: 'Plus tard', de: 'Später', it: 'Più tardi' }),
              style: 'cancel',
              onPress: () => void rememberDismissed(manifest.versionCode, Date.now()),
            },
            {
              text: tl({ ru: 'Скачать', en: 'Download', pl: 'Pobierz', es: 'Descargar', fr: 'Télécharger', de: 'Herunterladen', it: 'Scarica' }),
              onPress: () => {
                capture(AnalyticsEvent.AppUpdateOpened, props);
                void Linking.openURL(manifest.url).catch(() => undefined);
              },
            },
          ],
        );
      })();
    }, START_DELAY_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
    // Once per launch: the language of the dialog is the one at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
