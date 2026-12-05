import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export const MomentsSection: React.FC = () => {
  // '+' is used inside readable invitation tokens; URLSearchParams decodes it as a space.
  const token = (new URLSearchParams(window.location.search).get('invite') || '').replace(/ /g, '+');
  const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  const [qr, setQr] = useState('');
  useEffect(() => {
    let active = true;
    if (!token) return;
    fetch(`/api/invitations/${encodeURIComponent(token)}/moments-access`, { cache: 'no-store' })
      .then(r => r.json()).then(async result => {
        if (active && result.valid && result.captureUrl) {
          const url = `${window.location.origin}${result.captureUrl}&returnTo=${encodeURIComponent(returnTo)}`;
          const data = await QRCode.toDataURL(url, { width: 280, margin: 2, errorCorrectionLevel: 'H', color: { dark: '#292524', light: '#ffffff' } });
          if (active) setQr(data);
        }
      }).catch(() => {});
    return () => { active = false; };
  }, [token]);
  return <section className="px-4 py-16 sm:px-6">
    <div className="mx-auto max-w-3xl rounded-3xl border border-amber-100 bg-[#fbf8f1] p-7 text-center shadow-sm sm:p-10">
      <p className="text-xs font-semibold uppercase tracking-[.22em] text-amber-800">The memories we make</p>
      <h2 className="mt-3 font-serif text-3xl text-stone-900">Capture Our Special Moments</h2>
      <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-stone-600">Mari abadikan kebahagiaan hari istimewa ini. Setiap senyum dan cerita akan menjadi kenangan yang kita simpan bersama.</p>
      {token && <a href={`/moments/capture?invite=${encodeURIComponent(token)}&returnTo=${encodeURIComponent(returnTo)}`} className="mt-7 inline-flex rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-stone-700">Take a Photo</a>}
      <a href={`/moments?returnTo=${encodeURIComponent(returnTo)}`} className={`${token ? 'ml-3' : 'mt-7'} inline-flex rounded-full border border-stone-300 px-6 py-3 text-sm font-semibold text-stone-900 transition hover:bg-stone-100`}>View All Moments</a>
      {qr && <div className="mx-auto mt-6 w-fit rounded-2xl bg-white p-4 shadow-sm"><img src={qr} alt="QR Code Photo Capture" className="h-56 w-56"/><p className="mt-2 text-xs text-stone-500">Scan untuk membuka kamera dan mengabadikan momen</p></div>}
    </div>
  </section>;
};
