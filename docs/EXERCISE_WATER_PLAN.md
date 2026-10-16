# İsteğe bağlı egzersiz hedef artışı — ürün modeli v1

Bu model tıbbi sıvı gereksinimi veya ter kaybı hesaplamaz. NATA'nın kişiselleştirme ve aşırı içmeyi önleme yaklaşımı referanstır; aşağıdaki sayısal katsayılar NATA formülü veya klinik olarak doğrulanmış bir algoritma değildir. [NATA pozisyon bildirisi](https://pmc.ncbi.nlm.nih.gov/articles/PMC5634236/).

## Ekran davranışı

Mevcut egzersiz ızgarası, süre/yoğunluk çipleri ve mesafe alanı korunur. Mevcut önizlemede tek bir yerel seçim satırı görünür: “Hedefime +… ml ekle”. Varsayılan kapalıdır ve egzersiz türü/süre/mesafe/yoğunluk değişince yeniden kapatılır. Onay, kaydetmeyle birlikte uygulanır. Kısa güvenlik notu: “Tahminidir; sıvı kısıtlamanız varsa eklemeyin.”

## Açık ürün tercihleri

- Yalnızca bilinen yetişkin yaşında (18–120), bildirilen gebelik/emzirme veya ateş yoksa ve pozitif su hedefi varsa sunulur. Bu kontroller sağlık uygunluğunu kanıtlamaz.
- Süre 20–120 dakika ve MET en az 3 olmalı. Diğer durumlarda yalnızca mevcut öneri gösterilir.
- Mevcut tempo/aktivite motorunun MET değeri bir efor vekilidir, ter ölçümü değildir.
- Planlama hızı: `min(600, 200 + (MET - 2) × 40)` ml/saat.
- Başlangıç hedefinde aynı süreye düşen pay çıkarılır: `baseGoal / max(16, wakingHours)` ml/saat. Uyku saati geçersizse 16 saat kullanılır.
- Ek miktar: `max(0, (planningRate - baselineRate) × durationHours)`, 50 ml'ye yuvarlanır.
- Bir kayıt için en fazla 500 ml, günün kabul edilmiş ekleri için toplam en fazla 1000 ml. Bunlar ürünün sınırlı tahmin kapsamıdır; evrensel güvenli içme sınırları veya yeterli replasman miktarları değildir.
- Kilo/BMI/boy veya öznel terleme katsayısı kullanılmaz. Doğrulanmamış dış mekân sıcaklık/nem çarpanı yoktur. Sıcak hava ve uzun egzersiz önerileri korunur.
- Günlük aktivite bilgisi antrenman dışındaki hareketi ifade eder; antrenman bir kez kaydedilmelidir. Kullanıcının ayrı kaydettiği, çakışan egzersizleri uygulama GPS olmadan ayırt edemez.

## Hedef, tüketim ve saklama

`waterGoalMl/baseGoal` değişmez. `dailyGoal`, başlangıç hedefine yalnızca kabul edilmiş `waterGoalAdditionMl` alanlarını ekler. Eski `waterCompensation` hiçbir zaman sayılmaz. Yeni alan sürümlüdür; store v5 göçü eski egzersizleri otomatik kabul edilmiş saymaz.

Egzersiz artışı tüketim kaydı oluşturmaz. Önceden, egzersiz sırasında veya sonrasında kaydedilen su mevcut `consumed` toplamında zaten bir kez sayılır. Ek bir “egzersizde içtiği suyu” çıkarma/ekleme işlemi yapılmaz. Artış eksik sıvı borcu veya şimdi içilecek miktar değildir.

Kaydı silmek artışı kaldırır; hedef tamamlanması/seri ve nötr hatırlatmalar yeni hedefe göre güncellenir. Ertesi gün ekler sıfırlanır; arşivde o günün gerçek hedefi korunur. Yeniden açma artışı çoğaltmaz. Kaydetme hatasında tekrar deneme ikinci egzersiz veya ikinci artış oluşturmaz. Hedefsiz takibe geçmek o günkü kabul edilmiş ekleri de kaldırır.

## Örnekler

2700 ml hedef ve 16 saat uyanıklıkta 30 dakika / 4 km koşu (MET 8.5): isteğe bağlı +150 ml. Aynı sürede yoğun yürüyüş (MET 5.5): +100 ml; yoğun koşu (MET 10.5): +200 ml. Bunlar ürün davranışı örnekleridir, kişisel sağlık reçeteleri değildir.

Gerçek iPhone'da yerel seçim kontrolü, büyük yazı, VoiceOver ve bildirim teslimi yeni native build'de ayrıca denenmelidir.
