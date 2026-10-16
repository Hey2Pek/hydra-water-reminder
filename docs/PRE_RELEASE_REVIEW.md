# Yayın öncesi düzeltmeler — 16 Ekim 2026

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
