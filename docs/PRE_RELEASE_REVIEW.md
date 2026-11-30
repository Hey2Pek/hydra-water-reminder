# Yayın öncesi düzeltmeler — 16 Ekim 2026

## Widget akışı, saat girişi ve birimler — 31 Ekim 2026

457 Jest testi, 21 Node kontrolü, TypeScript ve ESLint doğrulaması başarılı.
Widget özel miktarı ana uygulama üzerinden açar; kalıcı kayıt onayı eklendi.
İlk tuşla saat değiştirme, bir saatlik uyku öncesi sessizlik, bölgesel/manuel
birimler ve açık taslakların kayıpsız dönüşümü uygulanır.
[Ayrıntılar ve iPhone kabul listesi](WIDGET_UNITS_AND_CLOCK_FIXES.md).
Bu değişiklikler için native build, gönderim, review veya push başlatılmadı.

## Güncel 1.1.2 hazırlığı — 30 Ekim 2026

Koleksiyonum eklendi; mevcut seri, su hedefi formülü ve diğer ekran tasarımları
korundu. Beş ayrı günde hedefin en az %80'ine ulaşmak bir takvim haftası kazandırır;
1/3/6 haftada kalıcı kozmetik görünümler açılır. Bu bir sağlık değerlendirmesi
değildir. Açık veri sıfırlaması koleksiyonu da sıfırlar.

Son kontrol: 36 Jest paketinde **421 test**, **16 Node güvenlik/widget testi**,
TypeScript ve hedefli ESLint kontrolleri geçti. Expo Doctor **21/21** başarılı.
Build betiği yalnızca `-CheckOnly` ile çalıştırıldı; 1.1.2 sürümü doğrulandı.
Güvenlik taraması tamamen temiz değil: kalan 9 üretim bağımlılık uyarısının
kapsamı [güvenlik kaydında](SECURITY_PATCHES.md) açıklanır.

Apple hesabında App Group ataması henüz kullanıcı tarafından doğrulanmadı.
Windows üzerinde Swift derlemesi/gerçek iPhone kabulü yapılmadı. Build, yükleme
ve review başlatılmadı. [1.1.2 yayın adımları](RELEASE_1_1_2.md).

## Widget, bildirimden su kaydı ve hafta sonu düzeni — 30 Ekim 2026

Ana/kilit ekranı widget kaynakları, iOS metin girişli bildirim eylemi ve isteğe bağlı
hafta sonu saat/sıklık ayarı eklendi. Team ID `3RRH5US4QS` yerel yapılandırmaya
yazıldı. Su hedefi formülü ve mevcut ekleme ekranlarının tasarımı değiştirilmedi.
Analiz ekranındaki mevcut PanResponder memo bağımlılıkları React Compiler ile
eşleştirildi; gezinme davranışı değiştirilmedi.

34 Jest paketinde 409 test ve 15 Node yapılandırma/güvenlik testi geçti; TypeScript
kontrolü başarılı. Bunlar Swift derlemesi veya gerçek iOS bildirim/widget kabulü
değildir. Windows'ta izole iOS prebuild platform nedeniyle atlandı; ana depoda
native proje üretilmedi. Build, gönderim, push ve Apple hesabında işlem yapılmadı.
App Group yetkisi/profiller, canlı web politikası eşleştirmesi ve iPhone kabul
adımları [özellik hazırlık belgesinde](WIDGETS_AND_REMINDERS.md) listelenir.

## Apple WeatherKit geçişi — 30 Ekim 2026

Hava koşulları native WeatherKit, şehir araması MapKit ile değiştirildi; uygulama
kaynaklarında önceki hava API'si ve lisans bağlantıları kaldırıldı. Su algoritması
ve tasarım korunur. TR/EN uygulama içi politika güncellendi. Apple hesabı yetkileri,
web politikasının yayımlanması ve native iPhone kabulü henüz tamamlanmış sayılmaz.
[Build öncesi yapılacaklar](APPLE_WEATHERKIT.md). Bu bölümün altındaki sağlayıcı
bilgileri önceki sürümlerin tarihsel kaydıdır.

