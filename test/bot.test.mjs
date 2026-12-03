import { test } from 'node:test';
import assert from 'node:assert/strict';
import { botKur } from '../src/bot.mjs';

const SAHIP = 111;
const SENARYO = 'BAŞLIK: Deneme başlık\nAÇIKLAMA: Açıklama\nETİKETLER: a, b\nSAHNE: Bir\nSES: Birinci cümle.\nSAHNE: İki\nSES: İkinci cümle.';

function kur({ sahipId = SAHIP, yazarCevap = SENARYO, youtubeHazir = true, ureticiHazir = true } = {}) {
  const giden = [];
  let mid = 100;
  const tg = {
    mesaj: async (chat, metin, dugmeler) => { giden.push({ tur: 'mesaj', chat, metin, dugmeler }); return { message_id: ++mid }; },
    duzenle: async (chat, mesajId, metin, dugmeler) => { giden.push({ tur: 'duzenle', chat, mesajId, metin, dugmeler }); },
    cevapla: async (id, metin) => { giden.push({ tur: 'cevapla', id, metin }); },
    yaziyor: async () => {},
    videoGonder: async (chat, dosya, aciklama) => { giden.push({ tur: 'video', chat, dosya, aciklama }); },
  };
  const yazilanIstemler = [];
  const yazar = { yaz: async i => { yazilanIstemler.push(i); if (yazarCevap instanceof Error) throw yazarCevap; return { metin: yazarCevap, yazan: 'claude' }; } };
  const uretilen = [];
  const uretici = { hazir: async () => ureticiHazir, uret: async (s, klasor) => { uretilen.push(s); return `${klasor}/video.mp4`; } };
  const yuklenen = [];
  const youtube = { hazir: () => youtubeHazir, yukle: async (d, m) => { yuklenen.push({ d, m }); return { id: 'V1', adres: 'https://youtu.be/V1' }; } };
  const bot = botKur({ tg, sahipId, yazar, uretici, youtube, ciktiKlasoru: '/cikti', ayar: { sureSn: 50, gizlilik: 'private' }, durumBilgisi: async () => 'durum' });
  return { bot, giden, yazilanIstemler, uretilen, yuklenen };
}

const mesajGuncellemesi = (metin, kimden = SAHIP) => ({ update_id: 1, message: { message_id: 1, chat: { id: kimden }, from: { id: kimden }, text: metin } });
const geriDonus = (veri, kimden = SAHIP, mesajId = 101) => ({ update_id: 2, callback_query: { id: 'cb1', from: { id: kimden }, data: veri, message: { message_id: mesajId, chat: { id: kimden } } } });
const dugmeVerileri = m => (m?.dugmeler ?? []).flat().map(d => d.veri);
const sonMesaj = giden => giden.filter(g => g.tur === 'mesaj' || g.tur === 'duzenle').at(-1);

test('sahip kimliği ayarlı değilse bot herkese kimliğini söyler, başka iş yapmaz', async () => {
  const { bot, giden, yazilanIstemler } = kur({ sahipId: null });
  await bot.isle(mesajGuncellemesi('/senaryo kahve', 999));
  assert.match(giden[0].metin, /999/);
  assert.match(giden[0].metin, /SAHIP_KIMLIGI/);
  assert.equal(yazilanIstemler.length, 0);
});

test('sahibi olmayan kişinin mesajına iş yapılmaz', async () => {
  const { bot, giden, yazilanIstemler } = kur();
  await bot.isle(mesajGuncellemesi('/senaryo kahve', 555));
  assert.equal(yazilanIstemler.length, 0);
  assert.ok(giden.length <= 1);
});

test('konu yazınca senaryo yazılır ve üç düğmeyle gösterilir', async () => {
  const { bot, giden, yazilanIstemler } = kur();
  await bot.isle(mesajGuncellemesi('Evde ekmek mayalamak'));
  assert.match(yazilanIstemler[0], /Evde ekmek mayalamak/);
  const m = sonMesaj(giden);
  assert.match(m.metin, /Deneme başlık/);
  const veriler = dugmeVerileri(m);
  assert.equal(veriler.length, 3);
  assert.ok(veriler.some(v => v.startsWith('video:')));
  assert.ok(veriler.some(v => v.startsWith('yeni:')));
  assert.ok(veriler.some(v => v.startsWith('iptal:')));
});

test('/senaryo boşsa konu sorar', async () => {
  const { bot, giden } = kur();
  await bot.isle(mesajGuncellemesi('/senaryo'));
  assert.match(sonMesaj(giden).metin, /konu/i);
});

test('yapay zekâ biçime uymazsa ham metin gösterilir ve yeniden yazma önerilir', async () => {
  const { bot, giden } = kur({ yazarCevap: 'Bir şeyler ters gitti.' });
  await bot.isle(mesajGuncellemesi('/senaryo kahve'));
  const m = sonMesaj(giden);
  assert.match(m.metin, /biçim/i);
  assert.ok(dugmeVerileri(m).some(v => v.startsWith('yeni:')));
  assert.ok(!dugmeVerileri(m).some(v => v.startsWith('video:')));
});

