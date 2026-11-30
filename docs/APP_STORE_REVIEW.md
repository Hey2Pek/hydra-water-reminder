# Hydra — App Store hazırlık notları

Son kaynak güncellemesi: 30 Ekim 2026. Bu dosya sonraki sürüm için taslaktır; App Store Connect üzerinde hiçbir alan değiştirilmedi ve yeni native build alınmadı. [WeatherKit hesap hazırlığı ve native kabul listesi](APPLE_WEATHERKIT.md).

## Sürüm ve kapsam

- Kaynak sürümü 1.1.1; bundle identifier `com.emirhanguler.hydra`.
- EAS uzak sürüm sayacı ve production `autoIncrement` açık. Bir sonraki build'in gerçek numarası build çıktısından doğrulanmalıdır; bu dosya numara tahmin etmez.
- Sadece su kayıtları hedef ilerlemesine sayılır. Eski içecek kayıtları yerel veride kalabilir, hedefi doldurmaz.
- Profil/günlük aktivite yetişkinler için değiştirilebilir başlangıç tahmini üretir; kullanıcı elle hedef seçebilir veya hedefsiz takip edebilir. Klinik ihtiyaç hesabı değildir.
- Egzersiz kısa öneri ve uygun profillerde isteğe bağlı hedef artışı tahmini sunar; seçenek başlangıçta kapalıdır, yalnızca onayla bugüne eklenir. Hava otomatik mililitre eklemez. [Ürün modeli](EXERCISE_WATER_PLAN.md).

## App Privacy — gönderimden önce tamamlanacak

