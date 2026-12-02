import type { L7 } from '../text';

export type ShowcaseResort = {
  id: string;
  country: L7;
  name: L7;
  lat: number;
  lon: number;
  tagline: L7;
  /** First and last month of the season (1-12). */
  season: readonly [number, number];
  wind: L7;
  feature: L7;
  level: 'beginner' | 'experienced';
};

/** Copy of the resorts scene. */
export const RESORTS_TEXT = {
  title: { ru: 'Под парусом в сезон', en: 'Sailing in season', pl: 'Pod żaglami w sezonie', es: 'A vela en temporada', fr: 'À la voile en saison', de: 'Segeln in der Saison', it: 'A vela in stagione' },
  intro: {
    ru: 'Акватории, где удобно провести первую неделю на яхте.',
    en: 'Sailing areas where a first week on a yacht goes easy.',
    pl: 'Akweny, na których łatwo spędzić pierwszy tydzień na jachcie.',
    es: 'Zonas donde pasar con comodidad la primera semana en un velero.',
    fr: 'Des plans d\'eau où passer sereinement une première semaine sur un voilier.',
    de: 'Reviere, in denen die erste Woche auf einer Yacht leichtfällt.',
    it: 'Zone dove passare senza fatica la prima settimana in barca.',
  },
  month: { ru: 'Месяц', en: 'Month', pl: 'Miesiąc', es: 'Mes', fr: 'Mois', de: 'Monat', it: 'Mese' },
  levels: {
    beginner: { ru: 'Новичкам', en: 'For beginners', pl: 'Dla początkujących', es: 'Para principiantes', fr: 'Pour débutants', de: 'Für Einsteiger', it: 'Per principianti' },
    experienced: { ru: 'С опытом', en: 'With experience', pl: 'Z doświadczeniem', es: 'Con experiencia', fr: 'Avec expérience', de: 'Mit Erfahrung', it: 'Con esperienza' },
  },
} as const;

/** Months offered as chips: the core of the European season. */
export const RESORT_MONTHS = [6, 7, 8, 9, 10] as const;

