import type { L7 } from '../text';

/** Copy of the race finish scene. */
export const FINISH_TEXT = {
  meta: {
    ru: 'Гёджек · средний ветер · 8 лодок',
    en: 'Göcek · medium wind · 8 boats',
    pl: 'Göcek · średni wiatr · 8 łodzi',
    es: 'Göcek · viento medio · 8 barcos',
    fr: 'Göcek · vent moyen · 8 bateaux',
    de: 'Göcek · mittlerer Wind · 8 Boote',
    it: 'Göcek · vento medio · 8 barche',
  },
  race: { ru: 'Гонка', en: 'Race', pl: 'Wyścig', es: 'Regata', fr: 'Course', de: 'Wettfahrt', it: 'Regata' },
  placeOf: { ru: 'место из 8', en: 'place of 8', pl: 'miejsce na 8', es: 'puesto de 8', fr: 'place sur 8', de: 'Platz von 8', it: 'posto su 8' },
  medals: {
    gold: { ru: 'Золото', en: 'Gold', pl: 'Złoto', es: 'Oro', fr: 'Or', de: 'Gold', it: 'Oro' },
    silver: { ru: 'Серебро', en: 'Silver', pl: 'Srebro', es: 'Plata', fr: 'Argent', de: 'Silber', it: 'Argento' },
    bronze: { ru: 'Бронза', en: 'Bronze', pl: 'Brąz', es: 'Bronce', fr: 'Bronze', de: 'Bronze', it: 'Bronzo' },
  },
  offerTitle: {
    ru: 'Подсказка тактика на следующую гонку',
    en: "A tactician's tip for the next race",
    pl: 'Wskazówka taktyka na następny wyścig',
    es: 'Un consejo del táctico para la próxima regata',
    fr: 'Un conseil du tacticien pour la prochaine course',
    de: 'Ein Tipp vom Taktiker für die nächste Wettfahrt',
    it: 'Un consiglio del tattico per la prossima regata',
  },
  offerBody: {
    ru: 'Ролик на 15 секунд, подсказка откроется сразу после него.',
    en: 'A 15 second video, and the tip opens right after it.',
    pl: 'Film na 15 sekund, wskazówka otworzy się zaraz po nim.',
    es: 'Un vídeo de 15 segundos y el consejo se abre justo después.',
    fr: 'Une vidéo de 15 secondes, le conseil s\'ouvre juste après.',
    de: 'Ein Video von 15 Sekunden, danach öffnet sich der Tipp.',
    it: 'Un video di 15 secondi, poi il consiglio si apre subito.',
  },
  watch: { ru: 'Смотреть ролик', en: 'Watch the video', pl: 'Obejrzyj film', es: 'Ver el vídeo', fr: 'Voir la vidéo', de: 'Video ansehen', it: 'Guarda il video' },
  tipTitle: { ru: 'Подсказка тактика', en: "Tactician's tip", pl: 'Wskazówka taktyka', es: 'Consejo del táctico', fr: 'Conseil du tacticien', de: 'Tipp vom Taktiker', it: 'Consiglio del tattico' },
  tip: {
    ru: 'К середине гонки ветер заходит вправо: стартуйте ближе к правому краю линии и держитесь правой стороны дистанции.',
    en: 'The wind veers right by mid-race: start near the right end of the line and stay on the right side of the course.',
    pl: 'W połowie wyścigu wiatr skręca w prawo: startuj bliżej prawego końca linii i trzymaj się prawej strony trasy.',
    es: 'A mitad de regata el viento role a la derecha: sal cerca del extremo derecho de la línea y quédate en el lado derecho del campo.',
    fr: 'À mi-course, le vent refuse vers la droite : partez près du bout droit de la ligne et restez à droite du parcours.',
    de: 'Zur Mitte der Wettfahrt dreht der Wind nach rechts: Starten Sie nahe dem rechten Ende der Linie und bleiben Sie rechts auf dem Kurs.',
    it: 'A metà regata il vento ruota a destra: parti vicino all\'estremo destro della linea e resta sul lato destro del campo.',
  },
  next: { ru: 'Следующая гонка', en: 'Next race', pl: 'Następny wyścig', es: 'Siguiente regata', fr: 'Course suivante', de: 'Nächste Wettfahrt', it: 'Prossima regata' },
  again: { ru: 'Повторить эту', en: 'Sail it again', pl: 'Powtórz ten', es: 'Repetir esta', fr: 'Refaire celle-ci', de: 'Diese wiederholen', it: 'Ripeti questa' },
  nextHint: {
    ru: 'Между гонками может показаться реклама на весь экран.',
    en: 'A full-screen ad may appear between races.',
    pl: 'Między wyścigami może pojawić się reklama na cały ekran.',
    es: 'Entre regatas puede aparecer un anuncio a pantalla completa.',
    fr: 'Une publicité plein écran peut apparaître entre deux courses.',
    de: 'Zwischen den Wettfahrten kann eine Vollbild-Anzeige erscheinen.',
    it: 'Tra una regata e l\'altra può comparire un annuncio a schermo intero.',
  },
  you: { ru: 'Вы', en: 'You', pl: 'Ty', es: 'Tú', fr: 'Vous', de: 'Sie', it: 'Tu' },
} as const;

/** Boat names of the bots, winds of the Mediterranean. */
export const FINISH_BOATS: readonly L7[] = [
  { ru: 'Мистраль', en: 'Mistral', pl: 'Mistral', es: 'Mistral', fr: 'Mistral', de: 'Mistral', it: 'Maestrale' },
  { ru: 'Борей', en: 'Boreas', pl: 'Boreasz', es: 'Bóreas', fr: 'Borée', de: 'Boreas', it: 'Borea' },
  { ru: 'Зефир', en: 'Zephyr', pl: 'Zefir', es: 'Céfiro', fr: 'Zéphyr', de: 'Zephyr', it: 'Zefiro' },
  { ru: 'Сирокко', en: 'Sirocco', pl: 'Sirocco', es: 'Siroco', fr: 'Sirocco', de: 'Schirokko', it: 'Scirocco' },
];

/** Three races of a series: the player's place and finish time in each. */
export const FINISH_RACES = [
  { place: 3, time: '12:48' },
  { place: 2, time: '12:21' },
  { place: 1, time: '11:57' },
] as const;
