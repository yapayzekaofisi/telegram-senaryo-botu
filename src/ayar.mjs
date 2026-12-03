// .env dosyasını okur: KEY=deger satırları; # ile başlayan satır yorumdur.
export function envCoz(metin) {
  const sonuc = {};
  for (const satir of String(metin).split(/\r?\n/)) {
    if (satir.trim().startsWith('#')) continue;
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(satir);
    if (!m) continue;
    let deger = m[2];
    if (/^(['"]).*\1$/.test(deger)) deger = deger.slice(1, -1);
    sonuc[m[1]] = deger;
  }
  return sonuc;
}
