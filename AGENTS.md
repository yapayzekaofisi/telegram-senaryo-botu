# Bu depoda çalışacak yapay zekâlar ve insanlar için

## Kesin kurallar

1. **Gizli bilgi:** `.env` ve `veri/` (YouTube istemcisi ve jetonu) dosyalarını okuma, ekrana yazdırma, commit etme. Telegram anahtarı API adresinin içinde gider; bu yüzden istek adresleri hiçbir yere yazdırılmaz. `test/gizlilik.test.mjs` depoda anahtar, e-posta, IP ya da kişisel yol kalmadığını denetler.
2. **Kullanıcı metni kabuğa girmez.** Konu, yapay zekâ aracına stdin ile verilir; ffmpeg ve edge-tts argüman dizisiyle çağrılır. `src/komut.mjs`'teki `kabuk: true` yalnız Windows'taki `.cmd` araçları için ve sadece sabit argümanlarla kullanılır.
3. **Sadece sahibi.** `SAHIP_KIMLIGI` dışındaki kişilere iş yapılmaz.
4. **Önce test.** Her değişiklikten önce ve sonra `npm test`. Davranış değişikliğinde önce başarısız olan testi yaz.
5. **Dış bağımlılık yok.** Sadece Node.js'in kendi modülleri (Node 18+). Video için ffmpeg, ses için edge-tts dış programdır.
6. **Müzik ve ses efekti eklenmez**; video yalnız seslendirme ve yazıdan oluşur.

## Dosyalar

| Dosya | Görevi |
|---|---|
| `src/bot.mjs` | Akış: konu → senaryo (düğmeler) → video → YouTube; meşgul kilidi; sahip kontrolü |
| `src/senaryo.mjs` | İstem (prompt), cevabı ayrıştırma (`BAŞLIK/AÇIKLAMA/ETİKETLER/SAHNE/SES`), mesaj biçimi, bölme, satır sarma |
| `src/yazar.mjs` | Yapay zekâ araçlarını sırayla dener (claude, codex, gemini, ollama) |
| `src/video.mjs` | ffmpeg ile 1080x1920 video; edge-tts seslendirme |
| `src/telegram.mjs` | Telegram Bot API çağrıları |
| `src/youtube.mjs` | YouTube Data API v3 yükleme ve OAuth yardımcıları |
| `src/komut.mjs` | Dış program çalıştırma (zaman aşımı, hata özeti) |
| `bin/calistir.mjs` | Servis girişi, uzun yoklama döngüsü |
| `bin/deneme.mjs` | Telegram'sız prova (`--gercek-yazar`, `--video`) |
| `bin/youtube-giris.mjs` | Bir kerelik YouTube izni (PKCE, yerel dönüş adresi) |

## Sık işler

- **Senaryo biçimini değiştirmek:** `src/senaryo.mjs` içindeki `istem` ve `senaryoCoz` birlikte değişir; `test/metin.test.mjs`'e örnek ekle.
- **Yeni yapay zekâ aracı:** `src/yazar.mjs` içindeki `YAZARLAR` tablosuna `{ komut, args }` ekle; istem stdin'den gider.
- **Video görünümü:** `src/video.mjs` (renkler, punto, satır genişliği). Gerçek ffmpeg testi: `node --test test/video.test.mjs`.
- **Sorun:** bot terminale JSON satırlar yazar (`tur: "hata"`). `/durum` hangi aracın eksik olduğunu gösterir. 409 hatası: aynı anahtarla başka bir yerde de çalışıyor.
