// Senaryoyu bilgisayarda kurulu bir yapay zekâ komut satırı aracına yazdırır.
// Sırayla dener: biri hata verirse ya da boş dönerse sıradakine geçer (ör. Claude kotası dolunca Codex).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { komutCalistir, varMi } from './komut.mjs';

// İstem her araca stdin'den verilir.
export const YAZARLAR = {
  claude: { komut: 'claude', args: () => ['-p', '--output-format', 'text'] },
  codex: { komut: 'codex', args: () => ['exec', '--skip-git-repo-check', '-'] },
  gemini: { komut: 'gemini', args: () => [] },
  ollama: { komut: 'ollama', args: a => ['run', a.ollamaModeli] },
};

export function yazarKur({ sira = ['claude', 'codex', 'gemini', 'ollama'], calistir = komutCalistir, ollamaModeli = 'llama3.1', zamanAsimiMs = 240_000 } = {}) {
  for (const ad of sira) if (!YAZARLAR[ad]) throw new Error(`bilinmeyen yazar: ${ad} (seçenekler: ${Object.keys(YAZARLAR).join(', ')})`);
  if (!/^[\w.:/-]+$/.test(ollamaModeli)) throw new Error('OLLAMA_MODELI geçersiz');
  const ayar = { ollamaModeli };
  const kabuk = process.platform === 'win32';

  return {
    sira,
    async yaz(istem) {
      const hatalar = [];
      // Araçlar boş bir geçici klasörde çalışır; projenin dosyalarına erişmezler.
      const klasor = fs.mkdtempSync(path.join(os.tmpdir(), 'senaryo-'));
      try {
        for (const ad of sira) {
          const y = YAZARLAR[ad];
          try {
            const metin = String(await calistir(y.komut, y.args(ayar), istem, { zamanAsimiMs, cwd: klasor, kabuk }));
            if (metin.trim()) return { metin: metin.trim(), yazan: ad };
            hatalar.push(`${ad}: boş cevap`);
          } catch (e) {
            hatalar.push(`${ad}: ${e.message}`);
          }
        }
      } finally {
        fs.rmSync(klasor, { recursive: true, force: true });
      }
      throw new Error(`Hiçbir yapay zekâ cevap vermedi.\n${hatalar.join('\n')}`);
    },
    async musaitler() {
      const sonuc = {};
      for (const ad of sira) sonuc[ad] = await varMi(YAZARLAR[ad].komut, ad === 'ollama' ? ['list'] : ['--version'], { kabuk });
      return sonuc;
    },
  };
}
