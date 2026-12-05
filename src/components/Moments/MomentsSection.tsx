import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export const MomentsSection: React.FC = () => {
  const token = new URLSearchParams(window.location.search).get('invite') || '';
  const [qr, setQr] = useState('');
  useEffect(() => {
    let active = true;
    if (!token) return;
    fetch(`/api/invitations/${encodeURIComponent(token)}/moments-access`, { cache: 'no-store' })
      .then(r => r.json()).then(async result => {
        if (active && result.valid && result.captureUrl) {
          const url = `${window.location.origin}${result.captureUrl}`;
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
      {qr && <div className="mx-auto mt-6 w-fit rounded-2xl bg-white p-4 shadow-sm"><img src={qr} alt="QR Code Photo Capture" className="h-56 w-56"/><p className="mt-2 text-xs text-stone-500">Scan untuk mengunggah momen Anda</p></div>}
      <a href="/moments" className="mt-7 inline-flex rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-stone-700">View All Moments</a>
    </div>
  </section>;
};
