import type { Lang } from '../../../i18n/languages';

/** Eight compass points from north clockwise, short, as sailors write them in each language. */
const CARDINAL_SHORT: Record<Lang, readonly string[]> = {
  ru: ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'],
  en: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  pl: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  es: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'],
  fr: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'],
  de: ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'],
  it: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'],
};

/** "Wind from the north-west": where the wind comes from, for each compass point. */
const WIND_FROM: Record<Lang, readonly string[]> = {
  ru: ['Ветер с севера', 'Ветер с северо-востока', 'Ветер с востока', 'Ветер с юго-востока', 'Ветер с юга', 'Ветер с юго-запада', 'Ветер с запада', 'Ветер с северо-запада'],
  en: ['Wind from the north', 'Wind from the north-east', 'Wind from the east', 'Wind from the south-east', 'Wind from the south', 'Wind from the south-west', 'Wind from the west', 'Wind from the north-west'],
  pl: ['Wiatr z północy', 'Wiatr z północnego wschodu', 'Wiatr ze wschodu', 'Wiatr z południowego wschodu', 'Wiatr z południa', 'Wiatr z południowego zachodu', 'Wiatr z zachodu', 'Wiatr z północnego zachodu'],
  es: ['Viento del norte', 'Viento del noreste', 'Viento del este', 'Viento del sureste', 'Viento del sur', 'Viento del suroeste', 'Viento del oeste', 'Viento del noroeste'],
  fr: ['Vent du nord', 'Vent du nord-est', "Vent d'est", 'Vent du sud-est', 'Vent du sud', 'Vent du sud-ouest', "Vent d'ouest", 'Vent du nord-ouest'],
  de: ['Wind aus Nord', 'Wind aus Nordost', 'Wind aus Ost', 'Wind aus Südost', 'Wind aus Süd', 'Wind aus Südwest', 'Wind aus West', 'Wind aus Nordwest'],
  it: ['Vento da nord', 'Vento da nord-est', 'Vento da est', 'Vento da sud-est', 'Vento da sud', 'Vento da sud-ovest', 'Vento da ovest', 'Vento da nord-ovest'],
};

const MONTHS: Record<Lang, readonly string[]> = {
  ru: ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  pl: ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'],
  es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  fr: ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'],
  de: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
  it: ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'],
};

/** Full month names for the season chips of the resorts scene (June to October). */
export const MONTHS_FULL: Record<Lang, readonly string[]> = {
  ru: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  pl: ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'],
  es: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
  fr: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'],
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
  it: ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'],
};

/** North, east, west after a coordinate. */
const HEMISPHERE: Record<Lang, { n: string; e: string; w: string }> = {
  ru: { n: 'с. ш.', e: 'в. д.', w: 'з. д.' },
  en: { n: 'N', e: 'E', w: 'W' },
  pl: { n: 'N', e: 'E', w: 'W' },
  es: { n: 'N', e: 'E', w: 'O' },
  fr: { n: 'N', e: 'E', w: 'O' },
  de: { n: 'N', e: 'O', w: 'W' },
  it: { n: 'N', e: 'E', w: 'O' },
};

function sector(deg: number): number {
  return Math.round((((deg % 360) + 360) % 360) / 45) % 8;
}

export function cardinal(deg: number, lang: Lang): string {
  return CARDINAL_SHORT[lang][sector(deg)];
}

export function windFrom(deg: number, lang: Lang): string {
  return WIND_FROM[lang][sector(deg)];
}

/** "N", "E", "S", "W" in the language, for the compass rose. */
export function compassLetters(lang: Lang): readonly string[] {
  const all = CARDINAL_SHORT[lang];
  return [all[0], all[2], all[4], all[6]];
}

/** A number with a decimal comma everywhere but English. */
export function decimal(value: number, digits: number, lang: Lang): string {
  const fixed = value.toFixed(digits);
  return lang === 'en' ? fixed : fixed.replace('.', ',');
}

/** "May - Oct": a season from its first to its last month, 1-based. */
export function seasonRange(from: number, to: number, lang: Lang): string {
  return `${MONTHS[lang][from - 1]} - ${MONTHS[lang][to - 1]}`;
}

export function coordinates(lat: number, lon: number, lang: Lang): string {
  const h = HEMISPHERE[lang];
  return `${decimal(lat, 2, lang)}° ${h.n}, ${decimal(Math.abs(lon), 2, lang)}° ${lon < 0 ? h.w : h.e}`;
}

/** Beaufort force for a wind speed in knots. */
export function beaufort(kn: number): number {
  const limits = [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64];
  const index = limits.findIndex((limit) => kn < limit);
  return index === -1 ? 12 : index;
}
