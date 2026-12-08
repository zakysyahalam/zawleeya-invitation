import React from 'react';
import { useWedding } from '../../context/WeddingContext';
import confetti from 'canvas-confetti';
import { MailOpen, Heart, Calendar } from 'lucide-react';
import { FlowerSpinner } from './FlowerSpinner';

export const CoverEnvelope: React.FC = () => {
  const { data, guestName, guestNameLoading, openCover, playAudio } = useWedding();

  const handleOpen = () => {
    // Start audio directly from this user gesture so playback is not deferred
    // until after the invitation cover has opened.
    if (data.music.autoplayOnOpen) void playAudio();
    confetti({
      particleCount: 50,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#D4AF37', '#F5E6BE', '#C5A059', '#FFFFFF'],
    });
    openCover();
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-hidden bg-stone-950 px-4 py-8 text-white">
      {/* Elegant full-screen opening cover */}
      <div className="absolute inset-0">
        <img
          src={data.heroImage}
          alt={`Sampul undangan ${data.groom.name} & ${data.bride.name}`}
          referrerPolicy="no-referrer"
          className="h-full w-full scale-105 object-cover opacity-45 blur-[1px]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-stone-950/65 via-stone-950/55 to-stone-950/90" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.08)_0%,rgba(0,0,0,0.58)_100%)]" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-xl flex-col items-center text-center">
        <div className="mb-7 flex items-center gap-4 text-amber-200/80">
          <span className="h-px w-12 bg-gradient-to-r from-transparent to-amber-200/80" />
          <Heart className="h-4 w-4" strokeWidth={1.4} />
          <span className="h-px w-12 bg-gradient-to-l from-transparent to-amber-200/80" />
        </div>

        <p className="text-[10px] font-medium uppercase tracking-[0.42em] text-amber-100/85 sm:text-xs">
          The Engagement Of
        </p>
        <h1 className="mt-5 font-serif text-4xl font-medium leading-tight tracking-wide text-white drop-shadow-lg sm:text-6xl">
          {data.groom.nickname}
          <span className="mx-3 font-light italic text-amber-200">&amp;</span>
          {data.bride.nickname}
        </h1>
        <div className="mt-6 h-px w-20 bg-gradient-to-r from-transparent via-amber-200/80 to-transparent" />
        <p className="mt-5 text-xs uppercase tracking-[0.28em] text-stone-200/90 sm:text-sm">
          Undangan Lamaran
        </p>

        <div className="mt-9 w-full max-w-sm border-y border-white/20 px-5 py-5 backdrop-blur-[2px]">
          <p className="text-[10px] uppercase tracking-[0.2em] text-stone-300">
            Kepada Yth. Bapak/Ibu/Saudara/i
          </p>
          <div className="mt-2 flex min-h-8 items-center justify-center">
            {guestNameLoading ? (
              <FlowerSpinner className="text-2xl" />
            ) : (
              <p className="font-serif text-lg font-medium tracking-wide text-white sm:text-xl">{guestName}</p>
            )}
          </div>
          <p className="mt-2 text-[10px] italic text-stone-400">
            Mohon maaf apabila terdapat kesalahan penulisan nama atau gelar
          </p>
        </div>

        <div className="mt-6 flex items-center gap-2 text-xs tracking-wide text-stone-200">
          <Calendar className="h-3.5 w-3.5 text-amber-200" strokeWidth={1.5} />
          <span>{data.events.akad.date}</span>
        </div>

        <button
          onClick={handleOpen}
          className="group mt-9 inline-flex items-center justify-center gap-2.5 border border-amber-100/70 bg-amber-100 px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-stone-900 shadow-xl shadow-black/20 transition duration-300 hover:border-white hover:bg-white active:scale-[0.98]"
        >
          <MailOpen className="h-4 w-4 transition-transform group-hover:-translate-y-0.5" strokeWidth={1.7} />
          <span>Buka Undangan</span>
        </button>

        <p className="mt-6 max-w-xs text-[10px] leading-relaxed tracking-wide text-stone-300/80 sm:text-xs">
          Dengan penuh hormat, kami mengundang Anda untuk hadir dan menjadi bagian dari momen bahagia kami.
        </p>
      </div>
    </div>
  );
};
