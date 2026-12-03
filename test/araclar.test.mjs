import { test } from 'node:test';
import assert from 'node:assert/strict';
import { yazarKur, YAZARLAR } from '../src/yazar.mjs';
import { ffYol, sahneFiltresi } from '../src/video.mjs';
import { telegramKur, TelegramHatasi } from '../src/telegram.mjs';
import { youtubeKur, girisAdresi } from '../src/youtube.mjs';

// ---------- yazar (yapay zekâ komut satırı araçları) ----------
function sahteCalistir(sonuclar) {
  const cagrilar = [];
  const fn = async (komut, args, girdi) => {
    cagrilar.push({ komut, args, girdi });
    const s = sonuclar[komut];
    if (s instanceof Error) throw s;
    return s ?? '';
  };
  fn.cagrilar = cagrilar;
  return fn;
}

test('ilk çalışan yapay zekânın cevabı döner ve istem stdin ile verilir', async () => {
  const calistir = sahteCalistir({ claude: 'BAŞLIK: x' });
  const yazar = yazarKur({ sira: ['claude', 'codex'], calistir });
  assert.deepEqual(await yazar.yaz('istem'), { metin: 'BAŞLIK: x', yazan: 'claude' });
  assert.equal(calistir.cagrilar.length, 1);
  assert.equal(calistir.cagrilar[0].girdi, 'istem');
  assert.ok(!calistir.cagrilar[0].args.includes('istem'), 'istem komut satırına yazılmaz');
});

test('hata veren ya da boş dönen yapay zekâ atlanır, sıradakine geçilir', async () => {
  const calistir = sahteCalistir({ claude: new Error('kota doldu'), codex: '   ', gemini: 'senaryo' });
  const yazar = yazarKur({ sira: ['claude', 'codex', 'gemini'], calistir });
  assert.deepEqual(await yazar.yaz('i'), { metin: 'senaryo', yazan: 'gemini' });
  assert.deepEqual(calistir.cagrilar.map(c => c.komut), ['claude', 'codex', 'gemini']);
});

test('hepsi başarısızsa sebepleriyle hata fırlatılır', async () => {
  const yazar = yazarKur({ sira: ['claude', 'ollama'], calistir: sahteCalistir({ claude: new Error('yok'), ollama: new Error('kapalı') }) });
  await assert.rejects(yazar.yaz('i'), /claude: yok.*ollama: kapalı/s);
});

test('ollama modeli ayardan gelir, bilinmeyen yazar adı reddedilir', async () => {
  const calistir = sahteCalistir({ ollama: 'ok' });
  await yazarKur({ sira: ['ollama'], calistir, ollamaModeli: 'qwen3' }).yaz('i');
  assert.deepEqual(calistir.cagrilar[0].args, ['run', 'qwen3']);
  assert.throws(() => yazarKur({ sira: ['bilinmeyen'], calistir }), /bilinmeyen/);
  for (const ad of ['claude', 'codex', 'gemini', 'ollama']) assert.ok(YAZARLAR[ad], ad);
});

// ---------- video ----------
test('ffmpeg süzgeci için yol kaçışı yapılır', () => {
  assert.equal(ffYol('C:\\Windows\\Fonts\\arial.ttf'), "'C\\:/Windows/Fonts/arial.ttf'");
  assert.equal(ffYol("/tmp/it's.txt"), "'/tmp/it'\\''s.txt'");
});

test('sahne süzgeci her satırı ortalar ve alt yazıyı ekler', () => {
  const f = sahneFiltresi({ satirDosyalari: ['/t/a.txt', '/t/b.txt'], yaziTipi: '/f/x.ttf', altYaziDosyasi: '/t/alt.txt', yukseklik: 1920 });
  assert.equal((f.match(/drawtext=/g) || []).length, 3);
  assert.match(f, /x=\(w-text_w\)\/2/);
  assert.match(f, /textfile='\/t\/a\.txt'/);
  assert.match(f, /textfile='\/t\/alt\.txt'/);
});

