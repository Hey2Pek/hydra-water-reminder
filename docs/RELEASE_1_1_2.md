# Hydra 1.1.2 — iOS yayın hazırlığı

Hazırlık: 30 Ekim 2026. Bu belgede build, Apple gönderimi veya App Review yapılmış
sayılmaz. Bunları kullanıcı başlatır. Windows'ta Swift/Xcode derlemesi doğrulanmadı.

## İlk build'in npm kurulumu hatası — düzeltildi

Kullanıcının başlattığı ilk EAS denemesi iOS derlemesinden önce `npm ci` adımında
durdu. npm 12 ile aynı hata macOS ARM64 hedefinde yerelde yeniden üretildi:
`@napi-rs/wasm-runtime` için üst düzey `@emnapi/core@1.11.3` ve
`@emnapi/runtime@1.11.3` peer kayıtları kilit dosyasında eksikti. npm 11 bunları
eksik saymıyordu. npm 12 ile iki kayıt eklendi; mevcut paketlerin sürümleri
değişmedi. Build betiği artık EAS başlamadan aynı macOS hedefli `npm ci --dry-run`
kontrolünü çalıştırır. `-CheckOnly` de bu kontrolü içerir. Kurulum kontrolü native
Swift derlemesi değildir. Düzeltmeden sonra burada yeni bulut build'i başlatılmadı.
Yerelde npm 12.2.1 ile gerçek `npm ci --include=dev` kurulumu ve install-time
yamalar geçti. TypeScript ve 20 Node güvenlik/widget/kilit dosyası testi başarılı.
Tekrar denemek için aşağıdaki betiği güncel yerel kaynaklardan çalıştır; EAS
panelinde eski kaynak arşivini yeniden denemek bu düzeltmeyi içermez.

## İçerik

- 31 Ekim: Widget açılışı/onay, saat alanları, 1 saatlik sessizlik ve bölgesel
  birimler için [son değişiklikler ve kabul listesi](WIDGET_UNITS_AND_CLOCK_FIXES.md).
- Küçük/orta ana ekran ve dairesel/dikdörtgen kilit ekranı widget'ları.
- Bildirimden serbest miktar kaydı ve uygun saatlerde 15 dakika erteleme.
- İsteğe bağlı hafta sonu saatleri ve sıklığı.
- Native Apple WeatherKit ve MapKit; yeni binary'de Open-Meteo çağrısı yok.
- Seri → Koleksiyonum: pazartesi–pazar haftasında beş ayrı gün, o günün kişisel
  hedefinin en az %80'i kaydedilirse bir başarılı hafta. %80 klinik eşik değildir.
  Başarılı hafta başına tek kredi; fazla miktar, kayıt sayısı veya egzersiz kaydı
  doğrudan ek kredi oluşturmaz. Mevcut %100 hedef serisi/rozetler değişmedi.
- Başlangıç Hydra mavisi; 1/3/6 başarılı haftada buz mavisi/turkuaz/gece denizi.
  Seçim su dalgasını, damla simgesini ve widget'ı değiştirir; diğer ekranları veya
  hedef formülünü değiştirmez. Günler/haftalar aralıksız olmak zorunda değildir.
- Mevcut su geçmişi değerlendirilir; eski uygulamanın silmiş olduğu günler
  geri getirilemez. Kazanımlar seri bozulunca veya kayıt silince geri kilitlenmez.
  Açık su/profil sıfırlaması koleksiyonu da siler. Hedefsiz modda yeni haftalık
  ödül hesaplanmaz; kazanılmış görünümler kullanılabilir.

## Önce Apple Developer — App Store Connect değil

Takım: `3RRH5US4QS`; ana App ID: `com.emirhanguler.hydra`.

1. Certificates, Identifiers & Profiles → Identifiers → App Groups içinde
   `group.com.emirhanguler.hydra` grubunu oluştur/varsa doğrula.
2. Ana App ID'de App Groups'u aç, bu grubu ata. WeatherKit'i hem App Services
   hem Capabilities altında etkinleştir.
3. Widget App ID `com.emirhanguler.hydra.widgets` aynı takıma ve App Group'a
   bağlı olmalı. EAS yeni uzantı kimliğini/profilini imzalama akışında oluşturabilir.
   Widget için ayrı App Store Connect uygulaması oluşturma.
4. EAS yeni yetkiler için provisioning profile yenilemeyi isterse doğru iki
   hedef için izin ver; çalışan dağıtım sertifikalarını gereksiz yere iptal etme.

### App Group adım adım

Apple Developer hesabında Certificates, Identifiers & Profiles → Identifiers
sayfasına gir. Sağ üst filtreyi App Groups yap; grup yoksa **+ → App Groups →
Continue**. Description: `Hydra Shared Data`, Identifier:
`group.com.emirhanguler.hydra`. Continue → Register.

