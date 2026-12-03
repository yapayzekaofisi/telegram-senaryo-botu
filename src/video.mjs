// Senaryodan dikey (1080x1920) video: her sahne için seslendirme + ortalanmış ekran yazısı,
// sonra sahneler uç uca eklenir. Sadece ffmpeg ve isteğe bağlı edge-tts gerekir. Müzik yok.
import fs from 'node:fs';
import path from 'node:path';
import { komutCalistir, varMi } from './komut.mjs';
import { satirSar, sureTahmini } from './senaryo.mjs';

const GENISLIK = 1080;
const YUKSEKLIK = 1920;
const ZEMIN = '0x16181b';
const VURGU = '0xE2C58F';

// ffmpeg süzgeç (filter) içinde dosya yolu: tek tırnak içinde, ':' kaçışlı, ters bölü yerine düz bölü.
export function ffYol(p) {
  return "'" + String(p).replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "'\\''") + "'";
}

export function sahneFiltresi({ satirDosyalari, yaziTipi, altYaziDosyasi, yukseklik = YUKSEKLIK, punto = 92 }) {
  const satirBoyu = Math.round(punto * 1.3);
  const ust = Math.round((yukseklik - satirDosyalari.length * satirBoyu) / 2);
  const parcalar = [`drawbox=x=(iw-140)/2:y=${ust - 70}:w=140:h=10:color=${VURGU}:t=fill`];
  satirDosyalari.forEach((d, i) => {
    parcalar.push(`drawtext=fontfile=${ffYol(yaziTipi)}:textfile=${ffYol(d)}:fontsize=${punto}:fontcolor=white:x=(w-text_w)/2:y=${ust + i * satirBoyu}`);
  });
  if (altYaziDosyasi) {
    parcalar.push(`drawtext=fontfile=${ffYol(yaziTipi)}:textfile=${ffYol(altYaziDosyasi)}:fontsize=44:fontcolor=${VURGU}:x=(w-text_w)/2:y=h-260`);
  }
  return parcalar.join(',');
}

export function varsayilanYaziTipi() {
  const adaylar = process.platform === 'win32'
    ? ['C:/Windows/Fonts/segoeuib.ttf', 'C:/Windows/Fonts/arialbd.ttf', 'C:/Windows/Fonts/arial.ttf']
    : process.platform === 'darwin'
      ? ['/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/Library/Fonts/Arial Bold.ttf']
      : ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/TTF/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf'];
  return adaylar.find(a => fs.existsSync(a)) ?? adaylar[0];
}

export function ureticiKur({ ffmpeg = 'ffmpeg', ffprobe = 'ffprobe', ses = { tur: 'edge-tts', komut: 'edge-tts', ad: 'tr-TR-AhmetNeural' }, yaziTipi = varsayilanYaziTipi(), altYazi = '', calistir = komutCalistir } = {}) {
  const sesVar = ses?.tur === 'edge-tts';

  async function sesUret(metin, hedef) {
    await calistir(ses.komut, ['--voice', ses.ad, '--text', metin, '--write-media', hedef], null, { zamanAsimiMs: 120_000 });
    const sure = parseFloat(await calistir(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', hedef]));
    if (!(sure > 0)) throw new Error('seslendirmenin süresi okunamadı');
    return sure + 0.35;
  }

  return {
    sesVar,
    async hazir() {
      if (!fs.existsSync(yaziTipi)) return false;
      if (!(await varMi(ffmpeg, ['-version']))) return false;
      return sesVar ? varMi(ses.komut, ['--version']) : true;
    },
    async uret(senaryo, klasor) {
      fs.mkdirSync(klasor, { recursive: true });
      let altYaziDosyasi = null;
      if (altYazi) {
        altYaziDosyasi = path.join(klasor, 'alt.txt');
        fs.writeFileSync(altYaziDosyasi, altYazi);
      }
      const parcalar = [];
      for (const [i, sahne] of senaryo.sahneler.entries()) {
        const satirlar = satirSar(sahne.yazi || ' ', 16).slice(0, 4);
        const satirDosyalari = satirlar.map((s, j) => {
          const d = path.join(klasor, `s${i}-${j}.txt`);
          fs.writeFileSync(d, s);
          return d;
        });
        const sesDosyasi = path.join(klasor, `s${i}.mp3`);
        const sure = sesVar ? await sesUret(sahne.ses, sesDosyasi) : sureTahmini(sahne.ses);
        const parca = path.join(klasor, `p${i}.mp4`);
        const sesGirdisi = sesVar ? ['-i', sesDosyasi] : ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono'];
        await calistir(ffmpeg, [
          '-y', '-v', 'error',
          '-f', 'lavfi', '-i', `color=c=${ZEMIN}:s=${GENISLIK}x${YUKSEKLIK}:r=30:d=${sure.toFixed(2)}`,
          ...sesGirdisi,
          '-vf', sahneFiltresi({ satirDosyalari, yaziTipi, altYaziDosyasi }),
          '-af', 'apad', '-t', sure.toFixed(2),
          '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p',
          '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '1',
          parca,
        ], null, { zamanAsimiMs: 300_000 });
        parcalar.push(parca);
      }
      const liste = path.join(klasor, 'liste.txt');
      fs.writeFileSync(liste, parcalar.map(p => `file '${path.basename(p)}'`).join('\n') + '\n');
      const video = path.join(klasor, 'video.mp4');
      await calistir(ffmpeg, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', liste, '-c', 'copy', '-movflags', '+faststart', video], null, { zamanAsimiMs: 300_000 });
      return video;
    },
  };
}