30 Ekim yerel doğrulama: TypeScript ve değişen dosyalarda ESLint başarılı; 30 Jest
paketinde 373 test geçti. Expo autolinking `HydraWeatherModule` modülünü buldu;
config introspection WeatherKit entitlement'ını doğruladı. Native Swift derlemesi,
Apple hesabı yetki doğrulaması ve iPhone testi yapılmadı; build başlatılmadı.

## Rozetler ve build hazırlığı — 17 Ekim 2026

Seri ekranında takvimin altına altı origami rozet, kazanıldı/kilitli durumları ve
yerel detay paneli eklendi; TR/EN metinler mevcut. Koşullar sade su kayıtları,
tamamlanan hedefler ve geçmiş en uzun seriden türetilir. Seri kesilince geçmiş
kazanımlar korunur; veri sıfırlanınca rozetler de sıfırlanır. Fazla tüketim ödülü yok.
Mavi alev 3/7/14/30 günlük eşiklerle güçlenir; arka planda/sekmeler arasında ve
hareket azaltma açıkken hareket etmez.

Build hazırlığında TypeScript iki kök sorun buldu: CSS keyframe tipleri ve yinelenen
çeviri anahtarı. Düzeltildikten sonra Node 24.19.0 ile `tsc --noEmit` başarılı.
Expo public yapılandırması çözümlendi, mevcut hesap ve store/autoIncrement profili
kontrol edildi. Bu turda test paketi, cihaz/emülatör, native build, gönderim veya
push çalıştırılmadı. Yerel Node sürümünü güvenli seçen build komutu RELEASING.md'de.

## Ana ekrandaki su planının geri getirilmesi — 17 Ekim 2026

`Bugünkü Planınız` saat/ml listesi yeniden eklendi. Bildirimler ve ekran ortak `reminderTimesForDay` saat ızgarasını kullanır; mevcut iki saatlik uyku öncesi sessizlik, 04:00 gün sınırı ve bildirim mesajları değiştirilmedi. Kalan su, gelecekteki aralıklara eşit ve toplamı koruyan yuvarlamayla dağıtılır; zaman, tüketim, hedef veya sıklık değişince güncellenir. Geçmiş satırlar orijinal planı gösterir, içilmiş su veya başarı iddiası değildir. Sonraki mola vurgulanır; hedef tamamlanınca gereksiz sıfır ml listesi yerine kısa tamamlandı mesajı görünür. Hedefsiz modda miktarlı plan gösterilmez. Kullanıcının ekran görüntüsüyle netleştirmesi üzerine ana ekran ve plan bölümünde mevcut ince çizgili Phosphor `Drop` simgesi (`regular`) kullanılır; kare app ikonu kullanılmaz. Launcher ikonu değiştirilmedi.

Tek porsiyonda ve saat başına 500 ml ürün planlama sınırı vardır; bu klinik güvenli içme eşiği değildir. Geç saat/kısa zaman pencerelerinde kalan hedefin tamamı zorla dağıtılmaz, kısa uyarı gösterilir. Ayrıntısı `Hydra hakkında` ekranında TR/EN yer alır. Kullanıcının önceki isteği doğrultusunda bu turda test, lint, typecheck, build veya emülatör çalıştırılmadı; yalnızca kod okunarak gözden geçirildi. Önceki test sonuçları bu değişiklikleri kapsamaz.

## Son kullanıcı geri bildirimi — henüz cihazda doğrulanmadı