Filtreyi **App IDs** yap. `com.emirhanguler.hydra` kimliğini aç. **App Groups →
Configure / Edit** üzerinden grubu seç; Continue → Assign → Done ve Save.
`com.emirhanguler.hydra.widgets` için de aynı grubu ata. Sadece App Groups
kutusunu işaretlemek yeterli değildir; grubu seçip atamak gerekir.

Widget kimliği listede yoksa **+ → App IDs → App → Continue** ile Explicit Bundle
ID `com.emirhanguler.hydra.widgets` oluştur ve App Groups'u etkinleştirip aynı
grubu ata. Yeni bir App Store Connect uygulaması açma. WeatherKit ana uygulamada
açık kalır; widget uzantısında WeatherKit gerekmez.

Detay: [Widget kurulum listesi](WIDGETS_AND_REMINDERS.md),
[WeatherKit kurulum listesi](APPLE_WEATHERKIT.md).

## Kullanıcının çalıştıracağı komut

```powershell
Set-Location -LiteralPath 'C:\Users\emirh\Desktop\projeler\Water app\hydra-app'
powershell -ExecutionPolicy Bypass -File .\scripts\build-ios-testflight.ps1
```

Betik desteklenen yerel Node'u seçer, kaynak/yama/yapılandırma kontrolünden sonra
**tek** `eas build --platform ios --profile production --auto-submit` başlatır.
EAS kotası kullanılır. Aynı build tamamlanınca App Store Connect'e yüklenir;
otomatik olarak App Review'e göndermez ve herkese açık yayın yapmaz.
`ascAppId=6776209975` sabit; mevcut uygulama kullanılır, yeni kayıt açılmaz.

Sadece kontrol, build almadan:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\build-ios-testflight.ps1 -CheckOnly
```

31 Ekim son yayın ön kontrolünde sürüm `1.1.2`, EAS uzak iOS build numarası `8`
olarak doğrulandı. `production.autoIncrement=true` ile sonraki build `9` olur;
arada başka build başlatılmamalı. Başarısız denemeler de numara kullanabileceği
için kesin numarayı build sonucunda tekrar doğrula. Yerel buildNumber ekleme veya
uzak sayacı geriye alma. Kaynak/kilit dosyası/yama ön kontrolü başarılı; bu kontrol
bulut build'i, Apple yüklemesi veya gerçek cihaz kabulü değildir.
Başarılı build'in gönderimi başarısız olursa **yeniden build alma**. O build'in
kimliğiyle `eas submit --platform ios --profile production --id BUILD_ID` kullan;
önce yükleme hatasını çöz. Betiği tekrar çalıştırmak yeni build üretir.

## TestFlight kabulü — App Review'den önce

Yeni binary'de gerçek iPhone üzerinde en az şunları doğrula:

- Eski sürümün üstüne kurulumda su geçmişi/rozetler; temiz kurulumda demo kayıt yok.
- Türkçe/İngilizce; 1.1.2 sürüm ve doğru damla ikonu.
- Konum izni reddi, elle şehir arama, WeatherKit sonucu ve Apple atıf bağlantısı.
- Dört widget ailesi; serbest miktar bağlantısı; iOS 17+ arka plan bardak eylemi;
  uygulama tamamen kapalıyken ekleme ve sonra geçmişe tek aktarım.
- Bildirimden örneğin 330 ml; geçersiz girişte kayıt yok; erteleme, uyku/odak
  saatleri, hedef tamamlanınca bugünün bildirimlerinin durması.
- Hafta sonu/hafta içi geçişi; 04:00 gün değişimi.
- Koleksiyon kilitleri, kazanılmış görünümü seçme, yeniden açınca kalması,
  widget'a yansıması; kalabalık/büyük yazı ve Hareketi Azalt.
- Kayıt silmek ve veri sıfırlamak; çift sayım veya eski widget kaydı dönüşü yok.

Yerel Jest/TypeScript ve arşiv kontrolleri bu native kabulün yerine geçmez.

## App Store Connect

1. Mevcut Hydra → iOS App → **+ Version / Platform** → yeni sürüm **1.1.2**.
   Apple ID `6776209975` ve bundle ID aynı kalır.
2. Apple işlemesi bitince Build alanından **bu kaynakla üretilmiş 1.1.2 build'ini**
   seç. TestFlight'ta denediğin build ile aynı numara olmalı.
3. TR/EN What’s New metinleri aşağıda. Mevcut tanıtım görselleri halen doğruysa
   korunabilir; yeni özellikleri gösteren görsel eklenirse gerçek yeni binary
   ekranı kullanılmalı. Widget/ödüller test edilmeden çalışıyor diye sunma.
4. Gizlilik URL'leri aynı: TR `https://emirhan-guler.com/apps/hydra/privacy/`,
   EN `https://emirhan-guler.com/en/apps/hydra/privacy/`. Web politikası önceki
   Open-Meteo sürümüyle hazırlanmakta olan iOS sürümünü ayırıyor; 1.1.2 yayımlanınca
   yeni özelliklerin artık yayımlandığı bilgisiyle güncellenmeli.
