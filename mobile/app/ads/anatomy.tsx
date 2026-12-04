import { Stack } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { PART_DRAWINGS } from '../../../src/data/anatomy-visuals.generated';
import { AdSlot } from '../../src/ads/AdSlot';
import { ANATOMY_PARTS, ANATOMY_TEXT } from '../../src/ads/showcase/content/anatomy';
import { SHOWCASE_SCENES } from '../../src/ads/showcase/scenes';
import { usePicked } from '../../src/ads/showcase/text';
import { useAdsText } from '../../src/ads/strings';
import { placement } from '../../src/ads/vox-placements';
import { anatomyParts } from '../../src/data';
import { Screen, Text } from '../../src/design-system/components';
import { colors, radii, spacing } from '../../src/design-system/tokens';
import { useI18n } from '../../src/i18n/context';
import { legacyPick } from '../../src/i18n/languages';

const SCENE = SHOWCASE_SCENES.find((scene) => scene.id === 'anatomy')!;
const DRAWING = require('../../assets/anatomy/diagram/side.webp');
const SIDE = PART_DRAWINGS.side;
const MARK = 26;

/**
 * Showcase scene "Parts of a yacht": the side drawing of the training yacht with numbered
 * points from the shared anatomy data, the chosen part explained, and a 16:9 video ad in
 * the article under it.
 */
export default function AdsAnatomyScene() {
  const { lang, tl } = useI18n();
  const text = usePicked(ANATOMY_TEXT);
  const adsText = useAdsText();
  const { width } = useWindowDimensions();
  const [selected, setSelected] = useState<(typeof ANATOMY_PARTS)[number]>('mainsail');
  const drawingWidth = width - spacing.lg * 2;
  const drawingHeight = Math.round((drawingWidth * SIDE.height) / SIDE.width);
  const part = anatomyParts.find((item) => item.id === selected);
  const name = (id: string) => {
    const found = anatomyParts.find((item) => item.id === id);
    return found ? legacyPick(found, 'name', lang) : id;
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: tl(SCENE.title) }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.head}>
          <Text variant="eyebrow" style={styles.eyebrow}>{text.eyebrow.toUpperCase()}</Text>
          <Text variant="title">{text.title}</Text>
          <Text variant="caption" style={styles.secondary}>{text.hint}</Text>
        </View>
        <View style={[styles.drawing, { width: drawingWidth, height: drawingHeight }]}>
          <Image source={DRAWING} style={{ width: drawingWidth, height: drawingHeight }} resizeMode="contain" accessibilityIgnoresInvertColors />
          {ANATOMY_PARTS.map((id, index) => {
            const [fx, fy] = SIDE.points[id];
            const active = id === selected;
            return (
              <Pressable
                key={id}
                onPress={() => setSelected(id)}
                accessibilityRole="button"
                accessibilityLabel={`${index + 1}. ${name(id)}`}
                accessibilityState={{ selected: active }}
                hitSlop={8}
                style={[styles.mark, active && styles.markActive, { left: fx * drawingWidth - MARK / 2, top: fy * drawingHeight - MARK / 2 }]}
              >
                <Text variant="caption" style={[styles.markText, active && styles.markTextActive]} maxFontSizeMultiplier={1.2}>
                  {String(index + 1)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {part ? (
          <View style={styles.card}>
            <Text variant="subtitle">{`${ANATOMY_PARTS.indexOf(selected) + 1}. ${legacyPick(part, 'name', lang)}`}</Text>
            <Text variant="body">{legacyPick(part, 'desc', lang)}</Text>
          </View>
        ) : null}

        <AdSlot placement={placement('videoHorizontal')} width={drawingWidth} text={adsText} variant="showcase" house="course" />

        <View style={styles.legend}>
          <Text variant="eyebrow" style={styles.eyebrow}>{text.allParts.toUpperCase()}</Text>
          {ANATOMY_PARTS.map((id, index) => (
            <Pressable
              key={id}
              onPress={() => setSelected(id)}
              accessibilityRole="button"
              accessibilityState={{ selected: id === selected }}
              style={styles.legendRow}
            >
              <Text variant="body" style={styles.legendNumber}>{String(index + 1)}</Text>
              <Text variant="body" style={id === selected ? styles.legendActive : undefined}>{name(id)}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  head: {
    gap: spacing.xs,
  },
  eyebrow: {
    color: colors.eyebrow,
    letterSpacing: 1,
  },
  secondary: {
    color: colors.textSecondary,
  },
  drawing: {
    borderRadius: radii.card,
    overflow: 'hidden',
    backgroundColor: colors.bgCard,
  },
  mark: {
    position: 'absolute',
    width: MARK,
    height: MARK,
    borderRadius: MARK / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.textPrimary,
    borderWidth: 2,
    borderColor: colors.bgCard,
  },
  markActive: {
    backgroundColor: colors.accentCyan,
    transform: [{ scale: 1.15 }],
  },
  markText: {
    color: colors.onPhoto,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '600',
  },
  markTextActive: {
    color: colors.onPhoto,
  },
  card: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.sand,
  },
  legend: {
    gap: 0,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 44,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderCyanFaint,
  },
  legendNumber: {
    width: 24,
    color: colors.textSecondary,
    textAlign: 'right',
  },
  legendActive: {
    color: colors.accentCyan,
    fontWeight: '600',
  },
});
