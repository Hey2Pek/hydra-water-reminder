# Hydra: Context-Aware Hydration Engine

## Proje Vizyonu
Hydra, klasik ve can sıkıcı su içme hatırlatıcılarının ötesine geçerek, kullanıcının yaşam tarzına, fiziksel özelliklerine, anlık hava durumuna ve günlük aktivitesine uyum sağlayan premium bir "Health-Tech" ürünüdür. Tasarım dili olarak Notion, Arc Browser ve Apple Health sadeliğini benimser. Minimal ama karakteristik, "startup-ready" ve üretim kalitesinde (production-level) bir mimariyle inşa edilecektir.

> [!IMPORTANT]
> **Kullanıcı Onayı ve Tasarım Kararları**
> - **Local Database**: Hızlı, reaktif ve offline-first bir deneyim için veritabanı olarak **WatermelonDB** (büyük veri ve reaktif UI için en iyisi) kullanmayı planlıyorum. Basit bir şey isterseniz MMKV + Zustand persist de kullanabiliriz, ancak WatermelonDB bu çapta bir app için daha "production-ready" hissettirecektir.
> - **Widget Desteği**: Native widget'lar (iOS/Android) Expo'nun prebuild sürecine özel native modüller ve konfigürasyonlar gerektirir. Bunu projenin MVP (ilk faza) aşamasına dahil edelim mi yoksa Phase 2'ye mi bırakalım?

## 1. UX ve Tasarım Sistemi (Design System)

### Vibe & Tone
- **Hissiyat**: Premium, Sessiz, Akıllı, Organik. Vibe coding template veya basit bir Dribbble kopyası DEĞİL. Gerçek, ciddi ve güven veren bir med-tech / health-tech duruşu.
- **Dil/İletişim**: İnsan gibi, asistan vari, minimalist ("Bugün hava sıcak, biraz su iyi gider.", "Hedefe çok yakınsın."). Motivasyonel klişeler (cringe) ASLA yok.
- **Tasarım Dili**: Minimalist, güçlü tipografi, iyi ayarlanmış spacing (boşluklar), subtle glassmorphism (çok hafif, abartısız).

### Renk Paleti (Dark Mode Öncelikli)
Koyu, sofistike ve yormayan tonlar. Neon veya aşırı canlı renkler kullanılmayacak.
- **Background (Ana Arka Plan)**: `#0F1115` (Derin Antrasit, saf siyah değil)
- **Surface (Kartlar/Modallar)**: `#1A1D24`
- **Surface Highlight**: `#272B36` (Hover / Press durumları için)
- **Primary Accent (Su/Vurgu)**: `#A8C7FA` (Yumuşak buz mavisi, soft)
- **Secondary Accent (Doğal)**: `#B1E0D9` (Mint/Su yeşili - recovery ve sağlık hissi için)
- **Text Primary**: `#E2E2E2`
- **Text Secondary**: `#8B92A5`
- **Glassmorphism**: Arka plan bulanıklığı (blur) yüksek, opasitesi çok düşük (`rgba(255,255,255, 0.03)`) zarif, border'ı belli belirsiz katmanlar.

### Typography & Motion
- **Font Ailesi**: `Inter` (UI / Okunabilirlik için genel kullanım). İstenirse başlıklar için `Outfit` eklenebilir.
- **Motion Guidelines**: `React Native Reanimated` ile spring tabanlı (yaylanma hissi veren), organik animasyonlar. Su eklendiğinde butonda Haptic feedback ve hafif `scale` efekti (0.97). Yumuşak sayfa geçişleri.

## 2. Teknik Mimari (Core Architecture)

### Teknoloji Yığını
- **Framework**: React Native (Expo) - Expo Router ile modern navigasyon
- **Dil**: TypeScript (Strict Mode)
- **State Management**: `Zustand` (Global UI State)
- **Storage**: Offline-first mimari için `WatermelonDB` veya `MMKV` tabanlı SQLite
- **Styling**: Vanilla `StyleSheet` + Özel Theme Context (Performanslı, Tailwind bağımsız premium tasarım)
- **Animasyon**: `React Native Reanimated` + `Gesture Handler`

### Klasör Yapısı (Feature-Based)
```text
src/
├── app/                  # Expo Router (Sayfalar ve Layoutlar)
├── core/                 # AI Engine, Bildirim mantığı, HealthKit entegrasyonu
│   ├── ai/               # Hedef hesaplama ve akıllı zamanlama algoritması
│   └── notifications/    # Local push notification logic
├── features/             # Feature modülleri (Kapsüllenmiş yapılar)
│   ├── onboarding/       # Karşılama, veri alma
│   ├── dashboard/        # Ana ekran, ilerleme
│   └── logging/          # Su ekleme (Quick add)
├── db/                   # Offline veritabanı şemaları ve modelleri
├── design-system/        # Tipografi, Renkler, Buton, Kart gibi temel bileşenler
├── store/                # Zustand yapıları (Zamanla değişen UI state'leri)
└── assets/               # İkonlar, fontlar, Lottie
```

