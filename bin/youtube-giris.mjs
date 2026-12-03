#!/usr/bin/env node
// Bir kerelik YouTube izni: tarayıcıda Google hesabınla izin verirsin, yenileme jetonu
// veri/youtube-jeton.json dosyasına yazılır. Önce docs/YOUTUBE.md'deki adımları yap.
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { girisAdresi, koduJetonaCevir } from '../src/youtube.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const istemciYolu = process.argv[2] || path.join(KOK, 'veri', 'youtube-istemci.json');
const jetonYolu = path.join(KOK, 'veri', 'youtube-jeton.json');
if (!fs.existsSync(istemciYolu)) {
  console.error(`İstemci dosyası yok: ${istemciYolu}\nGoogle Cloud'dan indirdiğin JSON'u bu ada kaydet (docs/YOUTUBE.md).`);
  process.exit(1);
}
const dosya = JSON.parse(fs.readFileSync(istemciYolu, 'utf8'));
const istemci = dosya.installed ?? dosya.web;
if (!istemci?.client_id) {
  console.error('İstemci dosyası tanınmadı. "Masaüstü uygulaması" türünde OAuth istemcisi oluştur.');
  process.exit(1);
}

const b64 = b => b.toString('base64url');
const kodDogrulayici = b64(crypto.randomBytes(32));
const kodSorusu = b64(crypto.createHash('sha256').update(kodDogrulayici).digest());
const durum = b64(crypto.randomBytes(16));

const sunucu = http.createServer(async (istek, cevap) => {
  const u = new URL(istek.url, 'http://127.0.0.1');
  if (!u.searchParams.has('code') && !u.searchParams.has('error')) { cevap.writeHead(404); return cevap.end(); }
  const bitir = (metin, kod = 0) => {
    cevap.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    cevap.end(`<p style="font:18px sans-serif">${metin}</p>`);
    console.log(metin);
    sunucu.close();
    setTimeout(() => process.exit(kod), 300);
  };
  if (u.searchParams.get('state') !== durum) return bitir('Güvenlik kodu tutmadı, yeniden dene.', 1);
  if (u.searchParams.has('error')) return bitir(`İzin verilmedi: ${u.searchParams.get('error')}`, 1);
  try {
    const jeton = await koduJetonaCevir({ istemci, kod: u.searchParams.get('code'), donusAdresi: donus, kodDogrulayici });
    fs.mkdirSync(path.dirname(jetonYolu), { recursive: true });
    fs.writeFileSync(jetonYolu, JSON.stringify({ refresh_token: jeton }), { mode: 0o600 });
    bitir('Tamam! YouTube izni kaydedildi. Bu pencereyi kapatıp botu yeniden başlatabilirsin.');
  } catch (e) {
    bitir(`Hata: ${e.message}`, 1);
  }
});

let donus;
sunucu.listen(0, '127.0.0.1', () => {
  donus = `http://127.0.0.1:${sunucu.address().port}`;
  console.log('Bu adresi tarayıcıda aç ve YouTube kanalının bağlı olduğu Google hesabıyla izin ver:\n');
  console.log(girisAdresi({ istemciKimligi: istemci.client_id, donusAdresi: donus, durum, kodSorusu }));
  console.log('\n(10 dakika bekliyorum)');
});
setTimeout(() => { console.error('Süre doldu.'); process.exit(1); }, 10 * 60_000).unref();
