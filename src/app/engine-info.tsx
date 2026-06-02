import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../design-system/theme/colors';
import { typography } from '../design-system/theme/typography';
import { spacing } from '../design-system/theme/spacing';

const { height } = Dimensions.get('window');

interface InfoSectionProps {
  emoji: string;
  title: string;
  desc: string;
  details: string[];
}

function InfoSection({ emoji, title, desc, details }: InfoSectionProps) {
  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionEmoji}>{emoji}</Text>
        <View style={styles.sectionTitleContainer}>
          <Text style={styles.sectionTitle}>{title}</Text>
          <Text style={styles.sectionDesc}>{desc}</Text>
        </View>
      </View>
      <View style={styles.detailsList}>
        {details.map((item, index) => (
          <View key={index} style={styles.detailRow}>
            <View style={styles.bulletPoint} />
            <Text style={styles.detailText}>{item}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function EngineInfoScreen() {
  const router = useRouter();

  return (
    <View style={styles.wrapper}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Hydra Algoritması</Text>
        <Text style={styles.headerSubtitle}>
          Kişiselleştirilmiş su tüketim planınızın arkasındaki tıp ve spor bilimleri prensipleri.
        </Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Intro */}
        <View style={styles.introCard}>
          <Text style={styles.introText}>
            Hydra, herkese standart "günde 2 litre iç" tavsiyesinde bulunmaz. 
            Algoritmamız biyolojiniz, günlük alışkanlıklarınız, uyanık kaldığınız süre ve 
            anlık çevresel faktörlere göre çalışan akıllı bir hidrasyon motorudur.
          </Text>
        </View>

        {/* Section 1: Bazal İhtiyaç */}
        <InfoSection
          emoji="⚖️"
          title="Bazal Su İhtiyacı"
          desc="Vücudunuzun temel yaşamsal faaliyetlerini sürdürmek için gereken su miktarı."
          details={[
            "Kilo Çarpanı: Kilonuzun her bir kilogramı için 33 ml su hesaplanır.",
            "Cinsiyet Dengelemesi: Kas ve yağ kütlesi oranına göre erkeklerde hedef %5 artırılır, kadınlarda %5 azaltılır.",
            "Yaş Etkisi: Hücresel su tutma oranına bağlı olarak 18 yaş altında %5 artırılır, 40 yaş üstünde %3, 55 yaş üstünde %7 azaltılır.",
            "Boy Etkisi: Vücut yüzey alanına bağlı trans-epidermal su kaybını dengelemek amacıyla boyu 180 cm üzerindekilere +100 ml eklenir."
          ]}
        />

        {/* Section 2: Dinamik Faktörler */}
        <InfoSection
          emoji="🏃‍♂️"
          title="Yaşam Tarzı ve Dinamik Etkenler"
          desc="Gün içindeki hareketliliğiniz ve alışkanlıklarınıza göre yapılan hassas güncellemeler."
          details={[
            "Aktivite Seviyesi: Hareketsiz yaşamdan profesyonel sporculuğa uzanan seviyede hedefiniz %8 ile %40 oranında dinamik olarak artırılır.",
            "Egzersiz Süresi: Antrenman yaptığınız her 30 dakika için hedefinize +200 ml eklenir.",
            "Kafein & Alkol Telafisi: Kahve, çay ve alkolün idrar söktürücü (dehidre edici) etkisini dengelemek için kahve fincanı başına +80 ml, alkollü kadeh başına +150 ml eklenir."
          ]}
        />

        {/* Section 3: Çevresel Faktörler */}
        <InfoSection
          emoji="🌡️"
          title="Çevresel ve Anlık Koşullar"
          desc="Yaşadığınız yerdeki hava durumu ve fiziksel aktivite verileriniz."
          details={[
            "Sıcaklık Artışı: Hava sıcaklığı 28°C üzerine çıktığında, aşırı terleme kaybını önlemek amacıyla her bir derece için hedefe +50 ml eklenir.",
            "Nem Oranı: Düşük nem oranı cildin kurumasına sebep olduğundan, nem oranı %50'nin altına indiğinde hedef %3 ile %8 oranında artırılır.",
            "Günlük Adım Sayısı: Akıllı saat veya telefondan gelen adım verilerinizde, her 4000 adımda bir hedefinize +200 ml yansıtılır."
          ]}
        />

        {/* Section 4: Biyoritim Dağılımı */}
        <InfoSection
          emoji="🧠"
          title="Kronobiyolojik Zamanlama"
          desc="Günlük su hedefinizin uyanık olduğunuz saatlere akıllıca dağıtılması."
          details={[
            "Uykudan Sonra Yenilenme: Gece uykusundaki 7-8 saatlik sıvı kaybını hızla kapatmak amacıyla sabah ilk saatteki su porsiyonu en yüksek orandadır (1.8x).",
            "Öğle Zirvesi: Fiziksel ve zihinsel odaklanmanın en yüksek olduğu öğle saatlerinde dehidrasyon baş ağrısını önlemek için porsiyonlar yüksek tutulur (1.4x).",
            "Noktüri Önleme: Yatma vaktinden önceki son 1-2 saatte, gece uykusunun idrar ihtiyacı nedeniyle bölünmesini önlemek için su porsiyonları minimum seviyeye indirilir (0.4x)."
          ]}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: height * 0.08,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  backButtonText: {
    fontFamily: typography.family.primary,
    fontSize: 20,
    color: colors.textPrimary,
    marginTop: -2,
  },
  headerTitle: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h1,
    color: colors.textPrimary,
    fontWeight: typography.weights.bold as any,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    lineHeight: 22,
    marginTop: spacing.xs,
  },
  scroll: {
    flex: 1,
  },
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  introCard: {
    backgroundColor: colors.primaryMuted,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(168, 199, 250, 0.08)',
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  introText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
    alignItems: 'flex-start',
  },
  sectionEmoji: {
    fontSize: 28,
  },
  sectionTitleContainer: {
    flex: 1,
  },
  sectionTitle: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h3,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as any,
    letterSpacing: -0.3,
  },
  sectionDesc: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
    marginTop: 2,
    lineHeight: 16,
  },
  detailsList: {
    gap: spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  bulletPoint: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginTop: 8,
  },
  detailText: {
    flex: 1,
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
