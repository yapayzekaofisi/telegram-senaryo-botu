// Telegram Bot API istemcisi (sadece botun kullandığı çağrılar). Anahtar adresin içinde gider;
// bu yüzden adresler hiçbir yere yazdırılmaz.
import fs from 'node:fs';
import path from 'node:path';

export class TelegramHatasi extends Error {
  constructor(mesaj, kod) {
    super(mesaj);
    this.name = 'TelegramHatasi';
    this.kod = kod;
  }
}

export function telegramKur({ anahtar, fetch = globalThis.fetch, taban = 'https://api.telegram.org' }) {
  async function sonuc(cevap) {
    const v = await cevap.json().catch(() => ({}));
    if (!v.ok) throw new TelegramHatasi(v.description ?? `HTTP ${cevap.status}`, v.error_code ?? cevap.status);
    return v.result;
  }
  const cagir = async (yontem, govde = {}) =>
    sonuc(await fetch(`${taban}/bot${anahtar}/${yontem}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) }));
  const klavye = d => (d?.length ? { inline_keyboard: d.map(sira => sira.map(b => ({ text: b.metin, callback_data: b.veri }))) } : undefined);

  return {
    ben: () => cagir('getMe'),
    guncellemeler: (offset, zamanAsimi = 50) => cagir('getUpdates', { offset, timeout: zamanAsimi, allowed_updates: ['message', 'callback_query'] }),
    mesaj: (chat, metin, dugmeler) => {
      const k = klavye(dugmeler);
      return cagir('sendMessage', { chat_id: chat, text: metin, disable_web_page_preview: true, ...(k ? { reply_markup: k } : {}) });
    },
    duzenle: (chat, mesajId, metin, dugmeler) =>
      cagir('editMessageText', { chat_id: chat, message_id: mesajId, text: metin, disable_web_page_preview: true, reply_markup: klavye(dugmeler) ?? { inline_keyboard: [] } }),
    cevapla: (id, metin) => cagir('answerCallbackQuery', { callback_query_id: id, ...(metin ? { text: metin } : {}) }),
    yaziyor: chat => cagir('sendChatAction', { chat_id: chat, action: 'typing' }),
    async videoGonder(chat, dosya, aciklama = '') {
      const fd = new FormData();
      fd.append('chat_id', String(chat));
      fd.append('caption', aciklama.slice(0, 1024));
      fd.append('supports_streaming', 'true');
      fd.append('video', new Blob([await fs.promises.readFile(dosya)], { type: 'video/mp4' }), path.basename(dosya));
      return sonuc(await fetch(`${taban}/bot${anahtar}/sendVideo`, { method: 'POST', body: fd }));
    },
  };
}
