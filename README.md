# Hydra

Hydra; kullanıcı profili, uyku düzeni, şehir hava durumu, içecekler ve egzersizlere göre günlük su hedefini güncelleyen Expo tabanlı bir hidrasyon takip uygulamasıdır.

## Teknoloji

- Expo SDK 56, React Native 0.85 ve React 19
- Expo Router ile onboarding ve sekmeli navigasyon
- Zustand ile global durum yönetimi
- Native'de AsyncStorage, web'de localStorage ile offline kalıcılık
- Expo Notifications ile tekrarlayan yerel hatırlatıcılar
- Open-Meteo ile şehir bazlı sıcaklık ve nem verisi
- Jest/`jest-expo`, TypeScript ve Expo ESLint kalite kontrolleri

## Geliştirme

```bash
npm install
npm start
```

Platform komutları:

```bash
npm run android
npm run ios
npm run web
```

Kalite kontrolleri:

```bash
npm run typecheck
npm run lint
npm test
npx expo-doctor
```

## Proje yapısı

```text
src/
├── app/                  Expo Router ekranları ve layout'lar
├── components/           Paylaşılan UI bileşenleri
├── core/
│   ├── ai/               Hidrasyon hedefi ve zaman çizelgesi motoru
│   ├── notifications/    Native bildirim planlama
│   └── weather/          Şehir geocoding ve güncel hava servisi
├── db/                   Zustand kalıcılık adaptörü
├── design-system/        Renk, tipografi ve spacing token'ları
└── store/                Uygulama durumu ve günlük kayıt mantığı
```

## Davranış notları

- Mantıksal gün gece 04:00'te değişir.
- Günlük geçmiş en fazla 30 kayıt saklar.
- Bildirimler kullanıcının uyanma saatinden başlar ve yatmadan iki saat önce sona erer.
- Hava isteği başarısız olursa son başarılı değer korunur; temel takip offline çalışmaya devam eder.
- Android ve iOS uygulama kimliği `com.emirhanguler.hydra` olarak yapılandırılmıştır.
