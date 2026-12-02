/** Copy of the yacht anatomy scene. Part names and descriptions come from src/data/anatomy.ts. */
export const ANATOMY_TEXT = {
  eyebrow: { ru: 'Инфографика', en: 'Infographic', pl: 'Infografika', es: 'Infografía', fr: 'Infographie', de: 'Infografik', it: 'Infografica' },
  title: {
    ru: 'Из чего состоит парусная яхта',
    en: 'What a sailing yacht is made of',
    pl: 'Z czego składa się jacht żaglowy',
    es: 'De qué se compone un velero',
    fr: 'De quoi se compose un voilier',
    de: 'Woraus eine Segelyacht besteht',
    it: 'Di cosa è fatta una barca a vela',
  },
  hint: {
    ru: 'Нажмите на точку: как называется часть и зачем она нужна.',
    en: 'Tap a point to see what the part is called and what it does.',
    pl: 'Dotknij punktu: jak nazywa się część i do czego służy.',
    es: 'Toca un punto para ver cómo se llama la pieza y para qué sirve.',
    fr: "Touchez un point pour voir le nom de la pièce et à quoi elle sert.",
    de: 'Tippen Sie auf einen Punkt: wie das Teil heißt und wozu es dient.',
    it: 'Tocca un punto per vedere come si chiama il pezzo e a cosa serve.',
  },
  allParts: { ru: 'Все части', en: 'All parts', pl: 'Wszystkie części', es: 'Todas las piezas', fr: 'Toutes les pièces', de: 'Alle Teile', it: 'Tutte le parti' },
} as const;

/** Parts numbered on the side drawing: the first lesson's words, spaced so no two marks overlap. */
export const ANATOMY_PARTS = ['mainsail', 'jib', 'mast', 'boom', 'forestay', 'winch', 'wheel', 'rudder', 'keel', 'bow'] as const;