5. Yeni ödül sistemi için uzaktan analiz/veri toplama eklenmedi. Yeni iOS binary
   yalnızca Apple WeatherKit/MapKit platform hizmetlerini kullanır. App Privacy'deki
   eski Open-Meteo kaynaklı konum/IP/arama beyanlarını yeni binary ve dağıtım
   kapsamıyla tekrar değerlendir; sadece cihazda kalan su/sağlık/ödül verisini
   geliştirici topluyor diye ekleme. Apple platformunun kendi topladığı veriler
   için geliştirici beyan sorumluluğu ile uygulamanın kendi topladığını ayır.
   Mevcut canlı sürümü yansıtan beyanları yeni sürüm yayımlanmadan gelişigüzel kaldırma.
6. Sign-in required kapalı kalır. İletişim bilgileri güncel olmalı. Aşağıdaki
   review notlarını ekle. Şifre veya demo hesabı gerekmez.
7. Export compliance sorulursa mevcut `ITSAppUsesNonExemptEncryption=false`
   beyanıyla gerçek şifreleme kullanımının eşleştiğini doğrula. Yeni hesap,
   abonelik, reklam, HealthKit veya tıbbi cihaz özelliği eklenmedi.
8. Yayın seçimini kendin yap: onaydan sonra otomatik veya manuel. **Add for Review**
   ardından taslak gönderimde **Submit for Review**. Gerçekten gönderildiyse
   Waiting for Review durumunu gör. Sadece build yüklemek review gönderimi değildir.

## What’s New — Türkçe

Ana ve kilit ekranı widget’larıyla su takibinizi bir bakışta görün. Bildirimden
istediğiniz miktarı kaydedin veya su molanızı 15 dakika erteleyin. Hafta sonuna
özel hatırlatma saatleri ayarlayın. Yeni Koleksiyonum bölümünde düzenli
ilerleyişinizle su görünümlerinin kilidini açın ve kazandıklarınızı koruyun.
Hava bilgisi artık Apple Weather ile sunuluyor. Kullanım ve erişilebilirlik
iyileştirmeleri de bu güncellemede.
Su ve diğer ölçü birimlerini, sıcaklığı ve 12/24 saat biçimini otomatik ya da
manuel seçin. Widget’tan ekleme akışı ve kayıt onayları iyileştirildi.

## What’s New — English

See your water progress at a glance with Home and Lock Screen widgets. Log your
own amount from a notification or snooze your water break for 15 minutes. Set
separate weekend reminder times. Unlock water appearances through consistent
progress in My Collection, and keep what you earn. Weather information is now
powered by Apple Weather. This update also includes usability and accessibility
improvements.
Choose automatic or manual water and measurement units, temperature, and 12/24-hour
time. Widget entry and saved-water confirmations have also been improved.

## Review Notes — English

No account or sign-in is required. Hydra is a general water-habit tracker, not a
medical device. Water, exercise, reward and profile records stay on-device.
Location/weather and notification permissions are optional.

Widgets are added through the iOS widget gallery. Small and medium Home Screen,
and circular and rectangular Lock Screen widgets are included. Interactive cup
shortcuts require iOS 17+; custom amounts open the existing water-entry form.
Notification actions support a typed amount and a 15-minute snooze within reminder
hours. Weekend schedules are available in Settings.

Custom widget entry opens the main app with the water-entry sheet. Successful
durable saves show a confirmation. Measurement units and 12/24-hour time follow
device regional preferences by default, with manual choices in Settings and
onboarding. Stored water amounts remain in milliliters. Reminders stop one hour
before bedtime; the remaining-day plan uses the same reminder window.

My Collection is inside the Streak tab. Five separate days at 80% of the user's
chosen daily goal qualify a calendar week; this is a cosmetic product rule, not
a health assessment. One, three and six qualifying weeks unlock appearances.
Extra intake earns no extra credit. Existing water history is considered; new
users start with the default appearance. There are no purchases or paid unlocks.

Optional weather uses the native Apple WeatherKit and MapKit frameworks. The app
does not use background location, route tracking, advertising or in-app analytics.

## Kaynaklar

- [Apple: yeni sürüm oluşturma](https://developer.apple.com/help/app-store-connect/update-your-app/create-a-new-version/)
- [Apple: review gönderimi](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app/)
- [Apple: platform hizmetleri ve yalnızca cihazda işlenen veri beyanları](https://developer.apple.com/app-store/app-privacy-details/)
- [Expo: otomatik yükleme App Review değildir](https://docs.expo.dev/build/automate-submissions/)
