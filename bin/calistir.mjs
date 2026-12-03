#!/usr/bin/env node
// Botu başlatır: .env okunur, Telegram'dan uzun yoklama (long polling) ile mesajlar alınır.
// Sunucu, açık kapı (port) ya da alan adı gerekmez.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { envCoz } from '../src/ayar.mjs';
import { telegramKur } from '../src/telegram.mjs';
import { yazarKur } from '../src/yazar.mjs';
import { ureticiKur, varsayilanYaziTipi } from '../src/video.mjs';
import { youtubeKur } from '../src/youtube.mjs';
import { botKur } from '../src/bot.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envYolu = path.join(KOK, '.env');
if (fs.existsSync(envYolu)) {
  for (const [k, v] of Object.entries(envCoz(fs.readFileSync(envYolu, 'utf8')))) if (process.env[k] === undefined) process.env[k] = v;
}
const E = process.env;
if (!E.TELEGRAM_ANAHTARI) {
  console.error('TELEGRAM_ANAHTARI boş. .env.ornek dosyasını .env adıyla kopyala ve BotFather\'dan aldığın anahtarı yaz.');
  process.exit(1);
}
const VERI = path.join(KOK, 'veri');
fs.mkdirSync(VERI, { recursive: true });
const gunluk = k => console.log(JSON.stringify({ zaman: new Date().toISOString(), ...k }));

const yazar = yazarKur({
  sira: (E.YAZARLAR || 'claude,codex,gemini,ollama').split(',').map(s => s.trim()).filter(Boolean),
  ollamaModeli: E.OLLAMA_MODELI || 'llama3.1',
});
const ses = (E.SES || 'edge-tts') === 'yok' ? { tur: 'yok' } : { tur: 'edge-tts', komut: E.EDGE_TTS || 'edge-tts', ad: E.SES_ADI || 'tr-TR-AhmetNeural' };
const yaziTipi = E.YAZI_TIPI || varsayilanYaziTipi();
const uretici = ureticiKur({ ffmpeg: E.FFMPEG || 'ffmpeg', ffprobe: E.FFPROBE || 'ffprobe', ses, yaziTipi, altYazi: E.VIDEO_ALT_YAZI || '' });

const jsonOku = d => { try { return JSON.parse(fs.readFileSync(d, 'utf8')); } catch { return null; } };
const istemciDosyasi = jsonOku(path.join(VERI, 'youtube-istemci.json'));
const youtube = youtubeKur({ istemci: istemciDosyasi?.installed ?? istemciDosyasi?.web ?? null, yenilemeJetonu: jsonOku(path.join(VERI, 'youtube-jeton.json'))?.refresh_token ?? null });
const gizlilik = ['private', 'unlisted', 'public'].includes(E.YOUTUBE_GIZLILIK) ? E.YOUTUBE_GIZLILIK : 'private';

async function durumBilgisi() {
  const isaret = v => (v ? '✅' : '❌');
  const yazarlar = await yazar.musaitler();
  const videoHazir = await uretici.hazir();
  return [
    'Durum',
    `Yapay zekâ (sırayla denenir): ${Object.entries(yazarlar).map(([ad, v]) => `${ad} ${isaret(v)}`).join(' · ')}`,
    `Video: ${isaret(videoHazir)} (ffmpeg, yazı tipi${uretici.sesVar ? ', edge-tts seslendirme' : ', seslendirme kapalı'})`,
    `YouTube yükleme: ${youtube.hazir() ? `✅ (${gizlilik})` : '❌ ayarlı değil (isteğe bağlı, docs/YOUTUBE.md)'}`,
  ].join('\n');
}

const tg = telegramKur({ anahtar: E.TELEGRAM_ANAHTARI });
const sahipId = E.SAHIP_KIMLIGI ? Number(E.SAHIP_KIMLIGI) : null;
const bot = botKur({ tg, sahipId, yazar, uretici, youtube, ciktiKlasoru: path.join(VERI, 'cikti'), ayar: { sureSn: Number(E.SURE_SN) || 50, gizlilik }, durumBilgisi, gunluk });

let durdur = false;
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { durdur = true; setTimeout(() => process.exit(0), 1500).unref(); });

try {
  const ben = await tg.ben();
  gunluk({ tur: 'basladi', bot: ben.username, sahipAyarli: Boolean(sahipId) });
  if (!sahipId) console.log(`Telegram'da @${ben.username} botuna /start yaz; kimliğini söyleyecek. O sayıyı .env'deki SAHIP_KIMLIGI'ne yaz ve botu yeniden başlat.`);
} catch (e) {
  console.error(`Telegram'a bağlanılamadı: ${e.message}. TELEGRAM_ANAHTARI doğru mu?`);
  process.exit(1);
}

let offset = 0;
let hata = 0;
while (!durdur) {
  try {
    const guncellemeler = await tg.guncellemeler(offset, 50);
    hata = 0;
    for (const g of guncellemeler) {
      offset = g.update_id + 1;
      bot.isle(g).catch(e => gunluk({ tur: 'hata', yer: 'isle', hata: e.message }));
    }
  } catch (e) {
    hata++;
    gunluk({ tur: 'hata', yer: 'yoklama', hata: e.message, kod: e.kod ?? null });
    if (e.kod === 409) console.error('Bu bot başka bir yerde de çalışıyor. Aynı anahtarla tek kopya çalışabilir.');
    await new Promise(r => setTimeout(r, Math.min(60_000, 1000 * 2 ** Math.min(hata, 6))));
  }
}