İstatistik hedef oranı, geçmişin başlangıcına erişim ve sınırsız yerel arşiv, verilmiş bildirim izninde onboarding atlama, eski izin ekranı düzeni ve açık renkli su/egzersiz form zemini düzeltildi. Kullanıcının açık isteği doğrultusunda bu turda hiçbir test veya emülatör çalıştırılmadı. Mevcut bildirim test dosyası yeni izin kontrolü/seçicilere uyarlandı fakat çalıştırılmadı. Önceki SDK 57 test sonuçları bu değişiklikleri kapsamaz. Sonraki yayın öncesinde web gizlilik politikasındaki eski 30 kayıt sınırı yeni yerel saklama davranışıyla eşleştirilmeli.

## Güncel durum — SDK 57 geçişi

Kullanıcı onayıyla Expo 57.0.30, React Native 0.86.3, Reanimated 4.5.1, Worklets 0.10.1 ve SDK uyumlu Expo paketleri kuruldu. Hermes V1 250829098.0.17 bellek regresyonu düzeltmesini içerir. Eski Jest preset peer çakışması doğru 0.86.3 test paketiyle hizalandı; `--force` veya `--legacy-peer-deps` kullanılmadı. TypeScript, ESLint, 333 uygulama testi, 11 güvenlik/uyumluluk testi ve Doctor 21/21 başarılı.

Egzersiz türü ızgarasına yalnızca yatay ortalama eklendi; kart boyutu, ikonlar, su hesabı ve kayıt akışı korunur. Yinelenen `ios.icon` PNG alanı kaldırıldı; ortak ikon tanımı aynı Hydra PNG'sini seçer ve yeni test bunu doğrular. Production build ortamı Node 24.19.0 / Xcode 26.6 olarak sabitlendi. Native iPhone kabulü yeni TestFlight build'inde hâlâ gereklidir. Aşağıdaki SDK 56/20-of-22 notları önceki turun geçmişidir; güncel güvenlik sınırları [SECURITY_PATCHES.md](SECURITY_PATCHES.md) dosyasındadır.

## Güvenlik düzeltmesi — sonraki tur

Önceki 44 production uyarısının kökleri incelendi. SDK 56 ve uygulama davranışı korunarak URI çözümleyicisi 0.5.0, görsel okuyucu 2.0.4 ve Xcode'un UUID bağımlılığı 11.1.1'e alındı. Argparse 2.0.1'in geriye uyumlu API'si kullanılarak eski sprintf bağımlılığı kaldırıldı. Braces'ın parse/compile/expand/stringify yollarına sınırlı derinlik kontrolleri ve Forge'a upstream PR #1152'nin iç DigestAlgorithm eleman sayısı kontrolü yerel yama olarak eklendi. Kurulum yamaları otomatik uygular; eksik veya başarısız yamada durur.

Temiz `npm ci` ve 9 güvenlik/uyumluluk testi geçti; TypeScript, ESLint ve mevcut 332 uygulama testi de yeniden başarılı. Ham audit yine temiz değildir: production 29 yüksek, tam geliştirme ağacı 52 yüksek paket uyarısı, ikisi de aynı yerel yamalı `braces` / `node-forge` köklerinden yayılır; kritik ve orta uyarı yoktur. Yerel yamalar resmi upstream sürüm veya kapsamlı güvenlik denetimi değildir. [Model, kaynak ve test ayrıntıları](SECURITY_PATCHES.md). Alttaki 44 uyarı ve yayın hazırlığı notları önceki turun tarihsel sonucudur; son durum bu bölüm ve güvenlik belgesidir.

Güvenlik düzeltmesi sonrasında iOS JavaScript/Hermes dışa aktarımı başarılı. Yeni `expo-doctor@1.21.4` ise 20/22: SDK 56/Hermes bellek regresyonunu ve SDK 56 belgeleriyle çelişen bir PNG `ios.icon` şema kontrolünü bildiriyor. Önceki 18/18 sonucu eski kontrol aracına aittir. SDK 57 geçişi için kullanıcıya kapsam soruldu; henüz SDK değiştirilmedi. Mağaza yayını tamamen temiz/onaylı sayılmaz.

