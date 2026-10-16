# Hydra

Hydra, Türkçe/İngilizce bir **su takip ve hatırlatma uygulamasıdır**. Yalnızca sade su kaydedilir. Kullanıcının seçtiği su hedefi bir alışkanlık hedefidir; kişisel tıbbi ihtiyaç veya hidrasyon ölçümü değildir.

## Davranış

- Ana ekranda içilen su, seçilen hedef ve bugünkü su kayıtları bulunur. Kahve, alkol ve diğer içecekler için yeni kayıt ekranı yoktur.
- İlk açılışta fiziksel bilgiler, günlük aktivite ve uyku düzeni ile değiştirilebilir bir başlangıç hedefi oluşturulur; bildirim izni isteğe bağlıdır.
- Yetişkin profil hesabı geri getirildi: kilo × 30 ml, 50 ml’ye yuvarlama, demografik alt sınır ve 3500 ml baz üst sınırı; günlük aktivite için 0–450 ml ürün payı. Bu doğrulanmış kesin sade su ihtiyacı değil, ürün tahminidir. 18 yaş altı ve gebelik/emzirme için bu yetişkin formülü kullanılmaz; hedef sağlık uzmanıyla belirlenebilir. Sağlık uzmanının önerisi veya sıvı kısıtlaması önceliklidir.
- Egzersiz kaydı kısa öneriler ve uygun yetişkin profillerinde isteğe bağlı bir hedef artışı tahmini sunar. “Hedefime ekle” varsayılan kapalıdır; yalnızca onaylanan miktar bugüne eklenir. Kesin ter kaybı veya zorunlu içme borcu hesaplanmaz. Model: [EXERCISE_WATER_PLAN.md](docs/EXERCISE_WATER_PLAN.md).
- İsteğe bağlı konum, uygulama kullanılırken hava bilgisi ve sıcak hava uyarısı sağlar. Nem/sıcaklıktan kesin su ihtiyacı türetilmez; arka plan seyahat takibi yoktur.
- Bildirimler su kayıtları ve seçilen hedefe göre planlanır; hedef tamamlandığında o gün durur. Kaçırılan miktarlar son saatlere sıkıştırılmaz.
- Depolama v3 geçişinde eski içecek kayıtları silinmez. Eski sıvı toplamı ayrı saklanır; ana ekrana yalnızca bilinen su kayıtları sayılır. Seriler ve analizler su-only verilerle değerlendirilir.
- Mantıksal gün 04:00'te değişir; geçmiş son 30 kayıtlı günü saklar (30 takvim günü değil). Seyrek kullanımda daha eski kayıtlar korunabilir.
- Hedefsiz takipte de nötr su hatırlatmaları açılabilir. En fazla 64 yaklaşan bildirim / 7 günlük kuyruk uygulama kullanıldıkça yenilenir; uzun süre açılmazsa sona erebilir.
- Kayıt okuma hatasında veriler sıfırlanmaz; yazma hatasında uyarı ve tekrar deneme sunulur.
- Cihaz dili Türkçeyse Türkçe, değilse İngilizce varsayılır. Ayarlardan bağımsız dil seçilebilir.
- Desteklenen iOS cihazlarında yerel Liquid Glass, diğer cihazlarda veya azaltılmış saydamlıkta okunaklı düz yüzeyler kullanılır. Logo ve mevcut gezinme ikonları korunur.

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