test('yapay zekâ hata verirse kullanıcıya açıkça söylenir', async () => {
  const { bot, giden } = kur({ yazarCevap: new Error('hiçbiri çalışmadı') });
  await bot.isle(mesajGuncellemesi('/senaryo kahve'));
  assert.match(sonMesaj(giden).metin, /yazılamadı/i);
});

test('video düğmesi videoyu üretir, Telegram\'a gönderir ve YouTube düğmesi koyar', async () => {
  const { bot, giden, uretilen } = kur();
  await bot.isle(mesajGuncellemesi('/senaryo kahve'));
  const id = dugmeVerileri(sonMesaj(giden)).find(v => v.startsWith('video:')).split(':')[1];
  await bot.isle(geriDonus(`video:${id}`));
  assert.equal(uretilen.length, 1);
  const video = giden.find(g => g.tur === 'video');
  assert.equal(video.dosya, `/cikti/${id}/video.mp4`);
  assert.ok(dugmeVerileri(sonMesaj(giden)).includes(`yukle:${id}`));
});

test('YouTube ayarlı değilse yükleme düğmesi çıkmaz', async () => {
  const { bot, giden } = kur({ youtubeHazir: false });
  await bot.isle(mesajGuncellemesi('/senaryo kahve'));
  const id = dugmeVerileri(sonMesaj(giden)).find(v => v.startsWith('video:')).split(':')[1];
  await bot.isle(geriDonus(`video:${id}`));
  assert.ok(!dugmeVerileri(sonMesaj(giden)).some(v => v.startsWith('yukle:')));
});

test('yükle düğmesi videoyu başlık, açıklama ve etiketlerle YouTube\'a yükler', async () => {
  const { bot, giden, yuklenen } = kur();
  await bot.isle(mesajGuncellemesi('/senaryo kahve'));
  const id = dugmeVerileri(sonMesaj(giden)).find(v => v.startsWith('video:')).split(':')[1];
  await bot.isle(geriDonus(`video:${id}`));
  await bot.isle(geriDonus(`yukle:${id}`));
  assert.equal(yuklenen[0].m.baslik, 'Deneme başlık');
  assert.deepEqual(yuklenen[0].m.etiketler, ['a', 'b']);
  assert.equal(yuklenen[0].m.gizlilik, 'private');
  assert.match(sonMesaj(giden).metin, /youtu\.be\/V1/);
});

test('aynı video iki kez yüklenmez', async () => {
  const { bot, giden, yuklenen } = kur();
  await bot.isle(mesajGuncellemesi('/senaryo kahve'));
  const id = dugmeVerileri(sonMesaj(giden)).find(v => v.startsWith('video:')).split(':')[1];
  await bot.isle(geriDonus(`video:${id}`));
  await bot.isle(geriDonus(`yukle:${id}`));
  await bot.isle(geriDonus(`yukle:${id}`));
  assert.equal(yuklenen.length, 1);
});

test('yeniden yaz düğmesi aynı konuyla yeni senaryo yazar, iptal taslağı siler', async () => {
  const { bot, giden, yazilanIstemler } = kur();
  await bot.isle(mesajGuncellemesi('/senaryo kahve'));
  const veriler = dugmeVerileri(sonMesaj(giden));
  const id = veriler[0].split(':')[1];
  await bot.isle(geriDonus(`yeni:${id}`));
  assert.equal(yazilanIstemler.length, 2);
  assert.match(yazilanIstemler[1], /kahve/);
  await bot.isle(geriDonus(`iptal:${id}`));
  await bot.isle(geriDonus(`video:${id}`));
  assert.ok(giden.some(g => g.tur === 'cevapla' && /artık yok/.test(g.metin ?? '')));
});

test('bir iş sürerken gelen yeni istek bekletilmez, meşgul denir', async () => {
  const giden = [];
  let birak;
  const kilit = new Promise(r => { birak = r; });
  const tg ={ mesaj: async (c, m, d) => { giden.push({ tur: 'mesaj', metin: m, dugmeler: d }); return { message_id: 1 }; }, duzenle: async (c, i, m, d) => { giden.push({ tur: 'duzenle', metin: m, dugmeler: d }); }, cevapla: async () => {}, yaziyor: async () => {}, videoGonder: async () => {} };
  const b = botKur({ tg, sahipId: SAHIP, yazar: { yaz: async () => { await kilit; return { metin: SENARYO, yazan: 'claude' }; } }, uretici: { hazir: async () => true, uret: async () => 'v' }, youtube: { hazir: () => false }, ciktiKlasoru: '/c', ayar: { sureSn: 50, gizlilik: 'private' }, durumBilgisi: async () => '' });
  const ilk = b.isle(mesajGuncellemesi('/senaryo bir'));
  await new Promise(r => setTimeout(r, 5));
  await b.isle(mesajGuncellemesi('/senaryo iki'));
  assert.ok(giden.some(g => /başka bir iş/.test(g.metin)));
  birak();
  await ilk;
});

test('/durum ve /yardim cevap verir', async () => {
  const { bot, giden } = kur();
  await bot.isle(mesajGuncellemesi('/durum'));
  assert.equal(sonMesaj(giden).metin, 'durum');
  await bot.isle(mesajGuncellemesi('/yardim'));
  assert.match(sonMesaj(giden).metin, /senaryo/);
});
