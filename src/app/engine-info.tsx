import { useTranslation } from "../i18n";
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, Linking } from 'react-native';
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
  const { t } = useTranslation();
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
        <Text style={styles.title}>{t("Hydra Algoritması")}</Text>
        <Text style={styles.subtitle}>
          {t("Günlük hedefinizin hangi tahminlerden ve gerçek zamanlı verilerden oluştuğunu şeffaf biçimde görün.")}</Text>
      </View>

      <View style={styles.noticeCard}>
        <Text selectable style={styles.noticeText}>
          {t("Hydra hedefleri ürün tahminleridir; kişisel sıvı ihtiyacınızı ölçmez ve tıbbi öneri vermez. Sağlık uzmanınızın sıvı önerisi veya kısıtlaması önceliklidir.")}</Text>
      </View>

      <InfoSection emoji="💧" title={t("Referans sıvı planı")} description={t("Kesin kişisel ihtiyaç veya zorunlu sade su miktarı değildir.")}
        details={[t("EFSA toplam su referansı yetişkin erkeklerde 2,5 L, kadınlarda 2,0 L’dir; besin ve tüm içeceklerdeki suyu kapsar."),
          t("Besinlerden %20 katkı varsayılır; besinler ölçülmez. Buradan erkeklerde 2000 ml, kadınlarda 1600 ml içecek planı türetilir."),
          t("Diğer seçeneğinde 1800 ml genel başlangıç kullanılır; bu ayrı bir biyolojik grup için doğrulanmış ihtiyaç değildir."),
          t("4–8 ve 9–13 yaşta yaşa uygun referanslar kullanılır; 4 yaş altında otomatik miktar önerilmez. Uygulama kullanımı engellenmez."),
          t("Gebelik ve emzirme referansları isteğe bağlıdır. Sağlık uzmanınızın planı her zaman önceliklidir; kişisel plan veya hedefsiz izleme seçebilirsiniz."),
          t("Kilo, boy ve aktivite seviyesi otomatik çarpan değildir. Referans planları 50 ml’ye yuvarlanır.")]} />

      <InfoSection emoji="☕" title={t("Sıvı ve içecek tercihleri")} description={t("Sıvı sağlaması, sağlıklı bir içecek olduğu anlamına gelmez.")}
        details={[t("Sade su ayrı kaydedilir. Alkolsüz içecek hacimleri sıvı toplamına katılır; bu vücutta tutulan suyun ölçümü değildir."),
          t("Kafein ve serbest şeker, içecek miktarına göre tahmini hesaplanır. Bilinmeyen içerik sıfır kabul edilmez; eski kayıtlara yeni içerik uydurulmaz."),
          t("Sağlıklı yetişkinler için kafein değerlendirme referansı günlük 400 mg, gebelik/emzirmede 200 mg’dır. Bunlar tüketim hedefi veya kişisel güvenlik garantisi değildir."),
          t("WHO serbest şekeri günlük enerjinin %10’undan az tutmayı, %5’in altının ek yarar sağlayabileceğini belirtir. 2000 kcal örneğinde 50 ve 25 g, tüm beslenmeyi kapsar."),
          t("Alkol ayrı kaydedilir; hidrasyon kredisi veya otomatik telafi borcu verilmez. Su içmek alkolün etkilerini gidermez.")]} />

      <InfoSection emoji="🌡️" title={t("Hava ve aktivite")} description={t("Bilgilendirme var; ölçülmeyen kayıplardan kesin mililitre üretilmez.")}
        details={[t("Sıcaklık ve nem serinlemeyi ve ter kaybını etkileyebilir. Şehirde bulunmanız, dışarıda geçirdiğiniz süreyi veya kıyafetinizi göstermez."),
          t("Hava uyarılarının eşikleri ürün bilgilendirme kurallarıdır; klinik risk sınıflaması veya sıvı kaybı formülü değildir."),
          t("Konum isteğe bağlıdır; yalnızca uygulama kullanılırken hava için kontrol edilir. Arka plan seyahat takibi kaldırılmıştır."),
          t("Egzersizin süre, mesafe, tempo ve MET bilgileri kaydedilir. Kişisel ter kaybı ölçülmediği için günlük plana otomatik ml eklenmez."),
          t("Yoğun fiziksel iş veya uzun egzersizde genel plan yeterli olmayabilir. Kişisel spor planınız veya sağlık uzmanı önerisi önceliklidir.")]} />

      <InfoSection emoji="🕒" title={t("Kayıt, hatırlatma ve geçmiş")} description={t("Planı tamamlamak için fazla içmeye teşvik edilmez.")}
        details={[t("Hatırlatmalar seçtiğiniz saatlerde çalışır; kayıtlı sıvı planı dolunca o gün durur. Eksik kayıt gerçek sıvı açığı değildir."),
          t("Geçmiş hedefler ve kazanılmış seriler yeniden yazılmaz. Güncelleme günü önceki plan korunur, yeni referans ertesi gün başlar."),
          t("Plan yüzdesi ve seri yalnızca kayıtları gösterir; sağlıklı içecek seçimi veya gerçek hidrasyon göstergesi değildir.")]} />

      {[['EFSA — Water', 'https://www.efsa.europa.eu/en/efsajournal/pub/1459'],
        ['EFSA — Caffeine', 'https://www.efsa.europa.eu/en/topics/topic/caffeine'],
        ['WHO — Healthy diet', 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet'],
        ['NATA — Fluid replacement', 'https://www.nata.org/press-release/nata-publishes-new-fluid-replacement-physically-active-position-statement-journal-athletic-training']].map(([label, url]) =>
        <TouchableOpacity key={url} accessibilityRole="link" onPress={() => { Linking.openURL(url).catch(() => {}); }} style={{ paddingVertical: spacing.sm }}>
          <Text style={{ color: colors.primary }}>{label} ↗</Text>
        </TouchableOpacity>)}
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
