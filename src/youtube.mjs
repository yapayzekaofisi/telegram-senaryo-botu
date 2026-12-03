// YouTube Data API v3 ile video yükleme (isteğe bağlı). Kimlik bilgisi senin Google hesabındır;
// bir kez `npm run youtube-giris` ile izin verirsin, yenileme jetonu veri/ klasöründe saklanır.
import fs from 'node:fs';

const JETON_ADRESI = 'https://oauth2.googleapis.com/token';
const YUKLEME_IZNI = 'https://www.googleapis.com/auth/youtube.upload';

export function girisAdresi({ istemciKimligi, donusAdresi, durum, kodSorusu }) {
  const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  u.search = new URLSearchParams({
    client_id: istemciKimligi,
    redirect_uri: donusAdresi,
    response_type: 'code',
    scope: YUKLEME_IZNI,
    access_type: 'offline',
    prompt: 'consent',
    state: durum,
    code_challenge: kodSorusu,
    code_challenge_method: 'S256',
  }).toString();
  return u.toString();
}

async function jetonIste(fetch, alanlar) {
  const r = await fetch(JETON_ADRESI, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(alanlar) });
  const v = await r.json().catch(() => ({}));
  if (!r.ok || v.error) throw new Error(`Google jeton hatası: ${v.error_description ?? v.error ?? r.status}`);
  return v;
}

export async function koduJetonaCevir({ istemci, kod, donusAdresi, kodDogrulayici, fetch = globalThis.fetch }) {
  const v = await jetonIste(fetch, {
    code: kod, client_id: istemci.client_id, client_secret: istemci.client_secret,
    redirect_uri: donusAdresi, grant_type: 'authorization_code', code_verifier: kodDogrulayici,
  });
  if (!v.refresh_token) throw new Error('Google yenileme jetonu vermedi; izin ekranında hesabı yeniden seç.');
  return v.refresh_token;
}

export function youtubeKur({ istemci, yenilemeJetonu, fetch = globalThis.fetch, dosyaOku = p => fs.promises.readFile(p) }) {
  return {
    hazir: () => Boolean(istemci?.client_id && istemci?.client_secret && yenilemeJetonu),
    async yukle(dosya, { baslik, aciklama = '', etiketler = [], gizlilik = 'private' }) {
      const { access_token: erisim } = await jetonIste(fetch, {
        client_id: istemci.client_id, client_secret: istemci.client_secret,
        refresh_token: yenilemeJetonu, grant_type: 'refresh_token',
      });
      const veri = await dosyaOku(dosya);
      const meta = {
        snippet: { title: baslik, description: aciklama, tags: etiketler, categoryId: '22', defaultLanguage: 'tr', defaultAudioLanguage: 'tr' },
        status: { privacyStatus: gizlilik, selfDeclaredMadeForKids: false, containsSyntheticMedia: true },
      };
      const oturum = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${erisim}`,
          'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Type': 'video/mp4',
          'X-Upload-Content-Length': String(veri.length),
        },
        body: JSON.stringify(meta),
      });
      const adres = oturum.headers.get('location');
      if (!oturum.ok || !adres) {
        const v = await oturum.json().catch(() => ({}));
        throw new Error(`YouTube yükleme başlatılamadı: ${v.error?.message ?? oturum.status}`);
      }
      const gonder = await fetch(adres, { method: 'PUT', headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(veri.length) }, body: veri });
      const sonuc = await gonder.json().catch(() => ({}));
      if (!gonder.ok || !sonuc.id) throw new Error(`YouTube yüklemesi bitmedi: ${sonuc.error?.message ?? gonder.status}`);
      return { id: sonuc.id, adres: `https://youtu.be/${sonuc.id}` };
    },
  };
}
