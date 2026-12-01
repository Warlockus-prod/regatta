import type { L7 } from '../text';

/** A sailing spot of the showcase: weather chips, marina pins on the map. */
export type ShowcaseSpot = {
  id: string;
  name: L7;
  region: L7;
  lat: number;
  lon: number;
  /** IANA time zones whose phones open the weather scene on this spot. No location is asked. */
  timeZones: readonly string[];
  /** Sailing season, first and last month (1-12). */
  season: readonly [number, number];
  /** Typical wind, short. */
  wind: L7;
  about: L7;
};

/** A place name: Russian spelling, the local Latin spelling everywhere else unless overridden. */
function place(ru: string, latin: string, overrides: Partial<L7> = {}): L7 {
  return { ru, en: latin, pl: latin, es: latin, fr: latin, de: latin, it: latin, ...overrides };
}

export const SHOWCASE_SPOTS: readonly ShowcaseSpot[] = [
  {
    id: 'gocek',
    name: place('Гёджек', 'Göcek'),
    region: { ru: 'Турция, залив Фетхие', en: 'Turkey, Gulf of Fethiye', pl: 'Turcja, Zatoka Fethiye', es: 'Turquía, golfo de Fethiye', fr: 'Turquie, golfe de Fethiye', de: 'Türkei, Golf von Fethiye', it: 'Turchia, golfo di Fethiye' },
    lat: 36.75,
    lon: 28.94,
    timeZones: ['Europe/Istanbul'],
    season: [5, 10],
    wind: { ru: 'дневной бриз 10-18 уз', en: 'afternoon breeze 10-18 kn', pl: 'bryza w dzień 10-18 w.', es: 'brisa de tarde 10-18 kn', fr: "brise de l'après-midi 10-18 nd", de: 'Nachmittagsbrise 10-18 kn', it: 'brezza pomeridiana 10-18 kn' },
    about: {
      ru: '12 бухт в дне хода, сосны до самой воды.',
      en: "12 bays within a day's sail, pines down to the water.",
      pl: '12 zatok w zasięgu dnia żeglugi, sosny aż do wody.',
      es: '12 calas a un día de navegación, pinos hasta el agua.',
      fr: "12 criques à une journée de navigation, des pins jusqu'à l'eau.",
      de: '12 Buchten in einem Segeltag, Pinien bis ans Wasser.',
      it: "12 baie in un giorno di navigazione, pini fino all'acqua.",
    },
  },
  {
    id: 'split',
    name: place('Сплит', 'Split'),
    region: { ru: 'Хорватия, Далмация', en: 'Croatia, Dalmatia', pl: 'Chorwacja, Dalmacja', es: 'Croacia, Dalmacia', fr: 'Croatie, Dalmatie', de: 'Kroatien, Dalmatien', it: 'Croazia, Dalmazia' },
    lat: 43.51,
    lon: 16.44,
    timeZones: ['Europe/Zagreb', 'Europe/Belgrade', 'Europe/Ljubljana', 'Europe/Sarajevo', 'Europe/Podgorica'],
    season: [5, 10],
    wind: { ru: 'маэстрал днём, бора зимой', en: 'maestral by day, bora in winter', pl: 'maestral w dzień, bura zimą', es: 'maestral de día, bora en invierno', fr: 'maestral le jour, bora en hiver', de: 'Maestral am Tag, Bora im Winter', it: "maestrale di giorno, bora d'inverno" },
    about: {
      ru: 'Острова Брач и Хвар в одном дне хода.',
      en: "The islands of Brač and Hvar are a day's sail away.",
      pl: 'Wyspy Brač i Hvar w jeden dzień żeglugi.',
      es: 'Las islas de Brač y Hvar, a un día de navegación.',
      fr: 'Les îles de Brač et Hvar à une journée de navigation.',
      de: 'Die Inseln Brač und Hvar in einem Segeltag.',
      it: 'Le isole di Brač e Hvar a un giorno di navigazione.',
    },
  },
  {
    id: 'palma',
    name: place('Пальма', 'Palma'),
    region: { ru: 'Испания, Мальорка', en: 'Spain, Mallorca', pl: 'Hiszpania, Majorka', es: 'España, Mallorca', fr: 'Espagne, Majorque', de: 'Spanien, Mallorca', it: 'Spagna, Maiorca' },
    lat: 39.57,
    lon: 2.65,
    timeZones: ['Europe/Madrid', 'Atlantic/Canary'],
    season: [4, 10],
    wind: { ru: 'морской бриз 8-15 уз', en: 'sea breeze 8-15 kn', pl: 'bryza morska 8-15 w.', es: 'brisa marina 8-15 kn', fr: 'brise de mer 8-15 nd', de: 'Seebrise 8-15 kn', it: 'brezza di mare 8-15 kn' },
    about: {
      ru: 'Большая марина и тёплая вода с апреля.',
      en: 'A large marina and warm water from April.',
      pl: 'Duża marina i ciepła woda od kwietnia.',
      es: 'Un gran puerto deportivo y agua templada desde abril.',
      fr: 'Une grande marina et une eau tiède dès avril.',
      de: 'Große Marina und warmes Wasser ab April.',
      it: 'Un grande porto turistico e acqua calda da aprile.',
    },
  },
  {
    id: 'mykonos',
    name: place('Миконос', 'Mykonos', { es: 'Míkonos', it: 'Mykonos' }),
    region: { ru: 'Греция, Киклады', en: 'Greece, Cyclades', pl: 'Grecja, Cyklady', es: 'Grecia, Cícladas', fr: 'Grèce, Cyclades', de: 'Griechenland, Kykladen', it: 'Grecia, Cicladi' },
    lat: 37.45,
    lon: 25.33,
    timeZones: ['Europe/Athens', 'Asia/Nicosia', 'Europe/Bucharest', 'Europe/Sofia'],
    season: [5, 10],
    wind: { ru: 'мельтеми летом, 15-25 уз', en: 'meltemi in summer, 15-25 kn', pl: 'meltemi latem, 15-25 w.', es: 'meltemi en verano, 15-25 kn', fr: "meltem l'été, 15-25 nd", de: 'Meltemi im Sommer, 15-25 kn', it: "meltemi d'estate, 15-25 kn" },
    about: {
      ru: 'Летом дует мельтеми: место для опытных экипажей.',
      en: 'The summer meltemi makes it a place for experienced crews.',
      pl: 'Latem wieje meltemi: miejsce dla doświadczonych załóg.',
      es: 'En verano sopla el meltemi: zona para tripulaciones con experiencia.',
      fr: "L'été souffle le meltem : un plan d'eau pour équipages expérimentés.",
      de: 'Im Sommer weht der Meltemi: ein Revier für erfahrene Crews.',
      it: "D'estate soffia il meltemi: zona per equipaggi esperti.",
    },
  },
  {
    id: 'hyeres',
    name: place('Йер', 'Hyères'),
    region: { ru: 'Франция, Лазурный берег', en: "France, Côte d'Azur", pl: 'Francja, Lazurowe Wybrzeże', es: 'Francia, Costa Azul', fr: "France, Côte d'Azur", de: "Frankreich, Côte d'Azur", it: 'Francia, Costa Azzurra' },
    lat: 43.07,
    lon: 6.15,
    timeZones: ['Europe/Paris', 'Europe/Monaco', 'Europe/Rome', 'Europe/Malta'],
    season: [4, 10],
    wind: { ru: 'мистраль, порывы до 30 уз', en: 'mistral, gusts up to 30 kn', pl: 'mistral, porywy do 30 w.', es: 'mistral, rachas de hasta 30 kn', fr: "mistral, rafales jusqu'à 30 nd", de: 'Mistral, Böen bis 30 kn', it: 'mistral, raffiche fino a 30 kn' },
    about: {
      ru: 'Острова Поркероль и Пор-Крос рядом с берегом.',
      en: 'The islands of Porquerolles and Port-Cros lie close to shore.',
      pl: 'Wyspy Porquerolles i Port-Cros tuż przy brzegu.',
      es: 'Las islas de Porquerolles y Port-Cros, cerca de la costa.',
      fr: 'Les îles de Porquerolles et de Port-Cros tout près de la côte.',
      de: 'Die Inseln Porquerolles und Port-Cros liegen nah an der Küste.',
      it: 'Le isole di Porquerolles e Port-Cros vicino alla costa.',
    },
  },
  {
    id: 'cowes',
    name: place('Каус', 'Cowes'),
    region: { ru: 'Англия, остров Уайт', en: 'England, Isle of Wight', pl: 'Anglia, wyspa Wight', es: 'Inglaterra, isla de Wight', fr: 'Angleterre, île de Wight', de: 'England, Isle of Wight', it: 'Inghilterra, isola di Wight' },
    lat: 50.76,
    lon: -1.3,
    timeZones: ['Europe/London', 'Europe/Dublin', 'Europe/Lisbon'],
    season: [5, 9],
    wind: { ru: 'западные ветры и сильные течения', en: 'westerlies and strong tides', pl: 'wiatry zachodnie i silne prądy pływowe', es: 'vientos del oeste y fuertes corrientes de marea', fr: "vents d'ouest et forts courants de marée", de: 'Westwinde und starke Gezeitenströme', it: 'venti da ovest e forti correnti di marea' },
    about: {
      ru: 'Родина парусных регат, течения меняются каждые шесть часов.',
      en: 'The home of yacht racing, with tides that turn every six hours.',
      pl: 'Kolebka regat żeglarskich, prądy zmieniają się co sześć godzin.',
      es: 'Cuna de las regatas, con corrientes que cambian cada seis horas.',
      fr: "Berceau des régates, avec des courants qui s'inversent toutes les six heures.",
      de: 'Wiege des Regattasports, die Gezeiten kentern alle sechs Stunden.',
      it: 'Culla delle regate, con correnti che cambiano ogni sei ore.',
    },
  },
  {
    id: 'kiel',
    name: place('Киль', 'Kiel', { it: 'Kiel' }),
    region: { ru: 'Германия, Кильский залив', en: 'Germany, Kiel Bay', pl: 'Niemcy, Zatoka Kilońska', es: 'Alemania, bahía de Kiel', fr: 'Allemagne, baie de Kiel', de: 'Deutschland, Kieler Bucht', it: 'Germania, baia di Kiel' },
    lat: 54.32,
    lon: 10.14,
    timeZones: ['Europe/Berlin', 'Europe/Copenhagen', 'Europe/Amsterdam', 'Europe/Brussels', 'Europe/Stockholm', 'Europe/Oslo', 'Europe/Zurich', 'Europe/Vienna'],
    season: [5, 9],
    wind: { ru: 'ровный западный 10-16 уз', en: 'steady westerly 10-16 kn', pl: 'równy zachodni 10-16 w.', es: 'poniente constante 10-16 kn', fr: "vent d'ouest régulier 10-16 nd", de: 'gleichmäßiger Westwind 10-16 kn', it: 'ponente regolare 10-16 kn' },
    about: {
      ru: 'Город Кильской недели, самой большой парусной регаты мира.',
      en: "Home of Kiel Week, the world's largest sailing event.",
      pl: 'Miasto Kieler Woche, największej imprezy żeglarskiej świata.',
      es: 'La ciudad de la Kieler Woche, el mayor evento de vela del mundo.',
      fr: 'La ville de la Kieler Woche, le plus grand événement nautique du monde.',
      de: 'Stadt der Kieler Woche, des größten Segelereignisses der Welt.',
      it: 'La città della Kieler Woche, il più grande evento velico del mondo.',
    },
  },
  {
    id: 'sopot',
    name: place('Сопот', 'Sopot'),
    region: { ru: 'Польша, Гданьский залив', en: 'Poland, Gulf of Gdańsk', pl: 'Polska, Zatoka Gdańska', es: 'Polonia, golfo de Gdansk', fr: 'Pologne, baie de Gdańsk', de: 'Polen, Danziger Bucht', it: 'Polonia, golfo di Danzica' },
    lat: 54.45,
    lon: 18.57,
    timeZones: ['Europe/Warsaw', 'Europe/Vilnius', 'Europe/Riga', 'Europe/Tallinn', 'Europe/Prague'],
    season: [5, 9],
    wind: { ru: 'бриз с моря 8-14 уз', en: 'onshore breeze 8-14 kn', pl: 'bryza od morza 8-14 w.', es: 'brisa del mar 8-14 kn', fr: 'brise de mer 8-14 nd', de: 'auflandige Brise 8-14 kn', it: 'brezza dal mare 8-14 kn' },
    about: {
      ru: 'Длинный мол и открытая вода Гданьского залива.',
      en: 'A long pier and the open water of the Gulf of Gdańsk.',
      pl: 'Długie molo i otwarta woda Zatoki Gdańskiej.',
      es: 'Un largo muelle y las aguas abiertas del golfo de Gdansk.',
      fr: 'Une longue jetée et les eaux ouvertes de la baie de Gdańsk.',
      de: 'Eine lange Seebrücke und das offene Wasser der Danziger Bucht.',
      it: 'Un lungo molo e le acque aperte del golfo di Danzica.',
    },
  },
  {
    id: 'gizycko',
    name: place('Гижицко', 'Giżycko'),
    region: { ru: 'Польша, Мазурские озёра', en: 'Poland, Masurian Lakes', pl: 'Polska, Wielkie Jeziora Mazurskie', es: 'Polonia, lagos de Masuria', fr: 'Pologne, lacs de Mazurie', de: 'Polen, Masurische Seen', it: 'Polonia, laghi della Masuria' },
    lat: 54.04,
    lon: 21.77,
    timeZones: [],
    season: [5, 9],
    wind: { ru: 'переменчивый ветер, без волны', en: 'shifty wind, no swell', pl: 'zmienny wiatr, bez fali', es: 'viento rolado, sin oleaje', fr: 'vent changeant, pas de houle', de: 'drehender Wind, keine Welle', it: 'vento variabile, niente onda' },
    about: {
      ru: 'Озёра без приливов и волны: место для первого выхода.',
      en: 'Lakes with no tide or swell: a place for a first sail.',
      pl: 'Jeziora bez pływów i fali: miejsce na pierwszy rejs.',
      es: 'Lagos sin mareas ni oleaje: un lugar para la primera salida.',
      fr: "Des lacs sans marée ni houle : l'endroit pour une première sortie.",
      de: 'Seen ohne Gezeiten und Welle: ein Ort für den ersten Törn.',
      it: 'Laghi senza maree né onda: il posto per la prima uscita.',
    },
  },
];

export function spotById(id: string | undefined): ShowcaseSpot | undefined {
  return SHOWCASE_SPOTS.find((spot) => spot.id === id);
}

/** The spot for the phone's time zone; Göcek when the zone is not one of ours. No location is asked. */
export function spotForTimeZone(timeZone: string | undefined): { spot: ShowcaseSpot; matched: boolean } {
  const match = timeZone ? SHOWCASE_SPOTS.find((spot) => spot.timeZones.includes(timeZone)) : undefined;
  return { spot: match ?? SHOWCASE_SPOTS[0], matched: match !== undefined };
}

/** The phone's IANA time zone, or undefined when the runtime has no Intl time zones. */
export function deviceTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}
