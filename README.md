# More You

Türkçe ve İngilizce kullanılabilen, sade bir regl döngüsü ve günlük durum takip uygulaması.
Expo (SDK 58) + Expo Router ile iOS, Android ve web'de çalışır.

**Hemen dene (web):** https://esrazyapici.github.io/more-you/ · Örnek verilerle (Elif ve Mert): https://esrazyapici.github.io/more-you/?demo=1

Veriler yalnızca tarayıcında (localStorage) saklanır; hiçbir sunucuya gönderilmez. Web sürümü `main` dalına her gönderimde GitHub Actions ile otomatik yayınlanır (`.github/workflows/pages.yml`).

## Çalıştırma

```bash
npm install
npm run web          # tarayıcıda
npx expo start       # telefonda Expo Go ile (QR kodu okut)
```

Bildirim aksiyon düğmeleri (Reglim başladı / Henüz başlamadı / Hatırlatmaları kapat) için
development build gerekir: `npx expo run:ios` / `npx expo run:android` veya
`npx eas-cli@latest build --profile development`.

## Kontroller

```bash
npm test             # jest (döngü hesapları, ruh hâli kayıtları, bildirim planı)
npx tsc --noEmit
npx expo lint
```

## Yapı

- `src/app/` – rotalar (onboarding, sekmeler, log = gün ekranı, mood = ruh hâli kaydı, cycle-setup, invite, privacy)
- `src/components/ui.tsx` – ortak arayüz bileşenleri
- `src/components/month-calendar.tsx`, `src/components/mood.tsx` – takvim ve emoji seçimi
- `src/domain/` – tarih, döngü tahmini, paylaşım özeti, dışa aktarma (saf fonksiyonlar)
- `src/notifications/` – yerel bildirim planı (native) ve web için no-op
- `src/store/app-store.tsx` – tüm durum, cihazda tek JSON olarak saklanır
- `src/i18n/translations.ts` – TR/EN metinler

## Gizlilik

Veriler yalnızca cihazda tutulur; hesap ve sunucu yoktur. Paylaşım varsayılan olarak kapalıdır.
Tahminler takvim hesabıdır; tıbbi tanı değildir ve gebeliği önlemek için kullanılamaz.

## Lisans

© 2026 Esra. Tüm hakları saklıdır. Kod görüntülenebilir ancak izinsiz kopyalanamaz, değiştirilemez, dağıtılamaz veya ticari olarak kullanılamaz. Ayrıntılar: [LICENSE](LICENSE).
