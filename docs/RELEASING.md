# iOS build ve TestFlight

## Mevcut yapılandırma

- Expo SDK 56; mevcut uygulama ve EAS proje kimliği korunur.
- Uygulama sürümü: 1.1.1.
- `eas.json`: `cli.appVersionSource = remote`, `production.distribution = store`, `production.autoIncrement = true`.
- 16 Ekim 2026 hazırlık kontrolünde uzaktaki iOS build numarası 3. Başka build araya girmezse sonraki production build 4 olur; otomatik artırma açıktır. Sayaç elle geri alınmamalıdır.
- Native klasörler repoda tutulmaz; EAS yapılandırma eklentilerinden üretir.

## Build öncesi

16 Ekim son kontrolünde TypeScript, ESLint ve 28 paket / 332 test geçti. iOS JavaScript/Hermes dışa aktarımı ve SDK bağımlılık uyum kontrolü başarılı; bunlar native build değildir. Expo Doctor ilk denemede dış servis hatası verdi, yeniden kontrolde 18/18 başarılı oldu. Bağımlılık güvenliği taraması ise temiz değildir: 0 kritik, 28 yüksek, 16 orta paket seviyesinde uyarı sürer. Bu kaynak hazırlığı App Review veya gerçek iPhone kabul testinin tamamlandığı anlamına gelmez.

Proje kökünde:

```sh
npm ci
npm run typecheck
npm run lint
npm test
npx expo-doctor
npx eas-cli@latest whoami
```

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
