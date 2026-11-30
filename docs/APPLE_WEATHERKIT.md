# Apple WeatherKit geçişi — 30 Ekim 2026

Bu belge sonraki iOS build'i içindir. Build, Apple gönderimi, GitHub push veya
Apple hesabında değişiklik yapılmadı. Kaynak sürümü ve uzak build sayacı korunur.

## Uygulamadaki kapsam

- `modules/hydra-weather`: Expo 57 yerel Swift modülü, iOS 16.4+.
- Güncel sıcaklık, hissedilen sıcaklık ve bağıl nem: native WeatherKit Swift API.
- Elle şehir araması: native MapKit `MKLocalSearch`; konum izni gerektirmez.
- Otomatik şehir: mevcut foreground Core Location / Expo Location akışı.
- Hava isteğinden önce koordinatlar iki, cihazda saklanırken üç ondalığa yuvarlanır.
- Profil, su ve egzersiz kayıtları Apple isteklerine eklenmez.
- WeatherKit'in döndürdüğü Apple Weather işareti ve yasal kaynak bağlantısı,
  hava verisinin gösterildiği mevcut ekranlarda kullanılır.
- Mevcut sıcak/nemli hava önerileri korunur. Hava su hedefine otomatik ml eklemez;
  egzersiz için kullanıcının onayladığı tahmini artış değiştirilmedi.
- Kullanılmayan saatlik tahmin indirilmez. Eski `fetchHourlyWeather...` adları
  çağıran kodu korumak içindir; güncel koşullar alınır, `hourly` boş kalır.
- Önceki sağlayıcının hava önbelleği yeniden okunurken temizlenir. Su kayıtları,
  geçmiş, rozetler, seriler, seçilmiş şehir ve konum tercihi korunur.
- İnternet/hizmet/izin hatasında hedef değişmez. İstekler 20 saniyede zaman aşımına
  uğrar; iptal native işe de iletilir. Konum tercihinden sonra gelen eski yanıt
  kaydedilmez. Android, web, Expo Go veya eski binary için sağlayıcı fallback'i yoktur.

## Build'den önce senin yapman gerekenler

1. [Apple Developer — Identifiers](https://developer.apple.com/account/resources/identifiers/list)
   sayfasında mevcut **`com.emirhanguler.hydra`** App ID'sini aç. Yeni App ID oluşturma.
2. **App Services → WeatherKit** işaretli olsun.
3. Aynı App ID'de **Capabilities / App Capabilities → WeatherKit** de işaretli olsun.
   Kaydet. Apple hesabında bu işlemi yapabilecek rol gerekir.
4. Sonraki EAS build'inde WeatherKit entitlement'ını içeren provisioning profile
   kullanılmalı. `app.json` içinde `com.apple.developer.weatherkit: true` hazır.
   EAS mevcut profili kullanılamaz bulursa yenilemesine izin ver; imzalama sertifikasını
   sırf bu değişiklik için iptal etme. Gerekirse `eas credentials -p ios` üzerinden
   yalnızca ilgili provisioning profile'ı yeniden oluştur.

Native Swift API kullanıldığından WeatherKit REST için Service ID, JWT sunucusu,
`.p8` anahtarı veya uygulamaya gömülü secret **gerekmiyor**. Mevcut App Store Connect
uygulaması, bundle ID ve EAS projesi değişmiyor.

Apple Developer Program üyeliğine ayda toplam 500.000 WeatherKit API çağrısı dahildir;
bu üyelikteki uygulamaların ortak kotasıdır. Kullanım büyürse kota takip edilmeli;
şimdiden ücretli ek paket satın alma zorunluluğu yoktur.

## App Store Connect ve web politikası — yeni sürüm yayımlanırken

- **App Privacy:** önceki hava sağlayıcısı nedeniyle değerlendirilen Coarse Location,
  Search History ve Diagnostics yanıtlarını yeni binary'nin gerçek veri akışına göre
  yeniden değerlendir. Apple, MapKit gibi kendi framework/servislerinin kendi topladığı
  verileri geliştiricinin beyan etmekten sorumlu olmadığını açıklar. Bu uygulamada
  geliştirici sunucusu, reklam veya analiz SDK'sı eklenmedi. Yalnızca cihazda kalan
  kayıtlar da toplama sayılmaz. Destek e-postası ve ileride eklenecek servisler ayrıca
  değerlendirilmelidir; her alanı otomatik olarak “Yes” yapma.
- Mağazadaki mevcut sürüm hâlâ eski veri akışını kullanıyorsa beyanı bugünden yalnızca
  yeni yerel koda bakarak kaldırma. Apple, canlı sürümün veri akışının esas alınmasını ister.
- Türkçe ve İngilizce web gizlilik politikalarını yeni sürümle eşleştir. Bu turda web
  deposu/canlı site değiştirilmedi. Yeni metinlerin kaynağı `src/core/privacy-policy.ts`.
  Eski kullanıcılar için önceki sürümlerin sağlayıcı bilgisini sürüm notuyla korumak uygundur.
- Review Notes'a native Apple WeatherKit / MapKit, isteğe bağlı foreground konum,
  izin vermeden elle şehir ve çevrimdışı temel su takibini yaz.
- Şimdilik yeni build seçme/gönderme adımı yok. Ek özellikler tamamlandığında,
  canlı sürüm yayımlanmışsa uygun yeni pazarlama sürümü ve artan build numarasıyla ilerle.

## Sonraki iPhone build'inde zorunlu kontrol

Windows'taki TypeScript/Jest ve autolinking kontrolleri Swift derlemesi veya gerçek
WeatherKit yetkilendirme testi değildir. Bu geçiş native kod içerir; eski TestFlight
binary'sine Fast Refresh/OTA ile native modül eklenemez.

- Xcode/EAS native derlemesi; entitlement ve provisioning profile eşleşmesi.
- TestFlight'ta otomatik konum, yaklaşık konum, izin reddi ve konum kapatma.
- Konum izni olmadan elle Türkçe/İngilizce şehir araması; farklı şehir seçince eski
  sıcaklığın yeni şehir adı altında görünmemesi.
- Apple Weather işaretinin ve yasal kaynak bağlantısının açılması.
- Çevrimdışı/zaman aşımı; yeni isteğin eski yanıtla ezilmemesi.
- Eski sürümden güncellemede su geçmişi/seriler/egzersiz artışlarının korunması ve
  yalnızca eski hava önbelleğinin temizlenmesi.
- Sıcak/nemli hava önerileri, eski veri uyarısı ve değişmeyen su hedefi.

## Resmi kaynaklar

- [WeatherKit etkinleştirme: iki App ID seçeneği](https://developer.apple.com/help/account/services/weatherkit/)
- [Swift API, gizlilik, minimum iOS ve çağrı kotası](https://developer.apple.com/weatherkit/)
- [Zorunlu kaynak gösterimi](https://developer.apple.com/documentation/weatherkit/weatherattribution)
- [App Privacy — Apple framework/servisleri](https://developer.apple.com/app-store/app-privacy-details/)
- [Canlı sürüm için App Privacy güncellemesi](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy/)
