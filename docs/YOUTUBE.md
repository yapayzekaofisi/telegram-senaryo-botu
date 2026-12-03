# YouTube'a otomatik yükleme (isteğe bağlı)

Bu adımlar bir kez yapılır, ücretsizdir. Hepsini kendi Google hesabınla sen yaparsın; bot sadece verdiğin izinle yükleme yapar.

## 1. Google Cloud projesi

1. [console.cloud.google.com](https://console.cloud.google.com) → üstten **Yeni proje** (ör. *senaryo-botu*).
2. **API'ler ve Hizmetler → Kitaplık** → **YouTube Data API v3** → **Etkinleştir**.

## 2. İzin ekranı

1. **API'ler ve Hizmetler → OAuth izin ekranı** (Google Auth Platform) → kullanıcı türü **Harici**.
2. Uygulama adı, destek e-postası ve geliştirici e-postası yeterli.
3. **Hedef kitle / Test kullanıcıları** kısmına kendi Google hesabını ekle.
4. Önemli: uygulama **Test** durumundayken izin 7 gün sonra düşer. Kalıcı olsun istersen yayın durumunu **Üretimde** yap. Google "doğrulanmamış uygulama" uyarısı gösterir; kendi hesabın için **Gelişmiş → (uygulama adı) sayfasına git** diyerek geçebilirsin.

## 3. İstemci kimliği

1. **Kimlik bilgileri → Kimlik bilgisi oluştur → OAuth istemci kimliği**.
2. Uygulama türü: **Masaüstü uygulaması**.
3. **JSON'u indir** ve botun klasöründe `veri/youtube-istemci.json` adıyla kaydet.

## 4. İzin ver

```
npm run youtube-giris
```

Terminalde çıkan adresi tarayıcıda aç, YouTube kanalının bağlı olduğu hesabı seç ve izin ver. "Tamam" yazısını görünce botu yeniden başlat. `/durum` artık "YouTube yükleme ✅" der.

## Bilmen gereken

- Videolar varsayılan olarak **gizli (private)** yüklenir; `.env` içinde `YOUTUBE_GIZLILIK` ile değiştirirsin.
- Google'ın kuralı: denetimden (audit) geçmemiş API projeleriyle yüklenen videolar **gizli olarak kilitlenebilir**. Herkese açık yayınlamak istiyorsan Google'ın ücretsiz YouTube API denetim formunu doldur ya da videoyu Telegram'dan indirip telefondan yükle.
- Günlük ücretsiz kota birkaç yüklemeye yeter (bir yükleme yaklaşık 1.600 birim, günlük kota 10.000).
- Yüklenen videoda "yapay zekâyla üretilmiş içerik" bilgisi işaretlenir.
