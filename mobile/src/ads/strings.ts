import { useMemo } from 'react';
import { useI18n } from '../i18n/context';
import { useTechMode } from './showcase/tech-mode';

/** Seven-language copy for the Ads section (Settings -> Ads): the format catalogue and the shared ad words. */
export function useAdsText() {
  const { tl } = useI18n();
  return useMemo(
    () => ({
      title: tl({ ru: 'Реклама', en: 'Ads', pl: 'Reklamy', es: 'Anuncios', fr: 'Publicités', de: 'Werbung', it: 'Pubblicità' }),
      intro: tl({
        ru: 'Форматы рекламы на экранах приложения. Каждый формат делает настоящий запрос VOX SDK 1 к Hybrid SSP, запросы уходят только с этих экранов. Реклама здесь не персонализирована.',
        en: 'Ad formats on app screens. Each format sends a real VOX SDK 1 request to Hybrid SSP, and requests leave only from these screens. Ads here are not personalised.',
        pl: 'Formaty reklam na ekranach aplikacji. Każdy format wysyła prawdziwe żądanie VOX SDK 1 do Hybrid SSP, a żądania wychodzą tylko z tych ekranów. Reklamy tutaj nie są spersonalizowane.',
        es: 'Formatos de anuncios en las pantallas de la app. Cada formato envía una solicitud real de VOX SDK 1 a Hybrid SSP y las solicitudes solo salen de estas pantallas. Aquí los anuncios no son personalizados.',
        fr: "Formats publicitaires sur les écrans de l'app. Chaque format envoie une vraie requête VOX SDK 1 à Hybrid SSP, et les requêtes ne partent que de ces écrans. Ici, les publicités ne sont pas personnalisées.",
        de: 'Werbeformate auf App-Bildschirmen. Jedes Format sendet eine echte VOX-SDK-1-Anfrage an Hybrid SSP, Anfragen gehen nur von diesen Bildschirmen aus. Die Werbung hier ist nicht personalisiert.',
        it: "Formati pubblicitari sulle schermate dell'app. Ogni formato invia una vera richiesta VOX SDK 1 a Hybrid SSP e le richieste partono solo da queste schermate. Qui gli annunci non sono personalizzati.",
      }),
      unavailable: tl({
        ru: 'Нативного модуля VOX нет в этой сборке (Android или Expo Go). Слоты показывают только разметку.',
        en: 'The VOX native module is not in this build (Android or Expo Go). Slots show the layout only.',
        pl: 'Natywnego modułu VOX nie ma w tej wersji (Android lub Expo Go). Miejsca pokazują tylko układ.',
        es: 'El módulo nativo de VOX no está en esta compilación (Android o Expo Go). Los espacios solo muestran el diseño.',
        fr: "Le module natif VOX n'est pas dans ce build (Android ou Expo Go). Les emplacements montrent seulement la mise en page.",
        de: 'Das native VOX-Modul ist nicht in diesem Build (Android oder Expo Go). Die Plätze zeigen nur das Layout.',
        it: 'Il modulo nativo VOX non è in questa build (Android o Expo Go). Gli spazi mostrano solo il layout.',
      }),
      settingsHint: tl({
        ru: 'Витрина: экраны приложения и игры с рекламой',
        en: 'Showcase: app and game screens with ads',
        pl: 'Witryna: ekrany aplikacji i gry z reklamami',
        es: 'Escaparate: pantallas de la app y del juego con anuncios',
        fr: "Vitrine : écrans de l'app et du jeu avec publicités",
        de: 'Schaufenster: App- und Spielbildschirme mit Werbung',
        it: "Vetrina: schermate dell'app e del gioco con pubblicità",
      }),
      /** Settings row caption while the technical view is on (the catalogue opens). */
      settingsHintTechnical: tl({
        ru: 'Форматы рекламы VOX SDK 1: баннеры, полноэкранная, видео с наградой, видео, нативная, MRAID-игра, в игре',
        en: 'VOX SDK 1 ad formats: banners, interstitial, rewarded, video, native, MRAID game, in-game',
        pl: 'Formaty reklam VOX SDK 1: banery, pełnoekranowa, wideo z nagrodą, wideo, natywna, gra MRAID, w grze',
        es: 'Formatos de anuncios de VOX SDK 1: banners, intersticial, con recompensa, vídeo, nativo, juego MRAID, en el juego',
        fr: 'Formats publicitaires VOX SDK 1 : bannières, interstitiel, récompensé, vidéo, natif, jeu MRAID, en jeu',
        de: 'VOX-SDK-1-Werbeformate: Banner, Interstitial, Rewarded, Video, Native, MRAID-Spiel, In-Game',
        it: 'Formati pubblicitari VOX SDK 1: banner, interstitial, con premio, video, nativo, gioco MRAID, nel gioco',
      }),
      formatsLabel: tl({ ru: 'Форматы', en: 'Formats', pl: 'Formaty', es: 'Formatos', fr: 'Formats', de: 'Formate', it: 'Formati' }),
      formats: {
        display: {
          title: tl({ ru: 'Дисплейные баннеры', en: 'Display banners', pl: 'Banery displayowe', es: 'Banners de display', fr: 'Bannières display', de: 'Display-Banner', it: 'Banner display' }),
          hint: tl({
            ru: 'Нижний баннер, баннер в тексте, большие форматы в ленте. Листайте экраны.',
            en: 'Bottom banner, in-content banner, large in-feed sizes. Swipe through the screens.',
            pl: 'Baner na dole, baner w treści, duże formaty w liście. Przewijaj ekrany.',
            es: 'Banner inferior, banner en el contenido, formatos grandes en el feed. Desliza las pantallas.',
            fr: 'Bannière en bas, bannière dans le contenu, grands formats dans le fil. Faites défiler les écrans.',
            de: 'Banner unten, Banner im Inhalt, große Formate im Feed. Durch die Bildschirme wischen.',
            it: 'Banner in basso, banner nel contenuto, formati grandi nel feed. Scorri le schermate.',
          }),
        },
        interstitial: {
          title: tl({ ru: 'Полноэкранная (interstitial)', en: 'Interstitial (full screen)', pl: 'Pełnoekranowa (interstitial)', es: 'Intersticial (pantalla completa)', fr: 'Interstitiel (plein écran)', de: 'Interstitial (Vollbild)', it: 'Interstitial (schermo intero)' }),
          hint: tl({
            ru: 'Показ между экранами, например после финиша гонки.',
            en: 'Shown between screens, for example after a race finish.',
            pl: 'Wyświetlana między ekranami, na przykład po mecie wyścigu.',
            es: 'Se muestra entre pantallas, por ejemplo al terminar una regata.',
            fr: "Affiché entre deux écrans, par exemple après l'arrivée d'une course.",
            de: 'Wird zwischen Bildschirmen gezeigt, zum Beispiel nach dem Zieleinlauf.',
            it: "Mostrato tra due schermate, per esempio dopo l'arrivo di una regata.",
          }),
        },
        rewarded: {
          title: tl({ ru: 'Видео с наградой (rewarded)', en: 'Rewarded video', pl: 'Wideo z nagrodą (rewarded)', es: 'Vídeo con recompensa', fr: 'Vidéo récompensée', de: 'Video mit Belohnung', it: 'Video con premio' }),
          hint: tl({
            ru: 'Пользователь сам выбирает посмотреть видео и получает награду.',
            en: 'The user chooses to watch a video and gets a reward.',
            pl: 'Użytkownik sam wybiera obejrzenie wideo i dostaje nagrodę.',
            es: 'El usuario elige ver un vídeo y recibe una recompensa.',
            fr: "L'utilisateur choisit de regarder une vidéo et reçoit une récompense.",
            de: 'Der Nutzer entscheidet sich für ein Video und bekommt eine Belohnung.',
            it: "L'utente sceglie di guardare un video e riceve un premio.",
          }),
        },
        video: {
          title: tl({ ru: 'Видео в контенте (VAST)', en: 'In-content video (VAST)', pl: 'Wideo w treści (VAST)', es: 'Vídeo en el contenido (VAST)', fr: 'Vidéo dans le contenu (VAST)', de: 'Video im Inhalt (VAST)', it: 'Video nel contenuto (VAST)' }),
          hint: tl({
            ru: 'Горизонтальное 16:9 и вертикальное 9:16.',
            en: 'Horizontal 16:9 and vertical 9:16.',
            pl: 'Poziome 16:9 i pionowe 9:16.',
            es: 'Horizontal 16:9 y vertical 9:16.',
            fr: 'Horizontale 16:9 et verticale 9:16.',
            de: 'Quer 16:9 und hochkant 9:16.',
            it: 'Orizzontale 16:9 e verticale 9:16.',
          }),
        },
        native: {
          title: tl({ ru: 'Нативная реклама', en: 'Native ad', pl: 'Reklama natywna', es: 'Anuncio nativo', fr: 'Publicité native', de: 'Native Anzeige', it: 'Annuncio nativo' }),
          hint: tl({
            ru: 'Реклама в виде карточки ленты: заголовок, картинка и кнопка в стиле приложения.',
            en: "An ad shaped as a feed card: headline, image and button in the app's own style.",
            pl: 'Reklama w formie karty w liście: nagłówek, obraz i przycisk w stylu aplikacji.',
            es: 'Un anuncio con forma de tarjeta del feed: título, imagen y botón con el estilo de la app.',
            fr: "Une publicité en forme de carte du fil : titre, image et bouton dans le style de l'app.",
            de: 'Eine Anzeige als Feed-Karte: Überschrift, Bild und Button im Stil der App.',
            it: "Un annuncio a forma di scheda del feed: titolo, immagine e pulsante nello stile dell'app.",
          }),
        },
        mraidGame: {
          title: tl({ ru: 'MRAID-игра', en: 'MRAID game', pl: 'Gra MRAID', es: 'Juego MRAID', fr: 'Jeu MRAID', de: 'MRAID-Spiel', it: 'Gioco MRAID' }),
          hint: tl({
            ru: 'Реклама-игра: баннер 300x600 раскрывается на весь экран, и вы ведёте лодку вокруг буя.',
            en: 'A playable ad: a 300x600 banner expands to full screen and you sail a boat round a buoy.',
            pl: 'Reklama do zagrania: baner 300x600 rozwija się na cały ekran, a ty opływasz łódką boję.',
            es: 'Un anuncio jugable: un banner 300x600 se abre a pantalla completa y navegas alrededor de una boya.',
            fr: "Une publicité jouable : une bannière 300x600 s'ouvre en plein écran et vous contournez une bouée.",
            de: 'Eine spielbare Anzeige: ein 300x600-Banner öffnet sich im Vollbild, und du segelst um eine Boje.',
            it: 'Un annuncio giocabile: un banner 300x600 si apre a schermo intero e giri una boa con la barca.',
          }),
        },
        inGame: {
          title: tl({ ru: 'В игре (in-game)', en: 'In-game', pl: 'W grze (in-game)', es: 'En el juego (in-game)', fr: 'En jeu (in-game)', de: 'Im Spiel (In-Game)', it: 'Nel gioco (in-game)' }),
          hint: tl({
            ru: '3D-мир с яхтой и рекламными щитами на воде.',
            en: '3D world with the yacht and ad boards on the water.',
            pl: 'Świat 3D z jachtem i tablicami reklamowymi na wodzie.',
            es: 'Mundo 3D con el yate y paneles publicitarios en el agua.',
            fr: "Monde 3D avec le voilier et des panneaux publicitaires sur l'eau.",
            de: '3D-Welt mit der Yacht und Werbetafeln auf dem Wasser.',
            it: "Mondo 3D con lo yacht e pannelli pubblicitari sull'acqua.",
          }),
        },
      },
      adLabel: tl({ ru: 'Реклама', en: 'Ad', pl: 'Reklama', es: 'Anuncio', fr: 'Publicité', de: 'Anzeige', it: 'Pubblicità' }),
      status: {
        idle: tl({ ru: 'Не запрошено', en: 'Not requested', pl: 'Nie wysłano', es: 'Sin solicitar', fr: 'Non demandé', de: 'Nicht angefragt', it: 'Non richiesto' }),
        loading: tl({ ru: 'Запрос...', en: 'Requesting...', pl: 'Wysyłanie...', es: 'Solicitando...', fr: 'Requête...', de: 'Anfrage...', it: 'Richiesta...' }),
        loaded: tl({ ru: 'Показано', en: 'Shown', pl: 'Wyświetlono', es: 'Mostrado', fr: 'Affiché', de: 'Angezeigt', it: 'Mostrato' }),
        noFill: tl({ ru: 'Нет рекламы (204)', en: 'No fill (204)', pl: 'Brak reklamy (204)', es: 'Sin anuncio (204)', fr: 'Aucune annonce (204)', de: 'Keine Anzeige (204)', it: 'Nessun annuncio (204)' }),
        error: tl({ ru: 'Ошибка', en: 'Error', pl: 'Błąd', es: 'Error', fr: 'Erreur', de: 'Fehler', it: 'Errore' }),
      },
      noFillHint: tl({
        ru: 'SSP ответила 204: сейчас нет кампании для этого приложения на этом месте.',
        en: 'The SSP answered 204: no campaign for this app on this placement right now.',
        pl: 'SSP odpowiedział 204: teraz nie ma kampanii dla tej aplikacji w tym miejscu.',
        es: 'La SSP respondió 204: ahora no hay campaña para esta app en este espacio.',
        fr: "La SSP a répondu 204 : aucune campagne pour cette app sur cet emplacement pour l'instant.",
        de: 'Die SSP antwortete 204: derzeit keine Kampagne für diese App auf diesem Platz.',
        it: 'La SSP ha risposto 204: al momento nessuna campagna per questa app su questo spazio.',
      }),
      noBidHint: tl({
        ru: 'Prebid Server провёл аукцион, ставок нет: у Hybrid нет кампании для этого места.',
        en: 'Prebid Server ran the auction with no bids: Hybrid has no campaign for this placement.',
        pl: 'Prebid Server przeprowadził aukcję bez ofert: Hybrid nie ma kampanii dla tego miejsca.',
        es: 'Prebid Server hizo la subasta sin pujas: Hybrid no tiene campaña para este espacio.',
        fr: "Prebid Server a mené l'enchère sans offre : Hybrid n'a pas de campagne pour cet emplacement.",
        de: 'Prebid Server hat ohne Gebote versteigert: Hybrid hat keine Kampagne für diesen Platz.',
        it: "Prebid Server ha svolto l'asta senza offerte: Hybrid non ha campagne per questo spazio.",
      }),
      sdkLabel: tl({ ru: 'SDK', en: 'SDK', pl: 'SDK', es: 'SDK', fr: 'SDK', de: 'SDK', it: 'SDK' }),
      sdk2Note: tl({
        ru: 'VOX SDK 2: Prebid Mobile отправляет аукцион на Prebid Server, адаптер vox передаёт его в Hybrid SSP. Тестовый сервер работает на этом Mac.',
        en: 'VOX SDK 2: Prebid Mobile sends the auction to Prebid Server, and the vox adapter passes it to Hybrid SSP. The test server runs on this Mac.',
        pl: 'VOX SDK 2: Prebid Mobile wysyła aukcję do Prebid Server, a adapter vox przekazuje ją do Hybrid SSP. Serwer testowy działa na tym Macu.',
        es: 'VOX SDK 2: Prebid Mobile envía la subasta a Prebid Server y el adaptador vox la pasa a Hybrid SSP. El servidor de prueba funciona en este Mac.',
        fr: "VOX SDK 2 : Prebid Mobile envoie l'enchère à Prebid Server, l'adaptateur vox la transmet à Hybrid SSP. Le serveur de test tourne sur ce Mac.",
        de: 'VOX SDK 2: Prebid Mobile schickt die Auktion an Prebid Server, der vox-Adapter gibt sie an Hybrid SSP weiter. Der Testserver läuft auf diesem Mac.',
        it: "VOX SDK 2: Prebid Mobile invia l'asta a Prebid Server e l'adattatore vox la passa a Hybrid SSP. Il server di prova gira su questo Mac.",
      }),
      endpoint: tl({ ru: 'Запрос', en: 'Request', pl: 'Żądanie', es: 'Solicitud', fr: 'Requête', de: 'Anfrage', it: 'Richiesta' }),
      reload: tl({ ru: 'Запросить снова', en: 'Request again', pl: 'Wyślij ponownie', es: 'Solicitar de nuevo', fr: 'Redemander', de: 'Erneut anfragen', it: 'Richiedi di nuovo' }),
      swipeHint: tl({ ru: 'Листайте влево и вправо', en: 'Swipe left and right', pl: 'Przesuwaj w lewo i w prawo', es: 'Desliza a izquierda y derecha', fr: 'Faites glisser à gauche et à droite', de: 'Nach links und rechts wischen', it: 'Scorri a sinistra e a destra' }),
      display: {
        bottom: tl({ ru: 'Нижний баннер 320x50', en: 'Bottom banner 320x50', pl: 'Baner na dole 320x50', es: 'Banner inferior 320x50', fr: 'Bannière en bas 320x50', de: 'Banner unten 320x50', it: 'Banner in basso 320x50' }),
        mrec: tl({ ru: 'Баннер в тексте 300x250', en: 'In-content banner 300x250', pl: 'Baner w treści 300x250', es: 'Banner en el contenido 300x250', fr: 'Bannière dans le contenu 300x250', de: 'Banner im Inhalt 300x250', it: 'Banner nel contenuto 300x250' }),
        feed: tl({ ru: 'Большой в ленте 320x480', en: 'Large in-feed 320x480', pl: 'Duży w liście 320x480', es: 'Grande en el feed 320x480', fr: 'Grand dans le fil 320x480', de: 'Groß im Feed 320x480', it: 'Grande nel feed 320x480' }),
        halfPage: tl({ ru: 'Полстраницы 300x600', en: 'Half page 300x600', pl: 'Pół strony 300x600', es: 'Media página 300x600', fr: 'Demi-page 300x600', de: 'Halbe Seite 300x600', it: 'Mezza pagina 300x600' }),
        leaderboard: tl({ ru: 'Планшет 728x90', en: 'Tablet 728x90', pl: 'Tablet 728x90', es: 'Tableta 728x90', fr: 'Tablette 728x90', de: 'Tablet 728x90', it: 'Tablet 728x90' }),
      },
      interstitial: {
        finish: tl({ ru: 'Финиш: 3 место из 8', en: 'Finish: 3rd of 8', pl: 'Meta: 3. miejsce z 8', es: 'Llegada: 3.º de 8', fr: 'Arrivée : 3e sur 8', de: 'Ziel: Platz 3 von 8', it: 'Arrivo: 3° su 8' }),
        next: tl({ ru: 'Следующая гонка', en: 'Next race', pl: 'Następny wyścig', es: 'Siguiente regata', fr: 'Course suivante', de: 'Nächstes Rennen', it: 'Prossima regata' }),
        explain: tl({
          ru: 'Нажатие «Следующая гонка» запрашивает полноэкранную рекламу, как это бывает в играх между уровнями.',
          en: 'Tapping "Next race" requests a full-screen ad, as games do between levels.',
          pl: 'Stuknięcie "Następny wyścig" wysyła żądanie reklamy pełnoekranowej, jak w grach między poziomami.',
          es: 'Al tocar "Siguiente regata" se solicita un anuncio a pantalla completa, como en los juegos entre niveles.',
          fr: 'Toucher "Course suivante" demande une publicité plein écran, comme dans les jeux entre deux niveaux.',
          de: 'Ein Tipp auf "Nächstes Rennen" fordert eine Vollbildanzeige an, wie in Spielen zwischen Levels.',
          it: 'Toccando "Prossima regata" si richiede un annuncio a schermo intero, come nei giochi tra un livello e l\'altro.',
        }),
      },
      rewarded: {
        offer: tl({ ru: 'Подсказка тактика', en: "Tactician's hint", pl: 'Podpowiedź taktyka', es: 'Consejo del táctico', fr: 'Conseil du tacticien', de: 'Tipp vom Taktiker', it: 'Suggerimento del tattico' }),
        offerHint: tl({
          ru: 'Посмотрите короткое видео и получите подсказку на следующую гонку.',
          en: 'Watch a short video and get a hint for the next race.',
          pl: 'Obejrzyj krótkie wideo i zdobądź podpowiedź na następny wyścig.',
          es: 'Mira un vídeo corto y obtén un consejo para la siguiente regata.',
          fr: 'Regardez une courte vidéo et obtenez un conseil pour la prochaine course.',
          de: 'Sieh dir ein kurzes Video an und erhalte einen Tipp für das nächste Rennen.',
          it: 'Guarda un breve video e ottieni un suggerimento per la prossima regata.',
        }),
        watch: tl({ ru: 'Смотреть видео', en: 'Watch video', pl: 'Obejrzyj wideo', es: 'Ver vídeo', fr: 'Regarder la vidéo', de: 'Video ansehen', it: 'Guarda il video' }),
        countdown: tl({ ru: 'Награда через {n} с', en: 'Reward in {n} s', pl: 'Nagroda za {n} s', es: 'Recompensa en {n} s', fr: 'Récompense dans {n} s', de: 'Belohnung in {n} s', it: 'Premio tra {n} s' }),
        granted: tl({ ru: 'Награда получена: +1 подсказка', en: 'Reward granted: +1 hint', pl: 'Nagroda przyznana: +1 podpowiedź', es: 'Recompensa obtenida: +1 consejo', fr: 'Récompense obtenue : +1 conseil', de: 'Belohnung erhalten: +1 Tipp', it: 'Premio ottenuto: +1 suggerimento' }),
        forfeit: tl({ ru: 'Закрыть без награды', en: 'Close without reward', pl: 'Zamknij bez nagrody', es: 'Cerrar sin recompensa', fr: 'Fermer sans récompense', de: 'Ohne Belohnung schließen', it: 'Chiudi senza premio' }),
        sdkNote: tl({
          ru: 'VOX SDK 1.4.0: VAST-видео на весь экран, награда выдается, когда SDK сообщает, что ролик досмотрен до конца; после ролика SDK показывает финальную карточку. В VOX SDK 2 (Prebid) rewarded есть штатно, с событием о досмотре.',
          en: 'VOX SDK 1.4.0: a full-screen VAST video; the reward is granted when the SDK reports the video was watched to the end, and the SDK shows an end card after it. VOX SDK 2 (Prebid) has rewarded built in, with a completion event.',
          pl: 'VOX SDK 1.4.0: pełnoekranowe wideo VAST; nagroda jest przyznawana, gdy SDK zgłosi obejrzenie filmu do końca, a po filmie SDK pokazuje kartę końcową. VOX SDK 2 (Prebid) ma rewarded wbudowany, ze zdarzeniem o obejrzeniu.',
          es: 'VOX SDK 1.4.0: un vídeo VAST a pantalla completa; la recompensa llega cuando el SDK indica que el vídeo se vio hasta el final, y después el SDK muestra una tarjeta final. VOX SDK 2 (Prebid) incluye rewarded con evento de finalización.',
          fr: "VOX SDK 1.4.0 : une vidéo VAST plein écran ; la récompense est donnée quand le SDK signale que la vidéo a été vue jusqu'au bout, puis le SDK affiche une carte de fin. VOX SDK 2 (Prebid) intègre le rewarded avec un événement de fin.",
          de: 'VOX SDK 1.4.0: ein VAST-Video im Vollbild; die Belohnung gibt es, wenn das SDK meldet, dass das Video bis zum Ende angesehen wurde, danach zeigt das SDK eine Endkarte. VOX SDK 2 (Prebid) hat Rewarded eingebaut, mit Abschlussereignis.',
          it: "VOX SDK 1.4.0: un video VAST a schermo intero; il premio arriva quando l'SDK segnala che il video è stato visto fino alla fine, poi l'SDK mostra una scheda finale. VOX SDK 2 (Prebid) ha il rewarded integrato, con evento di completamento.",
        }),
        sdk2Note: tl({
          ru: 'VOX SDK 2: rewarded-блок Prebid. Награда выдаётся по событию досмотра от SDK, а не по таймеру.',
          en: "VOX SDK 2: Prebid's rewarded unit. The reward comes from the SDK's completion event, not a timer.",
          pl: 'VOX SDK 2: jednostka rewarded Prebid. Nagroda przychodzi ze zdarzenia obejrzenia w SDK, a nie z licznika.',
          es: 'VOX SDK 2: unidad rewarded de Prebid. La recompensa llega con el evento de finalización del SDK, no con un temporizador.',
          fr: "VOX SDK 2 : unité rewarded de Prebid. La récompense vient de l'événement de fin du SDK, pas d'un minuteur.",
          de: 'VOX SDK 2: Rewarded-Einheit von Prebid. Die Belohnung kommt vom Abschlussereignis des SDK, nicht von einem Timer.',
          it: "VOX SDK 2: unità rewarded di Prebid. Il premio arriva dall'evento di completamento dell'SDK, non da un timer.",
        }),
      },
      video: {
        horizontal: tl({ ru: 'Горизонтальное 16:9', en: 'Horizontal 16:9', pl: 'Poziome 16:9', es: 'Horizontal 16:9', fr: 'Horizontale 16:9', de: 'Quer 16:9', it: 'Orizzontale 16:9' }),
        vertical: tl({ ru: 'Вертикальное 9:16', en: 'Vertical 9:16', pl: 'Pionowe 9:16', es: 'Vertical 9:16', fr: 'Verticale 9:16', de: 'Hochkant 9:16', it: 'Verticale 9:16' }),
      },
      native: {
        sponsored: tl({ ru: 'Реклама', en: 'Sponsored', pl: 'Sponsorowane', es: 'Patrocinado', fr: 'Sponsorisé', de: 'Gesponsert', it: 'Sponsorizzato' }),
        defaultCta: tl({ ru: 'Подробнее', en: 'Learn more', pl: 'Dowiedz się więcej', es: 'Más información', fr: 'En savoir plus', de: 'Mehr erfahren', it: 'Scopri di più' }),
        note: tl({
          ru: 'Поля приходят из VOX SDK, карточку рисует приложение. Показ засчитывается, когда карточка видна наполовину одну секунду.',
          en: 'The fields come from VOX SDK and the app draws the card. The impression counts when half of the card is visible for one second.',
          pl: 'Pola przychodzą z VOX SDK, a kartę rysuje aplikacja. Wyświetlenie liczy się, gdy połowa karty jest widoczna przez sekundę.',
          es: 'Los campos llegan de VOX SDK y la app dibuja la tarjeta. La impresión cuenta cuando la mitad de la tarjeta se ve durante un segundo.',
          fr: "Les champs viennent de VOX SDK et l'app dessine la carte. L'impression compte quand la moitié de la carte est visible pendant une seconde.",
          de: 'Die Felder kommen aus VOX SDK, die App zeichnet die Karte. Die Impression zählt, wenn die Hälfte der Karte eine Sekunde sichtbar ist.',
          it: "I campi arrivano da VOX SDK e l'app disegna la scheda. L'impressione conta quando metà della scheda è visibile per un secondo.",
        }),
      },
      mraidGame: {
        slot: tl({ ru: 'MRAID-игра 300x600', en: 'MRAID game 300x600', pl: 'Gra MRAID 300x600', es: 'Juego MRAID 300x600', fr: 'Jeu MRAID 300x600', de: 'MRAID-Spiel 300x600', it: 'Gioco MRAID 300x600' }),
        note: tl({
          ru: 'Нажмите на баннер: он раскроется на весь экран (mraid.expand). Удерживайте левую или правую половину экрана, чтобы поворачивать. Против ветра лодка встаёт, идите галсами. После финиша можно открыть сайт рекламодателя или вернуться в приложение. Нужен VOX SDK 1.4.3.',
          en: "Tap the banner: it opens full screen (mraid.expand). Hold the left or right half of the screen to turn. Straight into the wind the boat stops, so tack. After the finish you can open the advertiser's site or go back to the app. Needs VOX SDK 1.4.3.",
          pl: 'Stuknij baner: otworzy się na cały ekran (mraid.expand). Przytrzymaj lewą lub prawą połowę ekranu, aby skręcać. Pod wiatr łódź staje, więc halsuj. Po mecie możesz otworzyć stronę reklamodawcy albo wrócić do aplikacji. Wymaga VOX SDK 1.4.3.',
          es: 'Toca el banner: se abre a pantalla completa (mraid.expand). Mantén pulsada la mitad izquierda o derecha para girar. Contra el viento el barco se para, así que da bordadas. Al terminar puedes abrir la web del anunciante o volver a la app. Requiere VOX SDK 1.4.3.',
          fr: "Touchez la bannière : elle s'ouvre en plein écran (mraid.expand). Maintenez la moitié gauche ou droite de l'écran pour tourner. Face au vent, le bateau s'arrête : tirez des bords. Après l'arrivée, vous pouvez ouvrir le site de l'annonceur ou revenir à l'app. Nécessite VOX SDK 1.4.3.",
          de: 'Tippe auf das Banner: es öffnet sich im Vollbild (mraid.expand). Halte die linke oder rechte Bildschirmhälfte, um zu drehen. Direkt gegen den Wind bleibt das Boot stehen, also kreuze. Nach dem Ziel kannst du die Seite des Werbenden öffnen oder zur App zurückkehren. Benötigt VOX SDK 1.4.3.',
          it: "Tocca il banner: si apre a schermo intero (mraid.expand). Tieni premuta la metà sinistra o destra dello schermo per virare. Controvento la barca si ferma, quindi bordeggia. Dopo l'arrivo puoi aprire il sito dell'inserzionista o tornare all'app. Richiede VOX SDK 1.4.3.",
        }),
      },
      backToFormats: tl({ ru: 'Назад к форматам', en: 'Back to formats', pl: 'Wróć do formatów', es: 'Volver a los formatos', fr: 'Retour aux formats', de: 'Zurück zu den Formaten', it: 'Torna ai formati' }),
      close: tl({ ru: 'Закрыть', en: 'Close', pl: 'Zamknij', es: 'Cerrar', fr: 'Fermer', de: 'Schließen', it: 'Chiudi' }),
    }),
    [tl],
  );
}

export type AdsText = ReturnType<typeof useAdsText>;

/** Caption of the Ads row in Settings: what the tab opens in the current view. */
export function useAdsSettingsHint(): string {
  const text = useAdsText();
  return useTechMode() ? text.settingsHintTechnical : text.settingsHint;
}