## 3. Akıllı Hidrasyon Motoru & Algoritma (Smart Hydration Engine)

### Temel Hedef Hesaplaması
Sabit bir rakam yerine sürekli evrilen bir yapı:
1. **Fiziksel Baz**: Yaş ve Kilo oranı.
2. **Aktivite Çarpanı**: Apple Health / Google Fit'ten gelen adımlar (Örn: Her 5000 adımda +250ml). Egzersiz süreleri.
3. **Hava Durumu Etkisi**: Konuma göre çekilen sıcaklık (> 28°C ise hedefe %10-%15 ek) ve Nem oranı.
4. **Sağlık Durumu**: Manuel "Hastalık/Ateş" modu açıksa Recovery (İyileşme) hedefi.
5. **Kafein/Alkol Toleransı**: Çay, kahve veya alkol girildiğinde dehidrasyon etkisine karşılık telafi suyu önerisi.

### Bildirim ve Zamanlama Mantığı (Context-Aware)
- **Gün İçi Dağıtım**: Uyanma ve yatma saatleri arasına hidrasyon mantıklı bölünür. Sabah kalkınca "Morning Boost" (%15), gün içi düzenli yayılım, gece yatmadan 2 saat önce öneriler durur (uyku bölünmesini engellemek için).
- **Adaptive Learning**: Kullanıcı belli saatlerdeki bildirimleri (örn. 14:00) sürekli kapatıyor ama 15:30'da kendisi su içiyorsa, motor bunu öğrenip bildirimi kaydırır.
- **Focus Mode**: "Rahatsız Etmeyin" modundayken veya kullanıcı uzun süre hareketsizken (odaklanmış çalışırken) bildirimler sessizleşir. Streak mantığı yerini "Consistent Hydration Score" (İstikrarlı Hidrasyon Skoru) değerine bırakır.

## 4. Veritabanı Şeması

- **User**: Yaş, cinsiyet, boy, kilo, uyanma/yatma saatleri, genel aktivite seviyesi.
- **DailyGoal**: Date, BaseTarget, DynamicTarget (Hava/Aktivite etkili), Consumed, ConsistentScore.
- **HydrationLog**: Amount, Timestamp, BeverageType (Su, Kahve, Çay - Kafein etkisini ölçmek için).
- **ContextData**: O güne ait WeatherTemp, WeatherHumidity, StepCount (Sonradan analitik amaçlı tutmak için).

## 5. UI Akışı ve Ekranlar

### Onboarding (Modern, Hızlı, Çok Adımlı)
1. **Welcome**: Ekran ortasında çok yumuşak bir animasyon. "Meet Hydra."
2. **Physical Data**: Kilo, Boy, Yaş (Pürüzsüz haptic scroll picker'lar).
3. **Lifestyle & Sleep**: Ortalama yatış-kalkış saatleri (Slider veya Arc tarzı çark).
4. **Environment**: Konum izni (Akıllı hava durumu için).
5. **Goal Generation**: Tüm veriler alındıktan sonra "Hesaplanıyor..." yazısı yerine "Sıcaklık analiz ediliyor... Aktivite verisine bakılıyor..." gibi sistemi zeki gösteren yükleme akışı.

### Dashboard (Ana Ekran)
- **Header**: Minimal tarih ve o anın bağlamını anlatan tek cümle ("Dışarısı 32°C. Hedefine 200ml eklendi.")
- **Progress**: Kalın halkalar yerine, ince, elegant ve pürüzsüz dolan bir yüzdelik çember veya sıvı dalgalanması (abartısız).
- **Timeline**: Yan tarafta veya altta gün içindeki hidrasyon hedeflerinin zarif, dikey veya yatay timeline'ı. (Gelecek ve geçmiş saatler).
- **Quick Add (FAB)**: Alt merkezde konumlu buton. Basılı tutunca (long press) Arc Browser stili açılan akıcı bir radial menü (100ml, 250ml, 500ml, custom).

## Doğrulama ve Geliştirme Planı
1. Uygulamanın iskeletinin `npx create-expo-app` ile oluşturulması ve Expo Router, TypeScript ayarlarının yapılması.
2. `design-system` klasörünün inşa edilmesi (Renkler, Tipografi, GlassCard vb. component'lerin yazılması).
3. Zustand store ve WatermelonDB (veya MMKV) entegrasyonu.
4. Onboarding akışının pürüzsüz animasyonlarla kodlanması.
5. Ana ekran, Quick Add etkileşimi ve Progress göstergesinin geliştirilmesi.
6. Core AI / Akıllı algoritma mantığının entegre edilmesi.

Lütfen mimariyi, tasarım kararlarını ve veritabanı yaklaşımını inceleyin. Onaylarsanız projeyi başlatacağım!
