# Hydra

Hydra, Türkçe/İngilizce bir **su takip ve hatırlatma uygulamasıdır**. Yalnızca sade su kaydedilir. Kullanıcının seçtiği su hedefi bir alışkanlık hedefidir; kişisel tıbbi ihtiyaç veya hidrasyon ölçümü değildir.

## Davranış

- Ana ekranda içilen su, seçilen hedef ve bugünkü su kayıtları bulunur. Kahve, alkol ve diğer içecekler için yeni kayıt ekranı yoktur.
- İlk açılışta fiziksel bilgiler, günlük aktivite ve uyku düzeni ile değiştirilebilir bir başlangıç hedefi oluşturulur; bildirim izni isteğe bağlıdır.
- Yetişkin profil hesabı geri getirildi: kilo × 30 ml, 50 ml’ye yuvarlama, demografik alt sınır ve 3500 ml baz üst sınırı; günlük aktivite için 0–450 ml ürün payı. Bu doğrulanmış kesin sade su ihtiyacı değil, ürün tahminidir. 18 yaş altı ve gebelik/emzirme için bu yetişkin formülü kullanılmaz; hedef sağlık uzmanıyla belirlenebilir. Sağlık uzmanının önerisi veya sıvı kısıtlaması önceliklidir.
- Egzersiz kaydı kısa öneriler ve uygun yetişkin profillerinde isteğe bağlı bir hedef artışı tahmini sunar. “Hedefime ekle” varsayılan kapalıdır; yalnızca onaylanan miktar bugüne eklenir. Kesin ter kaybı veya zorunlu içme borcu hesaplanmaz. Model: [EXERCISE_WATER_PLAN.md](docs/EXERCISE_WATER_PLAN.md).
- İsteğe bağlı konum, uygulama kullanılırken hava bilgisi ve sıcak hava uyarısı sağlar. Nem/sıcaklıktan kesin su ihtiyacı türetilmez; arka plan seyahat takibi yoktur.
- Bildirimler su kayıtları ve seçilen hedefe göre planlanır; hedef tamamlandığında o gün durur. Kaçırılan miktarlar son saatlere sıkıştırılmaz.
- Bildirimde serbest ml girişi ve 15 dakika erteleme; iOS küçük/orta ana ekran ve kilit ekranı widget'ları eklendi. Hafta sonu ayrı saat/sıklık isteğe bağlıdır. Widget ve bildirim kayıtları yerel App Group günlüğünden tek kez geçmişe aktarılır. [Kurulum ve doğrulama sınırları](docs/WIDGETS_AND_REMINDERS.md).
- Depolama v3 geçişinde eski içecek kayıtları silinmez. Eski sıvı toplamı ayrı saklanır; ana ekrana yalnızca bilinen su kayıtları sayılır. Seriler ve analizler su-only verilerle değerlendirilir.
- Mantıksal gün 04:00'te değişir; günlük geçmiş kullanıcı sıfırlayana veya uygulama verileri kaldırılana kadar cihazda saklanır. Önceki sürümlerin silmiş olduğu kayıtlar geri getirilemez.
- Hedefsiz takipte de nötr su hatırlatmaları açılabilir. En fazla 64 yaklaşan bildirim / 7 günlük kuyruk uygulama kullanıldıkça yenilenir; uzun süre açılmazsa sona erebilir.
- Kayıt okuma hatasında veriler sıfırlanmaz; yazma hatasında uyarı ve tekrar deneme sunulur.
- Cihaz dili Türkçeyse Türkçe, değilse İngilizce varsayılır. Ayarlardan bağımsız dil seçilebilir.
- Desteklenen iOS cihazlarında yerel Liquid Glass, diğer cihazlarda veya azaltılmış saydamlıkta okunaklı düz yüzeyler kullanılır. Logo ve mevcut gezinme ikonları korunur.

## Teknoloji ve geliştirme

Expo SDK 57, React Native 0.86.3, React 19, Expo Router, Zustand, AsyncStorage, Expo Notifications ve Expo UI kullanılır. İsteğe bağlı iOS hava bilgisi yerel Apple WeatherKit, şehir araması Apple MapKit ile sağlanır; başka hava sağlayıcısına geri dönüş yoktur. Apple hesabında gereken hazırlıklar: [WeatherKit kurulumu](docs/APPLE_WEATHERKIT.md). Android/iOS uygulama kimliği mevcut mağaza kaydıyla eşleşen `com.emirhanguler.hydra` olarak korunur.

```sh
npm ci
npm start
```

```sh
npm run typecheck
npm run lint
npm test
npm run test:security
npx expo-doctor
```

Native modül veya izin değişiklikleri yeni native build gerektirir; yalnızca JavaScript yenilemek yeterli değildir.

Bağımlılık güvenlik yamaları `npm ci` sonrasında otomatik uygulanır ve doğrulanır; yayın kurulumunda `--ignore-scripts` kullanmayın. Desteklenen Node sürümleri ve sürüm bazlı audit uyarılarıyla yerel yamalar arasındaki fark için [güvenlik düzeltmeleri](docs/SECURITY_PATCHES.md) belgesine bakın.

## Yayınlama

[iOS build ve TestFlight rehberi](docs/RELEASING.md). Production profili mağaza dağıtımı ve uzaktan otomatik build numarası artırma kullanır. Kaynak kodunu pushlamak build başlatmaz veya App Store'da yayınlamaz.

## Gizli bilgiler

Token, Apple imzalama anahtarı, sertifika, provisioning profili, servis hesabı ve gerçek `.env` dosyaları repoya eklenmemelidir. EAS kimlik bilgilerini EAS/Apple'ın güvenli akışında yönetin. Proje UUID'si ve bundle identifier gizli anahtar değildir. `.gitignore` ile `.easignore` yerel/gizli dosyaları ve build çıktılarını dışlar; örnek ortam dosyaları gerçek sır içermemelidir.
