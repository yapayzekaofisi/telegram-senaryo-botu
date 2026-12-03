// Senaryo istemi (prompt), yapay zekâ cevabını ayrıştırma ve Telegram için metin biçimlendirme.
// Hepsi saf işlevler.

const HARF = { ı: 'i', ş: 's', ğ: 'g', ü: 'u', ö: 'o', ç: 'c', İ: 'i' };
const sade = s => String(s).toLocaleLowerCase('tr-TR').replace(/[ışğüöçİ]/g, h => HARF[h] ?? h);

export function istem(konu, { sureSn = 50 } = {}) {
  const kelime = Math.round(sureSn * 2.5);
  return [
    'Sen deneyimli bir YouTube Shorts senaristisin.',
    `Konu: "${konu}"`,
    '',
    'Kurallar:',
    `- Türkçe, samimi sohbet dilinde, yaklaşık ${sureSn} saniyelik (${kelime - 15}-${kelime + 10} kelime) dikey video.`,
    '- İlk cümle merak uyandırsın. Son cümle izleyiciyi bir şey yapmaya çağırsın.',
    '- 5 ile 8 sahne. Her sahnede ekranda en fazla 6 kelimelik kısa bir yazı ve o sahnenin seslendirme metni olsun.',
    '- Sadece seslendirme metni yaz; müzik ya da ses efekti önerme.',
    '- Emin olmadığın rakam, tarih ya da kaynak uydurma.',
    '',
    'Cevabı SADECE şu biçimde ver, öncesine ya da sonrasına hiçbir şey yazma:',
    'BAŞLIK: <en fazla 70 karakter>',
    'AÇIKLAMA: <2-3 cümle>',
    'ETİKETLER: <virgülle ayrılmış 5-8 etiket>',
    'SAHNE: <ekran yazısı>',
    'SES: <seslendirme metni>',
    'SAHNE: <ekran yazısı>',
    'SES: <seslendirme metni>',
    '(sahneler böyle devam eder)',
  ].join('\n');
}

const ANAHTAR = /^\s*[-*#>\s]*\**\s*([A-Za-zÇĞİÖŞÜçğıöşü]+)(?:\s*\d+)?\s*\**\s*[:：]\s*\**\s*(.*)$/;

export function senaryoCoz(metin) {
  if (typeof metin !== 'string' || !metin.trim()) return null;
  const s = { baslik: '', aciklama: '', etiketler: [], sahneler: [] };
  let son = null;
  for (const satir of metin.split(/\r?\n/)) {
    const temiz = satir.replace(/\*\*/g, '').trim();
    const m = ANAHTAR.exec(temiz);
    const anahtar = m ? sade(m[1]) : null;
    const deger = m ? m[2].trim() : temiz;
    if (anahtar === 'baslik') { s.baslik = deger; son = 'baslik'; }
    else if (anahtar === 'aciklama') { s.aciklama = deger; son = 'aciklama'; }
    else if (anahtar === 'etiketler' || anahtar === 'etiket') {
      s.etiketler = deger.split(/[,،]/).map(e => e.replace(/^#/, '').trim()).filter(Boolean);
      son = 'etiketler';
    } else if (anahtar === 'sahne') { s.sahneler.push({ yazi: deger, ses: '' }); son = 'sahne'; }
    else if (anahtar === 'ses') {
      if (!s.sahneler.length || s.sahneler.at(-1).ses) s.sahneler.push({ yazi: '', ses: '' });
      s.sahneler.at(-1).ses = deger;
      son = 'ses';
    } else if (temiz && son === 'aciklama') s.aciklama += ` ${temiz}`;
    else if (temiz && son === 'ses') s.sahneler.at(-1).ses += ` ${temiz}`;
  }
  s.sahneler = s.sahneler.filter(x => x.ses);
  if (!s.baslik || s.sahneler.length < 2) return null;
  s.baslik = [...s.baslik].slice(0, 100).join('');
  return s;
}

export function sureTahmini(metin) {
  const kelime = String(metin).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2.5, kelime / 2.5);
}

export const etiketMetni = etiketler => etiketler.map(e => '#' + e.replace(/\s+/g, '')).join(' ');

export function senaryoMetni(s, yazan) {
  const sure = Math.round(s.sahneler.reduce((t, x) => t + sureTahmini(x.ses), 0));
  const satirlar = [`🎬 ${s.baslik}`, `(${yazan} yazdı · ${s.sahneler.length} sahne · ~${sure} sn)`, ''];
  s.sahneler.forEach((x, i) => {
    satirlar.push(`${i + 1}) ${x.yazi || '…'}`, `   🎙 ${x.ses}`);
  });
  if (s.aciklama) satirlar.push('', s.aciklama);
  if (s.etiketler.length) satirlar.push('', etiketMetni(s.etiketler));
  return satirlar.join('\n');
}

export function mesajBol(metin, sinir = 4000) {
  const parcalar = [];
  let simdiki = null;
  for (const satir of String(metin).split('\n')) {
    const kisimlar = satir.length > sinir ? satir.match(new RegExp(`[\\s\\S]{1,${sinir}}`, 'g')) : [satir];
    for (const k of kisimlar) {
      if (simdiki === null) simdiki = k;
      else if (simdiki.length + 1 + k.length > sinir) { parcalar.push(simdiki); simdiki = k; }
      else simdiki += '\n' + k;
    }
  }
  if (simdiki !== null) parcalar.push(simdiki);
  return parcalar;
}

export function satirSar(metin, genislik) {
  const satirlar = [];
  let simdiki = '';
  for (const kelime of String(metin).trim().split(/\s+/).filter(Boolean)) {
    const harfler = [...kelime];
    if (harfler.length > genislik) {
      if (simdiki) satirlar.push(simdiki);
      for (let i = 0; i < harfler.length; i += genislik) satirlar.push(harfler.slice(i, i + genislik).join(''));
      simdiki = satirlar.pop();
      continue;
    }
    const aday = simdiki ? `${simdiki} ${kelime}` : kelime;
    if ([...aday].length > genislik) {
      satirlar.push(simdiki);
      simdiki = kelime;
    } else simdiki = aday;
  }
  if (simdiki) satirlar.push(simdiki);
  return satirlar;
}