## Son kaynak ve build hazırlığı

Sıcak bildirim metinleriyle birlikte son tam kontrol: 28 paket / 332 test, TypeScript ve ESLint başarılı. Altı mesaj planlanan aralığa göre sırayla döner; tüketim ilerlemesi hakkında iddia içermez. EAS production hesabı ve proje kimliği korundu; uzaktaki iOS build sayacı 3, otomatik artırma açık. Build veya Apple gönderimi bu hazırlık kapsamında başlatılmaz.

Expo Doctor ilk denemede React Native Directory servisinden beklenmeyen yanıt aldı; yeniden kontrol 18/18 başarılı. iOS JavaScript/Hermes dışa aktarımı ve SDK bağımlılık uyum kontrolü de başarılı. `npm audit --omit=dev` halen 0 kritik, 28 yüksek, 16 orta paket seviyesinde uyarı bildiriyor; aşağıdaki güvenlik değerlendirmesi geçerlidir. Kaynak kodunu GitHub'a göndermek güvenlik uyarılarının çözüldüğü veya mağaza kabulünün tamamlandığı anlamına gelmez.

Son tamamlanmış EAS 1.1.1 (3) IPA'sının plist tanımı Hydra/AppIcon'a işaret eder; çıkarılan iPhone/iPad ikonları doğru damla logosudur. Kullanıcının iPhone bildiriminde Expo ikonu görmesi cihaz üzerinde yeniden kontrol edilmelidir; neden doğrulanmadığından bu aşamada ikon yapılandırması rastgele değiştirilmedi ve kesin çözüm iddiasında bulunulmadı.

## Sonraki ek: isteğe bağlı egzersiz tahmini

Kullanıcı talebiyle mevcut önizlemeye varsayılanı kapalı “Hedefime +… ml ekle” seçeneği eklendi. Süre ve tempo/yoğunluğa bağlı sınırlı ürün tahminidir, klinik ter kaybı hesabı değildir. Başlangıç hedefi değişmez; yalnızca onaylanan ek bugün için kullanılır. Eski egzersizler geriye dönük artırılmaz. Silme artışı geri alır, ertesi gün başlangıç hedefi döner, su tüketimi ikinci kez sayılmaz. Kısa/hafif veya uygun olmayan profillerde öneriyle kalır. [Model ve sınırları](EXERCISE_WATER_PLAN.md).

Store v5'e güvenli göç, profile/hedefe geçişler, günlük sınır, yeniden açma, silme, kayıt hatasında çift eklemeyen tekrar deneme ve nötr bildirimlerin yeniden planlanması test edildi. Son kontrol: 28 paket / 328 test; TypeScript, ESLint ve iOS JavaScript/Hermes dışa aktarımı başarılı. Web metinleri ve TR/EN gizlilik açıklaması da seçenekle eşleştirildi; Astro kontrolü, 16 rotalı statik build ve 16 web testi başarılı. Gerçek Android emülatörü testinde varsayılanı kapalı yerel seçim açılarak 45 dakika yoğun koşu kaydedildi: 2700 → 3000 ml, tüketim 750 ml olarak kaldı. Yeniden açınca artış bir kez korundu, egzersizi silince 2700 ml'ye döndü. Emülatörün başlangıç veritabanı ve tercihleri bayt düzeyinde doğrulanarak geri yüklendi. iPhone native kontrolü yapılmadı.

Alttaki “algoritma bu turda değiştirilmedi” notu önceki eşleştirme turuna aittir; bu yeni ek isteğe bağlı egzersiz planını değiştirir. Native build, push veya deploy yapılmadı. Önceden raporlanan bağımlılık güvenliği uyarıları bu özellik eklenirken çözülmüş sayılmadı.

## Son eşleştirme turu

