# iOS build ve TestFlight

## Son eklemeler — 31 Ekim 2026

Widget açılışı/onay, ilk tuşla saat değiştirme, bir saatlik uyku öncesi sessizlik
ve otomatik/manuel birimler 1.1.2 kaynaklarına eklendi.
[Değişiklikler ve iPhone kabul listesi](WIDGET_UNITS_AND_CLOCK_FIXES.md).
Bu değişiklikler için yeni native build/gönderim başlatılmadı.

## Güncel sürüm: 1.1.2 — 30 Ekim 2026

Koleksiyon, widget, WeatherKit, bildirim eylemleri ve hafta sonu düzeni bu sürüme
hazırlandı. **Geçerli komutlar, Apple yetkileri, TR/EN yenilik metinleri ve review
notları [1.1.2 yayın kılavuzunda](RELEASE_1_1_2.md).** Aşağıdaki 1.1.1 notları
tarihsel kayıttır. Bu turda native build/gönderim/review başlatılmadı.

## Widget ve bildirim eylemleri — 30 Ekim 2026

Yeni iOS uzantısı `com.emirhanguler.hydra.widgets` ve App Group
`group.com.emirhanguler.hydra` eklendi. Build'den önce Team ID, ana/uzantı App ID
yetkileri ve provisioning profilleri kontrol edilmeli. [Kurulum ve kabul listesi](WIDGETS_AND_REMINDERS.md).
Bu değişiklikler için build/gönderim başlatılmadı; native iPhone kabulü bekliyor.

## WeatherKit için yeni ön koşul — 30 Ekim 2026

Sonraki iOS build'inden önce mevcut `com.emirhanguler.hydra` App ID'sinde
**App Services → WeatherKit** ve **Capabilities → WeatherKit** açılmalı.
Native entitlement hazır; provisioning profile yeni yetkiyi içermeli.
[Tam kurulum, mağaza beyanı ve cihaz kabul listesi](APPLE_WEATHERKIT.md).
Bu geçiş için build veya gönderim başlatılmadı. Aşağıdaki eski doğrulama sonuçları
WeatherKit'in native derlendiğini/cihazda çalıştığını kanıtlamaz.

## Güncel hazırlık — 17 Ekim 2026

Onaylanan gerçek damla kesiti `assets/sounds/hydra_water_drop.wav` bildirimlere
bağlandı; 1.25 sn PCM WAV, CC0 kaynak/lisans notu aynı klasörde. Plugin dosyayı
yeni native build'e dahil eder. İlk açılıştaki uzlaştırma eski varsayılan sesli
bekleyen bildirimleri yeni sesle değiştirir; saatler, mesajlar ve izin kuralları
değişmez. Android'in değiştirilemeyen kanal sesi için yeni kanal kullanılır,
önceki sessizlik/önem tercihleri korunur. iPhone'da ses kontrolü henüz yapılmadı.

Seri ekranına altı origami rozet ve seri seviyesine göre güçlenen mavi alev eklendi.
Rozetler mevcut su geçmişinden hesaplanır; veri şeması veya izin eklenmedi.
Build hazırlığında alevin CSS keyframe tip tanımı ve yinelenen çeviri anahtarı
düzeltildi. Node 24.19.0 ile TypeScript kontrolü ve Expo public config çözümlemesi
başarılı. Expo hesabı mevcut proje sahibi `emirhan574` olarak doğrulandı.
Bu hazırlıkta Jest, emülatör, iPhone testi, native build veya gönderim başlatılmadı.

Yerel varsayılan Node 22.12.0 hâlâ desteklenen aralığın altında. Aşağıdaki betik
kurulu Node 24'ü kullanır ve **çalıştırıldığında** tek production build + otomatik
Apple gönderimi başlatır; EAS kota/plan kaynaklarını kullanır:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\build-ios-testflight.ps1
```

Betik bu hazırlıkta çalıştırılmadı. EAS yapılandırması sürüm 1.1.1'i ve uzak
otomatik build numarası artırmayı korur; bu turda uzak sayaç okunmadı/değiştirilmedi.
Apple işlemesi ve TestFlight tester grubu ataması ayrıca gerekebilir. Kamuya açık
App Store yayını yapmaz. Aşağıdaki eski kontrol sonuçları tarihsel kayıttır;
rozetlerin ve yeni ekranların cihazda doğrulandığı anlamına gelmez.

## Son ekran düzeltmeleri — 16 Ekim 2026

Grafik yüksekliği her günün kendi hedefine oranlanır; haftanın en yüksek tüketimine göre normalize edilmez. Geçmiş haftalar kaydırma veya küçük oklarla seçilebilir. Günlük arşivdeki 30 kayıt sınırı kaldırıldı; önceki sürümlerin sildiği kayıtlar geri getirilemez. Yeni takip başlangıcı saklanır, mevcut kullanıcılarda korunmuş en eski kayıt/gün kullanılır. Uygulama içi TR/EN gizlilik metninin saklama bölümü güncellendi; yayın öncesinde web politikasının aynı saklama davranışıyla eşleştirilmesi gerekir.

Bildirim izni zaten verilmişse izin ekranı atlanır. Ekranın eski üç kartlı ve tam genişlikli düğmeli düzeni kısa, mevcut özelliklerle uyumlu metinlerle geri getirildi. Native ekleme pencereleri açık zemin kullanır ve uygulamanın açık teması native yapılandırmada da belirtilir; alt bar değiştirilmedi.

**Bu son değişikliklerde kullanıcı isteğiyle test, lint, typecheck, export, emülatör veya native build çalıştırılmadı.** Aşağıdaki önceki test sonuçları bu son düzeltmelerin doğrulaması değildir.

Android Studio'da sanal cihazı açtıktan sonra proje kökünde PowerShell ile:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\start-android-local.ps1 -RegenerateNative
```

