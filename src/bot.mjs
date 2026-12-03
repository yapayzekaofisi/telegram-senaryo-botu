// Botun akışı: konu → senaryo (düğmelerle) → video → YouTube. Sadece sahibine çalışır.
// Bağımlılıklar dışarıdan verilir; testte sahteleri kullanılır.
import { komutCoz, YARDIM } from './komutlar.mjs';
import { istem, senaryoCoz, senaryoMetni, mesajBol, etiketMetni } from './senaryo.mjs';

const kisalt = (s, n) => (String(s).length > n ? String(s).slice(0, n) + '…' : String(s));

export function botKur({ tg, sahipId, yazar, uretici, youtube, ciktiKlasoru, ayar, durumBilgisi, gunluk = () => {} }) {
  const taslaklar = new Map();
  const uyarilanlar = new Set();
  let sayac = 0;
  let mesgul = false;
  const yeniId = () => `${Date.now().toString(36).slice(-5)}${(++sayac).toString(36)}`;
  const klasorYolu = id => `${String(ciktiKlasoru).replace(/[\\/]+$/, '')}/${id}`;

  async function goster(chat, mesajId, metin, dugmeler) {
    const parcalar = mesajBol(metin);
    await tg.duzenle(chat, mesajId, parcalar[0], parcalar.length === 1 ? dugmeler : undefined);
    for (const [i, p] of parcalar.slice(1).entries()) await tg.mesaj(chat, p, i === parcalar.length - 2 ? dugmeler : undefined);
  }

  async function senaryoYaz(chat, konu) {
    if (mesgul) return tg.mesaj(chat, 'Şu an başka bir iş yapıyorum, bitince tekrar yaz.');
    mesgul = true;
    try {
      const bekle = await tg.mesaj(chat, `✍️ "${kisalt(konu, 80)}" için senaryo yazıyorum…`);
      tg.yaziyor(chat).catch(() => {});
      let cevap;
      try {
        cevap = await yazar.yaz(istem(konu, ayar));
      } catch (e) {
        gunluk({ tur: 'hata', yer: 'yazar', hata: e.message });
        return tg.duzenle(chat, bekle.message_id, `Senaryo yazılamadı. /durum ile yapay zekâ araçlarını kontrol et.\n\n${kisalt(e.message, 700)}`);
      }
      const id = yeniId();
      const senaryo = senaryoCoz(cevap.metin);
      taslaklar.set(id, { konu, senaryo, yazan: cevap.yazan });
      gunluk({ tur: 'senaryo', id, yazan: cevap.yazan, gecerli: Boolean(senaryo) });
      const yeniden = { metin: '🔁 Yeniden yaz', veri: `yeni:${id}` };
      const iptal = { metin: '✖ İptal', veri: `iptal:${id}` };
      if (!senaryo) {
        return goster(chat, bekle.message_id, `Yapay zekânın (${cevap.yazan}) cevabı beklenen biçimde değil. Ham metin:\n\n${cevap.metin}`, [[yeniden, iptal]]);
      }
      return goster(chat, bekle.message_id, senaryoMetni(senaryo, cevap.yazan), [[{ metin: '🎬 Videoyu hazırla', veri: `video:${id}` }], [yeniden, iptal]]);
    } finally {
      mesgul = false;
    }
  }

  async function videoYap(cb, chat, id, t) {
    if (!t.senaryo) return tg.cevapla(cb.id, 'Bu taslakta video yapılacak sahne yok.');
    if (mesgul) return tg.cevapla(cb.id, 'Başka bir iş sürüyor, biraz sonra dene.');
    if (!(await uretici.hazir())) {
      await tg.cevapla(cb.id);
      return tg.mesaj(chat, 'Video için ffmpeg, yazı tipi ya da seslendirme aracı bulunamadı. /durum yaz.');
    }
    mesgul = true;
    try {
      await tg.cevapla(cb.id, 'Video hazırlanıyor');
      const durum = await tg.mesaj(chat, '🎙 Seslendirme ve video hazırlanıyor… (birkaç dakika sürebilir)');
      t.video = await uretici.uret(t.senaryo, klasorYolu(id));
      await tg.videoGonder(chat, t.video, t.senaryo.baslik);
      const bilgi = [`Başlık: ${t.senaryo.baslik}`, '', 'Açıklama:', t.senaryo.aciklama || '-', '', `Etiketler: ${etiketMetni(t.senaryo.etiketler) || '-'}`].join('\n');
      const yt = youtube.hazir();
      await tg.duzenle(chat, durum.message_id, `✅ Video hazır.\n\n${bilgi}${yt ? '' : '\n\nYouTube yüklemesi ayarlı değil; videoyu telefondan yükleyebilirsin.'}`,
        yt ? [[{ metin: '⬆️ YouTube\'a yükle', veri: `yukle:${id}` }]] : undefined);
      gunluk({ tur: 'video', id });
    } catch (e) {
      gunluk({ tur: 'hata', yer: 'video', hata: e.message });
      await tg.mesaj(chat, `Video hazırlanamadı: ${kisalt(e.message, 700)}`);
    } finally {
      mesgul = false;
    }
  }

  async function yukle(cb, chat, t) {
    if (!t.video) return tg.cevapla(cb.id, 'Önce videoyu hazırla.');
    if (t.yuklendi) return tg.cevapla(cb.id, `Bu video zaten yüklendi: ${t.yuklendi.adres}`);
    if (t.yukleniyor) return tg.cevapla(cb.id, 'Yükleniyor, bekle.');
    if (!youtube.hazir()) return tg.cevapla(cb.id, 'YouTube yüklemesi ayarlı değil.');
    t.yukleniyor = true;
    try {
      await tg.cevapla(cb.id, 'YouTube\'a yükleniyor');
      const aciklama = [t.senaryo.aciklama, etiketMetni(t.senaryo.etiketler)].filter(Boolean).join('\n\n');
      t.yuklendi = await youtube.yukle(t.video, { baslik: t.senaryo.baslik, aciklama, etiketler: t.senaryo.etiketler, gizlilik: ayar.gizlilik });
      const ad = { private: 'gizli', unlisted: 'liste dışı', public: 'herkese açık' }[ayar.gizlilik] ?? ayar.gizlilik;
      await tg.mesaj(chat, `⬆️ YouTube'a yüklendi (${ad}): ${t.yuklendi.adres}`);
      gunluk({ tur: 'yuklendi', video: t.yuklendi.id });
    } catch (e) {
      gunluk({ tur: 'hata', yer: 'youtube', hata: e.message });
      await tg.mesaj(chat, `YouTube'a yüklenemedi: ${kisalt(e.message, 700)}`);
    } finally {
      t.yukleniyor = false;
    }
  }

  async function mesajIsle(m) {
    const chat = m.chat?.id;
    const kimden = m.from?.id;
    if (!chat || !kimden) return;
    if (!sahipId) {
      return tg.mesaj(chat, `Telegram kimliğin: ${kimden}\nBu sayıyı .env dosyasındaki SAHIP_KIMLIGI satırına yaz ve botu yeniden başlat.`);
    }
    if (kimden !== sahipId) {
      if (!uyarilanlar.has(kimden)) {
        uyarilanlar.add(kimden);
        await tg.mesaj(chat, 'Bu bot özeldir.');
      }
      return;
    }
    const k = komutCoz(m.text);
    if (!k) return;
    if (k.komut === 'senaryo') {
      if (!k.arg) return tg.mesaj(chat, 'Konuyu yaz: /senaryo <konu> (ya da sadece konuyu yaz).');
      return senaryoYaz(chat, k.arg);
    }
    if (k.komut === 'durum') return tg.mesaj(chat, await durumBilgisi());
    if (k.komut === 'kimlik') return tg.mesaj(chat, `Telegram kimliğin: ${kimden}`);
    return tg.mesaj(chat, YARDIM);
  }

  async function geriDonusIsle(cb) {
    const chat = cb.message?.chat?.id;
    if (!sahipId || cb.from?.id !== sahipId || !chat) return tg.cevapla(cb.id);
    const [eylem, id] = String(cb.data ?? '').split(':');
    const t = taslaklar.get(id);
    if (!t) return tg.cevapla(cb.id, 'Bu taslak artık yok. Yeni bir konu yaz.');
    if (eylem === 'yeni') {
      await tg.cevapla(cb.id, 'Yeniden yazılıyor');
      return senaryoYaz(chat, t.konu);
    }
    if (eylem === 'iptal') {
      taslaklar.delete(id);
      await tg.cevapla(cb.id, 'İptal edildi');
      return tg.duzenle(chat, cb.message.message_id, 'İptal edildi.');
    }
    if (eylem === 'video') return videoYap(cb, chat, id, t);
    if (eylem === 'yukle') return yukle(cb, chat, t);
    return tg.cevapla(cb.id);
  }

  return {
    async isle(g) {
      if (g.message) return mesajIsle(g.message);
      if (g.callback_query) return geriDonusIsle(g.callback_query);
    },
  };
}