Apple, cihaz dışına gönderilip gerçek zamanlı isteğin ötesinde tutulan verileri ve üçüncü tarafları dikkate alır. Konum izninin isteğe bağlı olması beyanı kendiliğinden kaldırmaz. [Apple App Privacy rehberi](https://developer.apple.com/app-store/app-privacy-details/).

| Mevcut veri akışı | Beyan kontrolü |
| --- | --- |
| Yaş/cinsiyet/kilo/boy, su ve egzersiz kayıtları cihazda; geliştirici sunucusuna gönderilmiyor | Yalnızca cihazda kalan kayıtlar için toplama beyanı eklemeyin. |
| İki ondalıklı koordinatla native Apple WeatherKit isteği | Apple'ın kendi framework/servisinin kendi topladığı veriler için geliştirici beyanından sorumlu değilsiniz; geliştiriciye ayrı bir akış eklenmediğini doğrulayın. |
| Elle şehir araması native Apple MapKit'e gider | Apple servisleri için aynı kural geçerlidir; ayrı şehir arama sağlayıcısı veya geliştirici arama geçmişi yoktur. |
| Apple'ın teknik servis işleyişi | Geliştirici bu sunucu günlüklerine erişmez. Önceki sağlayıcıya ait süre ve IP varsayımlarını Apple'a taşımayın. |
| Kullanıcının isteğe bağlı destek e-postası Gmail'e gider | Email Address ve Customer Support; isteğe bağlı beyan istisnasının tüm koşullarını ayrıca kontrol edin. |

Bir veri türünün gerçekten beyan edilmesi gerekiyorsa “Linked to User” için hesap olmaması tek başına yeterli değildir. Mevcut kodda reklam, reklam kimliği veya reklam amaçlı takip yoktur. Bu alanlar nihai hukuki onay değildir; yayıncı tarafından doğrulanmalıdır. [Apple açıklaması ve Apple framework istisnası](https://developer.apple.com/app-store/app-privacy-details/).

Mağazadaki mevcut sürüm hâlâ önceki hava sağlayıcısını kullanıyorsa gizlilik etiketini yalnızca yeni yerel kaynak koda bakarak daraltmayın. Yeni sürüm yayımlanırken gerçek veri akışıyla eşleştirin. Web politikasının iki dilde yayımlanması ayrı bir yayın adımıdır ve bu turda yapılmadı.

## URL ve ekran görüntüleri

- TR gizlilik: https://emirhan-guler.com/apps/hydra/privacy/
- EN gizlilik: https://emirhan-guler.com/en/apps/hydra/privacy/
- TR destek: https://emirhan-guler.com/contact/
- EN destek: https://emirhan-guler.com/en/contact/
- Yerel web deposundaki güncel TR/EN metinler ayrıca yayımlanmalı; 200 yanıtı tek başına güncel içeriği kanıtlamaz.
- Web tanıtımındaki görseller gerçek Android test görüntüleridir. App Store'a bunları iPhone görüntüsü diye yüklemeyin; yeni iPhone build'inden güncel ekranlar alın.
- Yaş derecelendirme anketini güncel içerikle tekrar karşılaştırın. Önceden çıkan 9+ derecesi bir tıbbi uygunluk onayı veya uygulama içi yaş kilidi değildir.

## Review Notes — English draft

Hydra is a water habit tracker. No sign-in or demo account is required. The app has no ads or in-app purchases. Only plain-water entries count toward the goal.

Complete the profile flow, then tap the centre + button from any tab to add water or log an exercise. Settings allows profile edits, a personal goal, reminder frequency and Turkish/English language selection. Adult starting goals are adjustable estimates, not medical prescriptions. Exercise offers general advice and, for eligible profiles, an optional goal-increase estimate. The option starts off; only explicit confirmation adds the estimate to today's goal. Deleting the workout removes it. Weather does not automatically increase the goal.

Notifications are optional local reminders. Location is optional and foreground-only, for local weather; a city can also be selected manually. Basic tracking works offline and without either permission. Settings includes an offline privacy policy and a local reset action. There is no HealthKit integration or developer backend receiving daily records.

On iOS, optional weather uses the native Apple WeatherKit Swift API, and manual city lookup uses native Apple MapKit. Weather values include Apple Weather attribution and a legal data-source link. No WeatherKit REST credentials or developer weather proxy are used.

The next native build also includes Home Screen and Lock Screen water widgets. On iOS 17+, cup shortcuts can record water without launching the app; the custom-amount link opens the existing entry form. Reminder notifications offer typed millilitre entry and a 15-minute snooze within reminder hours. Settings includes an optional Saturday/Sunday schedule. Widget/notification entries use an on-device App Group journal and are imported into app history once; no server sync or analytics was added. These native features still require the new binary and real-device verification before submission.

## Mağaza açıklaması — Türkçe taslak

Hydra ile su içme alışkanlığını takip et. Hazır miktarlar, bardak kısayolları veya özel miktarla suyunu kolayca kaydet; günlük ilerlemeni, serini ve haftalık grafiğini gör.

Profilinden değiştirilebilir bir başlangıç hedefi oluştur veya kendi su hedefini seç. Uyanık olduğun saatlere göre hatırlatmalarını ayarla. İstersen egzersizlerini kaydet; uygun profillerde gösterilen tahmini artışı onaylayarak bugünkü hedefine ekle. Konum izni ya da elle şehir seçimiyle hava bilgisini açabilirsin; sıcak hava için kısa öneriler sunulur.

Hesap ve reklam yok. Temel su takibi çevrimdışı çalışır. Türkçe ve İngilizce desteklenir. Profil ve günlük kayıtlar cihazında tutulur; isteğe bağlı hava hizmetinin veri işleyişi gizlilik politikasında açıklanır.

Hydra tıbbi cihaz değildir. Hedefler başlangıç tahminidir; çocuklar ve özel sağlık durumları için uygun miktarı sağlık uzmanıyla belirle. Sana verilen sıvı kısıtlaması önceliklidir.

## Store description — English draft

Build your water habit with Hydra. Log water with preset amounts, cup shortcuts or a custom amount, and see your daily progress, streak and weekly chart.

Create an adjustable starting estimate from your profile or choose your own water goal. Schedule reminders around your waking hours. Optionally log workouts and, for eligible profiles, confirm an estimated increase to today's goal. Enable weather information with location permission or a manually selected city for short hot-weather advice.

No account or ads. Basic tracking works offline. Turkish and English are supported. Your profile and daily records stay on your device; optional weather-service data practices are explained in the privacy policy.

Hydra is not a medical device. Goals are starting estimates; discuss appropriate amounts for children or special health circumstances with a healthcare professional. Prescribed fluid restrictions take priority.

## Yeni iPhone build'inde zorunlu kabul kontrolü

- Temiz kurulum ve eski sürümden güncelleme; eski içecekler suya sayılmamalı.
- Profil akışı, Türkçe/İngilizce, küçük ekran/büyük yazı, klavye ve VoiceOver.
- Her sekmedeki + butonu; su/egzersiz kaydı; yanlış kayıt silme; uygulamayı yeniden açınca kayıtların kalması.
- Hesaplanan hedef ve elle seçilen hedefin korunması; 18 yaş altına yetişkin hesabı uygulanmaması.
- Konum/bildirim iznini reddetme; hava kapatma; elle şehir; çevrimdışı ve eski hava verisi.
- Hiç su içilmediğinde nötr bildirim; hedef tamamlanınca bugünün hatırlatmalarının iptali; sonraki gün, odak modu ve uyku saatleri.
- Uygulama kapalıyken gerçek bildirim teslimi. Planlama testleri iOS teslim testi değildir.
- Desteklenen iPhone'da Liquid Glass, Azaltılmış Saydamlık ve eski iOS görünümü.
- Gizlilik bağlantıları ve sıfırlama; canlı web politikasının yeni sürümle eşleşmesi.

## Açık güvenlik konusu

16 Ekim kontrolü: `npm audit --omit=dev` 0 kritik, 28 yüksek, 16 orta; toplam 44 paket seviyesinde uyarı. Bu temiz sonuç değildir. `braces`, `node-forge`, `sprintf-js` için kayıt defterindeki en son sürümler de ilgili advisory kapsamındadır. `image-size`, `uuid` ve `decode-uri-component` düzeltmeleri mevcut araç/Router zincirine uyumluluk değerlendirmesi gerektirir. Major/ESM override veya `audit fix --force` uygulanmadı. Native URL savunması upstream URI çözücüsünü yamalamaz.

Yayın kararı öncesinde kalan çalışma zamanı uyarısı için desteklenen Expo/Router güncelleme yolu ayrıca değerlendirilmelidir. Bu belge uygulamayı koşulsuz “review'e hazır” ilan etmez.
