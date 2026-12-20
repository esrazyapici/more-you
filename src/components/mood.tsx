import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/ui';
import { colors, radius, space, type } from '@/constants/theme';
import { MOOD_EMOJI, MOODS } from '@/domain/mood';
import type { MoodEntry, MoodKey } from '@/domain/types';
import { formatTime, type Translation } from '@/i18n/translations';

/** Emoji seçimi: 5 sütunlu, dokunması rahat kutucuklar; birden fazla seçilebilir. */
export function MoodPicker({
  selected,
  onToggle,
  t,
}: {
  selected: MoodKey[];
  onToggle: (key: MoodKey) => void;
  t: Translation;
}) {
  return (
    <View style={styles.grid}>
      {MOODS.map((m) => {
        const on = selected.includes(m.key);
        return (
          <View key={m.key} style={styles.tileWrap}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={t.mood.names[m.key]}
              onPress={() => onToggle(m.key)}
              style={({ pressed }) => [styles.tile, on && styles.tileOn, pressed && { transform: [{ scale: 0.95 }] }]}>
              <Text style={styles.emoji} accessibilityElementsHidden importantForAccessibility="no">
                {m.emoji}
              </Text>
              <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.tileLabel, on && { color: colors.primary, fontWeight: '700' }]}>
                {t.mood.names[m.key]}
              </Text>
              {on ? (
                <View style={styles.check}>
                  <Icon name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={11} color={colors.white} />
                </View>
              ) : null}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

/** Bir ruh hâli kaydının satırı: saat, emojiler, adlar ve not. */
export function MoodEntryRow({
  entry,
  t,
  onPress,
  onDelete,
}: {
  entry: MoodEntry;
  t: Translation;
  onPress?: () => void;
  onDelete?: () => void;
}) {
  const names = entry.moods.map((m) => t.mood.names[m]).join(', ');
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${entry.time ? formatTime(entry.time, t) + ', ' : ''}${names}${entry.note ? ', ' + entry.note : ''}`}
        accessibilityHint={t.mood.editTitle}
        onPress={onPress}
        disabled={!onPress}
        style={({ pressed }) => [styles.rowMain, pressed && { opacity: 0.7 }]}>
        <View style={styles.timeCol}>
          <Text style={styles.time}>{entry.time ? formatTime(entry.time, t) : '—'}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.rowEmoji}>{entry.moods.map((m) => MOOD_EMOJI[m]).join(' ')}</Text>
          <Text style={[type.small, { color: colors.text }]}>{names}</Text>
          {entry.note ? (
            <Text style={type.small} numberOfLines={3}>
              {entry.note}
            </Text>
          ) : null}
        </View>
      </Pressable>
      {onDelete ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.mood.delete}
          onPress={onDelete}
          hitSlop={6}
          style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.6 }]}>
          <Icon name={{ ios: 'trash', android: 'delete', web: 'delete' }} size={18} color={colors.textSoft} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  tileWrap: { width: '20%', padding: 4 },
  tile: {
    aspectRatio: 0.86,
    borderRadius: radius.md,
    backgroundColor: colors.cardMuted,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 2,
  },
  tileOn: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  emoji: { fontSize: 28, lineHeight: 34 },
  tileLabel: { fontSize: 11, color: colors.textSoft, textAlign: 'center' },
  check: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, paddingVertical: space.sm },
  rowMain: { flex: 1, flexDirection: 'row', gap: space.md },
  timeCol: { width: 64, paddingTop: 4 },
  time: { fontSize: 13, fontWeight: '600', color: colors.textSoft, fontVariant: ['tabular-nums'] },
  rowEmoji: { fontSize: 22, lineHeight: 28 },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
