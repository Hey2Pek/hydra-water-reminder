import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../design-system/theme/colors';
import { typography } from '../design-system/theme/typography';
import { spacing } from '../design-system/theme/spacing';

interface InfoSectionProps {
  emoji: string;
  title: string;
  description: string;
  details: string[];
}

function InfoSection({ emoji, title, description, details }: InfoSectionProps) {
  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionEmoji}>{emoji}</Text>
        <View style={styles.sectionTitleContainer}>
          <Text style={styles.sectionTitle}>{title}</Text>
          <Text style={styles.sectionDescription}>{description}</Text>
        </View>
      </View>
      <View style={styles.detailsList}>
        {details.map((detail) => (
          <View key={detail} style={styles.detailRow}>
            <View style={styles.bulletPoint} />
            <Text selectable style={styles.detailText}>{detail}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function EngineInfoScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.scroll}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[
        styles.container,
        { paddingTop: Math.max(insets.top, spacing.lg), paddingBottom: insets.bottom + spacing.xxl },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()} activeOpacity={0.7}>
        <Text style={styles.backButtonText}>←</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <Text style={styles.title}>Hydra Algoritması</Text>
        <Text style={styles.subtitle}>
          Günlük hedefinizin hangi tahminlerden ve gerçek zamanlı verilerden oluştuğunu şeffaf biçimde görün.
        </Text>
      </View>

      <View style={styles.noticeCard}>
        <Text selectable style={styles.noticeText}>
          Hydra bir tıbbi tanı aracı değildir. Baz hedefi anlaşılır bir kilo tahminiyle oluşturur;
          gerçekleşen egzersizleri ve saatlik hava maruziyetini ayrı katmanlar olarak ekler.
        </Text>
      </View>

      <InfoSection
        emoji="⚖️"
        title="Baz Su Hedefi"
        description="Günlük sade su alışkanlığı için sabit başlangıç değeri."
        details={[
          'Kilo başına 30 ml, tüketici uygulaması için şeffaf bir başlangıç tahmini olarak kullanılır.',
          'Baz tahmin 1500–3500 ml arasında sınırlandırılır ve 50 ml’ye yuvarlanır.',
          'Boy, yaş, varsayılan egzersiz süresi ve terleme seviyesi hedefi üst üste çarpmaz.',
          'Gerçek ihtiyaç; beslenme, sağlık durumu ve kişisel sıvı kaybına göre değişebilir.',
        ]}
      />

      <InfoSection
        emoji="🏃"
        title="Aktivite ve Egzersiz"
        description="Aynı hareket kaybının iki kez sayılmasını önleyen katman."
        details={[
          'Günlük aktivite seviyesine yüzde çarpanı yerine tek seferlik, sınırlı bir hareket payı eklenir.',
          'Yalnızca gerçekten kaydettiğiniz antrenmanlar; süre, mesafe veya seçilen tempo ve aktiviteye özel MET değerine göre eklenir.',
          'Boy-kilo oranı ve profilinizdeki terleme eğilimi tahmini sınırlı oranlarda kişiselleştirir.',
          'Kişisel terleme hızı bilinmiyorsa egzersiz değerleri muhafazakâr tahminlerdir.',
          'Ateş ve özel sağlık durumları genel formülle otomatik yükseltilmez; sağlık uzmanı önerisi önceliklidir.',
        ]}
      />

      <InfoSection
        emoji="🌡️"
        title="Saatlik Hava Maruziyeti"
        description="Sıcaklık ve nem bütün güne tek seferde uygulanmaz."
        details={[
          'Uyanma ve uyuma saatleri arasındaki her saat ayrı değerlendirilir.',
          'Sıcaklık ve nemi ayrı ayrı çarpmak yerine hissedilen sıcaklık kullanılır.',
          'Dış hava verisinin bütün saati dışarıda geçirdiğiniz anlamına gelmediği kabul edilir.',
          'Günlük hava eklemesi 750 ml ile sınırlandırılır.',
          'Saatlik sıcaklık, nem ve hissedilen sıcaklık verileri Open-Meteo tarafından sağlanır.',
        ]}
      />

      <InfoSection
        emoji="📍"
        title="Şehir Değişikliği"
        description="Geçmiş korunur, yalnızca kalan zaman yeniden planlanır."
        details={[
          'Tamamlanmış saatlerin hava etkisi kilitlenir ve geriye dönük değiştirilmez.',
          'Yeni konum algılandığında değişiklik anından uyku saatine kadar yeni tahmin kullanılır.',
          'Aynı konumda yapılan kontroller hedefi sürekli ileri geri oynatmaz.',
          'Yeni hedef, o ana kadar içilmiş su miktarının altına düşürülmez.',
        ]}
      />

      <InfoSection
        emoji="☕"
        title="İçeceklerin Etkisi"
        description="Kafeinli içecekler otomatik olarak dehidrasyon kabul edilmez."
        details={[
          'Orta miktardaki kahve ve çay için sabit ek su hedefi oluşturulmaz.',
          'Enerji içecekleri kafein ve şeker nedeniyle ölçülü tüketilmelidir.',
          'Alkol için gösterilen telafi miktarı sınırlı bir wellness tahminidir.',
          'Uygulamanın ana hedefi sade su alışkanlığıdır; diğer içecek kayıtları bilgilendirme amaçlıdır.',
        ]}
      />

      <InfoSection
        emoji="🕒"
        title="Günlük Zamanlama"
        description="Hedef uyanık olduğunuz saatlere dağıtılır."
        details={[
          'Sabah porsiyonları gece boyunca oluşan sıvı açığını nazikçe kapatacak biçimde daha yüksektir.',
          'Tükettiğiniz miktar değiştikçe yalnızca gelecekteki içme dilimleri yeniden dağıtılır.',
          'Uyku öncesinde gece idrara kalkma riskini azaltmak için porsiyonlar küçültülür.',
          'Yeni gün başladığında önceki günün hava maruziyeti taşınmaz ve yeni saatlik plan oluşturulur.',
        ]}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  container: { paddingHorizontal: spacing.lg, gap: spacing.lg },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 13,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  backButtonText: { fontFamily: typography.family.primary, fontSize: 22, color: colors.textPrimary },
  header: { gap: spacing.xs },
  title: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h1,
    color: colors.textPrimary,
    fontWeight: typography.weights.bold as never,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    lineHeight: 23,
  },
  noticeCard: {
    backgroundColor: colors.primaryMuted,
    borderRadius: 18,
    borderCurve: 'continuous',
    padding: spacing.lg,
  },
  noticeText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    lineHeight: 23,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  sectionHeader: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  sectionEmoji: { fontSize: 28 },
  sectionTitleContainer: { flex: 1, gap: 3 },
  sectionTitle: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h3,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as never,
  },
  sectionDescription: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
    lineHeight: 17,
  },
  detailsList: { gap: spacing.md },
  detailRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  bulletPoint: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginTop: 7,
  },
  detailText: {
    flex: 1,
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
