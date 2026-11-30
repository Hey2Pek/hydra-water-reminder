# Widget, bildirim işlemleri ve hafta sonu düzeni — 30 Ekim 2026

Bu kaynak değişiklikleri için **build, gönderim, GitHub push veya Apple hesabında
işlem yapılmadı**. Windows'ta Swift/Xcode derlemesi ve gerçek iPhone davranışı henüz
doğrulanmadı. Bunlar yeni native iOS build'i gerektirir; eski TestFlight veya Expo Go
binary'sine JavaScript yenilemesiyle eklenmez.

## Eklenen davranışlar

- Küçük/orta ana ekran widget'ı: mavi tema, su dalgası, günlük sade su miktarı,
  bardak kısayolları ve mevcut su ekleme formuna açılan serbest miktar bağlantısı.
- Dairesel/dikdörtgen kilit ekranı widget'ı: günlük ilerleme; dokununca mevcut ekleme
  formu açılır. Kilit ekranına widget eklemek kullanıcının tercihidir.
- Widget'tan uygulamayı açmadan bardak ekleme iOS 17+ `AppIntent` kullanır. iOS 16.4'te
  widget görüntülenir; ekleme bağlantısı uygulamadaki forma gider.
- Bildirimde **Miktar gir (ml)**: iOS'un metin girişli eylemi; geçerli 1–5000 ml
  girişleri kabul edilir (uygulamadaki mevcut kayıt sınırı; içme tavsiyesi değil).
  Türkçe/İngilizce ve virgül/noktalı ondalıklar desteklenir. Boş, negatif, sıfır,
  taşan veya sayı olmayan girişler kayda çevrilmez; kullanıcıya geri bildirim verilir.
- iOS native AppDelegate dinleyicisi, uygulama kapalıyken de eylemi cihazda saklar.
  Miktar girişi için cihaz kimlik doğrulaması gerekir; bildirim arayüzünü iOS yönetir.
- **15 dakika ertele:** hatırlatma saatleri, iki saatlik uyku öncesi sessizlik,
  odak modu ve tamamlanan hedef kontrol edilir. Erteleme süresindeki normal saatler
  atlanır; ekstra erteleme de 64 istek bütçesine dahildir.
- Ayarlar → **Hafta sonu düzeni**: başlangıçta kapalı; açınca cumartesi/pazar için
  ayrı uyanma/yatma saati ve sıklık seçilir. Hafta içi mevcut ayarlar korunur.
  Ana ekrandaki miktarlı plan ve bildirimler aynı saat seçicisini kullanır.
- Su/egzersiz ekleme tasarımı, alt bar, hedef formülü ve egzersiz artışı değiştirilmedi.

## Yerel kayıt güvenliği

App Group: `group.com.emirhanguler.hydra`.

Widget ve native bildirim eylemleri ortak JSON günlüğüne yazar. Ayrı lock inode'u
üzerindeki `flock`, uygulama/uzantı yazmalarını sıraya sokar; JSON atomik değiştirilir.
Uygulama, kaydı gerçekten kalıcı depolamaya yazmadan günlükten silinmesini onaylamaz.
Kayıt kimlikleri yeniden işleme/çökme sonrası çift sayımı önler. Geçmişte kalan
girişler, 04:00 gün sınırına göre gerçek gününe aktarılır. Silinmiş bir dış kayıt,
tekrar gelen aynı bildirim nedeniyle yeniden eklenmez.

Su/profil sıfırlaması yeni veri nesli oluşturur; önceki widget ve bildirim kayıtları
yeni geçmişe taşınmaz. Eski widget görünümü iOS yenilemesine kadar kısa süre kalabilse
de eski nesille yapılan ekleme reddedilir. Okuma hatası boş profil sayılmaz; veri
silinmez ve uygulamada eşitleme hatası/tekrar deneme sunulur.

Ortak kaynak `modules/hydra-widgets/ios/HydraWidgetStore.swift` dosyasıdır.
`scripts/sync-widget-core.cjs`, widget'ın derleyeceği kopyayı üretir; `postinstall`
bunu çalıştırır, `test:widgets` byte eşitliğini denetler.

Profilin yaş/kilo/boy bilgileri ve konum App Group'a kopyalanmaz. Yeni bir sunucu,
hesap, reklam, analiz veya ağ veri toplama hizmeti eklenmedi. TR/EN uygulama içi
gizlilik politikası güncellendi; canlı web politikası yeni sürümle eşleştirilmelidir.

## Sonraki build'den önce Apple hesabında gerekenler