Bu ilk çalıştırma eski `android` klasörünü proje dışındaki kardeş bir yedek klasöre taşır, SDK 57 native projesini üretir ve yerel derleme/cihaz seçimini başlatır. Hiçbir klasör silinmez. Sonraki çalıştırmalarda `-RegenerateNative` olmadan aynı betik kullanılabilir. Betik burada çalıştırılmamıştır. iOS Liquid Glass görünümü Android'de doğrulanamaz.

## Mevcut yapılandırma

- Expo SDK 57.0.30 / React Native 0.86.3; mevcut uygulama ve EAS proje kimliği korunur.
- Production Node 24.19.0 ve iOS `macos-tahoe-26.5-xcode-26.6` ortamı sabittir; Xcode 27/scene yaşam döngüsü geçişi bu sürümün kapsamına alınmaz.
- Uygulama sürümü: 1.1.1.
- `eas.json`: `cli.appVersionSource = remote`, `production.distribution = store`, `production.autoIncrement = true`.
- 16 Ekim 2026 hazırlık kontrolünde uzaktaki iOS build numarası 3. Başka build araya girmezse sonraki production build 4 olur; otomatik artırma açıktır. Sayaç elle geri alınmamalıdır.
- Native klasörler repoda tutulmaz; EAS yapılandırma eklentilerinden üretir.

## Build öncesi

**SDK 57 son durumu:** Kullanıcı onayıyla geçiş yapıldı; Hermes V1 250829098.0.17 bellek düzeltmesini içerir. Expo Doctor 21/21, TypeScript, ESLint, 333 uygulama testi ve 11 güvenlik/uyumluluk testi başarılı. Egzersiz ızgarası mevcut kart/ikonlar korunarak yatayda ortalandı. İkon aynı Hydra PNG'sidir; yinelenen iOS tanımı yerine ortak ikon tanımı kullanılır. Production audit 0 kritik / 0 orta / 28 yüksek sürüm bazlı uyarı bildirir; kalan iki kök yerel yamalıdır. Alttaki SDK 56 sonuçları önceki turun kaydıdır, SDK 57 durumu için [SECURITY_PATCHES.md](SECURITY_PATCHES.md) esas alınır.

SDK 57 kilit dosyasıyla temiz `npm ci` başarılı; kurulum yamaları otomatik uygulayıp doğruladı. iOS ve Android JavaScript/Hermes paketleri oluştu. Bu, Xcode/Gradle native build veya gerçek cihaz kabulünün yerine geçmez. Windows'taki eski SDK 56 Android native klasörü EAS arşivinden hariçtir; yerel Android native testinden önce ayrı olarak SDK 57 için yeniden üretilmelidir. Bu hazırlık kullanıcı verilerini veya mevcut yerel Android klasörünü silmez.

16 Ekim kaynak kontrolünde TypeScript, ESLint ve 28 paket / 332 test geçti. Güvenlik düzeltmelerinden sonra temiz `npm ci` kurulumu ve 9 ek güvenlik/uyumluluk testi de başarılı. URI/görsel/UUID paketlerinde yayımlanmış yamalar, eski formatter zincirinde geriye uyumlu CLI geçişi, `braces` ve `node-forge` için tekrarlanabilir yerel yamalar uygulanır. Ayrıntılar ve sınırlar: [SECURITY_PATCHES.md](SECURITY_PATCHES.md). Ham production audit 0 kritik, 0 orta, 29 yüksek paket uyarısı bildirir; kalan kökler yerel yamalı iki pakettir. Audit sürüm bazlı olduğundan bu yamaları tanımaz; uyarılar gizlenmemiştir ve tarama temiz değildir. Bu hazırlık gerçek iPhone kabulü veya App Review tamamlandı anlamına gelmez.

