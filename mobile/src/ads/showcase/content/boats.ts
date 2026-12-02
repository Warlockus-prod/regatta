import type { ImageSourcePropType } from 'react-native';
import type { L7 } from '../text';

export type BoatFactLabel = 'length' | 'cabins' | 'speed' | 'boats' | 'days' | 'perDay';

export type BoatStory = {
  id: string;
  image: ImageSourcePropType;
  kind: L7;
  title: L7;
  body: L7;
  /** Value as written in English (decimal point), unit from UI_TERMS. */
  facts: readonly { value: string; unit?: 'm' | 'kn'; label: BoatFactLabel }[];
};

/** Copy of the boat stories scene. */
export const BOATS_TEXT = {
  counter: { ru: 'из', en: 'of', pl: 'z', es: 'de', fr: 'sur', de: 'von', it: 'di' },
  swipe: { ru: 'Листайте', en: 'Swipe', pl: 'Przesuń', es: 'Desliza', fr: 'Faites glisser', de: 'Wischen', it: 'Scorri' },
  nextUp: { ru: 'Дальше', en: 'Next up', pl: 'Dalej', es: 'A continuación', fr: 'Ensuite', de: 'Als Nächstes', it: 'Dopo' },
  anatomy: { ru: 'Устройство яхты', en: 'Parts of a yacht', pl: 'Budowa jachtu', es: 'Partes de un velero', fr: "Les parties d'un voilier", de: 'Aufbau einer Yacht', it: 'Le parti di una barca' },
  labels: {
    length: { ru: 'длина', en: 'length', pl: 'długość', es: 'eslora', fr: 'longueur', de: 'Länge', it: 'lunghezza' },
    cabins: { ru: 'каюты', en: 'cabins', pl: 'kabiny', es: 'camarotes', fr: 'cabines', de: 'Kabinen', it: 'cabine' },
    speed: { ru: 'ход под парусом', en: 'under sail', pl: 'pod żaglami', es: 'a vela', fr: 'sous voiles', de: 'unter Segeln', it: 'a vela' },
    boats: { ru: 'яхт в группе', en: 'yachts in a group', pl: 'jachtów w grupie', es: 'veleros en el grupo', fr: 'voiliers dans le groupe', de: 'Yachten in der Gruppe', it: 'barche nel gruppo' },
    days: { ru: 'дней', en: 'days', pl: 'dni', es: 'días', fr: 'jours', de: 'Tage', it: 'giorni' },
    perDay: { ru: 'миль в день', en: 'miles a day', pl: 'mil dziennie', es: 'millas al día', fr: 'milles par jour', de: 'Meilen am Tag', it: 'miglia al giorno' },
  },
} as const;

