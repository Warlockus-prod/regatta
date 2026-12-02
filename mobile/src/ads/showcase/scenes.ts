import type { Href } from 'expo-router';
import type { ImageSourcePropType } from 'react-native';
import type { L7 } from './text';

export type ShowcaseSceneId =
  | 'weather'
  | 'resorts'
  | 'marinas'
  | 'boats'
  | 'anatomy'
  | 'appOpen'
  | 'harbour'
  | 'sponsored'
  | 'inGame'
  | 'rewardNow'
  | 'pause'
  | 'finish'
  | 'miniGame';

/** The hub lists app screens first, then the game and the race. */
export type ShowcaseGroup = 'app' | 'game';
export const SHOWCASE_GROUPS: readonly ShowcaseGroup[] = ['app', 'game'];

export type ShowcaseScene = {
  id: ShowcaseSceneId;
  group: ShowcaseGroup;
  route: Href;
  image: ImageSourcePropType;
  /** Drawings sit on paper and are fitted, photos fill the card. */
  fit: 'cover' | 'contain';
  title: L7;
  /** Which ad format the scene shows and where. */
  format: L7;
};

/** The showcase scenes in hub order. Each puts one ad format where it would live in the app. */
export const SHOWCASE_SCENES: readonly ShowcaseScene[] = [
  {
    id: 'weather',
    group: 'app',
    route: '/ads/weather',
    image: require('../../../assets/ads/gocek-bay.jpg'),
    fit: 'cover',
    title: { ru: 'Погода на воде', en: 'Weather on the water', pl: 'Pogoda na wodzie', es: 'El tiempo en el agua', fr: "La météo sur l'eau", de: 'Wetter auf dem Wasser', it: "Il meteo sull'acqua" },
    format: {
      ru: 'Баннер 300x250 в ленте и 320x50 внизу',
      en: '300x250 banner in the feed and 320x50 at the bottom',
      pl: 'Baner 300x250 w treści i 320x50 na dole',
      es: 'Banner 300x250 en el feed y 320x50 abajo',
      fr: 'Bannière 300x250 dans le fil et 320x50 en bas',
      de: 'Banner 300x250 im Feed und 320x50 unten',
      it: 'Banner 300x250 nel feed e 320x50 in basso',
    },
  },
  {
    id: 'resorts',
    group: 'app',
    route: '/ads/resorts',
    image: require('../../../assets/ads/turquoise-bay.jpg'),
    fit: 'cover',
    title: { ru: 'Куда поехать', en: 'Where to sail', pl: 'Dokąd popłynąć', es: 'Dónde navegar', fr: 'Où naviguer', de: 'Wohin segeln', it: 'Dove navigare' },
    format: {
      ru: 'Нативная карточка в ленте',
      en: 'Native card in the feed',
      pl: 'Natywna karta w liście',
      es: 'Tarjeta nativa en el feed',
      fr: 'Carte native dans le fil',
      de: 'Native Karte im Feed',
      it: 'Scheda nativa nel feed',
    },
  },
  {
    id: 'marinas',
    group: 'app',
    route: '/ads/marinas',
    image: require('../../../assets/ads/marina-aerial.jpg'),
    fit: 'cover',
    title: { ru: 'Марины на карте', en: 'Marinas on the map', pl: 'Mariny na mapie', es: 'Puertos en el mapa', fr: 'Les marinas sur la carte', de: 'Marinas auf der Karte', it: 'Marine sulla mappa' },
    format: {
      ru: 'Баннер 320x50 в карточке марины',
      en: '320x50 banner in the marina card',
      pl: 'Baner 320x50 w karcie mariny',
      es: 'Banner 320x50 en la ficha del puerto',
      fr: 'Bannière 320x50 dans la fiche de la marina',
      de: 'Banner 320x50 in der Marina-Karte',
      it: 'Banner 320x50 nella scheda della marina',
    },
  },
  {
    id: 'boats',
    group: 'app',
    route: '/ads/boats',
    image: require('../../../assets/ads/cruiser.jpg'),
    fit: 'cover',
    title: { ru: 'Обзор лодок', en: 'Boat tour', pl: 'Przegląd łodzi', es: 'Tipos de barco', fr: 'Tour des bateaux', de: 'Bootstypen', it: 'Tipi di barca' },
    format: {
      ru: '300x600 между историями',
      en: '300x600 between stories',
      pl: '300x600 między historiami',
      es: '300x600 entre historias',
      fr: '300x600 entre les stories',
      de: '300x600 zwischen den Storys',
      it: '300x600 tra le storie',
    },
  },
  {
    id: 'anatomy',
    group: 'app',
    route: '/ads/anatomy',
    image: require('../../../assets/anatomy/diagram/side.webp'),
    fit: 'contain',
    title: { ru: 'Устройство яхты', en: 'Parts of a yacht', pl: 'Budowa jachtu', es: 'Partes de un velero', fr: "Les parties d'un voilier", de: 'Aufbau einer Yacht', it: 'Le parti di una barca' },
    format: {
      ru: 'Видео 16:9 в статье',
      en: '16:9 video in the article',
      pl: 'Wideo 16:9 w artykule',
      es: 'Vídeo 16:9 en el artículo',
      fr: "Vidéo 16:9 dans l'article",
      de: 'Video 16:9 im Artikel',
      it: "Video 16:9 nell'articolo",
    },
  },
  {
    id: 'appOpen',
    group: 'app',
    route: '/ads/app-open',
    image: require('../../../assets/design/home-hero.jpg'),
    fit: 'cover',
    title: { ru: 'Запуск приложения', en: 'App launch', pl: 'Uruchomienie aplikacji', es: 'Apertura de la app', fr: "L'ouverture de l'app", de: 'App-Start', it: "L'apertura dell'app" },
    format: {
      ru: 'App Open: на весь экран, закрывается сам',
      en: 'App Open: full screen, closes by itself',
      pl: 'App Open: pełny ekran, zamyka się sam',
      es: 'App Open: pantalla completa, se cierra solo',
      fr: 'App Open : plein écran, se ferme tout seul',
      de: 'App Open: Vollbild, schließt sich selbst',
      it: 'App Open: schermo intero, si chiude da solo',
    },
  },
  {
    id: 'harbour',
    group: 'game',
    route: '/ads/harbour',
    image: require('../../../assets/ads/harbour-approach.jpg'),
    fit: 'cover',
    title: { ru: 'Гавань в 3D', en: 'Harbour in 3D', pl: 'Port w 3D', es: 'Puerto en 3D', fr: 'Le port en 3D', de: 'Hafen in 3D', it: 'Il porto in 3D' },
    format: {
      ru: 'Реклама в игре на мосту, крышах, вывесках и автобусах',
      en: 'In-game ads on a bridge, rooftops, shop signs and buses',
      pl: 'Reklama w grze na moście, dachach, szyldach i autobusach',
      es: 'Anuncios en el juego en un puente, tejados, rótulos y autobuses',
      fr: 'Publicité en jeu sur un pont, des toits, des enseignes et des bus',
      de: 'In-Game-Werbung auf Brücke, Dächern, Ladenschildern und Bussen',
      it: 'Pubblicità nel gioco su un ponte, tetti, insegne e autobus',
    },
  },
  {
    id: 'sponsored',
    group: 'game',
    route: '/ads/sponsored',
    image: require('../../../assets/ads/harbour-sponsored.jpg'),
    fit: 'cover',
    title: { ru: 'Спонсорская гонка', en: 'Sponsored race', pl: 'Wyścig sponsora', es: 'Regata patrocinada', fr: 'Course sponsorisée', de: 'Gesponserte Wettfahrt', it: 'Regata sponsorizzata' },
    format: {
      ru: 'Прямая сделка: гавань в цветах спонсора',
      en: "Direct deal: the harbour in the sponsor's colours",
      pl: 'Umowa bezpośrednia: port w barwach sponsora',
      es: 'Acuerdo directo: el puerto con los colores del patrocinador',
      fr: 'Accord direct : le port aux couleurs du sponsor',
      de: 'Direktdeal: der Hafen in den Farben des Sponsors',
      it: 'Accordo diretto: il porto con i colori dello sponsor',
    },
  },
  {
    id: 'inGame',
    group: 'game',
    route: '/ads/in-game',
    image: require('../../../assets/design/race-scene.jpg'),
    fit: 'cover',
    title: { ru: 'Щит на воде в 3D', en: 'Board on the water in 3D', pl: 'Tablica na wodzie w 3D', es: 'Valla en el agua en 3D', fr: "Panneau sur l'eau en 3D", de: 'Tafel auf dem Wasser in 3D', it: "Cartellone sull'acqua in 3D" },
    format: {
      ru: 'Реклама в игре: щит 640x360 рядом с яхтой',
      en: 'In-game ad: a 640x360 board next to the yacht',
      pl: 'Reklama w grze: tablica 640x360 obok jachtu',
      es: 'Anuncio en el juego: valla 640x360 junto al velero',
      fr: 'Publicité en jeu : panneau 640x360 près du voilier',
      de: 'In-Game-Werbung: Tafel 640x360 neben der Yacht',
      it: 'Pubblicità nel gioco: cartellone 640x360 accanto alla barca',
    },
  },
  {
    id: 'rewardNow',
    group: 'game',
    route: '/ads/reward-now',
    image: require('../../../assets/ads/racer.jpg'),
    fit: 'cover',
    title: { ru: 'Награда до старта', en: 'Reward before the start', pl: 'Nagroda przed startem', es: 'Premio antes de la salida', fr: 'Récompense avant le départ', de: 'Belohnung vor dem Start', it: 'Premio prima della partenza' },
    format: {
      ru: 'Полноэкранная с наградой, объявленной заранее',
      en: 'Rewarded interstitial, reward named up front',
      pl: 'Pełnoekranowa z nagrodą zapowiedzianą z góry',
      es: 'Intersticial con premio anunciado antes',
      fr: "Interstitiel récompensé, récompense annoncée d'avance",
      de: 'Interstitial mit vorab genannter Belohnung',
      it: 'Interstitial con premio annunciato prima',
    },
  },
  {
    id: 'pause',
    group: 'game',
    route: '/ads/pause',
    image: require('../../../assets/ads/harbour-bridge.jpg'),
    fit: 'cover',
    title: { ru: 'Пауза гонки', en: 'Race paused', pl: 'Pauza w wyścigu', es: 'Regata en pausa', fr: 'Course en pause', de: 'Wettfahrt pausiert', it: 'Regata in pausa' },
    format: {
      ru: 'Баннер 300x250 только на паузе',
      en: '300x250 banner only while paused',
      pl: 'Baner 300x250 tylko w pauzie',
      es: 'Banner 300x250 solo en pausa',
      fr: 'Bannière 300x250 seulement en pause',
      de: 'Banner 300x250 nur in der Pause',
      it: 'Banner 300x250 solo in pausa',
    },
  },
  {
    id: 'finish',
    group: 'game',
    route: '/ads/finish',
    image: require('../../../assets/design/race-card.jpg'),
    fit: 'cover',
    title: { ru: 'Финиш гонки', en: 'Race finish', pl: 'Meta wyścigu', es: 'Llegada de la regata', fr: "L'arrivée de la course", de: 'Zieleinlauf', it: "L'arrivo della regata" },
    format: {
      ru: 'Видео с наградой и полноэкранная',
      en: 'Rewarded video and full screen',
      pl: 'Wideo z nagrodą i pełny ekran',
      es: 'Vídeo con recompensa y pantalla completa',
      fr: 'Vidéo récompensée et plein écran',
      de: 'Video mit Belohnung und Vollbild',
      it: 'Video con premio e schermo intero',
    },
  },
  {
    id: 'miniGame',
    group: 'game',
    route: '/ads/mini-game',
    image: require('../../../assets/design/hub-menu.jpg'),
    fit: 'cover',
    title: { ru: 'Мини-игра', en: 'Mini game', pl: 'Minigra', es: 'Minijuego', fr: 'Mini-jeu', de: 'Minispiel', it: 'Minigioco' },
    format: {
      ru: 'Баннер-игра MRAID 300x600',
      en: 'MRAID game banner 300x600',
      pl: 'Baner z grą MRAID 300x600',
      es: 'Banner con juego MRAID 300x600',
      fr: 'Bannière jeu MRAID 300x600',
      de: 'MRAID-Spielbanner 300x600',
      it: 'Banner gioco MRAID 300x600',
    },
  },
];