- Uygulama ve web sitesinin TR/EN gizlilik metinleri profil hesabı, elle şehir araması, gerçek sıfırlama düğmesi ve Open-Meteo'nun 90 günlük sunucu günlükleriyle eşleştirildi.
- Hava isteği sınırında tüm çağıranlar için koordinatlar iki ondalığa yuvarlanır; elle şehir akışı da buna dahildir. Profil ve günlük kayıtlar isteğe eklenmez.
- Hava verisi gösterilen ayarlar ve sıcak hava önerilerine erişilebilir Open-Meteo / CC BY 4.0 bağlantıları eklendi.
- Web tanıtımı su takibine göre düzeltildi; eski otomatik egzersiz/hava artışı iddiaları kaldırıldı. Dört görsel son Android testlerindeki gerçek su takibi ekranlarıyla yenilendi, Android olduğu belirtildi. Ortak sayfa şablonu ve Cloudflare Pages mimarisi değiştirilmedi.
- App Store açıklama taslakları, review notları, App Privacy veri akışı kontrolü ve gerçek iPhone kabul listesi [APP_STORE_REVIEW.md](APP_STORE_REVIEW.md) dosyasında. Apple hesabında hiçbir alan değiştirilmedi.
- Su algoritması, logo, ekran tasarımı ve bağımlılık sürümleri bu turda değiştirilmedi. Güvenlik uyarıları aşağıda açık olarak duruyor.

## Kullanıcının istediği geri dönüş

- Su ekleme: önceki miktar kartları, kayıtlı bardaklar ve yan yana özel miktar/Ekle satırı geri getirildi; içecek sekmesi geri eklenmedi.
- Egzersiz: önceki aktivite ızgarası, süre ve yoğunluk çipleri, mesafe/tempo alanları geri getirildi. Egzersiz su molası önerisi verir; otomatik ter kaybı borcu eklenmez.
- Ayarlar: önceki kartlar ve fiziksel bilgi/yaşam tarzı düzenleme pencereleri geri getirildi. Profil hesabı yeniden aktif; yetişkin başlangıç tahmini ürün yaklaşımıdır, doğrulanmış sade su gereksinimi değildir. 24 yaş / 83 kg / erkek / orta aktif örneği 2700 ml üretir. Elle seçilmiş hedef korunur; profil hesabına geri dönülebilir.
- İlk profil akışı geri getirildi; kalıcı kaydetme ve bildirim düzeltmeleri korundu. Uygulama içi iki dilde gizlilik metni yeniden profil verilerini açıklar. Web deposu sonraki eşleştirme turunda güncellendi; mağaza yayını öncesinde canlı politika ayrıca yayımlanmalıdır.
- Geri getirilen su/egzersiz/ayarlar ve fiziksel bilgi penceresi gerçek Android emülatöründe kontrol edildi. 26 paket / 288 test geçti. iPhone üzerinde görsel doğrulama bu turda yapılmadı.

- Bildirimler yalnızca nötr su molası/kayıt mesajları kullanır; tüketimden bağımsız “hedefine az kaldı” iddiası yoktur. İlk açılışta eski bildirimler güncel planla uzlaştırılır.
- Hedefsiz takipte de isteğe bağlı hatırlatma desteklenir. Hedef varsa tamamlanan günün bildirimleri durur, sonraki gün korunur. Kuyruk en fazla 64 yaklaşan bildirim / 7 gündür; uygulama kullanılmazsa sona erebilir.
- Depolama okuma arızası yeni profil gibi değerlendirilmez; eski verinin üzerine varsayılan değer yazılmaz. Yazmalar sıralıdır, hatalar görünürdür ve son değişiklik tekrar denenebilir.
- Su/egzersiz kaydı, hedef ve hatırlatma formu kalıcı yazma tamamlanmadan başarıyla kapanmaz. Su/egzersiz tekrar denemesi çift kayıt oluşturmaz.
- Bugün kazanılan en uzun seri geri alınabilir; geçmiş yaşam boyu rekoru korunur. Eski sürümde gün öncesi rekor bilinmiyorsa mevcut rekor ihtiyatlı biçimde korunur.
- Egzersiz satırına dokunarak yanlış kaydı silme sunulur. Hedef yazısı beyaz rozet olmadan, okunaklı düz zeminde gösterilir.
- Çevrimdışı Türkçe/İngilizce gizlilik ekranı ayarlara eklendi. Web deposundaki Hydra politikası da güncellendi; web yayını ayrıca yapılmalıdır. Site mimarisi değiştirilmedi.
- Saklama davranışı değiştirilmedi: günlük geçmiş son 30 kayıtlı gün, takvim günü değil. Eski kullanıcı verisi topluca silinmedi.

