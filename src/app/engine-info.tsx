import { typography } from '../design-system/theme/typography';
import { spacing } from '../design-system/theme/spacing';
import React from 'react';
import { ScrollView, Text, View, Linking, Pressable } from 'react-native';
import { useTranslation } from '../i18n';
import { colors } from '../design-system/theme/colors';
export default function EngineInfoScreen() {
  const { t } = useTranslation();
  const sections = [
    ['Su hedefi', 'Yetişkinler için başlangıç hedefi kilo başına 30 ml yaklaşımıyla hesaplanır; 50 ml’ye yuvarlanır. Kadınlarda 1700, erkeklerde 2000, diğer seçenekte 1500 ml alt sınır ve 3500 ml üst sınır kullanılır. Günlük aktivite seçimi 0–450 ml ekler. Bunlar ürün tahminleridir; bilimsel olarak doğrulanmış kesin sade su ihtiyacı değildir. Diğer içecekler ve besinler de su sağlar. Hedefinizi değiştirebilirsiniz.'],
    ['Size uygun hedef', 'Çocuklarda, gebelikte, emzirmede veya bir sağlık durumu varsa uygun miktarı sağlık uzmanıyla belirleyin. Size verilen sıvı kısıtlaması önceliklidir. Fazla içmek için kendinizi zorlamayın.'],
    ['Egzersiz', 'Süre ve tempo/yoğunluktan isteğe bağlı bir hedef artışı tahmin edilir. Yalnızca “Hedefime ekle” seçeneğini açarsanız bugünün hedefine eklenir; kaydı silince geri alınır. Bu ürün tahmini ölçülmüş ter kaybı veya klinik gereksinim değildir. Kısa/hafif egzersizlerde yalnızca öneri gösterilebilir. Uzun egzersizlerde kişisel su ve elektrolit planı gerekebilir; sıvı kısıtlamanız varsa eklemeyin.'],
    ['Hava bilgisi', 'Konum isteğe bağlıdır ve yalnızca ön planda hava bilgisi için kullanılır. Sıcaklık ve nem kişisel ter kaybını ölçmez; hedefi otomatik artırmaz. Arka plan seyahat takibi yoktur.'],
    ['Kayıtlar ve hatırlatmalar', 'Yalnızca kaydettiğiniz su hedefe sayılır. Hatırlatmalar hedef dolunca o gün durur. Eksik kayıt gerçek sıvı açığı değildir; gün sonunda eksikleri bir kerede tamamlamayın.'],
    ['Bildirim planı', 'Hedefsiz takipte de hatırlatma alabilirsiniz. Plan uygulamayı kullandığınızda yenilenir; uzun süre açmazsanız bildirimler sona erebilir.'],
    ['Günlük su planı', 'Kalan hedef, seçtiğiniz bildirim sıklığına göre gelecekteki plan saatlerine dağıtılır; su ekleyip sildiğinizde güncellenir. Mevcut hatırlatma saatleri yatmadan bir saat önce biter. Büyük miktarları kısa süreye yığmamak için porsiyon başına ve saatlik dağıtımda 500 ml ürün sınırı kullanılır; bu tıbbi bir güvenli içme sınırı değildir. Bu nedenle çok geç saatlerde kalan hedefin tamamı dağıtılmayabilir. Planı tamamlamak için kendinizi zorlamayın.'],
  ];
  return <ScrollView style={{ backgroundColor: colors.background }} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xlPlus, gap: spacing.lg }}>
    {sections.map(([title,body]) => <View key={title} style={{ gap: spacing.sm }}>
      <Text style={{ fontSize: typography.sizes.h3, fontWeight: '600', color: colors.textPrimary }}>{t(title)}</Text>
      <Text selectable style={{ fontSize: typography.sizes.body, lineHeight: 24, color: colors.textSecondary }}>{t(body)}</Text>
    </View>)}
    {[['EFSA — Water','https://www.efsa.europa.eu/en/efsajournal/pub/1459'],
      ['NATA — Exercise hydration','https://www.nata.org/press-release/nata-publishes-new-fluid-replacement-physically-active-position-statement-journal-athletic-training']].map(([title,url]) =>
      <Pressable key={url} accessibilityRole="link" onPress={() => { Linking.openURL(url).catch(() => {}); }} style={{ paddingVertical: spacing.smPlus }}><Text style={{ color: colors.primary }}>{title} ↗</Text></Pressable>)}
  </ScrollView>;
}
