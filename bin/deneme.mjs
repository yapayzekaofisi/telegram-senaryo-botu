#!/usr/bin/env node
// Prova: Telegram'a bağlanmadan bütün akışı terminalde oynatır.
//   npm run deneme                         hazır örnek senaryo, video yok
//   npm run deneme -- --gercek-yazar       senaryoyu bilgisayarındaki yapay zekâ yazar
//   npm run deneme -- --video              gerçek video üretir (ffmpeg, edge-tts)
//   npm run deneme -- --video "konu"       konuyu sen ver
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { botKur } from '../src/bot.mjs';
import { yazarKur } from '../src/yazar.mjs';
import { ureticiKur } from '../src/video.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const gercekYazar = argv.includes('--gercek-yazar');
const videoYap = argv.includes('--video');
const konu = argv.filter(a => !a.startsWith('--')).join(' ') || 'Yapay zekâya iş verirken 3 altın kural';
const renk = process.stdout.isTTY
  ? { gri: s => `\x1b[90m${s}\x1b[0m`, yesil: s => `\x1b[32m${s}\x1b[0m`, sari: s => `\x1b[33m${s}\x1b[0m`, mavi: s => `\x1b[36m${s}\x1b[0m` }
  : { gri: s => s, yesil: s => s, sari: s => s, mavi: s => s };

const ORNEK = `BAŞLIK: Yapay zekâya iş verirken 3 altın kural
AÇIKLAMA: Yapay zekâdan iyi sonuç almanın sırrı doğru iş tarifinde. Bu üç kuralı uygula, farkı gör.
ETİKETLER: yapay zeka, claude, verimlilik, ipuçları, teknoloji
SAHNE: Kötü sonuç mu alıyorsun?
SES: Yapay zekâdan hep vasat sonuç mu alıyorsun? Sorun onda değil, tarifte olabilir.
SAHNE: Kural 1: Amacı söyle
SES: Birinci kural: ne istediğini değil, neden istediğini de söyle.
SAHNE: Kural 2: Örnek ver
SES: İkinci kural: beğendiğin bir örnek göster. Bir örnek, on cümleden iyidir.
SAHNE: Kural 3: Kontrol ettir
SES: Üçüncü kural: işi bitince kendi yazdığını kontrol etmesini iste.
SAHNE: Dene ve yaz
SES: Bu üç kuralı bugün dene, sonucu yorumlara yaz.`;

const SAHIP = 1;
let mid = 0;
const dugmeYaz = d => (d?.length ? '\n   ' + d.flat().map(x => renk.sari(`[${x.metin}]`)).join(' ') : '');
const sonDugmeler = [];
const tg = {
  mesaj: async (c, m, d) => { console.log(renk.yesil('Bot: ') + m + dugmeYaz(d)); if (d) sonDugmeler.push(...d.flat()); return { message_id: ++mid }; },
  duzenle: async (c, i, m, d) => { console.log(renk.yesil('Bot (güncelledi): ') + m + dugmeYaz(d)); if (d) sonDugmeler.push(...d.flat()); },
  cevapla: async (i, m) => { if (m) console.log(renk.gri(`   (${m})`)); },
  yaziyor: async () => {},
  videoGonder: async (c, dosya, aciklama) => console.log(renk.yesil('Bot: ') + `📹 video gönderdi: ${dosya} (${aciklama})`),
};
const yazar = gercekYazar ? yazarKur() : { yaz: async () => ({ metin: ORNEK, yazan: 'örnek' }) };
const uretici = videoYap ? ureticiKur({ altYazi: '' }) : { hazir: async () => true, uret: async (s, k) => `${k}/video.mp4 (prova, üretilmedi)` };
const bot = botKur({ tg, sahipId: SAHIP, yazar, uretici, youtube: { hazir: () => false }, ciktiKlasoru: path.join(KOK, 'veri', 'deneme'), ayar: { sureSn: 50, gizlilik: 'private' }, durumBilgisi: async () => '' });

const bas = async veri => {
  console.log(renk.mavi('Sen: ') + renk.sari(`[${sonDugmeler.find(d => d.veri === veri)?.metin ?? veri}] düğmesine bastın`));
  await bot.isle({ callback_query: { id: 'x', from: { id: SAHIP }, data: veri, message: { message_id: mid, chat: { id: SAHIP } } } });
};

console.log(renk.mavi('Sen: ') + konu);
await bot.isle({ message: { chat: { id: SAHIP }, from: { id: SAHIP }, text: konu } });
const video = sonDugmeler.find(d => d.veri.startsWith('video:'));
if (video) await bas(video.veri);
