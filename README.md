# Telegram Senaryo Botu

Telegram'dan bir konu yaz → yapay zekâ **YouTube Shorts senaryosu** yazsın → onaylarsan **seslendirmeli dikey videoyu** hazırlasın → istersen **YouTube'a yüklesin**.

Ben mobilyacıyım ama yapay zekâyla aktif uğraşıyorum. Kendi ofisimde kullandığım sistemin sade ve herkesin kurabileceği halini sizinle paylaşıyorum. Sunucu, alan adı ya da ücretli bir servis gerekmez; kendi bilgisayarında çalışır.

```
Sen:  Yapay zekâya iş verirken 3 altın kural
Bot:  🎬 Yapay zekâya iş verirken 3 altın kural
      (claude yazdı · 6 sahne · ~48 sn)
      1) Kötü sonuç mu alıyorsun?
         🎙 Yapay zekâdan hep vasat sonuç mu alıyorsun? ...
      [🎬 Videoyu hazırla] [🔁 Yeniden yaz] [✖ İptal]
Sen:  🎬 Videoyu hazırla
Bot:  📹 (1080x1920 seslendirmeli video)
      [⬆️ YouTube'a yükle]
```

**Adım adım kurulum videosu:** [youtu.be/c1R5docL6u0](https://youtu.be/c1R5docL6u0) (3 dk, Türkçe)

**En kolay yol:** [TALIMAT.md](TALIMAT.md) dosyasındaki metni kopyala, terminalde Claude Code'a yapıştır; kurulumu seninle birlikte adım adım yapar.

## Gerekenler

| Ne | Neden | Ücret |
|---|---|---|
| Telegram hesabı | Botu oluşturmak ve konuşmak için | Ücretsiz |
| [Node.js](https://nodejs.org) 18 veya üstü | Bot bununla çalışır (başka paket yok) | Ücretsiz |
| Bir yapay zekâ komut satırı aracı | Senaryoyu yazar: Claude Code, Codex, Gemini CLI ya da Ollama (bilgisayarında, tamamen ücretsiz) | Aracına göre |
| [ffmpeg](https://ffmpeg.org) | Videoyu hazırlar | Ücretsiz |
| edge-tts (`pip install edge-tts`) | Seslendirme (Türkçe erkek ses: tr-TR-AhmetNeural) | Ücretsiz |

Bot sırayla dener: Claude cevap vermezse (ör. kotan dolarsa) Codex'e, o da olmazsa Gemini'ye, sonra Ollama'ya geçer. Sırayı `.env` içinde `YAZARLAR` ile değiştirirsin.

## 1. Telegram'da botunu oluştur (BotFather)

1. Telegram'da **@BotFather** hesabını aç (mavi tikli olan) ve **Başlat**'a bas.
2. `/newbot` yaz.
3. Botuna bir **ad** ver (ör. *Senaryo Yazarım*).
4. Bir **kullanıcı adı** ver; sonu `bot` ile bitmeli (ör. `senaryo_yazarim_bot`).
5. BotFather sana uzun bir **anahtar (token)** verir: `123456789:AA...` gibi.

> Bu anahtar botunun şifresidir. Kimseyle paylaşma, ekran görüntüsü alma, hiçbir yapay zekâ sohbetine yapıştırma. Sadece `.env` dosyasına yazacaksın. Sızdırırsan BotFather'da `/revoke` ile yenile.

## 2. Kur

```
git clone https://github.com/yapayzekaofisi/telegram-senaryo-botu.git
cd telegram-senaryo-botu
npm test
npm run deneme
```

`npm run deneme` Telegram'a bağlanmadan bütün akışı terminalde gösterir. Gerçek yapay zekâ ve gerçek video ile denemek için: `npm run deneme -- --gercek-yazar --video`

Sonra `.env.ornek` dosyasını `.env` adıyla kopyala ve `TELEGRAM_ANAHTARI` satırına BotFather'ın verdiği anahtarı yaz.

## 3. Başlat ve kimliğini tanıt

```
npm start
```

Telegram'da botuna `/start` yaz. Bot sana **Telegram kimliğini** (bir sayı) söyler. Bu sayıyı `.env` içindeki `SAHIP_KIMLIGI` satırına yaz ve botu yeniden başlat (terminalde Ctrl+C, sonra `npm start`). Artık bot sadece sana cevap verir; başkası yazarsa "Bu bot özeldir" der.

## 4. Kullan

- Sadece konuyu yaz (ya da `/senaryo <konu>`).
- **🎬 Videoyu hazırla:** her sahne için seslendirme + ortada ekran yazısı, 1080x1920 dikey video. Müzik yok.
- **🔁 Yeniden yaz:** aynı konuda yeni senaryo.
- **⬆️ YouTube'a yükle:** sadece YouTube izni ayarlıysa çıkar ([docs/YOUTUBE.md](docs/YOUTUBE.md)). Ayarlı değilse videoyu Telegram'dan indirip telefondan yüklersin.
- `/durum`: hangi yapay zekâ, ffmpeg, seslendirme ve YouTube hazır.

## Ayarlar (`.env`)

| Ayar | Varsayılan | Açıklama |
|---|---|---|
| `TELEGRAM_ANAHTARI` | (boş) | BotFather'ın verdiği anahtar |
| `SAHIP_KIMLIGI` | (boş) | Senin Telegram kimliğin; bot sadece sana çalışır |
| `YAZARLAR` | `claude,codex,gemini,ollama` | Denenecek yapay zekâlar, sırayla |
| `OLLAMA_MODELI` | `llama3.1` | Ollama kullanıyorsan model adı |
| `SURE_SN` | `50` | Hedef video süresi (saniye) |
| `SES` | `edge-tts` | `yok` yazarsan seslendirmesiz (sessiz) video |
| `SES_ADI` | `tr-TR-AhmetNeural` | edge-tts ses adı |
| `VIDEO_ALT_YAZI` | (boş) | Videonun altına yazılacak kısa metin (ör. hesap adın) |
| `YAZI_TIPI` | sisteme göre | Kalın bir .ttf dosyasının yolu |
| `YOUTUBE_GIZLILIK` | `private` | `private`, `unlisted` ya da `public` |

## Sürekli açık tutmak

Bot, terminal açık kaldığı sürece çalışır. Bilgisayar kapanınca durur. Linux bir sunucuda sürekli çalıştırmak için [docs/SUNUCU.md](docs/SUNUCU.md).

## Güvenlik

- Anahtarlar sadece `.env` ve `veri/` içinde durur; ikisi de git'e girmez.
- Bot yalnız `SAHIP_KIMLIGI`'ndeki kişiye iş yapar.
- Yazdığın konu hiçbir zaman komut satırına eklenmez; yapay zekâ aracına girdi (stdin) olarak verilir ve araç boş bir geçici klasörde çalışır.

## Lisans

MIT. Kullan, değiştir, paylaş.
