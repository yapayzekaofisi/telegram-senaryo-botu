# Claude Code'a yapıştırılacak kurulum talimatı

Bilgisayarında bir terminal aç, `claude` yaz ve aşağıdaki çizgiler arasındaki metnin tamamını yapıştır. Claude Code kurulumu seninle adım adım yapar. (Codex ya da Gemini CLI kullanıyorsan onlara da aynı metni verebilirsin.)

---

Benim için "Telegram Senaryo Botu"nu kur. Adım adım ilerle, her adımda ne yaptığını kısaca söyle:

1. https://github.com/yapayzekaofisi/telegram-senaryo-botu deposunu Belgeler klasörüme indir (git clone).
2. Node.js (18 veya üstü), ffmpeg ve Python kurulu mu kontrol et. Eksik olan varsa bana nasıl kuracağımı anlat; sistem programlarını kendin kurma.
3. Depoda `npm test` çalıştır; bütün testler geçmeli. Sonra `npm run deneme` ile akışı bana göster.
4. Seslendirme için `pip install edge-tts` komutunu öner; onaylarsam çalıştır.
5. Bilgisayarımda hangi yapay zekâ komut satırı araçlarının kurulu olduğuna bak (claude, codex, gemini, ollama) ve `.env` içindeki `YAZARLAR` sırasını buna göre öner.
6. `.env.ornek` dosyasını `.env` adıyla kopyala. **Telegram anahtarını bana sorma ve sohbete yazmamı isteme.** Bana şunu söyle: "Telegram'da @BotFather'a /newbot yaz, botuna ad ve sonu bot ile biten bir kullanıcı adı ver, verdiği anahtarı .env dosyasındaki TELEGRAM_ANAHTARI satırına kendin yapıştır ve kaydet." Ben "tamam" diyene kadar bekle.
7. `npm start` ile botu başlat. Bana Telegram'da botuma /start yazmamı söyle. Bot kimliğimi (bir sayı) söyleyecek; ben sana o sayıyı yazınca `.env` içindeki `SAHIP_KIMLIGI` satırına sen yaz ve botu yeniden başlat.
8. Bana Telegram'dan bir konu yazmamı söyle. Senaryo gelince "🎬 Videoyu hazırla"ya basmamı iste ve video gelene kadar terminaldeki kayıtları izle; hata olursa düzelt.
9. YouTube'a otomatik yükleme isteğe bağlı. İstersem `docs/YOUTUBE.md` dosyasındaki adımları benimle birlikte yap.

Kurallar:
- Anahtarları, şifreleri ve `.env` dosyasının içeriğini asla ekrana yazdırma, sohbete kopyalama, git'e ekleme.
- Benden onay almadan hiçbir şeyi silme ve sistem ayarlarını değiştirme.

---

Kurulum bitince bot, terminal açık kaldığı sürece çalışır. Sürekli açık tutmak için `docs/SUNUCU.md`.