## Bağımlılık güvenliği: tamamlanmış sayılmamalı

SDK 56 ve doğrudan paket sürümleri korundu. Uyumlu geçişli güncellemeler kritik `shell-quote` uyarısını kaldırdı. `npm audit --omit=dev` son kontrolü: **0 kritik, 28 yüksek, 16 orta; 44 paket seviyesinde uyarı**. Üst paketlere yansıyan aynı açıklar bu sayıya birden fazla kez dahil olabilir. Tamamı telefonda sömürülebilir bağımsız açıklar değildir; tarama yine de temiz değildir.

Kalan temel zincirler arasında `braces`, `decode-uri-component`, eski `image-size`/`sprintf-js` sürümleri, `node-forge` ve `uuid` bulunur. Bazıları geliştirme/derleme araçlarıdır. Router'ın eski URI çözücüsü çalışma zamanı yolunda bulunduğundan ayrıca dikkate alınmıştır: native dış bağlantılar için uzunluk ve geçerli yüzde kodlaması kontrolü eklenmiştir. Bu savunma bağımlılığın kendisini yamalamaz, audit uyarısını kaldırmaz ve web sürümünü kapsamaz.

`npm audit fix --force`, otomatik SDK düşürme veya kontrolsüz ESM/major override uygulanmadı. Kalan uyarılar için desteklenen Expo/Router sürümü ve kırıcı olmayan upstream yamalarla ayrı uyumluluk değerlendirmesi gereklidir. Native build öncesinde Node sürümü de Expo/RN gereksinimleriyle eşleşmelidir; bu kontroller Node 24.19.0 ile çalıştırıldı.

## Kabul testi

16 Ekim eşleştirme turunda TypeScript ve ESLint başarılı; 27 test paketinde 293 test geçti. Son iOS JavaScript/Hermes dışa aktarımı da başarılı. Web sitesi Astro kontrolü 0 hata/uyarı ile, statik build 16 rota ile tamamlandı; rota/dil/içerik/iletişim testlerinin 16'sı geçti. Derlenmiş Hydra sayfası masaüstü ve mobil tarayıcı boyutlarında kontrol edildi; yatay taşma yok, sekiz görsel yükleniyor. Önceki turda Expo doctor 18/18 ve Android JavaScript/Hermes dışa aktarımı başarılıydı; aşağıdaki notlar native cihaz kabulünün yerine geçmez.

Tip/lint/Jest/Expo doctor ve platform JavaScript dışa aktarımları native iPhone testi değildir. TestFlight'ta gerçek cihaz üzerinde Liquid Glass, Azaltılmış Saydamlık, büyük yazı/VoiceOver, klavye, bildirim izinleri ve hedef tamamlanınca iptal, uygulama kapalıyken bildirim davranışı, hedefsiz takip, hatalı kayıt silme ve gizlilik ekranı kontrol edilmelidir. Mağaza gizlilik beyanları ve canlı web politikasının yeni sürümle eşleşmesi yayın öncesinde doğrulanmalıdır.

Bu düzeltme turunda EAS native build, GitHub push veya site deploy yapılmadı.
