# Widget, saat ve bölgesel birimler — 31 Ekim 2026

Sürüm 1.1.2 olarak kalır. Bu değişiklikler için bulut build'i, yükleme, review veya
push başlatılmadı. Windows üzerinde Swift/Xcode derlemesi doğrulanamaz; yeni native
TestFlight build'inde cihaz kabulü gerekir. Yeni Apple Developer yetkisi gerekmez;
mevcut App Group bağlantısı korunur.

## Değişiklikler

- Widget özel miktar bağlantısı önce normal ana ekranı açar, ardından mevcut
  ekleme panelini gösterir. Eski `/add-water` widget bağlantıları da dönüştürülür.
  Normal alt-bar ekleme düğmesi bulunduğun sekmeyi korur. Kayıt sonrası panel
  kapanır; yalnızca kalıcı yazma başarılı olduktan sonra uygulama genelinde kısa
  bir onay görünür. Depolama hatasında form kapanmaz; tekrar deneme çift su eklemez.
- Widget'ın uygulamayı açmadan çalışan hızlı bardakları korunur. Başarılı atomik
  kayıttan sonra toplam güncellenir ve iki dakikalık “Eklendi” satırı görünür.
  WidgetKit yenileme zamanını iOS yönetir; milisaniyelik görsel güncelleme sözü yok.
  Koyu görünümde başlık/düğmeler daha açık, hedef etiketi daha belirgindir.
- Saat/dakika alanında odak veya tekrar dokunma, ilk rakamı eskisinin yerine
  geçirir. iOS seçimi yok sayarsa eklenen rakam ayrıca çıkarılır. Geçersiz ikinci
  rakam atılır; tek başına 6/7 gibi rakamlar 06/07 olur. 10–23 gibi iki rakamlı
  saatler yazılabilir. AM/PM seçimi içeride doğru 24 saat değerine dönüşür.
- JS hatırlatma penceresi, günlük plan ve native erteleme kontrolü yatmadan
  **bir saat önce** kapanır. Sınırdan itibaren bildirim yoktur. Geceye taşan ve
  hafta sonundan hafta içine geçen aralıklar aynı kuralları kullanır. Kalan su
  gelecekteki uygun plan saatlerine yeniden dağıtılır; mevcut porsiyon/saatlik
  aşırı telafi koruması kaldırılmaz.
- İlk profil ekranı ve Ayarlar → Birimler ve saat: her alanda otomatik veya manuel
  seçim. Otomatik, GPS/hava şehrini değil telefonun bölge/ölçü/saat tercihlerini okur.
  Uygulamanın dili bu seçimlerden bağımsızdır; konum izni gerekmez.
- Su: ml veya **US fl oz** (ABD sıvı onsu; İngiliz Imperial onsu değildir).
  Boy/kilo/mesafe: cm/kg/km veya ft/in, lb, mi; yüzmede m/yd. Sıcaklık: °C/°F.
  Saat: 24 saat veya 12 saat AM/PM. Desteklenmeyen/bilinmeyen sistem bilgisi
  metrik/24 saat varsayımına döner; kullanıcı her zaman değiştirebilir.
- Dashboard, kayıt listesi, plan, analiz, hedef düzenleme, profil, egzersiz,
  bildirim girişi ve widget gösterimleri ortak dönüşümleri kullanır. Birim
  değiştirmek eski kayıtları/hedefi dönüştürüp yeniden yazmaz. Depolama ve hesaplar
  ml/kg/cm/km/24 saat olarak kalır. Profil düzenlemede değişmemiş ft/in veya lb
  görünümü kaydedilirse özgün SI değer korunur; tekrar yuvarlama yapılmaz.
- ml ve oz bildirimleri ayrı eylem kategorilerine sahiptir. Daha önce gelmiş bir
  bildirime verilen sayı, sonradan seçilmiş birimle yanlış yorumlanmaz. Mevcut
  kayıt başına 1–5000 ml ürün doğrulaması oz girişinde de korunur; bu içme önerisi
  veya tıbbi güvenlik sınırı değildir.

## iPhone kabul listesi

1. Uygulamayı tamamen kapat → küçük/orta widget `+`/Miktar gir → ana ekran arkasında
   ekleme paneli. Hızlı ve özel miktar kaydı sonrası uygulama görünür ve onay çıkar.
   Paneli kaydetmeden kapatınca da ana ekrana dönülür; boş sayfa oluşmaz.
2. Başka sekmedeyken alt `+` → ekle → aynı sekmeye dönüş ve onay. Arka arkaya aynı
   miktarı ekleyince onay süresi yeniden başlar; miktarlar birer kez kaydedilir.
3. Widget hızlı bardak → toplam ve “Eklendi” satırı; yeni kaydın uygulamaya tek kez
   alınması. Koyu/açık, küçük/orta, kilit ekranı ve büyük yazı görünümü.
4. Saat 11 → dokun → 6: silmeden 06; dakika için aynı. 12/23 sıralı giriş, 70
   reddi; ilk kurulum, Ayarlar yaşam tarzı ve hafta sonu ekranlarında dene.
   12 AM = 00, 12 PM = 12, 11 PM = 23 kaydedilmeli.
5. TR bölgesi + otomatik: metrik; US ölçü sistemi + otomatik: US fl oz/lb/ft/in.
   Dil ve birimler bağımsız. Telefonun 24 saat tercihi manuel uygulama seçimini
   ezmemeli. Sıcaklık ve saat için manuel seçimler kapanıp açınca korunmalı.
6. 8 US fl oz ekle → içeride 236.59 ml, arayüzde yaklaşık 8 US fl oz; ml'ye geçince
   aynı kayıt kalır. Eski ml bildirimi ve yeni oz bildirimi farklı yorumlanmalı.
7. Yatma 23:00: 22:00 itibarıyla bildirim/erteleme yok. Yeni plan da aynı pencereyi
   kullanır. Hafta sonu, geceye taşan uyku ve saat değişimini kontrol et.

Yerel otomatik testler bu gerçek native kabulün yerine geçmez.

## Yerel doğrulama

39 Jest paketinde 457 test; 21 Node güvenlik/widget/kilit dosyası testi başarılı.
TypeScript ve ESLint kontrolleri geçti. Son profil taslak düzenlemeleri ayrıca
18 etkileşim testiyle yeniden doğrulandı. Build betiği yalnızca `-CheckOnly` ile
çalıştırıldı; macOS ARM64 npm kilit dosyası doğrulaması geçti. Bunlar Swift
derlemesi veya gerçek iPhone görünüm/soğuk açılış doğrulaması değildir.

## Kaynak

- [Expo SDK 57 Localization: cihaz bölgesi, ölçü ve 24 saat tercihi](https://docs.expo.dev/versions/v57.0.0/sdk/localization/)
- [NIST SI dönüşüm tablosu: U.S. fluid ounce ve diğer ölçüler](https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8)
