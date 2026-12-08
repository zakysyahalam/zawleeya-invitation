import React, { useEffect, useRef, useState } from 'react';
import { upload } from '@vercel/blob/client';
import { MomentsAlert } from './MomentsAlert';

type Photo = { photoId: string; guestName: string; imageUrl: string; createdAt: string };
const dateLabel = (value: string) => new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
const safeReturnTo = (value: string | null) => value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') ? value : '/?mode=guest';

const MomentPhotoCard: React.FC<{ photo: Photo; index: number; onOpen: () => void }> = ({ photo, index, onOpen }) => {
  const [imageLoading, setImageLoading] = useState(true);
  return <button type="button" onClick={onOpen} style={{ animationDelay: `${Math.min(index, 12) * 65}ms` }} className="moment-card group relative aspect-square w-full overflow-hidden rounded-xl bg-[#f2eadb] text-left shadow-sm sm:rounded-2xl">
    {imageLoading && <span className="moment-flower-loader absolute inset-0 z-10 grid place-items-center" aria-hidden="true"><span className="moment-flower-spin">🌼</span></span>}
    <img src={photo.imageUrl} loading="lazy" alt={`Moment from ${photo.guestName}`} onLoad={() => setImageLoading(false)} onError={() => setImageLoading(false)} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.045]"/>
    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 via-black/15 to-transparent"/><span className="absolute bottom-3 left-3 right-3 truncate text-left text-xs font-normal tracking-wide text-white drop-shadow sm:text-sm">{photo.guestName}</span><time dateTime={photo.createdAt} className="absolute right-3 top-3 rounded-full bg-black/25 px-2 py-1 text-[10px] font-light tracking-wide text-white backdrop-blur-[2px] sm:text-[11px]">{dateLabel(photo.createdAt)}</time>
  </button>;
};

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
  useEffect(() => {
    // The gallery is a standalone route: explicitly restore document scrolling in case
    // the previous page left a scroll lock behind (for example, a dialog or mobile view).
    document.documentElement.style.overflow = 'auto';
    document.body.style.overflow = 'auto';
    document.body.style.overscrollBehavior = 'auto';
    document.body.style.position = 'static';
    document.body.style.height = 'auto';
    document.body.style.minHeight = '100%';
    window.scrollTo({ top: 0, behavior: 'auto' });
    void load(0);
  }, []);
  useEffect(() => { if (selected === null) return; const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setSelected(null); if (e.key === 'ArrowRight') setSelected(v => v === null ? null : Math.min(photos.length - 1, v + 1)); if (e.key === 'ArrowLeft') setSelected(v => v === null ? null : Math.max(0, v - 1)); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, [selected, photos.length]);
  return <main className="moments-gallery-scroll min-h-screen w-full bg-[#f8f5ee] px-4 py-12 text-stone-900 moments-page-enter sm:px-8" style={{ minHeight: '100dvh', height: 'auto', overflow: 'visible' }}>
    <header className="mx-auto mb-10 max-w-6xl text-center moments-header-enter"><a href={returnTo} className="text-xs text-yellow-800 transition-colors hover:text-yellow-950">← Kembali ke undangan</a><p className="mt-6 text-xs uppercase tracking-[.25em] text-yellow-800">Our shared memories</p><h1 className="mt-2 font-serif text-4xl sm:text-5xl">All Moments</h1><p className="mt-3 text-sm text-stone-600">A collection of beautiful moments from our family and friends</p></header>
    {error && <p className="mx-auto mb-6 max-w-xl rounded-xl bg-red-50 p-4 text-center text-sm text-red-700">{error} <button onClick={() => void load(0)} className="ml-2 underline">Coba lagi</button></p>}
    {loading && photos.length === 0 && !error && <div className="grid place-items-center py-20" aria-label="Loading moments"><span className="moment-flower-spin" aria-hidden="true">🌼</span></div>}
    {!loading && !error && photos.length === 0 ? <p className="mx-auto max-w-xl py-24 text-center font-serif text-xl italic text-stone-500 moments-empty-enter">Our special moments are waiting to be captured.</p> :
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">{photos.map((photo, i) => <MomentPhotoCard key={photo.photoId} photo={photo} index={i} onOpen={() => setSelected(i)} />)}</div>}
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
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [access, setAccess] = useState<{ valid: boolean; guestName?: string; remaining?: number; eligible?: boolean; enabled?: boolean; startAt?: string | null; endAt?: string | null } | null>(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  const startMs = access?.startAt ? new Date(access.startAt).getTime() : NaN;
  const endMs = access?.endAt ? new Date(access.endAt).getTime() : NaN;
  const phase = Number.isFinite(startMs) && now < startMs ? 'before' : Number.isFinite(endMs) && now <= endMs ? 'open' : 'after';
  const targetMs = phase === 'before' ? startMs : endMs;
  const left = Math.max(0, targetMs - now);
  const countdown = `${Math.floor(left / 86400000)} hari ${Math.floor(left % 86400000 / 3600000)} jam ${Math.floor(left % 3600000 / 60000)} menit ${Math.floor(left % 60000 / 1000)} detik`;
  const gateMessage = phase === 'before' ? 'Silakan menunggu sampai countdown selesai untuk mulai mengambil atau mengunggah foto.' : 'Periode pengambilan dan upload foto telah berakhir.';
  const [preview, setPreview] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadId, setUploadId] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [refresh, setRefresh] = useState(0);
  useEffect(() => { fetch(`/api/moments/access?invite=${encodeURIComponent(token)}`, { cache: 'no-store' }).then(r => r.json()).then((result) => { setAccess(result); if (result.valid && !result.eligible) setAlertMessage('Pengambilan foto hanya bisa dilakukan oleh tamu yang telah mengonfirmasi kehadiran.'); }).catch(() => setAccess({ valid: false })); }, [token, refresh]);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  const openNativeCamera = () => {
    if (!access?.eligible) { setAlertMessage('Pengambilan foto hanya bisa dilakukan oleh tamu yang telah mengonfirmasi kehadiran.'); return; }
    if (phase !== 'open') { setAlertMessage(gateMessage); return; }
    if ((access?.remaining || 0) <= 0 || busy) return;
    setMessage('');
    if (cameraInputRef.current) { cameraInputRef.current.value = ''; cameraInputRef.current.click(); }
  };
  const onCameraFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(file.type)) { setMessage('Pilih file gambar JPG, PNG, atau WebP.'); return; }
    let jpeg: Blob = file;
    if (file.type !== 'image/jpeg') {
      try {
        const bitmap = await createImageBitmap(file);
        const canvas = document.createElement('canvas'); canvas.width = bitmap.width; canvas.height = bitmap.height;
        const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Gagal memproses gambar.');
        ctx.drawImage(bitmap, 0, 0); bitmap.close();
        jpeg = await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Gagal mengubah gambar ke JPEG.')), 'image/jpeg', 0.94));
      } catch { setMessage('Format foto tidak didukung perangkat ini. Coba file JPG atau PNG.'); return; }
    }
    setPreview(jpeg);
    setPreviewUrl(URL.createObjectURL(jpeg));
    setUploadId(crypto.randomUUID());
  };
  const openGallery = () => { if (!access?.eligible) { setAlertMessage('Pengambilan foto hanya bisa dilakukan oleh tamu yang telah mengonfirmasi kehadiran.'); return; } if (phase !== 'open') { setAlertMessage(gateMessage); return; } if ((access?.remaining || 0) <= 0 || busy) return; setMessage(''); if (galleryInputRef.current) { galleryInputRef.current.value = ''; galleryInputRef.current.click(); } };
  const retake = () => { if (!access?.eligible) { setAlertMessage('Pengambilan foto hanya bisa dilakukan oleh tamu yang telah mengonfirmasi kehadiran.'); return; } if (phase !== 'open') { setAlertMessage(gateMessage); return; } setPreview(null); setPreviewUrl(''); setUploadId(''); if (cameraInputRef.current) { cameraInputRef.current.value = ''; cameraInputRef.current.click(); } };
  const save = async () => {
    if (!preview || busy) return;
    if (!access?.eligible) { setAlertMessage('Pengambilan foto hanya bisa dilakukan oleh tamu yang telah mengonfirmasi kehadiran.'); return; }
    if (phase !== 'open') { setAlertMessage(gateMessage); return; }
    setBusy(true); setUploadProgress(0); setMessage('Mengunggah foto kualitas asli...');
    let blobUploadFinished = false;
    try {
      await upload(`moments/${uploadId}.jpg`, preview, {
        access: 'public',
        handleUploadUrl: '/api/moments/upload-token',
        contentType: 'image/jpeg',
        clientPayload: JSON.stringify({ invite: token, uploadId }),
        onUploadProgress: (event) => setUploadProgress(Math.round(event.percentage)),
      });
      blobUploadFinished = true;
      // Blob calls the server completion callback; wait until Redis metadata is published.
      let completed = false;
      for (let attempt = 0; attempt < 60; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 500));
        const statusResponse = await fetch(`/api/moments/upload-status?invite=${encodeURIComponent(token)}&uploadId=${encodeURIComponent(uploadId)}`, { cache: 'no-store' });
        const status = await statusResponse.json();
        if (status.status === 'complete') { completed = true; break; }
        if (status.status === 'cancelled') throw new Error('Upload dibatalkan. Silakan coba lagi.');
      }
      if (!completed) throw new Error('Foto sudah dikirim, tetapi masih diproses. Silakan buka All Moments beberapa saat lagi.');
      setPreview(null); setPreviewUrl(''); setUploadId(''); setRefresh(n => n + 1); setMessage('Foto berhasil disimpan. Terima kasih telah berbagi momen!');
    } catch (e) {
      if (!blobUploadFinished) try { await fetch('/api/moments/upload-cancel', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ invite: token, uploadId }) }); } catch {}
      setMessage(e instanceof Error ? e.message : 'Upload gagal.');
    } finally { setBusy(false); setUploadProgress(0); }
  };
  if (!token || (access && (!access.valid || !access.eligible))) return <main className="grid min-h-screen place-items-center bg-[#f8f5ee] p-6 text-center"><div className="max-w-md"><a href={returnTo} className="text-xs text-yellow-800">← Kembali ke Undangan</a><h1 className="mt-6 font-serif text-3xl">Photo Capture</h1><p className="mt-3 text-sm text-stone-600">Pengambilan foto hanya bisa dilakukan oleh tamu yang telah mengonfirmasi kehadiran.</p></div>{alertMessage && <MomentsAlert message={alertMessage} onClose={() => setAlertMessage('')} title="Khusus Tamu yang Hadir" />}</main>;
  if (!access) return <main className="grid min-h-screen place-items-center bg-[#f8f5ee]">Memeriksa undangan...</main>;
  return <main className="min-h-[100svh] overflow-x-hidden bg-[#f8f5ee] px-3 py-4 text-stone-900 sm:px-5 sm:py-8"><div className="mx-auto w-full max-w-lg rounded-2xl bg-white p-4 shadow-sm sm:rounded-3xl sm:p-8"><a href={returnTo} className="text-xs text-yellow-800">← Kembali ke Undangan</a><p className="mt-4 text-[10px] uppercase tracking-[.18em] text-yellow-800 sm:mt-6 sm:text-xs">Capture Our Special Moments</p><h1 className="mt-1 font-serif text-2xl leading-tight sm:mt-2 sm:text-3xl">Hello, {access.guestName}</h1><p className="mt-1 text-xs text-stone-600 sm:mt-2 sm:text-sm">{access.remaining} photo uploads remaining</p>
    <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={onCameraFile} className="hidden" aria-label="Take a photo using your device camera" />
    <input ref={galleryInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" onChange={onCameraFile} className="hidden" aria-label="Choose a photo from your gallery" />
    {<div className={`mt-5 rounded-2xl border p-4 text-center ${phase === 'open' ? 'border-emerald-200 bg-emerald-50/60' : 'border-yellow-200 bg-[#fbf8f1]'}`}><p className={`text-[10px] font-semibold uppercase tracking-[.18em] ${phase === 'open' ? 'text-emerald-800' : 'text-yellow-800'}`}>{phase === 'before' ? 'Capture starts in' : phase === 'open' ? 'Time remaining to upload your photos' : 'Capture period ended'}</p><p className="mt-2 font-serif text-2xl text-stone-900">{phase === 'after' ? 'Thank you for sharing your memories' : countdown}</p><p className="mt-2 text-xs leading-relaxed text-stone-600">{phase === 'before' ? `Take a Picture dan Upload from Gallery akan tersedia ${Number.isFinite(startMs) ? new Date(startMs).toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' }) : 'setelah jadwal dimulai'}.` : `Batas terakhir upload: ${Number.isFinite(endMs) ? new Date(endMs).toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' }) : '-'}.`}</p></div>}
    {previewUrl ? <div className="mt-4 sm:mt-6"><img src={previewUrl} alt="Captured photo preview" className="max-h-[42svh] w-full rounded-xl bg-stone-100 object-contain sm:max-h-[52vh]"/><p className="mt-3 text-center text-xs text-stone-500">Periksa foto sebelum membagikannya</p></div> : <div className="mt-4 grid grid-cols-1 gap-3 sm:mt-6 sm:grid-cols-2"><button type="button" onClick={openNativeCamera} disabled={(access.remaining || 0) <= 0} className="flex min-h-20 items-center justify-center gap-3 rounded-xl bg-stone-900 px-4 py-4 text-white transition hover:bg-stone-800 disabled:opacity-40"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-[3px] border-white"><span className="h-7 w-7 rounded-full bg-white"/></span><span className="text-left"><span className="block text-sm font-medium tracking-wide">Take a Picture</span><span className="mt-1 block text-xs text-white/60">Gunakan kamera perangkat</span></span></button><button type="button" onClick={openGallery} disabled={(access.remaining || 0) <= 0} className="flex min-h-20 items-center justify-center gap-3 rounded-xl border border-stone-300 bg-white px-4 py-4 text-stone-900 transition hover:bg-stone-50 disabled:opacity-40"><span className="text-2xl">▧</span><span className="text-left"><span className="block text-sm font-medium tracking-wide">Upload from Gallery</span><span className="mt-1 block text-xs text-stone-500">Pilih foto dari galeri</span></span></button></div>}
    {busy && <div className="mt-3" role="status"><div className="mb-1 flex justify-between text-[11px] text-stone-500"><span>Mengunggah foto asli</span><span>{uploadProgress}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-yellow-700 transition-all" style={{ width: `${uploadProgress}%` }}/></div></div>}
    <div className="mt-4 flex flex-wrap gap-2 sm:mt-5 sm:gap-3">{preview && <><button disabled={busy} onClick={retake} className="min-h-11 flex-1 rounded-xl border border-stone-300 p-3 text-sm transition hover:bg-stone-50">Retake</button><button disabled={busy} onClick={() => void save()} className="min-h-11 flex-1 rounded-xl bg-yellow-700 p-3 text-sm font-semibold text-white transition hover:bg-yellow-800 disabled:opacity-50">{busy ? 'Uploading...' : 'Upload Photo'}</button></>}</div>
    {(access.remaining || 0) <= 0 && <p className="mt-4 text-sm text-yellow-800">You have reached the maximum of 5 photos for your invitation.</p>}{message && <p role="status" className="mt-4 rounded-xl bg-stone-50 p-3 text-sm">{message}</p>}
    {message.startsWith('Foto berhasil disimpan') && <a href={galleryUrl} className="mt-4 inline-flex w-full justify-center rounded-xl bg-stone-900 p-3 text-sm font-semibold text-white">View All Moments</a>}{alertMessage && <MomentsAlert message={alertMessage} onClose={() => setAlertMessage('')} title="Pengambilan Foto Belum Tersedia" />}</div></main>;
};
