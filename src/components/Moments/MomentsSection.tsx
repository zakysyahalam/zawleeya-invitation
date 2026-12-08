import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { MomentsAlert } from './MomentsAlert';

export const MomentsSection: React.FC = () => {
  // '+' is used inside readable invitation tokens; URLSearchParams decodes it as a space.
  const token = (new URLSearchParams(window.location.search).get('invite') || '').replace(/ /g, '+');
  const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  const [qr, setQr] = useState('');
  const sectionRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [pendingRsvpScroll, setPendingRsvpScroll] = useState(false);
  const [captureAccess, setCaptureAccess] = useState<{ valid: boolean; eligible: boolean; enabled: boolean; startAt?: string | null; endAt?: string | null } | null>(null);
  const [alertMessage, setAlertMessage] = useState('');
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  const startMs = captureAccess?.startAt ? new Date(captureAccess.startAt).getTime() : NaN;
  const endMs = captureAccess?.endAt ? new Date(captureAccess.endAt).getTime() : NaN;
  const phase = Number.isFinite(startMs) && now < startMs ? 'before' : Number.isFinite(endMs) && now <= endMs ? 'open' : 'after';
  const targetMs = phase === 'before' ? startMs : endMs;
  const left = Math.max(0, targetMs - now);
  const countdown = `${Math.floor(left / 86400000)} hari ${Math.floor(left % 86400000 / 3600000)} jam ${Math.floor(left % 3600000 / 60000)} menit ${Math.floor(left % 60000 / 1000)} detik`;
  const gateMessage = phase === 'before' ? 'Silakan menunggu sampai countdown selesai untuk mulai mengabadikan momen.' : 'Periode pengambilan foto telah berakhir.';
  const gatedClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    if (!captureAccess) { setAlertMessage('Status undangan sedang diperiksa. Silakan coba kembali sebentar lagi.'); return; }
    if (!captureAccess.eligible) { setAlertMessage('Pengambilan foto hanya bisa dilakukan oleh tamu yang telah mengonfirmasi kehadiran.'); return; }
    if (phase !== 'open') { setAlertMessage(gateMessage); return; }
    window.location.href = `/moments/capture?invite=${encodeURIComponent(token)}&returnTo=${encodeURIComponent(returnTo)}`;
  };
  useEffect(() => {
    if (!token) return;
    let active = true;
    let requestInFlight = false;
    const refreshCaptureConfig = async () => {
      if (requestInFlight) return;
      requestInFlight = true;
      try {
        const response = await fetch(`/api/invitations/${encodeURIComponent(token)}/moments-access?_=${Date.now()}`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        });
        const result = await response.json();
        if (!active || !response.ok) return;
        setCaptureAccess({
          valid: !!result.valid,
          eligible: !!result.eligible,
          enabled: !!result.enabled,
          startAt: result.startAt || null,
          endAt: result.endAt || null,
        });
        if (result.valid && result.eligible && result.captureUrl) {
          const url = `${window.location.origin}${result.captureUrl}&returnTo=${encodeURIComponent(returnTo)}`;
          const data = await QRCode.toDataURL(url, {
            width: 280, margin: 2, errorCorrectionLevel: 'H',
            color: { dark: '#292524', light: '#ffffff' },
          });
          if (active) setQr(data);
        }
      } catch {
        // Keep the last valid schedule visible during temporary network errors.
      } finally {
        requestInFlight = false;
      }
    };
    void refreshCaptureConfig();
    // Master may change the schedule while a guest page is already open.
    const interval = window.setInterval(() => void refreshCaptureConfig(), 5000);
    const onFocus = () => void refreshCaptureConfig();
    window.addEventListener('focus', onFocus);
    window.addEventListener('pageshow', onFocus);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('pageshow', onFocus);
    };
  }, [token, returnTo]);
  useEffect(() => {
    const onRsvpConfirmed = () => setPendingRsvpScroll(true);
    window.addEventListener('zawleeya:rsvp-confirmed', onRsvpConfirmed);
    return () => window.removeEventListener('zawleeya:rsvp-confirmed', onRsvpConfirmed);
  }, []);
  useEffect(() => {
    if (!pendingRsvpScroll || !captureAccess?.eligible || !sectionRef.current) return;
    const timer = window.setTimeout(() => {
      const node = sectionRef.current;
      if (!node) return;
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      // Land slightly farther into the capture panel so its lower QR/help text is comfortably visible.
      const targetTop = Math.max(0, window.scrollY + node.getBoundingClientRect().top - 16);
      if (reduceMotion) {
        window.scrollTo(0, targetTop);
      } else {
        // A short, controlled scroll feels much more responsive than native smooth scrolling
        // over a long page, while retaining a gentle ease-out finish.
        const startTop = window.scrollY;
        const distance = targetTop - startTop;
        const duration = Math.min(900, Math.max(520, Math.abs(distance) * 0.24));
        const startTime = performance.now();
        const previousScrollBehavior = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = 'auto';
        const animateScroll = (now: number) => {
          const progress = Math.min(1, (now - startTime) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          window.scrollTo(0, startTop + distance * eased);
          if (progress < 1) window.requestAnimationFrame(animateScroll);
          else document.documentElement.style.scrollBehavior = previousScrollBehavior;
        };
        window.requestAnimationFrame(animateScroll);
      }
      node.classList.add('moments-rsvp-focus');
      window.setTimeout(() => node.classList.remove('moments-rsvp-focus'), 1500);
      setPendingRsvpScroll(false);
    }, 100);
    return () => window.clearTimeout(timer);
  }, [pendingRsvpScroll, captureAccess?.eligible]);
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    if (!('IntersectionObserver' in window)) { setVisible(true); return; }
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setVisible(true); observer.disconnect(); } }, { threshold: 0.12 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  if (!token || !captureAccess?.valid) return null;
  return <section ref={sectionRef} className={`moments-feature px-4 py-10 sm:px-6 sm:py-12 ${visible ? 'is-visible' : ''}`}>
    <div className="mx-auto max-w-3xl rounded-3xl border border-yellow-100 bg-[#fbf8f1] p-5 text-center shadow-sm sm:p-7">
      <p className="moments-feature-kicker text-xs font-semibold uppercase tracking-[.22em] text-yellow-800">The memories we make</p>
      <h2 className="moments-feature-title mt-2 font-serif text-3xl text-stone-900">Capture Our Special Moments</h2>
      <p className="moments-feature-copy mx-auto mt-2 max-w-xl text-sm leading-relaxed text-stone-600">Mari abadikan kebahagiaan hari istimewa ini. Setiap senyum dan cerita akan menjadi kenangan yang kita simpan bersama.</p>
      <div className="moments-feature-actions mt-5 flex flex-wrap items-center justify-center gap-3">
        {token && <a onClick={gatedClick} href={`/moments/capture?invite=${encodeURIComponent(token)}&returnTo=${encodeURIComponent(returnTo)}`} className="inline-flex rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-stone-700">Take a Photo</a>}
        <a href={`/moments?returnTo=${encodeURIComponent(returnTo)}`} className="inline-flex rounded-full border border-stone-300 px-6 py-3 text-sm font-semibold text-stone-900 transition hover:bg-stone-100">View All Moments</a>
      </div>
      {<div className={`mx-auto mt-4 max-w-xl rounded-2xl border p-3 ${phase === 'open' ? 'border-emerald-200 bg-emerald-50/70' : 'border-yellow-200 bg-white/80'}`}><p className={`text-xs font-semibold uppercase tracking-widest ${phase === 'open' ? 'text-emerald-800' : 'text-yellow-800'}`}>{phase === 'before' ? 'Capture begins in' : phase === 'open' ? 'Time remaining to share your photos' : 'Capture period has ended'}</p><p className="mt-1 font-serif text-xl text-stone-900">{phase === 'after' ? 'Thank you for sharing your memories' : countdown}</p><p className="mt-1 text-xs text-stone-500">{phase === 'before' ? `Dimulai ${new Date(startMs).toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' })}` : `Batas terakhir upload ${Number.isFinite(endMs) ? new Date(endMs).toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' }) : ''}`}</p></div>}
      {qr && captureAccess.eligible && <div className="moments-feature-qr mx-auto mt-4 flex w-full flex-col items-center justify-center"><div className="rounded-2xl bg-white p-3 shadow-sm"><img src={qr} alt="QR Code Photo Capture" className={`h-48 w-48 transition-all ${phase !== 'open' ? 'blur-md' : ''}`}/></div><p className="mt-2 text-center text-xs text-stone-500">{phase === 'open' ? 'Scan QR Code untuk membuka kamera dan mengabadikan momen' : 'QR Code akan dapat digunakan saat periode Capture Moments dibuka'}</p></div>}
    </div>
    {alertMessage && <MomentsAlert message={alertMessage} onClose={() => setAlertMessage('')} title={!captureAccess ? 'Memeriksa Undangan' : !captureAccess.eligible ? 'Khusus Tamu yang Hadir' : 'Pengambilan Foto Belum Tersedia'} />}
  </section>;
};