1. Kullanıcının doğruladığı Team ID **`3RRH5US4QS`**, `app.json → expo.ios.appleTeamId`
   alanına eklendi. Team ID gizli anahtar değildir. Gerçek build'de seçilen EAS/Apple
   imzalama takımının da bu takım olduğunu doğrulayın.
2. Apple Developer → Identifiers → App Groups içinde
   **`group.com.emirhanguler.hydra`** grubunu oluştur/varsa doğrula.
3. Mevcut **`com.emirhanguler.hydra`** App ID'sinde App Groups'u açıp bu grubu seç.
   Önceki WeatherKit geçişi için App Services ve Capabilities altındaki WeatherKit
   seçenekleri de açık kalmalı.
4. Widget uzantısı **`com.emirhanguler.hydra.widgets`** App ID'si aynı grubu kullanmalı.
   EAS yapılandırması `HydraWidgetsExtension` hedefini ve entitlement'ı listeler;
   sonraki imzalama sırasında gerekirse uzantı App ID/provisioning profile oluşturulur.
   Widget için ayrı App Store Connect uygulaması oluşturma.
5. Hem ana uygulama hem uzantı provisioning profile'ları App Group yetkisini içermeli.
   Yeni yetkiler nedeniyle EAS profil yenilemesi gerekebilir; sertifikaları sebepsiz
   iptal etme. Gizli anahtar/profil dosyalarını Git'e ekleme.
6. Yeni sürümün App Store Connect notları ve iki dilde web gizlilik politikası bu
   özelliklerle eşleşmeli. Mevcut canlı sürümü açıklayan beyanları erken daraltma.

## Yerel kontroller ve sınırları

30 Ekim kontrol sonucu: 34 Jest paketinde **409 test**, Node tarafında **15
yapılandırma/güvenlik testi** başarılı; TypeScript kontrolü başarılı. Native Swift
kaynak eşitliği testi derleyici çalıştırmaz. Gerçek iOS kabulü aşağıdaki listedir.

```sh
npm run typecheck
npm run lint
npm test
npm run test:widgets
npm run test:security
```

Config çözümlemesi ve autolinking; uzantı bundle ID'sini, App Group eşleşmesini,
native modülü ve AppDelegate dinleyicisini kontrol eder. Windows'taki deneme
klasöründe `expo prebuild --platform ios --no-install` komutu platform desteği
nedeniyle iOS üretimini atladı; bu bir başarılı prebuild/Swift derlemesi değildir.
Asıl depoda `ios/` üretilmedi. EAS/Xcode native doğrulaması hâlâ gereklidir.

Yeni widget aracı `@bacons/apple-targets@5.0.0` kullanılır. Eski SDK araç zinciri,
plist ve UUID bağımlılıkları SDK 57 araçları/yamalı CommonJS sürümleriyle eşleştirildi.
Bu uyumluluk override'ları yükseltmede yeniden kontrol edilmeli; ham npm audit
çıktısının temiz olduğu iddia edilmez.

## Sonraki iPhone build'inde kabul listesi

- Temiz kurulum/eski sürümden güncelleme; geçmiş ve rozetler korunmalı.
- Ana ekran küçük/orta, kilit ekranı dairesel/dikdörtgen; açık/koyu ve tinted mod.
- Widget kısayolu: uygulama açık, arka planda ve tamamen kapatılmışken; bir kez sayılmalı.
- Widget art arda tıklama; uygulamadan eklemeyle çakışma; yeniden başlatma.
- Widget → serbest miktar bağlantısı her sekmeden mevcut forma açılmalı.
- Native bildirim miktarı: 180, 330, 475, 125,5; geçersiz/boş giriş eklememeli.
- Bildirim eylemi: kilitli cihaz, uygulama arka planda/terminated; native dosya yazması
  ve sonradan JS geçmişine aktarım. Expo Go sonucu üretim sonucu sayılmaz.
- Hedef tamamlanınca uygulama/widget/bildirim kaynaklı kayıtların bugünün kalan
  bildirimlerini durdurması; ertesi günün korunması; hedefsiz modun çalışması.
- Erteleme, sessiz saat sınırı, odak modu, bildirim izni iptali ve kuyruk bütçesi.
- Cumartesi/pazar ↔ hafta içi geçişleri; gece yarısını aşan uyku; yaz/kış saati.
- 04:00 günü, günlerce app açmadan widget kullanımı, veri sıfırlama ve eski bildirim yanıtı.
- Çevrimdışı, depolama hatası, tekrar deneme; veri kaybı/çift kayıt olmaması.