// ---------- telegram ----------
function sahteFetch(cevaplar = []) {
  const istekler = [];
  const fn = async (url, s = {}) => {
    istekler.push({ url: String(url), method: s.method ?? 'GET', headers: s.headers ?? {}, body: s.body });
    const c = cevaplar.shift() ?? { durum: 200, govde: { ok: true, result: {} } };
    return { ok: c.durum < 300, status: c.durum, headers: new Map(Object.entries(c.basliklar ?? {})), json: async () => c.govde };
  };
  fn.istekler = istekler;
  return fn;
}

test('Telegram mesajı düğmelerle gönderilir, anahtar adresin içinde kalır', async () => {
  const fetch = sahteFetch([{ durum: 200, govde: { ok: true, result: { message_id: 7 } } }]);
  const tg = telegramKur({ anahtar: '123:ABC', fetch });
  const m = await tg.mesaj(42, 'merhaba', [[{ metin: 'Tamam', veri: 'ok:1' }]]);
  assert.equal(m.message_id, 7);
  assert.equal(fetch.istekler[0].url, 'https://api.telegram.org/bot123:ABC/sendMessage');
  assert.deepEqual(JSON.parse(fetch.istekler[0].body), {
    chat_id: 42, text: 'merhaba', disable_web_page_preview: true,
    reply_markup: { inline_keyboard: [[{ text: 'Tamam', callback_data: 'ok:1' }]] },
  });
});

test('Telegram hata verirse TelegramHatasi fırlatılır', async () => {
  const fetch = sahteFetch([{ durum: 400, govde: { ok: false, error_code: 400, description: 'Bad Request' } }]);
  const tg = telegramKur({ anahtar: 'x', fetch });
  await assert.rejects(tg.mesaj(1, 'a'), e => e instanceof TelegramHatasi && e.kod === 400);
});

test('güncellemeler uzun yoklama ile ve kaldığı yerden istenir', async () => {
  const fetch = sahteFetch([{ durum: 200, govde: { ok: true, result: [{ update_id: 5 }] } }]);
  const tg = telegramKur({ anahtar: 'x', fetch });
  assert.deepEqual(await tg.guncellemeler(5, 30), [{ update_id: 5 }]);
  assert.deepEqual(JSON.parse(fetch.istekler[0].body), { offset: 5, timeout: 30, allowed_updates: ['message', 'callback_query'] });
});

// ---------- youtube ----------
test('giriş adresi yükleme iznini ve PKCE kodunu içerir', () => {
  const u = new URL(girisAdresi({ istemciKimligi: 'CID', donusAdresi: 'http://127.0.0.1:5000', durum: 'D', kodSorusu: 'CH' }));
  assert.equal(u.origin + u.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.equal(u.searchParams.get('scope'), 'https://www.googleapis.com/auth/youtube.upload');
  assert.equal(u.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(u.searchParams.get('access_type'), 'offline');
});

test('YouTube yüklemesi: jeton yenileme, yükleme oturumu, dosya gönderimi', async () => {
  const fetch = sahteFetch([
    { durum: 200, govde: { access_token: 'AT' } },
    { durum: 200, govde: {}, basliklar: { location: 'https://upload.example/oturum1' } },
    { durum: 200, govde: { id: 'VID123' } },
  ]);
  const yt = youtubeKur({ istemci: { client_id: 'CID', client_secret: 'CS' }, yenilemeJetonu: 'RT', fetch, dosyaOku: async () => Buffer.from('video') });
  const r = await yt.yukle('/v.mp4', { baslik: 'B', aciklama: 'A', etiketler: ['t'], gizlilik: 'private' });
  assert.deepEqual(r, { id: 'VID123', adres: 'https://youtu.be/VID123' });
  const [jeton, oturum, gonderim] = fetch.istekler;
  assert.equal(jeton.url, 'https://oauth2.googleapis.com/token');
  assert.match(String(jeton.body), /grant_type=refresh_token/);
  assert.match(oturum.url, /uploadType=resumable/);
  const meta = JSON.parse(oturum.body);
  assert.equal(meta.snippet.title, 'B');
  assert.equal(meta.status.privacyStatus, 'private');
  assert.equal(meta.status.selfDeclaredMadeForKids, false);
  assert.equal(meta.status.containsSyntheticMedia, true);
  assert.equal(gonderim.url, 'https://upload.example/oturum1');
  assert.equal(gonderim.method, 'PUT');
});
