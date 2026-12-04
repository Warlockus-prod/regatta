import { useMemo } from 'react';
import { useI18n } from '../../i18n/context';
import type { Lang } from '../../i18n/languages';

/** A string in all seven app languages. Showcase copy is complete in every language. */
export type L7 = Record<Lang, string>;

/** Shared copy of the Ads showcase: the hub, the «Ad» mark, the technical sheet and our own ads. */
export const SHOWCASE_TEXT = {
  mark: { ru: 'Реклама', en: 'Ad', pl: 'Reklama', es: 'Anuncio', fr: 'Publicité', de: 'Anzeige', it: 'Pubblicità' },
  markHint: {
    ru: 'Долгое нажатие открывает технические данные',
    en: 'Long press opens the technical details',
    pl: 'Długie naciśnięcie otwiera dane techniczne',
    es: 'Una pulsación larga abre los datos técnicos',
    fr: 'Un appui long ouvre les données techniques',
    de: 'Langes Drücken öffnet die technischen Daten',
    it: 'Una pressione lunga apre i dati tecnici',
  },
  hub: {
    eyebrow: { ru: 'Витрина', en: 'Showcase', pl: 'Witryna', es: 'Escaparate', fr: 'Vitrine', de: 'Schaufenster', it: 'Vetrina' },
    title: {
      ru: 'Реклама на настоящих экранах приложения',
      en: 'Ads on real app screens',
      pl: 'Reklamy na prawdziwych ekranach aplikacji',
      es: 'Anuncios en pantallas reales de la app',
      fr: "Des publicités sur de vrais écrans de l'app",
      de: 'Werbung auf echten App-Bildschirmen',
      it: "Pubblicità su vere schermate dell'app",
    },
    intro: {
      ru: 'Сцены приложения и игры: в каждой формат стоит там, где он будет жить. Реклама неперсонализированная, запрос уходит только когда сцена открыта.',
      en: 'Scenes of the app and the game, each with the format where it would live. Ads are not personalised, and a request goes out only while a scene is open.',
      pl: 'Sceny aplikacji i gry: w każdej format stoi tam, gdzie będzie żył. Reklamy nie są spersonalizowane, a żądanie wychodzi tylko przy otwartej scenie.',
      es: 'Escenas de la app y del juego: en cada una el formato está donde viviría. Los anuncios no son personalizados y la solicitud solo sale con la escena abierta.',
      fr: "Des scènes de l'app et du jeu : dans chacune, le format est là où il vivrait. Les publicités ne sont pas personnalisées et la requête ne part que scène ouverte.",
      de: 'Szenen aus App und Spiel: In jeder steht das Format dort, wo es leben würde. Die Werbung ist nicht personalisiert, eine Anfrage geht nur bei geöffneter Szene raus.',
      it: "Scene dell'app e del gioco: in ognuna il formato è dove vivrebbe. Gli annunci non sono personalizzati e la richiesta parte solo a scena aperta.",
    },
    groups: {
      app: { ru: 'Экраны приложения', en: 'App screens', pl: 'Ekrany aplikacji', es: 'Pantallas de la app', fr: "Écrans de l'app", de: 'App-Bildschirme', it: "Schermate dell'app" },
      game: { ru: 'Игра и гонка', en: 'Game and race', pl: 'Gra i wyścig', es: 'Juego y regata', fr: 'Jeu et course', de: 'Spiel und Wettfahrt', it: 'Gioco e regata' },
    },
    catalog: {
      ru: 'Каталог форматов',
      en: 'Format catalogue',
      pl: 'Katalog formatów',
      es: 'Catálogo de formatos',
      fr: 'Catalogue des formats',
      de: 'Formatkatalog',
      it: 'Catalogo dei formati',
    },
    catalogHint: {
      ru: 'Технические экраны: ID мест, запросы и ответы сервера',
      en: 'Technical screens: place ids, requests and server answers',
      pl: 'Ekrany techniczne: ID miejsc, żądania i odpowiedzi serwera',
      es: 'Pantallas técnicas: ID de espacios, solicitudes y respuestas del servidor',
      fr: 'Écrans techniques : ID des emplacements, requêtes et réponses du serveur',
      de: 'Technische Bildschirme: Platz-IDs, Anfragen und Serverantworten',
      it: 'Schermate tecniche: ID degli spazi, richieste e risposte del server',
    },
  },
  sheet: {
    title: { ru: 'Технические данные', en: 'Technical details', pl: 'Dane techniczne', es: 'Datos técnicos', fr: 'Données techniques', de: 'Technische Daten', it: 'Dati tecnici' },
    note: {
      ru: 'Только для проверки. Открывается долгим нажатием на метку «Реклама», на обычных экранах не видно.',
      en: 'For checks only. Opens with a long press on the "Ad" mark and is never shown on regular screens.',
      pl: 'Tylko do sprawdzania. Otwiera się długim naciśnięciem znacznika "Reklama", na zwykłych ekranach go nie widać.',
      es: 'Solo para comprobaciones. Se abre con una pulsación larga en la marca "Anuncio" y no se ve en las pantallas normales.',
      fr: 'Pour les vérifications uniquement. S\'ouvre par un appui long sur la mention "Publicité", invisible sur les écrans normaux.',
      de: 'Nur zur Prüfung. Öffnet sich mit langem Drücken auf die Markierung "Anzeige" und ist auf normalen Bildschirmen nicht zu sehen.',
      it: 'Solo per le verifiche. Si apre con una pressione lunga sul segno "Pubblicità" e non compare nelle schermate normali.',
    },
    app: { ru: 'Приложение', en: 'App', pl: 'Aplikacja', es: 'App', fr: 'App', de: 'App', it: 'App' },
    house: {
      ru: 'Сервер не вернул рекламу, на месте показана наша собственная.',
      en: 'The server returned no ad, so our own ad fills the place.',
      pl: 'Serwer nie zwrócił reklamy, w tym miejscu jest nasza własna.',
      es: 'El servidor no devolvió ningún anuncio, el espacio muestra uno propio.',
      fr: "Le serveur n'a renvoyé aucune publicité, l'emplacement affiche la nôtre.",
      de: 'Der Server hat keine Anzeige geliefert, der Platz zeigt unsere eigene.',
      it: 'Il server non ha restituito annunci, lo spazio mostra il nostro.',
    },
  },
  house: {
    course: {
      title: { ru: 'Курс «С нуля»', en: 'The "From zero" course', pl: 'Kurs "Od zera"', es: 'El curso "Desde cero"', fr: 'Le cours "Depuis zéro"', de: 'Der Kurs "Von null an"', it: 'Il corso "Da zero"' },
      body: {
        ru: '8 уроков перед первой неделей на яхте',
        en: '8 lessons before your first week on a yacht',
        pl: '8 lekcji przed pierwszym tygodniem na jachcie',
        es: '8 lecciones antes de tu primera semana en un velero',
        fr: '8 leçons avant votre première semaine sur un voilier',
        de: '8 Lektionen vor der ersten Woche auf einer Yacht',
        it: '8 lezioni prima della prima settimana in barca a vela',
      },
      cta: { ru: 'Начать', en: 'Start', pl: 'Zacznij', es: 'Empezar', fr: 'Commencer', de: 'Starten', it: 'Inizia' },
    },
    race: {
      title: { ru: 'Гонка с ботами', en: 'Race against bots', pl: 'Wyścig z botami', es: 'Regata contra bots', fr: 'Régate contre des bots', de: 'Regatta gegen Bots', it: 'Regata contro i bot' },
      body: {
        ru: 'Старт через минуту: 8 лодок и настоящий ветер',
        en: 'Start in a minute: 8 boats and real wind',
        pl: 'Start za minutę: 8 łodzi i prawdziwy wiatr',
        es: 'Salida en un minuto: 8 barcos y viento real',
        fr: 'Départ dans une minute : 8 bateaux et du vrai vent',
        de: 'Start in einer Minute: 8 Boote und echter Wind',
        it: 'Partenza tra un minuto: 8 barche e vento vero',
      },
      cta: { ru: 'На старт', en: 'Go racing', pl: 'Na start', es: 'A la salida', fr: 'Au départ', de: 'Zum Start', it: 'Al via' },
    },
    spots: {
      title: { ru: 'Ветер на акваториях', en: 'Wind at sailing spots', pl: 'Wiatr na akwenach', es: 'Viento en las zonas de navegación', fr: 'Le vent sur les plans d\'eau', de: 'Wind in den Revieren', it: 'Vento nelle zone di navigazione' },
      body: {
        ru: 'Сейчас на шести популярных акваториях',
        en: 'Right now at six popular sailing areas',
        pl: 'Teraz na sześciu popularnych akwenach',
        es: 'Ahora mismo en seis zonas populares',
        fr: 'En ce moment sur six plans d\'eau prisés',
        de: 'Gerade jetzt in sechs beliebten Revieren',
        it: 'Adesso in sei zone molto amate',
      },
      cta: { ru: 'Смотреть', en: 'View', pl: 'Zobacz', es: 'Ver', fr: 'Voir', de: 'Ansehen', it: 'Guarda' },
    },
  },
  /** The one switch between the showcase and the technical screens (owner 2026-12-01). */
  view: {
    section: { ru: 'Настройки', en: 'Settings', pl: 'Ustawienia', es: 'Ajustes', fr: 'Réglages', de: 'Einstellungen', it: 'Impostazioni' },
    title: { ru: 'Технический вид', en: 'Technical view', pl: 'Widok techniczny', es: 'Vista técnica', fr: 'Vue technique', de: 'Technische Ansicht', it: 'Vista tecnica' },
    offHint: {
      ru: 'Вкладка Ads откроет список форматов с ID мест, а сцены покажут запросы и ответы сервера прямо на экране.',
      en: 'The Ads tab opens the format list with place ids, and scenes show requests and server answers on screen.',
      pl: 'Zakładka Ads otworzy listę formatów z ID miejsc, a sceny pokażą żądania i odpowiedzi serwera na ekranie.',
      es: 'La pestaña Ads abrirá la lista de formatos con los ID de espacios, y las escenas mostrarán solicitudes y respuestas del servidor en pantalla.',
      fr: "L'onglet Ads ouvrira la liste des formats avec les ID des emplacements, et les scènes afficheront requêtes et réponses du serveur à l'écran.",
      de: 'Der Tab Ads öffnet die Formatliste mit Platz-IDs, und die Szenen zeigen Anfragen und Serverantworten direkt auf dem Bildschirm.',
      it: "La scheda Ads aprirà l'elenco dei formati con gli ID degli spazi, e le scene mostreranno richieste e risposte del server sullo schermo.",
    },
    onHint: {
      ru: 'Выключите, чтобы вернуться к витрине. Выбор сохраняется.',
      en: 'Turn it off to go back to the showcase. The choice is kept.',
      pl: 'Wyłącz, aby wrócić do witryny. Wybór zostaje zapamiętany.',
      es: 'Desactívalo para volver al escaparate. La elección se guarda.',
      fr: 'Désactivez pour revenir à la vitrine. Le choix est conservé.',
      de: 'Ausschalten, um zum Schaufenster zurückzukehren. Die Wahl bleibt gespeichert.',
      it: 'Disattiva per tornare alla vetrina. La scelta resta salvata.',
    },
  },
  next: { ru: 'Дальше', en: 'Next', pl: 'Dalej', es: 'Siguiente', fr: 'Suivant', de: 'Weiter', it: 'Avanti' },
  back: { ru: 'Витрина', en: 'Showcase', pl: 'Witryna', es: 'Escaparate', fr: 'Vitrine', de: 'Schaufenster', it: 'Vetrina' },
} as const;

type Leaf = { readonly [K in Lang]: string };
type Picked<T> = T extends Leaf ? string : { readonly [K in keyof T]: Picked<T[K]> };

function isLeaf(value: unknown): value is Leaf {
  return typeof value === 'object' && value !== null && typeof (value as Record<string, unknown>).ru === 'string';
}

/** Picks every seven-language leaf of `tree` for `lang`, keeping the shape. */
export function pickTree<T>(tree: T, lang: Lang): Picked<T> {
  if (isLeaf(tree)) return tree[lang] as Picked<T>;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(tree as Record<string, unknown>)) out[key] = pickTree(value, lang);
  return out as Picked<T>;
}

/** Hook form of pickTree for a copy tree defined next to a scene. */
export function usePicked<T>(tree: T): Picked<T> {
  const { lang } = useI18n();
  return useMemo(() => pickTree(tree, lang), [tree, lang]);
}

export type ShowcaseText = Picked<typeof SHOWCASE_TEXT>;

export function useShowcaseText(): ShowcaseText {
  return usePicked(SHOWCASE_TEXT);
}
