import { Text as RNText, type TextProps as RNTextProps, type TextStyle, StyleSheet } from 'react-native';
import { bySurface, useSurface } from '../surface';
import { sourceSansFamily, useAppFontsReady } from '../fonts';

/**
 * Themed Text. Default variant is `body`. `eyebrow` is the small uppercase
 * label above a heading ("NEXT LESSON · 2 OF 8"); the caller passes the
 * text in normal case, the style uppercases it.
 */
export type TextVariant = 'title' | 'subtitle' | 'body' | 'caption' | 'muted' | 'accent' | 'eyebrow';

interface TextProps extends RNTextProps {
  variant?: TextVariant;
}

const variantStyles = bySurface((c) => StyleSheet.create({
  title: {
    color: c.textPrimary,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: c.textPrimary,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
  },
  body: {
    color: c.textPrimary,
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
  },
  caption: {
    color: c.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  muted: {
    color: c.textMuted,
    fontSize: 13,
  },
  accent: {
    color: c.accentCyan,
    fontSize: 16,
    fontWeight: '600',
  },
  eyebrow: {
    color: c.eyebrow,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
  },
}));

/**
 * A caller that enlarges the font (a big "90°" readout) without its own
 * lineHeight would inherit the variant's line height and get its glyphs cut
 * at the top on iOS (audit 2026-11-28, finding 10). Grow the line to fit.
 */
export function fitLineHeight(style: TextProps['style'], merged: TextStyle): TextStyle | undefined {
  const own = StyleSheet.flatten(style) as TextStyle | undefined;
  if (!own?.fontSize || own.lineHeight != null || merged.lineHeight == null) return undefined;
  const needed = Math.ceil(own.fontSize * 1.2);
  return merged.lineHeight < needed ? { lineHeight: needed } : undefined;
}

export function Text({ variant = 'body', style, ...rest }: TextProps) {
  const surface = useSurface();
  const fontsReady = useAppFontsReady();
  const merged: TextStyle = StyleSheet.flatten([variantStyles[surface][variant], style]);
  // Pick an actual static weight instead of asking iOS/Android to synthesize
  // a bold style from the Regular alias. Explicit diagram/mono fonts win.
  const font = fontsReady && !merged.fontFamily ? { fontFamily: sourceSansFamily(merged.fontWeight), fontWeight: 'normal' as const } : undefined;
  return <RNText {...rest} style={[variantStyles[surface][variant], style, font, fitLineHeight(style, merged)]} />;
}
