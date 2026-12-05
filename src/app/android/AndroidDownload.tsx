'use client';

import Link from 'next/link';
import { useI18n } from '@/lib/i18n';
import { appStoreUrl, trackAppStoreClick } from '@/lib/funnel';

export type AndroidDownloadRelease = {
  versionName: string;
  versionCode: number;
  file: string;
  size: number;
  sha256: string;
  certSha256: string | null;
};

/** Groups of four hex digits, so a long fingerprint wraps and can be compared by eye. */
const grouped = (hex: string) => hex.toUpperCase().match(/.{1,4}/g)?.join(' ') ?? hex;

/**
 * Download page of the Android APK. The button is the page's one action (cyan); the
 * rest says how to install a file from outside Google Play, what it needs and how to
 * check that the file is ours. Seven languages through tl().
 */
export default function AndroidDownload({ release }: { release: AndroidDownloadRelease | null }) {
  const { tl } = useI18n();
  const megabytes = release ? Math.max(1, Math.round(release.size / 1048576)) : 0;
  const unit = tl({ ru: 'МБ', en: 'MB', pl: 'MB', es: 'MB', fr: 'Mo', de: 'MB', it: 'MB' });

  const steps = [
    tl({
      ru: 'Нажмите «Скачать APK» в браузере телефона и дождитесь конца загрузки.',
      en: 'Tap "Download APK" in your phone\'s browser and wait for the download to finish.',
      pl: 'Stuknij "Pobierz APK" w przeglądarce telefonu i poczekaj, aż plik się pobierze.',
      es: 'Toca "Descargar APK" en el navegador del teléfono y espera a que termine la descarga.',
      fr: 'Touchez "Télécharger l\'APK" dans le navigateur du téléphone et attendez la fin du téléchargement.',
      de: 'Tippe im Browser des Telefons auf "APK herunterladen" und warte, bis der Download fertig ist.',
      it: 'Tocca "Scarica APK" nel browser del telefono e attendi la fine del download.',
    }),
    tl({
      ru: 'Откройте файл. Android попросит разрешить браузеру установку неизвестных приложений: включите переключатель один раз.',
      en: 'Open the file. Android asks you to allow the browser to install unknown apps: turn the switch on once.',
      pl: 'Otwórz plik. Android poprosi o zgodę na instalowanie nieznanych aplikacji przez przeglądarkę: włącz przełącznik raz.',
      es: 'Abre el archivo. Android te pedirá permitir que el navegador instale apps desconocidas: activa el interruptor una vez.',
      fr: 'Ouvrez le fichier. Android demande d\'autoriser le navigateur à installer des applis inconnues : activez l\'option une fois.',
      de: 'Öffne die Datei. Android fragt, ob der Browser unbekannte Apps installieren darf: Schalter einmal einschalten.',
      it: 'Apri il file. Android chiede di consentire al browser di installare app sconosciute: attiva l\'interruttore una volta.',
    }),
    tl({
      ru: 'Если Google Play Защита предупредит о незнакомом приложении, нажмите «Подробнее», затем «Все равно установить». Новое приложение вне Google Play она пока не знает.',
      en: 'If Google Play Protect warns about an unknown app, tap "More details", then "Install anyway". It does not know a new app from outside Google Play yet.',
      pl: 'Jeśli Google Play Protect ostrzeże przed nieznaną aplikacją, stuknij "Więcej szczegółów", a potem "Zainstaluj mimo to". Nowej aplikacji spoza Google Play jeszcze nie zna.',
      es: 'Si Google Play Protect avisa de una app desconocida, toca "Más detalles" y luego "Instalar de todas formas". Todavía no conoce una app nueva de fuera de Google Play.',
      fr: 'Si Google Play Protect signale une appli inconnue, touchez "Plus de détails", puis "Installer quand même". Il ne connaît pas encore une nouvelle appli venue d\'ailleurs que Google Play.',
      de: 'Wenn Google Play Protect vor einer unbekannten App warnt, tippe auf "Weitere Details" und dann auf "Trotzdem installieren". Eine neue App von außerhalb von Google Play kennt es noch nicht.',
      it: 'Se Google Play Protect avvisa di un\'app sconosciuta, tocca "Altri dettagli" e poi "Installa comunque". Non conosce ancora una nuova app esterna a Google Play.',
    }),
    tl({
      ru: 'Откройте Week to Regatta, выберите язык, и можно учиться.',
      en: 'Open Week to Regatta, pick a language and start learning.',
      pl: 'Otwórz Week to Regatta, wybierz język i zacznij naukę.',
      es: 'Abre Week to Regatta, elige un idioma y empieza a aprender.',
      fr: 'Ouvrez Week to Regatta, choisissez une langue et commencez.',
      de: 'Öffne Week to Regatta, wähle eine Sprache und leg los.',
      it: 'Apri Week to Regatta, scegli una lingua e inizia.',
    }),
  ];

  return (
    <div className="page-enter max-w-3xl mx-auto px-5 sm:px-6 py-6 sm:py-10">
      <h1 className="text-3xl sm:text-4xl font-bold mb-3">
        {tl({ ru: 'Week to Regatta для Android', en: 'Week to Regatta for Android', pl: 'Week to Regatta na Androida', es: 'Week to Regatta para Android', fr: 'Week to Regatta pour Android', de: 'Week to Regatta für Android', it: 'Week to Regatta per Android' })}
      </h1>
      <p className="text-base leading-6 text-[var(--text-secondary)] mb-6">
        {tl({
          ru: 'Все курсы, тренажеры и гонка на Android-телефоне. Приложение ставится файлом с этого сайта, без Google Play, и само сообщает о новых версиях.',
          en: 'All courses, trainers and the race on an Android phone. The app installs from a file on this site, without Google Play, and tells you itself when a new version is out.',
          pl: 'Wszystkie kursy, trenażery i regaty na telefonie z Androidem. Aplikację instaluje się z pliku z tej strony, bez Google Play, a o nowych wersjach informuje sama.',
          es: 'Todos los cursos, simuladores y la regata en un teléfono Android. La app se instala desde un archivo de este sitio, sin Google Play, y avisa sola cuando hay una versión nueva.',
          fr: 'Tous les cours, les simulateurs et la régate sur un téléphone Android. L\'appli s\'installe depuis un fichier de ce site, sans Google Play, et signale elle-même les nouvelles versions.',
          de: 'Alle Kurse, Trainer und die Regatta auf einem Android-Telefon. Die App wird als Datei von dieser Website installiert, ohne Google Play, und meldet neue Versionen selbst.',
          it: 'Tutti i corsi, i simulatori e la regata su un telefono Android. L\'app si installa da un file di questo sito, senza Google Play, e avvisa da sola quando esce una nuova versione.',
        })}
      </p>

      {release ? (
        <div className="mb-8">
          <a
            href={`/android/${release.file}`}
            download={release.file}
            className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-lg text-base font-semibold"
            style={{ background: 'var(--accent-cyan)', color: 'var(--accent-ink, #04222e)' }}
          >
            {tl({ ru: 'Скачать APK', en: 'Download APK', pl: 'Pobierz APK', es: 'Descargar APK', fr: 'Télécharger l\'APK', de: 'APK herunterladen', it: 'Scarica APK' })}
          </a>
          <p className="mt-3 text-sm text-[var(--text-muted)] tabular-nums">
            {`${tl({ ru: 'Версия', en: 'Version', pl: 'Wersja', es: 'Versión', fr: 'Version', de: 'Version', it: 'Versione' })} ${release.versionName} (${release.versionCode}) · ${megabytes} ${unit} · Android 8.0+`}
          </p>
        </div>
      ) : (
        <p className="mb-8 p-4 rounded-lg text-base text-[var(--text-secondary)]" style={{ border: '1px solid var(--border-subtle)' }}>
          {tl({
            ru: 'Файл скоро появится здесь. Загляните чуть позже.',
            en: 'The file will appear here soon. Please check back a little later.',
            pl: 'Plik wkrótce pojawi się tutaj. Zajrzyj trochę później.',
            es: 'El archivo aparecerá aquí pronto. Vuelve un poco más tarde.',
            fr: 'Le fichier sera bientôt disponible ici. Revenez un peu plus tard.',
            de: 'Die Datei erscheint hier bald. Schau etwas später wieder vorbei.',
            it: 'Il file comparirà qui a breve. Torna un po\' più tardi.',
          })}
        </p>
      )}

      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-3 text-[var(--text-primary)]">
          {tl({ ru: 'Как установить', en: 'How to install', pl: 'Jak zainstalować', es: 'Cómo instalar', fr: 'Comment installer', de: 'So installierst du die App', it: 'Come installare' })}
        </h2>
        <ol className="list-decimal pl-5 space-y-2 text-base leading-6 text-[var(--text-secondary)]">
          {steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </section>

      <section className="mb-8 space-y-3 text-base leading-6 text-[var(--text-secondary)]">
        <h2 className="text-xl font-semibold text-[var(--text-primary)]">
          {tl({ ru: 'Что нужно знать', en: 'Good to know', pl: 'Warto wiedzieć', es: 'Conviene saber', fr: 'Bon à savoir', de: 'Gut zu wissen', it: 'Da sapere' })}
        </h2>
        <p>
          {tl({
            ru: 'Нужен Android 8.0 или новее. Подходят почти все телефоны и планшеты; устройства на процессорах x86 не поддерживаются.',
            en: 'You need Android 8.0 or newer. Almost every phone and tablet works; devices with x86 processors are not supported.',
            pl: 'Potrzebny jest Android 8.0 lub nowszy. Działa na prawie wszystkich telefonach i tabletach; urządzenia z procesorami x86 nie są obsługiwane.',
            es: 'Necesitas Android 8.0 o posterior. Funciona en casi todos los teléfonos y tabletas; los dispositivos con procesador x86 no son compatibles.',
            fr: 'Il faut Android 8.0 ou plus récent. Presque tous les téléphones et tablettes conviennent ; les appareils à processeur x86 ne sont pas pris en charge.',
            de: 'Du brauchst Android 8.0 oder neuer. Fast alle Telefone und Tablets gehen; Geräte mit x86-Prozessor werden nicht unterstützt.',
            it: 'Serve Android 8.0 o successivo. Vanno bene quasi tutti i telefoni e tablet; i dispositivi con processore x86 non sono supportati.',
          })}
        </p>
        <p>
          {tl({
            ru: 'Новая версия ставится поверх старой, прогресс сохраняется. Приложение само предложит скачать ее, когда она выйдет.',
            en: 'A new version installs over the old one and your progress stays. The app offers the download itself when it comes out.',
            pl: 'Nowa wersja instaluje się na starej, a postępy zostają. Aplikacja sama zaproponuje jej pobranie, gdy się ukaże.',
            es: 'Una versión nueva se instala sobre la anterior y tu progreso se conserva. La app te propondrá descargarla cuando salga.',
            fr: 'Une nouvelle version s\'installe par-dessus l\'ancienne et votre progression est conservée. L\'appli propose elle-même le téléchargement à sa sortie.',
            de: 'Eine neue Version wird über die alte installiert, dein Fortschritt bleibt. Die App bietet den Download selbst an, sobald sie erscheint.',
            it: 'Una nuova versione si installa sopra la vecchia e i progressi restano. L\'app propone da sola di scaricarla quando esce.',
          })}
        </p>
        <p>
          {tl({ ru: 'На iPhone и iPad приложение есть в ', en: 'On iPhone and iPad, get the app from the ', pl: 'Na iPhone i iPad aplikacja jest w ', es: 'En iPhone y iPad, la app está en la ', fr: 'Sur iPhone et iPad, l\'appli est sur l\'', de: 'Auf iPhone und iPad gibt es die App im ', it: 'Su iPhone e iPad l\'app è nell\'' })}
          <a href={appStoreUrl('web_android')} onClick={() => trackAppStoreClick('web_android')} className="text-[var(--accent-cyan)] hover:underline">App Store</a>.
        </p>
        <p>
          <Link href="/privacy" className="text-[var(--accent-cyan)] hover:underline">
            {tl({ ru: 'Политика конфиденциальности', en: 'Privacy Policy', pl: 'Polityka prywatności', es: 'Política de privacidad', fr: 'Politique de confidentialité', de: 'Datenschutzerklärung', it: 'Informativa sulla privacy' })}
          </Link>
          {' · '}
          <Link href="/support" className="text-[var(--accent-cyan)] hover:underline">
            {tl({ ru: 'Поддержка', en: 'Support', pl: 'Pomoc', es: 'Soporte', fr: 'Assistance', de: 'Support', it: 'Supporto' })}
          </Link>
        </p>
      </section>

      {release ? (
        <section className="text-sm leading-6 text-[var(--text-muted)]">
          <h2 className="text-base font-semibold mb-2 text-[var(--text-secondary)]">
            {tl({ ru: 'Проверка файла', en: 'Check the file', pl: 'Sprawdzenie pliku', es: 'Comprobar el archivo', fr: 'Vérifier le fichier', de: 'Datei prüfen', it: 'Verifica del file' })}
          </h2>
          <p className="mb-1">{`${release.file} · SHA-256`}</p>
          <p className="font-mono break-words mb-3">{grouped(release.sha256)}</p>
          {release.certSha256 ? (
            <>
              <p className="mb-1">{tl({ ru: 'Сертификат подписи · SHA-256', en: 'Signing certificate · SHA-256', pl: 'Certyfikat podpisu · SHA-256', es: 'Certificado de firma · SHA-256', fr: 'Certificat de signature · SHA-256', de: 'Signaturzertifikat · SHA-256', it: 'Certificato di firma · SHA-256' })}</p>
              <p className="font-mono break-words">{grouped(release.certSha256)}</p>
            </>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
