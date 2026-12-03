// Gerçek ffmpeg ile kısa bir video üretir (ffmpeg yoksa atlanır). Ses kapalı: internet gerekmez.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ureticiKur, varsayilanYaziTipi } from '../src/video.mjs';
import { komutCalistir, varMi } from '../src/komut.mjs';

const ffmpegVar = await varMi('ffmpeg', ['-version']);
const yaziTipiVar = fs.existsSync(varsayilanYaziTipi());

test('senaryodan dikey video üretilir (Türkçe harf ve kesme işaretiyle)', { skip: !(ffmpegVar && yaziTipiVar) && 'ffmpeg ya da yazı tipi yok', timeout: 120_000 }, async () => {
  const klasor = fs.mkdtempSync(path.join(os.tmpdir(), 'video-testi-'));
  const uretici = ureticiKur({ ses: { tur: 'yok' }, altYazi: '@hesabim' });
  assert.equal(await uretici.hazir(), true);
  const video = await uretici.uret({
    baslik: 'Deneme',
    sahneler: [
      { yazi: "Çağrı'nın şöyle güzel ölçüsü", ses: 'bir iki üç dört beş altı' },
      { yazi: 'İkinci sahne', ses: 'yedi sekiz dokuz on' },
    ],
  }, klasor);
  assert.ok(fs.statSync(video).size > 10_000);
  const bilgi = await komutCalistir('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', video]);
  const j = JSON.parse(bilgi);
  const goruntu = j.streams.find(s => s.width);
  assert.equal(goruntu.width, 1080);
  assert.equal(goruntu.height, 1920);
  assert.ok(Math.abs(parseFloat(j.format.duration) - 5.0) < 0.5, `süre ${j.format.duration}`);
  fs.rmSync(klasor, { recursive: true, force: true });
});
