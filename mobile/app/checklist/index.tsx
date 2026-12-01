import { Stack } from 'expo-router';
import { useMemo } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useI18n } from '../../src/i18n/context';
import { Button, Card, Screen, Text } from '../../src/design-system/components';
import { anatomyParts, checklistSections } from '../../src/data';
import { PartStrip } from '../../src/anatomy/PartVisuals';
import { sectionParts } from '../../../src/data/anatomy-visuals';
import { UI_TERMS } from '../../../src/lib/product/catalog';
import { legacyPick, legacyPickArray } from '../../src/i18n/languages';
import { itemKey, useChecklistProgress } from '../../src/persistence/checklist';
import { colors, radii, spacing } from '../../src/design-system/tokens';

const PROGRESS_TINT_THRESHOLD = 0.8;

export default function Checklist() {
  const { tp, lang } = useI18n();
  const { isChecked, toggle, reset } = useChecklistProgress();

  const headerTitle = tp('Чек-лист', 'Checklist', 'Lista kontrolna', {
    es: 'Checklist',
    fr: 'Check-list',
    de: 'Checkliste',
    it: 'Checklist',
  });

  const introText = tp(
    'Прочитай ДО того как впервые встанешь на палубу. Отмечай по мере того, как разобрался.',
    'Read this BEFORE you step on deck for the first time. Tick items off as you get them.',
    'Przeczytaj, ZANIM pierwszy raz wejdziesz na pokład. Odhaczaj punkty, kiedy już je ogarniesz.',
    {
      es: 'Léelo ANTES de pisar la cubierta por primera vez. Marca cada punto cuando lo tengas claro.',
      fr: 'Lis ceci AVANT de monter sur le pont pour la première fois. Coche chaque point quand tu l\'as compris.',
      de: 'Lies das, BEVOR du zum ersten Mal an Deck gehst. Hake ab, was du verstanden hast.',
      it: 'Leggi PRIMA di salire in coperta per la prima volta. Spunta ogni punto quando ti è chiaro.',
    },
  );

  const warningLabel = tp('Важно', 'Important', 'Ważne', {
    es: 'Importante',
    fr: 'Important',
    de: 'Wichtig',
    it: 'Importante',
  });

  const resetLabel = tp('Сбросить', 'Reset', 'Wyczyść', {
    es: 'Reiniciar',
    fr: 'Réinitialiser',
    de: 'Zurücksetzen',
    it: 'Azzera',
  });

  const resetConfirmTitle = tp(
    'Сбросить чек-лист?',
    'Reset the checklist?',
    'Wyczyścić listę?',
    {
      es: '¿Reiniciar la lista?',
      fr: 'Réinitialiser la liste ?',
      de: 'Liste zurücksetzen?',
      it: 'Azzerare la lista?',
    },
  );

  const resetConfirmMessage = tp(
    'Все отметки удалятся, но текст останется.',
    'All ticks will be cleared. The content stays.',
    'Wszystkie odhaczenia znikną, ale treść zostanie.',
    {
      es: 'Se borrarán todas las marcas. El contenido se queda.',
      fr: 'Toutes les coches seront effacées. Le contenu reste.',
      de: 'Alle Häkchen werden gelöscht. Der Inhalt bleibt.',
      it: 'Tutte le spunte saranno cancellate. Il testo resta.',
    },
  );

  const cancelLabel = tp('Отмена', 'Cancel', 'Anuluj', {
    es: 'Cancelar',
    fr: 'Annuler',
    de: 'Abbrechen',
    it: 'Annulla',
  });

  const closingText = tp(
    'Это базовая подборка. Каждая яхта - свой маленький мир. Главное: не уверен - спроси, не трогай без команды.',
    'These are the basics. Every yacht is a small world of its own. The main thing: not sure? Ask. Don\'t touch anything without a command.',
    'To podstawy. Każdy jacht to osobny mały świat. Najważniejsze: nie jesteś pewien - zapytaj, niczego nie ruszaj bez komendy.',
    {
      es: 'Esto es lo básico. Cada velero es un pequeño mundo. Lo principal: si no estás seguro, pregunta, y no toques nada sin una orden.',
      fr: "Ce sont les bases. Chaque voilier est un petit monde à part. L'essentiel : pas sûr, demande ; ne touche à rien sans ordre.",
      de: 'Das sind die Grundlagen. Jede Yacht ist eine eigene kleine Welt. Das Wichtigste: Unsicher? Frag nach, und fass nichts ohne Kommando an.',
      it: 'Queste sono le basi. Ogni barca a vela è un piccolo mondo a sé. La cosa principale: se non sei sicuro, chiedi, e non toccare niente senza un comando.',
    },
  );

  const sectionsView = useMemo(() => {
    return checklistSections.map((section) => {
      const items = legacyPickArray(section, 'items', lang);
      const checked = items.reduce(
        (acc, _, i) => (isChecked(itemKey(section.id, i)) ? acc + 1 : acc),
        0,
      );
      return { section, items, checked };
    });
  }, [lang, isChecked]);

  const totalItems = sectionsView.reduce((acc, s) => acc + s.items.length, 0);
  const totalChecked = sectionsView.reduce((acc, s) => acc + s.checked, 0);
  const fraction = totalItems > 0 ? totalChecked / totalItems : 0;
  const progressColor =
    fraction >= PROGRESS_TINT_THRESHOLD ? colors.success : colors.accentCyan;

  const totalLabel = tp(
    `Готово ${totalChecked} из ${totalItems}`,
    `${totalChecked} of ${totalItems} ready`,
    `Gotowe: ${totalChecked} z ${totalItems}`,
    {
      es: `${totalChecked} de ${totalItems} completados`,
      fr: `${totalChecked} sur ${totalItems} cochés`,
      de: `${totalChecked} von ${totalItems} erledigt`,
      it: `${totalChecked} su ${totalItems} completati`,
    },
  );

  const sectionProgressLabel = (done: number, total: number) =>
    tp(
      `${done} из ${total}`,
      `${done} of ${total}`,
      `${done} z ${total}`,
      {
        es: `${done} de ${total}`,
        fr: `${done} sur ${total}`,
        de: `${done} von ${total}`,
        it: `${done} su ${total}`,
      },
    );

  const onResetPress = () => {
    Alert.alert(resetConfirmTitle, resetConfirmMessage, [
      { text: cancelLabel, style: 'cancel' },
      { text: resetLabel, style: 'destructive', onPress: reset },
    ]);
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: headerTitle }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.intro}>
          <Text variant="caption" style={styles.introText}>{introText}</Text>
          <Text variant="subtitle" style={styles.totalLabel}>{totalLabel}</Text>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(100, Math.round(fraction * 100))}%`,
                  backgroundColor: progressColor,
                },
              ]}
            />
          </View>
        </View>

        {sectionsView.map(({ section, items, checked }) => {
          const title = legacyPick(section, 'title', lang);
          const intro = legacyPick(section, 'intro', lang);
          const warning = legacyPick(section, 'warning', lang);
          return (
            <Card key={section.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.icon}>{section.icon}</Text>
                <View style={styles.headerText}>
                  <Text variant="subtitle" style={styles.title}>{title}</Text>
                  <Text variant="muted" style={styles.sectionProgress}>
                    {sectionProgressLabel(checked, items.length)}
                  </Text>
                </View>
              </View>
              {intro ? (
                <Text variant="caption" style={styles.intro2}>{intro}</Text>
              ) : null}
              <View style={styles.items}>
                {items.map((item, i) => {
                  const id = itemKey(section.id, i);
                  const done = isChecked(id);
                  return (
                    <Pressable
                      key={id}
                      onPress={() => toggle(id)}
                      style={({ pressed }) => [
                        styles.itemRow,
                        pressed && styles.itemRowPressed,
                      ]}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: done }}
                      accessibilityLabel={item}
                    >
                      <View
                        style={[
                          styles.checkbox,
                          done ? styles.checkboxChecked : styles.checkboxEmpty,
                        ]}
                      >
                        {done ? <Text style={styles.checkmark}>{'✓'}</Text> : null}
                      </View>
                      <Text
                        variant="body"
                        style={[styles.itemText, done && styles.itemTextDone]}
                      >
                        {item}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {/* Package 32: a section that teaches parts of the yacht shows each of them, schematic and picture. */}
              <PartStrip parts={sectionParts('checklist', section.id)} title={UI_TERMS.partsInSection[lang]}
                names={id => legacyPick(anatomyParts.find(part => part.id === id)!, 'name', lang)} labels={{ diagram: UI_TERMS.visualDiagram[lang], picture: UI_TERMS.visualOnBoat[lang] }} />
              {warning ? (
                <View style={styles.warning}>
                  <Text variant="muted" style={styles.warningLabel}>
                    {warningLabel.toUpperCase()}
                  </Text>
                  <Text variant="body" style={styles.warningText}>{warning}</Text>
                </View>
              ) : null}
            </Card>
          );
        })}

        <Card style={styles.closingCard}>
          <Text variant="caption" style={styles.closingText}>{closingText}</Text>
        </Card>

        <View style={styles.footer}>
          <Button variant="ghost" onPress={onResetPress}>{resetLabel}</Button>
        </View>
      </ScrollView>
    </Screen>
  );
}

const CHECKBOX_SIZE = 22;

const styles = StyleSheet.create({
  scroll: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  intro: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  introText: {
    lineHeight: 18,
  },
  totalLabel: {
    marginTop: spacing.md,
    fontSize: 16,
  },
  progressTrack: {
    marginTop: spacing.sm,
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.borderCyanFaint,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
  },
  card: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    fontSize: 22,
    marginRight: spacing.sm,
  },
  headerText: {
    flex: 1,
  },
  title: {
    flexShrink: 1,
  },
  sectionProgress: {
    marginTop: 2,
    fontSize: 12,
    letterSpacing: 0.5,
  },
  intro2: {
    marginTop: spacing.sm,
    lineHeight: 18,
  },
  items: {
    marginTop: spacing.md,
    gap: spacing.xs + 2,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: 44,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
  },
  itemRowPressed: {
    backgroundColor: colors.surfaceCyanFaint,
  },
  checkbox: {
    width: CHECKBOX_SIZE,
    height: CHECKBOX_SIZE,
    borderRadius: CHECKBOX_SIZE / 2,
    marginRight: spacing.sm + 2,
    marginTop: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  checkboxEmpty: {
    borderColor: colors.accentCyan,
    backgroundColor: 'transparent',
  },
  checkboxChecked: {
    borderColor: colors.accentCyan,
    backgroundColor: colors.accentCyan,
  },
  checkmark: {
    color: colors.bgPrimary,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 13,
  },
  itemText: {
    flex: 1,
    lineHeight: 22,
  },
  // A done item keeps its words readable: the filled circle says it is done (audit 2026-11-28,
  // finding 19: struck-through text was hard to read back before the next race).
  itemTextDone: {
    color: colors.textSecondary,
  },
  warning: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: 'rgba(255, 68, 68, 0.10)',
    borderColor: 'rgba(255, 68, 68, 0.30)',
    borderWidth: 1,
  },
  warningLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
    color: colors.danger,
    marginBottom: spacing.xs,
  },
  warningText: {
    color: colors.textPrimary,
  },
  closingCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    backgroundColor: colors.surfaceCyanFaint,
    borderColor: colors.borderCyanSoft,
  },
  closingText: {
    textAlign: 'center',
    lineHeight: 20,
  },
  footer: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
});
