// Telegram mesajını komuta çevirir. Komutsuz düz metin "senaryo konusu" sayılır.
export function komutCoz(metin) {
  if (typeof metin !== 'string' || !metin.trim()) return null;
  const t = metin.trim();
  const m = /^\/([A-Za-z_]+)(?:@\w+)?(?:\s+([\s\S]*))?$/.exec(t);
  if (!m) return { komut: 'senaryo', arg: t };
  return { komut: m[1].toLowerCase(), arg: (m[2] ?? '').trim() };
}

export const YARDIM = [
  'Merhaba! Konu yaz, sana YouTube Shorts senaryosu yazayım.',
  '',
  'Komutlar:',
  '/senaryo <konu> : senaryo yaz (sadece konuyu yazman da yeter)',
  '/durum : hangi araçlar hazır',
  '/kimlik : Telegram kimliğin',
  '/yardim : bu mesaj',
  '',
  'Senaryo gelince: 🎬 Videoyu hazırla → seslendirmeli dikey video gelir → istersen ⬆️ YouTube\'a yükle.',
].join('\n');
