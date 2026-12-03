// Dış program çalıştırır (claude, ffmpeg, edge-tts...). Kullanıcı metni hiçbir zaman kabuk (shell)
// komutuna yazılmaz: ya stdin'den ya da ayrı bir argüman olarak verilir.
import { spawn } from 'node:child_process';

export function komutCalistir(komut, args = [], girdi = null, { zamanAsimiMs = 180_000, cwd, kabuk = false } = {}) {
  return new Promise((coz, reddet) => {
    // Windows'ta npm ile kurulan araçlar (.cmd) ancak kabukla açılır; o durumda argümanlar sabit ve güvenlidir.
    const cocuk = kabuk
      ? spawn([komut, ...args].join(' '), { cwd, shell: true, windowsHide: true })
      : spawn(komut, args, { cwd, windowsHide: true });
    let cikti = '';
    let hata = '';
    const zamanlayici = setTimeout(() => {
      cocuk.kill('SIGKILL');
      reddet(new Error(`${komut} ${Math.round(zamanAsimiMs / 1000)} saniyede bitmedi`));
    }, zamanAsimiMs);
    cocuk.stdout.on('data', d => { cikti += d; });
    cocuk.stderr.on('data', d => { hata += d; });
    cocuk.on('error', e => { clearTimeout(zamanlayici); reddet(new Error(`${komut} çalıştırılamadı: ${e.code ?? e.message}`)); });
    cocuk.on('close', kod => {
      clearTimeout(zamanlayici);
      if (kod === 0) coz(cikti);
      else reddet(new Error(`${komut} hata verdi (çıkış ${kod}): ${hata.trim().split('\n').slice(-3).join(' ').slice(0, 300)}`));
    });
    cocuk.stdin.on('error', () => {});
    if (girdi != null) cocuk.stdin.write(girdi);
    cocuk.stdin.end();
  });
}

export async function varMi(komut, args = ['--version'], secenek = {}) {
  try {
    await komutCalistir(komut, args, null, { zamanAsimiMs: 20_000, ...secenek });
    return true;
  } catch {
    return false;
  }
}