Son iOS JavaScript/Hermes dışa aktarımı başarılıdır. Daha yeni `expo-doctor@1.21.4` 20/22 bildirir: ayrı SDK 56/Hermes bellek regresyonu için SDK 57 geçişi ve bir PNG ikon şema tutarsızlığı için yeniden kontrol gerekir. Önceki 18/18 sonucu güncel kontrolün yerine geçmez. SDK geçişi henüz yapılmamıştır; mağazaya gönderim tamamen temiz sayılmamalıdır.

Proje kökünde:

```sh
npm ci
npm run test:security
npm run typecheck
npm run lint
npm test
npx expo-doctor
npx eas-cli@latest whoami
```

Node sürümü React Native araçlarının gereksinimini karşılamalıdır: `^20.19.4 || ^22.13.0 || ^24.3.0 || >=25.0.0`. Bu kontroller Node 24.19.0 ile yapılır; bilgisayardaki ayrı Node 22.12.0 kurulumu bu gereksinimin altındadır. Yayında `npm ci --ignore-scripts` kullanmayın: `postinstall` güvenlik yamalarını uygular, eksik/yamalanamayan paket veya desteklenmeyen Node sürümünde kurulumu durdurur. `patches/` ve doğrulama betikleri EAS'e gönderilmelidir.

Yanlış Expo hesabıyla oturum açıldıysa doğru hesapla `npx eas-cli@latest login` kullanın. Mevcut projede yeniden `eas init` çalıştırmayın; bundle identifier veya proje kimliğini değiştirmeyin.

Kimlik bilgileri gerekiyorsa CLI'nin mevcut Apple uygulaması için güvenli giriş akışını kullanın. Şifreleri, API anahtarlarını ve imzalama dosyalarını repoya yazmayın. EAS build plan kaynaklarını kullanır; Apple üyeliği ayrıdır.

## Yalnızca build

```sh
npx eas-cli@latest build --platform ios --profile production
```

Bu komutun başarılı olması bir IPA üretildiğini gösterir; tek başına TestFlight'a göndermez.

## Build ve otomatik TestFlight gönderimi

Yukarıdaki komutun **yerine**, aynı yeni build'i Apple'a da yüklemek isterseniz:

```sh
npx eas-cli@latest build --platform ios --profile production --auto-submit
```

İki build komutunu peş peşe çalıştırmayın; iki ayrı build oluştururlar. Gönderim sırasında sorulursa mevcut Hydra App Store Connect uygulamasını seçin, yeni kayıt oluşturmayın.

Build'i zaten aldıysanız tekrar build almayın:

```sh
npx eas-cli@latest submit --platform ios --profile production --id BUILD_ID
```

`BUILD_ID` yerine yeni başarılı build'in gerçek EAS kimliğini yazın. Yükleme sonrası Apple işlemesi, export compliance ve tester grubu ataması gerekebilir. Gönderim, herkese açık App Store yayını değildir.

## Cihaz kabul kontrolü

Yeni TestFlight build'inde onboarding, klavye/buton yerleşimi, Türkçe/İngilizce, bildirim izni ve plan dolunca durması, konum iznini reddetme/kapatma, su hedefi ve hedefsiz izleme, 2940 ml eski sıvı toplamının bilinen 700 ml suya güvenli geçişi kontrol edilmelidir. Egzersiz onaysızken hedefi değiştirmemeli; açık onay verilen tahmin yalnızca bugüne eklenmeli, silme/yeniden açma/gün değişiminde doğru korunmalı veya geri alınmalıdır. Liquid Glass destekli iPhone ve azaltılmış saydamlık ayarları ayrıca denenmelidir. JavaScript dışa aktarımı native iPhone testinin yerine geçmez.

Bildirimler artık altı sıcak, ilerleme iddiası içermeyen su molası mesajını sırayla kullanır. Hiç su kaydı yokken “hedefine az kaldı” mesajı gönderilmez. Yeni iPhone bildiriminde Hydra ikonunun göründüğü ayrıca doğrulanmalıdır: son EAS 1.1.1 (3) IPA'sında çıkarılan iPhone/iPad ikonları doğru Hydra görselidir, ancak cihazda bildirimin Expo ikonuyla görünmesinin nedeni henüz doğrulanmamıştır. Yerel kayıtları kaybettirebileceği için uygulamayı silmek varsayılan çözüm değildir.

## Kaynak ve yükleme güvenliği

- `.env`, imzalama anahtarları, yerel veri tabanları, loglar ve IPA/APK çıktıları Git/EAS arşivine alınmaz.
- Kaynak testleri GitHub'da tutulur; EAS arşivinden hariçtir.
- Kişisel editör/ajan ayarları yayın girdisi değildir.
- `node_modules` yüklenmez; kilit dosyasından bağımlılıklar kurulur.
- Build numarası değiştirmek için hazırlık sırasında bir build başlatılmasına gerek yoktur.
