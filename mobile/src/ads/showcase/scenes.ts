import type { Href } from 'expo-router';
import type { ImageSourcePropType } from 'react-native';
import type { L7 } from './text';

export type ShowcaseSceneId = 'weather' | 'resorts' | 'marinas' | 'boats' | 'anatomy' | 'finish' | 'miniGame' | 'inGame';

export type ShowcaseScene = {
  id: ShowcaseSceneId;
  route: Href;
  image: ImageSourcePropType;
  /** Drawings sit on paper and are fitted, photos fill the card. */
  fit: 'cover' | 'contain';
  title: L7;
  /** Which ad format the scene shows and where. */
  format: L7;
};

/** The eight showcase scenes in hub order. Each puts one ad format where it would live in the app. */
export const SHOWCASE_SCENES: readonly ShowcaseScene[] = [
  {
    id: 'weather',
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
    id: 'finish',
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
  {
    id: 'inGame',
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
];
