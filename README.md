# Hydra

Hydra, suyu önceliklendiren Türkçe/İngilizce bir sıvı kayıt ve hatırlatma uygulamasıdır. Kaydedilen sıvı miktarı, gerçek hidrasyon ölçümü veya sağlık puanı değildir.

## Davranış

- Sade su ve diğer alkolsüz içecekler ayrı gösterilir; alkolsüz içecek hacmi sıvı toplamına eklenir.
- Tahmini kafein ve serbest şeker ayrıca değerlendirilir. Alkol ayrı kaydedilir; hedefe sayılmaz, otomatik telafi miktarı önerilmez.
- EFSA referanslarından açık bir besin katkısı varsayımıyla başlangıç sıvı planı türetilir. Kullanıcı kişisel plan, hedefsiz izleme ve isteğe bağlı sade su alışkanlığı seçebilir. Sağlık uzmanının önerisi/kısıtlaması önceliklidir.
- İsteğe bağlı konum yalnızca uygulama kullanılırken yerel hava bilgisi sağlar. Sıcaklık/nem bilgilendirmesi vardır; ölçülmeyen maruziyetten veya egzersizden otomatik kesin su borcu üretilmez. Arka plan seyahat takibi yoktur.
- Bildirimler nötrdür; kayıtlı plan dolunca o gün durur. Kaçırılan miktarlar son saatlere sıkıştırılmaz.
- Geçmiş ve seriler korunur. Mantıksal gün 04:00'te değişir; geçmiş en fazla 30 gün saklar.
- Cihaz dili Türkçeyse Türkçe, değilse İngilizce varsayılır. Ayarlardan bağımsız dil seçilebilir.
- Desteklenen iOS cihazlarında yerel Liquid Glass, diğer cihazlarda mevcut tasarım kullanılır.

## Teknoloji ve geliştirme

Expo SDK 56, React Native 0.85, React 19, Expo Router, Zustand, AsyncStorage, Expo Notifications, Open-Meteo ve Expo UI kullanılır. Android/iOS uygulama kimliği mevcut mağaza kaydıyla eşleşen `com.emirhanguler.hydra` olarak korunur.

```sh
npm ci
npm start
```

```sh
npm run typecheck
npm run lint
npm test
npx expo-doctor
```

Native modül veya izin değişiklikleri yeni native build gerektirir; yalnızca JavaScript yenilemek yeterli değildir.

## Yayınlama

[iOS build ve TestFlight rehberi](docs/RELEASING.md). Production profili mağaza dağıtımı ve uzaktan otomatik build numarası artırma kullanır. Kaynak kodunu pushlamak build başlatmaz veya App Store'da yayınlamaz.

## Gizli bilgiler

Token, Apple imzalama anahtarı, sertifika, provisioning profili, servis hesabı ve gerçek `.env` dosyaları repoya eklenmemelidir. EAS kimlik bilgilerini EAS/Apple'ın güvenli akışında yönetin. Proje UUID'si ve bundle identifier gizli anahtar değildir. `.gitignore` ile `.easignore` yerel/gizli dosyaları ve build çıktılarını dışlar; örnek ortam dosyaları gerçek sır içermemelidir.