/** Stories in order; the ad page goes after the second one. */
export const BOAT_STORIES: readonly BoatStory[] = [
  {
    id: 'cruiser',
    image: require('../../../../assets/ads/cruiser.jpg'),
    kind: { ru: 'Однокорпусная яхта', en: 'Monohull yacht', pl: 'Jacht jednokadłubowy', es: 'Velero monocasco', fr: 'Voilier monocoque', de: 'Einrumpfyacht', it: 'Barca monoscafo' },
    title: { ru: 'Крейсер 46 футов', en: '46 ft cruiser', pl: 'Jacht turystyczny 46 stóp', es: 'Crucero de 46 pies', fr: 'Croiseur de 46 pieds', de: 'Fahrtenyacht 46 Fuß', it: 'Cabinato da 46 piedi' },
    body: {
      ru: 'На такой лодке обычно проходят первую неделю: 4 каюты, штурвал в кокпите, грот и стаксель на закрутке.',
      en: 'The usual boat for a first week: 4 cabins, a wheel in the cockpit, a furling mainsail and jib.',
      pl: 'Na takiej łodzi zwykle spędza się pierwszy tydzień: 4 kabiny, koło sterowe w kokpicie, grot i fok na rolerach.',
      es: 'El barco habitual para la primera semana: 4 camarotes, rueda en la bañera, mayor y foque enrollables.',
      fr: 'Le bateau habituel pour une première semaine : 4 cabines, une barre à roue dans le cockpit, grand-voile et foc sur enrouleur.',
      de: 'Das übliche Boot für die erste Woche: 4 Kabinen, Steuerrad im Cockpit, Groß und Fock auf Rollanlage.',
      it: 'La barca tipica della prima settimana: 4 cabine, timone a ruota in pozzetto, randa e fiocco avvolgibili.',
    },
    facts: [
      { value: '13.9', unit: 'm', label: 'length' },
      { value: '4', label: 'cabins' },
      { value: '7', unit: 'kn', label: 'speed' },
    ],
  },
  {
    id: 'catamaran',
    image: require('../../../../assets/ads/catamaran.jpg'),
    kind: { ru: 'Двухкорпусная яхта', en: 'Twin-hull yacht', pl: 'Jacht dwukadłubowy', es: 'Velero de dos cascos', fr: 'Voilier à deux coques', de: 'Zweirumpfyacht', it: 'Barca a due scafi' },
    title: { ru: 'Катамаран 42 фута', en: '42 ft catamaran', pl: 'Katamaran 42 stopy', es: 'Catamarán de 42 pies', fr: 'Catamaran de 42 pieds', de: 'Katamaran 42 Fuß', it: 'Catamarano da 42 piedi' },
    body: {
      ru: 'Два корпуса почти не дают крена: просторно, устойчиво на якоре и удобно для семьи.',
      en: 'Two hulls barely heel: lots of room, steady at anchor and easy for a family.',
      pl: 'Dwa kadłuby prawie się nie przechylają: dużo miejsca, stabilnie na kotwicy i wygodnie dla rodziny.',
      es: 'Dos cascos apenas escoran: mucho espacio, estable fondeado y cómodo para la familia.',
      fr: "Deux coques qui gîtent à peine : de l'espace, de la stabilité au mouillage, idéal en famille.",
      de: 'Zwei Rümpfe krängen kaum: viel Platz, ruhig vor Anker und bequem für Familien.',
      it: "Due scafi che sbandano appena: tanto spazio, stabilità all'ancora e comodità per la famiglia.",
    },
    facts: [
      { value: '12.8', unit: 'm', label: 'length' },
      { value: '4', label: 'cabins' },
      { value: '8', unit: 'kn', label: 'speed' },
    ],
  },
  {
    id: 'racer',
    image: require('../../../../assets/ads/racer.jpg'),
    kind: { ru: 'Спортивная яхта', en: 'Performance yacht', pl: 'Jacht sportowy', es: 'Velero deportivo', fr: 'Voilier de course', de: 'Sportyacht', it: 'Barca sportiva' },
    title: { ru: 'Гоночный крейсер 36 футов', en: '36 ft racer-cruiser', pl: 'Jacht regatowy 36 stóp', es: 'Crucero de regatas de 36 pies', fr: 'Croiseur de course de 36 pieds', de: 'Regattayacht 36 Fuß', it: 'Cruiser regata da 36 piedi' },
    body: {
      ru: 'Лёгкая лодка для регат: больше парусов, меньше кают, экипаж работает на шкотах весь день.',
      en: 'A light boat for regattas: more sail, fewer cabins, and a crew on the sheets all day.',
      pl: 'Lekka łódź na regaty: więcej żagli, mniej kabin, załoga pracuje na szotach cały dzień.',
      es: 'Un barco ligero para regatas: más vela, menos camarotes y la tripulación en las escotas todo el día.',
      fr: 'Un bateau léger pour les régates : plus de voile, moins de cabines, un équipage aux écoutes toute la journée.',
      de: 'Ein leichtes Boot für Regatten: mehr Segel, weniger Kabinen, die Crew den ganzen Tag an den Schoten.',
      it: 'Una barca leggera per le regate: più vele, meno cabine, equipaggio sulle scotte tutto il giorno.',
    },
    facts: [
      { value: '11', unit: 'm', label: 'length' },
      { value: '2', label: 'cabins' },
      { value: '8', unit: 'kn', label: 'speed' },
    ],
  },
  {
    id: 'flotilla',
    image: require('../../../../assets/ads/marina-aerial.jpg'),
    kind: { ru: 'Флотилия', en: 'Flotilla', pl: 'Flotylla', es: 'Flotilla', fr: 'Flottille', de: 'Flottille', it: 'Flottiglia' },
    title: { ru: 'Неделя в бухтах', en: 'A week in the bays', pl: 'Tydzień w zatokach', es: 'Una semana de calas', fr: 'Une semaine de criques', de: 'Eine Woche in den Buchten', it: 'Una settimana tra le baie' },
    body: {
      ru: 'Несколько яхт идут одним маршрутом и вечером встают в одной бухте: так проще в первый раз.',
      en: 'Several yachts follow one route and share a bay each evening: the easy way to start.',
      pl: 'Kilka jachtów płynie jedną trasą i wieczorem staje w jednej zatoce: tak najłatwiej za pierwszym razem.',
      es: 'Varios veleros siguen la misma ruta y por la noche fondean en la misma cala: lo más fácil la primera vez.',
      fr: 'Plusieurs voiliers suivent la même route et mouillent le soir dans la même crique : le plus simple pour débuter.',
      de: 'Mehrere Yachten segeln eine Route und liegen abends in derselben Bucht: so ist der Einstieg am leichtesten.',
      it: 'Più barche seguono la stessa rotta e la sera danno fondo nella stessa baia: il modo più semplice per iniziare.',
    },
    facts: [
      { value: '5-8', label: 'boats' },
      { value: '7', label: 'days' },
      { value: '15-25', label: 'perDay' },
    ],
  },
];
