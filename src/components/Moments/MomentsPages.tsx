import React, { useEffect, useRef, useState } from 'react';

type Photo = { photoId: string; guestName: string; imageUrl: string; createdAt: string };
const dateLabel = (value: string) => new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
const safeReturnTo = (value: string | null) => value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') ? value : '/?mode=guest';

export const MomentsGalleryPage: React.FC = () => {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [cursor, setCursor] = useState<number | null>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const returnTo = safeReturnTo(new URLSearchParams(window.location.search).get('returnTo'));
  const load = async (next: number) => {
    setLoading(true); setError('');
    try { const r = await fetch(`/api/moments?cursor=${next}&limit=40`, { cache: 'no-store' }); const v = await r.json(); if (!r.ok) throw new Error(v.error || 'Galeri gagal dimuat.'); setPhotos(old => next ? [...old, ...v.photos] : v.photos); setCursor(v.nextCursor); }
    catch (e) { setError(e instanceof Error ? e.message : 'Galeri gagal dimuat.'); } finally { setLoading(false); }
  };
  useEffect(() => { void load(0); }, []);
  useEffect(() => { if (selected === null) return; const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setSelected(null); if (e.key === 'ArrowRight') setSelected(v => v === null ? null : Math.min(photos.length - 1, v + 1)); if (e.key === 'ArrowLeft') setSelected(v => v === null ? null : Math.max(0, v - 1)); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, [selected, photos.length]);
  return <main className="min-h-screen bg-[#f8f5ee] px-4 py-12 text-stone-900 sm:px-8">
    <header className="mx-auto mb-10 max-w-6xl text-center"><a href={returnTo} className="text-xs text-amber-800">← Kembali ke undangan</a><p className="mt-6 text-xs uppercase tracking-[.25em] text-amber-800">Our shared memories</p><h1 className="mt-2 font-serif text-4xl sm:text-5xl">All Moments</h1><p className="mt-3 text-sm text-stone-600">A collection of beautiful moments from our family and friends</p></header>
    {error && <p className="mx-auto mb-6 max-w-xl rounded-xl bg-red-50 p-4 text-center text-sm text-red-700">{error} <button onClick={() => void load(0)} className="ml-2 underline">Coba lagi</button></p>}
    {!loading && !error && photos.length === 0 ? <p className="mx-auto max-w-xl py-24 text-center font-serif text-xl italic text-stone-500">Our special moments are waiting to be captured.</p> :
      <div className="mx-auto columns-2 max-w-6xl gap-4 space-y-4 sm:columns-3 lg:columns-4">{photos.map((photo, i) => <button key={photo.photoId} onClick={() => setSelected(i)} className="mb-4 block w-full break-inside-avoid overflow-hidden rounded-2xl bg-white text-left shadow-sm transition hover:-translate-y-1"><img src={photo.imageUrl} loading="lazy" alt={`Moment from ${photo.guestName}`} className="w-full object-cover"/><div className="p-3"><p className="text-sm font-semibold">{photo.guestName}</p><p className="mt-1 text-[11px] text-stone-500">{dateLabel(photo.createdAt)}</p></div></button>)}</div>}
    {loading && <p className="py-8 text-center text-sm text-stone-500">Memuat momen...</p>}
    {cursor !== null && !loading && <div className="py-8 text-center"><button onClick={() => void load(cursor)} className="rounded-full border border-stone-300 px-6 py-3 text-sm">Load more</button></div>}
    {selected !== null && photos[selected] && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" onClick={() => setSelected(null)}><button aria-label="Close" className="absolute right-5 top-5 text-3xl text-white">×</button><button aria-label="Previous" onClick={e => { e.stopPropagation(); setSelected(Math.max(0, selected - 1)); }} className="absolute left-3 rounded-full bg-white/20 px-4 py-3 text-white">‹</button><img src={photos[selected].imageUrl} alt="" className="max-h-[85vh] max-w-[85vw] rounded-xl object-contain" onClick={e => e.stopPropagation()}/><button aria-label="Next" onClick={e => { e.stopPropagation(); setSelected(Math.min(photos.length - 1, selected + 1)); }} className="absolute right-3 rounded-full bg-white/20 px-4 py-3 text-white">›</button></div>}
  </main>;
};

export const MomentsCapturePage: React.FC = () => {
  const params = new URLSearchParams(window.location.search);
  // Preserve literal '+' characters in legacy invitation URLs (form-style query parsing turns '+' into spaces).
  const token = (params.get('invite') || '').replace(/ /g, '+');
  const returnTo = safeReturnTo(params.get('returnTo'));
  const galleryUrl = `/moments?returnTo=${encodeURIComponent(returnTo)}`;
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [access, setAccess] = useState<{ valid: boolean; guestName?: string; remaining?: number } | null>(null);
  const [preview, setPreview] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadId, setUploadId] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [refresh, setRefresh] = useState(0);
  useEffect(() => { fetch(`/api/moments/access?invite=${encodeURIComponent(token)}`, { cache: 'no-store' }).then(r => r.json()).then(setAccess).catch(() => setAccess({ valid: false })); }, [token, refresh]);
  useEffect(() => {
    if (!access?.valid || preview) return;
    let current: MediaStream | null = null;
    if (!navigator.mediaDevices?.getUserMedia) { setMessage('Perangkat atau browser ini tidak mendukung akses kamera. Silakan buka undangan melalui browser yang mendukung kamera.'); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing } }, audio: false }).then(s => { current = s; setStream(s); if (videoRef.current) videoRef.current.srcObject = s; }).catch(() => setMessage('Izin kamera tidak tersedia. Aktifkan izin kamera pada browser atau perangkat Anda untuk mengambil foto.'));
    return () => { current?.getTracks().forEach(t => t.stop()); setStream(null); };
  }, [access?.valid, facing, preview]);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  const capture = () => { const video = videoRef.current; if (!video || !video.videoWidth) return; const canvas = document.createElement('canvas'); const scale = Math.min(1, 1920 / Math.max(video.videoWidth, video.videoHeight)); canvas.width = Math.round(video.videoWidth * scale); canvas.height = Math.round(video.videoHeight * scale); canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height); canvas.toBlob(blob => { if (blob) { setPreview(blob); setPreviewUrl(URL.createObjectURL(blob)); setUploadId(crypto.randomUUID()); stream?.getTracks().forEach(t => t.stop()); } }, 'image/jpeg', .82); };
  const save = async () => { if (!preview || busy) return; setBusy(true); setMessage(''); try { const r = await fetch(`/api/moments/upload?invite=${encodeURIComponent(token)}`, { method: 'POST', headers: { 'content-type': 'image/jpeg', 'x-upload-id': uploadId }, body: preview }); const v = await r.json(); if (!r.ok) throw new Error(v.error || 'Upload gagal.'); setPreview(null); setPreviewUrl(''); setUploadId(''); setRefresh(n => n + 1); setMessage('Foto berhasil disimpan. Terima kasih telah berbagi momen!'); } catch (e) { setMessage(e instanceof Error ? e.message : 'Upload gagal.'); } finally { setBusy(false); } };
  if (!token || (access && !access.valid)) return <main className="grid min-h-screen place-items-center bg-[#f8f5ee] p-6 text-center"><div><h1 className="font-serif text-3xl">Photo Capture</h1><p className="mt-3 text-sm text-stone-600">Link undangan tidak valid. Silakan gunakan QR Code dari undangan Anda.</p><a className="mt-5 inline-block underline" href={galleryUrl}>View All Moments</a></div></main>;
  if (!access) return <main className="grid min-h-screen place-items-center bg-[#f8f5ee]">Memeriksa undangan...</main>;
  return <main className="min-h-screen bg-[#f8f5ee] px-4 py-10 text-stone-900"><div className="mx-auto max-w-xl rounded-3xl bg-white p-6 shadow-sm sm:p-9"><a href={galleryUrl} className="text-xs text-amber-800">← All Moments</a><p className="mt-6 text-xs uppercase tracking-widest text-amber-800">Capture Our Special Moments</p><h1 className="mt-2 font-serif text-3xl">Hello, {access.guestName}</h1><p className="mt-2 text-sm text-stone-600">{access.remaining} photo uploads remaining</p>
    {previewUrl ? <img src={previewUrl} alt="Photo preview" className="mt-6 max-h-[60vh] w-full rounded-2xl object-contain bg-stone-100"/> : <video ref={videoRef} autoPlay playsInline muted className="mt-6 aspect-[4/3] w-full rounded-2xl bg-stone-900 object-cover"/>}
    <div className="mt-5 flex flex-wrap gap-3">{preview ? <><button disabled={busy} onClick={() => { setPreview(null); setPreviewUrl(''); setUploadId(''); }} className="flex-1 rounded-xl border p-3 text-sm">Retake</button><button disabled={busy} onClick={() => void save()} className="flex-1 rounded-xl bg-amber-700 p-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Uploading...' : 'Upload Photo'}</button></> : <><button onClick={() => setFacing(v => v === 'environment' ? 'user' : 'environment')} className="rounded-xl border p-3 text-sm">Switch camera</button><button disabled={!stream || (access.remaining || 0) <= 0} onClick={capture} className="flex-1 rounded-xl bg-stone-900 p-3 text-sm text-white disabled:opacity-40">Capture</button></>}</div>
    {(access.remaining || 0) <= 0 && <p className="mt-4 text-sm text-amber-800">You have reached the maximum of 10 photos for your invitation.</p>}{message && <p className="mt-4 rounded-xl bg-stone-50 p-3 text-sm">{message}</p>}
    {message.startsWith('Foto berhasil disimpan') && <a href={galleryUrl} className="mt-4 inline-flex w-full justify-center rounded-xl bg-stone-900 p-3 text-sm font-semibold text-white">View All Moments</a>}</div></main>;
};
