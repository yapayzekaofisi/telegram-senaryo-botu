import { test } from 'node:test';
import assert from 'node:assert/strict';
import { komutCoz } from '../src/komutlar.mjs';
import { istem, senaryoCoz, senaryoMetni, mesajBol, satirSar, sureTahmini } from '../src/senaryo.mjs';

test('komutları ve bot adı ekli komutları çözer', () => {
  assert.deepEqual(komutCoz('/senaryo yapay zeka ile mobilya'), { komut: 'senaryo', arg: 'yapay zeka ile mobilya' });
  assert.deepEqual(komutCoz('/senaryo@OrnekBot  kahve  '), { komut: 'senaryo', arg: 'kahve' });
  assert.deepEqual(komutCoz('/start'), { komut: 'start', arg: '' });
  assert.deepEqual(komutCoz('/DURUM'), { komut: 'durum', arg: '' });
});

test('komutsuz metin senaryo konusu sayılır, boş metin yok sayılır', () => {
  assert.deepEqual(komutCoz('Evde ekmek mayalamak'), { komut: 'senaryo', arg: 'Evde ekmek mayalamak' });
  assert.equal(komutCoz('   '), null);
  assert.equal(komutCoz(undefined), null);
});

test('istem konuyu ve kesin cevap biçimini içerir', () => {
  const i = istem('akıllı ev', { sureSn: 50 });
  assert.match(i, /akıllı ev/);
  assert.match(i, /BAŞLIK:/);
  assert.match(i, /SAHNE:/);
  assert.match(i, /SES:/);
  assert.match(i, /50/);
});

const ORNEK = `Tabii, işte senaryo:
**BAŞLIK:** Telefonla bilgisayarı yönetmek
AÇIKLAMA: Ücretsiz bir uygulamayla bilgisayarına her yerden bağlan.
ETİKETLER: #teknoloji, tailscale, uzaktan erişim
SAHNE 1: Ofisim cebimde
SES: Bilgisayarımı telefondan yönetiyorum.
SAHNE 2: Ücretsiz
SES: Üstelik bunun için para ödemiyorum.

SAHNE 3: Takip et
SES: Devamı için takip et.`;

test('yapay zekânın cevabını başlık, açıklama, etiket ve sahnelere ayırır', () => {
  const s = senaryoCoz(ORNEK);
  assert.equal(s.baslik, 'Telefonla bilgisayarı yönetmek');
  assert.equal(s.aciklama, 'Ücretsiz bir uygulamayla bilgisayarına her yerden bağlan.');
  assert.deepEqual(s.etiketler, ['teknoloji', 'tailscale', 'uzaktan erişim']);
  assert.equal(s.sahneler.length, 3);
  assert.deepEqual(s.sahneler[1], { yazi: 'Ücretsiz', ses: 'Üstelik bunun için para ödemiyorum.' });
});

test('ASCII yazılmış anahtarları da tanır', () => {
  const s = senaryoCoz('BASLIK: A\nACIKLAMA: B\nETIKETLER: c\nSAHNE: x\nSES: y\nSAHNE: z\nSES: w');
  assert.equal(s.baslik, 'A');
  assert.equal(s.sahneler.length, 2);
});

test('biçime uymayan cevapta null döner', () => {
  assert.equal(senaryoCoz('Üzgünüm, bunu yazamam.'), null);
  assert.equal(senaryoCoz('BAŞLIK: Tek\nSAHNE: a\nSES: b'), null, 'en az iki sahne gerekir');
  assert.equal(senaryoCoz(''), null);
});

test('başlık YouTube sınırı olan 100 karaktere kısaltılır', () => {
  const s = senaryoCoz(`BAŞLIK: ${'u'.repeat(150)}\nSAHNE: a\nSES: b\nSAHNE: c\nSES: d`);
  assert.equal(s.baslik.length, 100);
});

test('senaryo okunur Telegram mesajına çevrilir', () => {
  const m = senaryoMetni(senaryoCoz(ORNEK), 'claude');
  assert.match(m, /^🎬 Telefonla bilgisayarı yönetmek/);
  assert.match(m, /claude/);
  assert.match(m, /1\) Ofisim cebimde/);
  assert.match(m, /#teknoloji #tailscale #uzaktanerişim/);
});

test('uzun mesaj satır sınırından 4000 karakterlik parçalara bölünür', () => {
  const uzun = Array.from({ length: 300 }, (_, i) => `satır ${i} ${'x'.repeat(20)}`).join('\n');
  const parcalar = mesajBol(uzun, 4000);
  assert.ok(parcalar.length > 1);
  assert.ok(parcalar.every(p => p.length <= 4000));
  assert.equal(parcalar.join('\n'), uzun);
});

test('satırSar kelimeleri bölmeden sarar, çok uzun kelimeyi keser', () => {
  assert.deepEqual(satirSar('Bilgisayarımı telefondan yönetiyorum', 14), ['Bilgisayarımı', 'telefondan', 'yönetiyorum']);
  assert.deepEqual(satirSar('kısa yazı', 14), ['kısa yazı']);
  assert.deepEqual(satirSar('abcdefghijklmnopqrstuvwxyz', 10), ['abcdefghij', 'klmnopqrst', 'uvwxyz']);
});

test('süre tahmini kelime sayısından hesaplanır', () => {
  assert.equal(sureTahmini('bir iki üç dört beş'), 2.5, 'en az 2,5 sn');
  assert.equal(sureTahmini(Array(25).fill('kelime').join(' ')), 10);
});