export const SHOWCASE_RESORTS: readonly ShowcaseResort[] = [
  {
    id: 'fethiye',
    country: { ru: 'Турция', en: 'Turkey', pl: 'Turcja', es: 'Turquía', fr: 'Turquie', de: 'Türkei', it: 'Turchia' },
    name: { ru: 'Гёджек и Фетхие', en: 'Göcek and Fethiye', pl: 'Göcek i Fethiye', es: 'Göcek y Fethiye', fr: 'Göcek et Fethiye', de: 'Göcek und Fethiye', it: 'Göcek e Fethiye' },
    lat: 36.7,
    lon: 29.0,
    tagline: {
      ru: '12 бухт за неделю, сосны до самой воды',
      en: '12 bays in a week, pines down to the water',
      pl: '12 zatok w tydzień, sosny aż do wody',
      es: '12 calas en una semana, pinos hasta el agua',
      fr: "12 criques en une semaine, des pins jusqu'à l'eau",
      de: '12 Buchten in einer Woche, Pinien bis ans Wasser',
      it: "12 baie in una settimana, pini fino all'acqua",
    },
    season: [5, 10],
    wind: { ru: 'днём 10-18 уз', en: '10-18 kn by day', pl: 'w dzień 10-18 w.', es: 'de día 10-18 kn', fr: 'en journée 10-18 nd', de: 'tagsüber 10-18 kn', it: 'di giorno 10-18 kn' },
    feature: { ru: 'Тихие бухты', en: 'Sheltered bays', pl: 'Spokojne zatoki', es: 'Calas tranquilas', fr: 'Criques abritées', de: 'Geschützte Buchten', it: 'Baie riparate' },
    level: 'beginner',
  },
  {
    id: 'dalmatia',
    country: { ru: 'Хорватия', en: 'Croatia', pl: 'Chorwacja', es: 'Croacia', fr: 'Croatie', de: 'Kroatien', it: 'Croazia' },
    name: { ru: 'Сплит и острова', en: 'Split and the islands', pl: 'Split i wyspy', es: 'Split y las islas', fr: 'Split et les îles', de: 'Split und die Inseln', it: 'Spalato e le isole' },
    lat: 43.3,
    lon: 16.6,
    tagline: {
      ru: 'Брач и Хвар в одном дне хода',
      en: "Brač and Hvar within a day's sail",
      pl: 'Brač i Hvar w jeden dzień żeglugi',
      es: 'Brač y Hvar a un día de navegación',
      fr: 'Brač et Hvar à une journée de navigation',
      de: 'Brač und Hvar in einem Segeltag',
      it: 'Brač e Hvar a un giorno di navigazione',
    },
    season: [5, 10],
    wind: { ru: 'маэстрал 10-15 уз', en: 'maestral 10-15 kn', pl: 'maestral 10-15 w.', es: 'maestral 10-15 kn', fr: 'maestral 10-15 nd', de: 'Maestral 10-15 kn', it: 'maestrale 10-15 kn' },
    feature: { ru: 'Старые города', en: 'Old towns', pl: 'Stare miasta', es: 'Ciudades antiguas', fr: 'Vieilles villes', de: 'Altstädte', it: 'Città antiche' },
    level: 'beginner',
  },
  {
    id: 'mallorca',
    country: { ru: 'Испания', en: 'Spain', pl: 'Hiszpania', es: 'España', fr: 'Espagne', de: 'Spanien', it: 'Spagna' },
    name: { ru: 'Мальорка', en: 'Mallorca', pl: 'Majorka', es: 'Mallorca', fr: 'Majorque', de: 'Mallorca', it: 'Maiorca' },
    lat: 39.6,
    lon: 2.9,
    tagline: {
      ru: 'Бухты-калы с бирюзовой водой',
      en: 'Little coves with turquoise water',
      pl: 'Małe zatoczki z turkusową wodą',
      es: 'Calas con agua turquesa',
      fr: 'Des calanques à l\'eau turquoise',
      de: 'Kleine Buchten mit türkisem Wasser',
      it: 'Calette con acqua turchese',
    },
    season: [4, 10],
    wind: { ru: 'бриз 8-15 уз', en: 'breeze 8-15 kn', pl: 'bryza 8-15 w.', es: 'brisa 8-15 kn', fr: 'brise 8-15 nd', de: 'Brise 8-15 kn', it: 'brezza 8-15 kn' },
    feature: { ru: 'Длинный сезон', en: 'Long season', pl: 'Długi sezon', es: 'Temporada larga', fr: 'Longue saison', de: 'Lange Saison', it: 'Stagione lunga' },
    level: 'beginner',
  },
  {
    id: 'cyclades',
    country: { ru: 'Греция', en: 'Greece', pl: 'Grecja', es: 'Grecia', fr: 'Grèce', de: 'Griechenland', it: 'Grecia' },
    name: { ru: 'Киклады', en: 'The Cyclades', pl: 'Cyklady', es: 'Las Cícladas', fr: 'Les Cyclades', de: 'Die Kykladen', it: 'Le Cicladi' },
    lat: 37.1,
    lon: 25.2,
    tagline: {
      ru: 'Белые острова и сильный летний мельтеми',
      en: 'White islands and a strong summer meltemi',
      pl: 'Białe wyspy i silne letnie meltemi',
      es: 'Islas blancas y un fuerte meltemi en verano',
      fr: "Des îles blanches et un meltem soutenu l'été",
      de: 'Weiße Inseln und ein kräftiger Sommer-Meltemi',
      it: "Isole bianche e un meltemi forte d'estate",
    },
    season: [5, 10],
    wind: { ru: 'летом 15-25 уз', en: '15-25 kn in summer', pl: 'latem 15-25 w.', es: 'en verano 15-25 kn', fr: "l'été 15-25 nd", de: 'im Sommer 15-25 kn', it: "d'estate 15-25 kn" },
    feature: { ru: 'Открытое море', en: 'Open sea', pl: 'Otwarte morze', es: 'Mar abierto', fr: 'Pleine mer', de: 'Offene See', it: 'Mare aperto' },
    level: 'experienced',
  },
  {
    id: 'sardinia',
    country: { ru: 'Италия', en: 'Italy', pl: 'Włochy', es: 'Italia', fr: 'Italie', de: 'Italien', it: 'Italia' },
    name: { ru: 'Архипелаг Маддалена', en: 'La Maddalena archipelago', pl: 'Archipelag La Maddalena', es: 'Archipiélago de La Maddalena', fr: 'Archipel de La Maddalena', de: 'La-Maddalena-Archipel', it: 'Arcipelago di La Maddalena' },
    lat: 41.2,
    lon: 9.4,
    tagline: {
      ru: 'Гранит, бирюза и национальный парк на воде',
      en: 'Granite, turquoise water and a marine national park',
      pl: 'Granit, turkus i park narodowy na wodzie',
      es: 'Granito, agua turquesa y un parque nacional marino',
      fr: 'Granit, eau turquoise et un parc national marin',
      de: 'Granit, türkises Wasser und ein Meeresnationalpark',
      it: 'Granito, acqua turchese e un parco nazionale marino',
    },
    season: [5, 10],
    wind: { ru: 'мистраль до 25 уз', en: 'mistral up to 25 kn', pl: 'mistral do 25 w.', es: 'mistral de hasta 25 kn', fr: "mistral jusqu'à 25 nd", de: 'Mistral bis 25 kn', it: 'maestrale fino a 25 kn' },
    feature: { ru: 'Пролив Бонифачо', en: 'Strait of Bonifacio', pl: 'Cieśnina Świętego Bonifacego', es: 'Estrecho de Bonifacio', fr: 'Bouches de Bonifacio', de: 'Straße von Bonifacio', it: 'Bocche di Bonifacio' },
    level: 'experienced',
  },
  {
    id: 'masuria',
    country: { ru: 'Польша', en: 'Poland', pl: 'Polska', es: 'Polonia', fr: 'Pologne', de: 'Polen', it: 'Polonia' },
    name: { ru: 'Мазурские озёра', en: 'The Masurian Lakes', pl: 'Wielkie Jeziora Mazurskie', es: 'Los lagos de Masuria', fr: 'Les lacs de Mazurie', de: 'Die Masurischen Seen', it: 'I laghi della Masuria' },
    lat: 53.9,
    lon: 21.7,
    tagline: {
      ru: 'Пресная вода без волны и приливов',
      en: 'Fresh water with no swell or tide',
      pl: 'Słodka woda bez fali i pływów',
      es: 'Agua dulce sin oleaje ni mareas',
      fr: 'De l\'eau douce sans houle ni marée',
      de: 'Süßwasser ohne Welle und Gezeiten',
      it: 'Acqua dolce senza onda né maree',
    },
    season: [5, 9],
    wind: { ru: 'переменчивый 6-12 уз', en: 'shifty 6-12 kn', pl: 'zmienny 6-12 w.', es: 'rolón 6-12 kn', fr: 'changeant 6-12 nd', de: 'drehend 6-12 kn', it: 'variabile 6-12 kn' },
    feature: { ru: 'Озёра и каналы', en: 'Lakes and canals', pl: 'Jeziora i kanały', es: 'Lagos y canales', fr: 'Lacs et canaux', de: 'Seen und Kanäle', it: 'Laghi e canali' },
    level: 'beginner',
  },
];

export function resortsInMonth(month: number): readonly ShowcaseResort[] {
  return SHOWCASE_RESORTS.filter((resort) => month >= resort.season[0] && month <= resort.season[1]);
}
