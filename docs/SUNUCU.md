# Botu sürekli açık tutmak (Linux sunucu)

Bot dışarıdan bağlantı beklemez (Telegram'a kendisi sorar), bu yüzden açık kapı (port), alan adı ya da HTTPS gerekmez. Herhangi bir küçük Linux sunucu ya da evde sürekli açık duran bir bilgisayar yeter.

1. Sunucuya Node.js 18+, ffmpeg, `pip install edge-tts` ve kullanacağın yapay zekâ aracını kur (aracın kendi girişini sunucuda yap).
2. Depoyu indir, `.env` dosyasını oluştur, bir kez `npm start` ile dene.
3. `/etc/systemd/system/telegram-senaryo-botu.service` dosyası (kullanıcı adını ve klasörü kendine göre değiştir):

```
[Unit]
Description=Telegram senaryo botu
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=KULLANICI_ADIN
WorkingDirectory=/opt/telegram-senaryo-botu
ExecStart=/usr/bin/env node bin/calistir.mjs
Restart=always
RestartSec=10
Environment=PATH=/usr/local/bin:/usr/bin:/bin

[Install]
WantedBy=multi-user.target
```

4. `sudo systemctl daemon-reload && sudo systemctl enable --now telegram-senaryo-botu`
5. Kayıtlar: `journalctl -u telegram-senaryo-botu -f`

Yapay zekâ aracı (ör. Claude Code) hangi kullanıcıyla giriş yaptıysa servis de o kullanıcıyla çalışmalı. `PATH` satırına aracın kurulu olduğu klasörü ekle (ör. `~/.local/bin`).
