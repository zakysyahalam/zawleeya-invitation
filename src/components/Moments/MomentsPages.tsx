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
  return <main className="min-h-screen bg-[#f8f5ee] px-4 py-12 text-stone-900 moments-page-enter sm:px-8">
    <header className="mx-auto mb-10 max-w-6xl text-center moments-header-enter"><a href={returnTo} className="text-xs text-amber-800 transition-colors hover:text-amber-950">← Kembali ke undangan</a><p className="mt-6 text-xs uppercase tracking-[.25em] text-amber-800">Our shared memories</p><h1 className="mt-2 font-serif text-4xl sm:text-5xl">All Moments</h1><p className="mt-3 text-sm text-stone-600">A collection of beautiful moments from our family and friends</p></header>
    {error && <p className="mx-auto mb-6 max-w-xl rounded-xl bg-red-50 p-4 text-center text-sm text-red-700">{error} <button onClick={() => void load(0)} className="ml-2 underline">Coba lagi</button></p>}
    {!loading && !error && photos.length === 0 ? <p className="mx-auto max-w-xl py-24 text-center font-serif text-xl italic text-stone-500 moments-empty-enter">Our special moments are waiting to be captured.</p> :
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">{photos.map((photo, i) => <button key={photo.photoId} onClick={() => setSelected(i)} style={{ animationDelay: `${Math.min(i, 12) * 65}ms` }} className="moment-card group relative aspect-square w-full overflow-hidden rounded-xl bg-stone-200 text-left shadow-sm sm:rounded-2xl"><img src={photo.imageUrl} loading="lazy" alt={`Moment from ${photo.guestName}`} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.045]"/><div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 via-black/15 to-transparent"/><span className="absolute left-3 right-3 bottom-3 truncate text-left text-xs font-normal tracking-wide text-white drop-shadow sm:text-sm">{photo.guestName}</span><time dateTime={photo.createdAt} className="absolute right-3 top-3 rounded-full bg-black/25 px-2 py-1 text-[10px] font-light tracking-wide text-white backdrop-blur-[2px] sm:text-[11px]">{dateLabel(photo.createdAt)}</time></button>)}</div>}
    {loading && <p className="py-8 text-center text-sm text-stone-500">Memuat momen...</p>}
    {cursor !== null && !loading && <div className="py-8 text-center"><button onClick={() => void load(cursor)} className="rounded-full border border-stone-300 px-6 py-3 text-sm transition hover:bg-white">Load more</button></div>}
    {selected !== null && photos[selected] && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" onClick={() => setSelected(null)}><button aria-label="Close" className="absolute right-5 top-5 text-3xl text-white">×</button><button aria-label="Previous" onClick={e => { e.stopPropagation(); setSelected(Math.max(0, selected - 1)); }} className="absolute left-3 rounded-full bg-white/20 px-4 py-3 text-white">‹</button><img src={photos[selected].imageUrl} alt={`Moment from ${photos[selected].guestName}, ${dateLabel(photos[selected].createdAt)}`} className="max-h-[85vh] max-w-[85vw] rounded-xl object-contain" onClick={e => e.stopPropagation()}/><button aria-label="Next" onClick={e => { e.stopPropagation(); setSelected(Math.min(photos.length - 1, selected + 1)); }} className="absolute right-3 rounded-full bg-white/20 px-4 py-3 text-white">›</button></div>}
  </main>;
};

export const MomentsCapturePage: React.FC = () => {
  const params = new URLSearchParams(window.location.search);
  // Preserve literal '+' characters in legacy invitation URLs (form-style query parsing turns '+' into spaces).
  const token = (params.get('invite') || '').replace(/ /g, '+');
  const returnTo = safeReturnTo(params.get('returnTo'));
  const galleryUrl = `/moments?returnTo=${encodeURIComponent(returnTo)}`;
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [access, setAccess] = useState<{ valid: boolean; guestName?: string; remaining?: number } | null>(null);
  const [preview, setPreview] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadId, setUploadId] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [refresh, setRefresh] = useState(0);
  useEffect(() => { fetch(`/api/moments/access?invite=${encodeURIComponent(token)}`, { cache: 'no-store' }).then(r => r.json()).then(setAccess).catch(() => setAccess({ valid: false })); }, [token, refresh]);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  const openNativeCamera = () => {
    if ((access?.remaining || 0) <= 0 || busy) return;
    setMessage('');
    if (cameraInputRef.current) { cameraInputRef.current.value = ''; cameraInputRef.current.click(); }
  };
  const onCameraFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setMessage('Kamera tidak menghasilkan file foto yang valid. Silakan coba lagi.'); return; }
    try {
      // Native camera apps often return full-resolution 12–50 MP JPEGs. Always
      // resize/re-encode (including JPEG input) before preview/upload so the
      // browser request stays comfortably below Vercel's 4.5 MB body limit.
      const sourceUrl = URL.createObjectURL(file);
      let jpeg: Blob;
      try {
        const image = new Image(); image.src = sourceUrl;
        await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error('Foto tidak dapat dibaca. Silakan ambil ulang.')); });
        const maxDimension = 1600;
        const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Foto tidak dapat diproses.');
        context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const encode = (quality: number) => new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Foto gagal dikompres.')), 'image/jpeg', quality));
        jpeg = await encode(0.78);
        if (jpeg.size > 3 * 1024 * 1024) jpeg = await encode(0.68);
      } finally { URL.revokeObjectURL(sourceUrl); }
      if (jpeg.size > 3 * 1024 * 1024) { setMessage('Foto masih terlalu besar setelah dikompres. Silakan retake dengan kualitas kamera lebih rendah.'); return; }
      setPreview(jpeg); setPreviewUrl(URL.createObjectURL(jpeg)); setUploadId(crypto.randomUUID());
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Foto gagal diproses.'); }
  };
  const retake = () => { setPreview(null); setPreviewUrl(''); setUploadId(''); if (cameraInputRef.current) { cameraInputRef.current.value = ''; cameraInputRef.current.click(); } };
  const save = async () => { if (!preview || busy) return; setBusy(true); setMessage(''); try { const r = await fetch(`/api/moments/upload?invite=${encodeURIComponent(token)}`, { method: 'POST', headers: { 'content-type': 'image/jpeg', 'x-upload-id': uploadId }, body: preview }); const v = await r.json(); if (!r.ok) throw new Error(v.error || 'Upload gagal.'); setPreview(null); setPreviewUrl(''); setUploadId(''); setRefresh(n => n + 1); setMessage('Foto berhasil disimpan. Terima kasih telah berbagi momen!'); } catch (e) { setMessage(e instanceof Error ? e.message : 'Upload gagal.'); } finally { setBusy(false); } };
  if (!token || (access && !access.valid)) return <main className="grid min-h-screen place-items-center bg-[#f8f5ee] p-6 text-center"><div><h1 className="font-serif text-3xl">Photo Capture</h1><p className="mt-3 text-sm text-stone-600">Link undangan tidak valid. Silakan gunakan QR Code dari undangan Anda.</p><a className="mt-5 inline-block underline" href={galleryUrl}>View All Moments</a></div></main>;
  if (!access) return <main className="grid min-h-screen place-items-center bg-[#f8f5ee]">Memeriksa undangan...</main>;
  return <main className="min-h-screen bg-[#f8f5ee] px-4 py-8 text-stone-900 sm:py-10"><div className="mx-auto max-w-xl rounded-3xl bg-white p-6 shadow-sm sm:p-9"><a href={galleryUrl} className="text-xs text-amber-800">← All Moments</a><p className="mt-6 text-xs uppercase tracking-widest text-amber-800">Capture Our Special Moments</p><h1 className="mt-2 font-serif text-3xl">Hello, {access.guestName}</h1><p className="mt-2 text-sm text-stone-600">{access.remaining} photo uploads remaining</p>
    <input ref={cameraInputRef} type="file" accept="image/jpeg" capture="environment" onChange={onCameraFile} className="hidden" aria-label="Take a photo using your device camera" />
    {previewUrl ? <div className="mt-6"><img src={previewUrl} alt="Captured photo preview" className="aspect-square max-h-[65vh] w-full rounded-2xl bg-stone-100 object-contain"/><p className="mt-3 text-center text-xs text-stone-500">Periksa foto sebelum membagikannya</p></div> : <button type="button" onClick={openNativeCamera} disabled={(access.remaining || 0) <= 0} className="mt-6 flex aspect-[9/12] w-full flex-col items-center justify-center gap-3 rounded-2xl bg-stone-900 text-white transition hover:bg-stone-800 disabled:opacity-40"><span className="grid h-20 w-20 place-items-center rounded-full border-[5px] border-white"><span className="h-16 w-16 rounded-full bg-white"/></span><span className="text-sm font-medium tracking-wide">Open Device Camera</span><span className="text-xs text-white/60">Camera capture only · No gallery upload</span></button>}
    <div className="mt-5 flex flex-wrap gap-3">{preview ? <><button disabled={busy} onClick={retake} className="flex-1 rounded-xl border border-stone-300 p-3 text-sm transition hover:bg-stone-50">Retake</button><button disabled={busy} onClick={() => void save()} className="flex-1 rounded-xl bg-amber-700 p-3 text-sm font-semibold text-white transition hover:bg-amber-800 disabled:opacity-50">{busy ? 'Uploading...' : 'Upload Photo'}</button></> : <button disabled={(access.remaining || 0) <= 0} onClick={openNativeCamera} className="w-full rounded-xl bg-stone-900 p-3 text-sm font-medium text-white transition hover:bg-stone-700 disabled:opacity-40">Take a Photo</button>}</div>
    {(access.remaining || 0) <= 0 && <p className="mt-4 text-sm text-amber-800">You have reached the maximum of 10 photos for your invitation.</p>}{message && <p role="status" className="mt-4 rounded-xl bg-stone-50 p-3 text-sm">{message}</p>}
    {message.startsWith('Foto berhasil disimpan') && <a href={galleryUrl} className="mt-4 inline-flex w-full justify-center rounded-xl bg-stone-900 p-3 text-sm font-semibold text-white">View All Moments</a>}</div></main>;
};
