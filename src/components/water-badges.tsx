import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { BottomSheet, Host, RNHostView } from '@expo/ui';
import { Image } from 'expo-image';
import { Check, LockSimple, X } from 'phosphor-react-native';
import { useTranslation } from '../i18n';
import type { WaterBadgeAchievement, WaterBadgeId } from '../core/water-badges';
import { colors } from '../design-system/theme/colors';
import { spacing, radius } from '../design-system/theme/spacing';
import { typography } from '../design-system/theme/typography';

const artwork = {
  'first-water': require('../../assets/badges/origami-v1/first-water-v1.png'),
  'daily-goal': require('../../assets/badges/origami-v1/daily-goal-v1.png'),
  'streak-3': require('../../assets/badges/origami-v1/streak-3-v1.png'),
  'streak-7': require('../../assets/badges/origami-v1/streak-7-v1.png'),
  'streak-14': require('../../assets/badges/origami-v1/streak-14-v1.png'),
  'streak-30': require('../../assets/badges/origami-v1/streak-30-v1.png'),
} satisfies Record<WaterBadgeId, number>;

export function WaterBadges({ badges, onSelect }: {
  badges: readonly WaterBadgeAchievement[];
  onSelect: (id: WaterBadgeId) => void;
}) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const earnedCount = badges.filter((item) => item.earned).length;

  return (
    <View style={styles.section}>
      <View style={styles.headingRow}>
        <Text style={styles.heading}>{t('ROZETLER')}</Text>
        <Text style={styles.count} accessibilityLabel={t('{0} rozetten {1} tanesi kazanıldı', { 0: badges.length, 1: earnedCount })}>
          {earnedCount} / {badges.length}
        </Text>
      </View>

      {/* Artwork-led collection cards, not native settings/form rows. */}
      <View style={styles.grid}>
        {badges.map((item) => (
          <Pressable
            key={item.id}
            testID={`badge-${item.id}`}
            onPress={() => onSelect(item.id)}
            accessibilityRole="button"
            accessibilityLabel={`${t(item.title)}. ${t(item.earned ? 'Kazanıldı' : 'Kilitli')}`}
            accessibilityHint={t('Kazanma koşulunu göster')}
            style={({ pressed }) => [styles.card, fontScale > 1.6 && styles.wideCard, pressed && styles.pressed]}
          >
            <Image
              source={artwork[item.id]}
              contentFit="contain"
              accessible={false}
              style={[styles.artwork, !item.earned && styles.lockedArtwork]}
            />
            <Text style={[styles.title, !item.earned && styles.lockedTitle]}>{t(item.title)}</Text>
            <View style={styles.statusRow}>
              {item.earned
                ? <Check size={13} color={colors.primary} weight="bold" />
                : <LockSimple size={13} color={colors.textTertiary} />}
              <Text style={[styles.status, item.earned && styles.earnedStatus]}>{t(item.earned ? 'Kazanıldı' : 'Kilitli')}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Keep the native presentation host outside the screen's clipped scroll content. */
export function WaterBadgeDetails({ badge, onDismiss }: {
  badge: WaterBadgeAchievement | undefined;
  onDismiss: () => void;
}) {
  const { t } = useTranslation();
  const { height } = useWindowDimensions();
  return (
      <Host colorScheme="light" seedColor={colors.primary} style={styles.sheetHost}>
        <BottomSheet
          isPresented={badge !== undefined}
          onDismiss={onDismiss}
          containerColor={colors.surface}
          contentPadding={0}
          testID="badge-details"
        >
          <RNHostView matchContents={{ vertical: true }}>
            <ScrollView style={{ height: Math.min(height * 0.75, 550) }} contentContainerStyle={styles.detail}>
              <Pressable style={styles.close} onPress={onDismiss} accessibilityRole="button" accessibilityLabel={t('Kapat')}>
                <X size={22} color={colors.textSecondary} />
              </Pressable>
              {badge && <>
                <Image source={artwork[badge.id]} contentFit="contain" accessible={false} style={styles.detailArtwork} />
                <Text style={styles.detailTitle}>{t(badge.title)}</Text>
                <Text style={[styles.detailStatus, badge.earned && styles.earnedStatus]}>{t(badge.earned ? 'Kazanıldı' : 'Henüz kazanılmadı')}</Text>
                <Text style={styles.description}>{t(badge.description)}</Text>
                {badge.days > 1 && <Text style={styles.best}>{t('En uzun seriniz: {0} gün', { 0: badge.bestStreak })}</Text>}
              </>}
            </ScrollView>
          </RNHostView>
        </BottomSheet>
      </Host>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md, marginBottom: spacing.xl },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  heading: { fontFamily: typography.family.primary, fontSize: 11, letterSpacing: 2, fontWeight: '600', color: colors.textTertiary },
  count: { fontFamily: typography.family.primary, fontSize: 13, fontVariant: ['tabular-nums'], color: colors.textSecondary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.smPlus },
  card: {
    flexBasis: '45%', flexGrow: 1, minWidth: 120, alignItems: 'center',
    padding: spacing.smPlus, gap: spacing.sm,
    backgroundColor: colors.surface, borderRadius: radius.card, borderCurve: 'continuous',
    borderWidth: 1, borderColor: colors.border,
  },
  wideCard: { flexBasis: '100%' },
  pressed: { backgroundColor: colors.surfaceHighlight },
  artwork: { width: '100%', height: 140 },
  lockedArtwork: { opacity: 0.25 },
  title: { fontFamily: typography.family.heading, fontSize: 15, fontWeight: '600', color: colors.textPrimary, textAlign: 'center' },
  lockedTitle: { color: colors.textSecondary },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  status: { fontFamily: typography.family.primary, fontSize: 11, color: colors.textTertiary },
  earnedStatus: { color: colors.primary },
  sheetHost: { position: 'absolute', width: 0, height: 0 },
  detail: { padding: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xl, alignItems: 'center', gap: spacing.smPlus },
  close: { alignSelf: 'flex-end', width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  detailArtwork: { width: '100%', maxWidth: 250, height: 220 },
  detailTitle: { fontFamily: typography.family.heading, fontSize: 26, fontWeight: '700', color: colors.textPrimary, textAlign: 'center' },
  detailStatus: { fontFamily: typography.family.primary, fontSize: 13, color: colors.textSecondary },
  description: { fontFamily: typography.family.primary, fontSize: 17, color: colors.textPrimary, textAlign: 'center', lineHeight: 25 },
  best: { fontFamily: typography.family.primary, fontSize: 14, color: colors.textSecondary, textAlign: 'center' },
});
