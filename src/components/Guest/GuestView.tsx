import React, { useEffect, useRef } from 'react';
import { useWedding } from '../../context/WeddingContext';
import { CoverEnvelope } from './CoverEnvelope';
import { HeroSection } from './HeroSection';
import { CoupleSection } from './CoupleSection';
import { EventSchedule } from './EventSchedule';
import { GallerySection } from './GallerySection';
import { DigitalGiftSection } from './DigitalGiftSection';
import { RSVPSection } from './RSVPSection';
import { MomentsSection } from '../Moments/MomentsSection';
import { FooterSection } from './FooterSection';
import { FloatingMusicPlayer } from '../Audio/FloatingMusicPlayer';

export const GuestView: React.FC = () => {
  const { isCoverOpen, data } = useWedding();
  const animationFrame = useRef<number | null>(null);
  const startDelay = useRef<number | null>(null);
  const previousScrollBehavior = useRef<string>('');

  useEffect(() => {
    const restoreScrollBehavior = () => {
      document.documentElement.style.scrollBehavior = previousScrollBehavior.current;
    };
    const stopAutoScroll = () => {
      if (startDelay.current !== null) window.clearTimeout(startDelay.current);
      startDelay.current = null;
      if (animationFrame.current !== null) window.cancelAnimationFrame(animationFrame.current);
      animationFrame.current = null;
      restoreScrollBehavior();
    };

    const startAutoScroll = () => {
      stopAutoScroll();
      const target = document.getElementById('rsvp');
      if (!target) return;
      // Wait for the cover's scroll lock cleanup to finish before animating.
      startDelay.current = window.setTimeout(() => {
        startDelay.current = null;
        const from = window.scrollY;
        const to = Math.max(0, target.getBoundingClientRect().top + window.scrollY);
        const duration = 50_000;
        const startedAt = performance.now();
        previousScrollBehavior.current = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = 'auto';
        const tick = (now: number) => {
          const progress = Math.min(1, (now - startedAt) / duration);
          window.scrollTo(0, from + (to - from) * progress);
          if (progress < 1) animationFrame.current = window.requestAnimationFrame(tick);
          else {
            animationFrame.current = null;
            restoreScrollBehavior();
          }
        };
        animationFrame.current = window.requestAnimationFrame(tick);
      }, 450);
    };

    const onStartRequested = () => startAutoScroll();
    const onUserInput = () => stopAutoScroll();
    window.addEventListener('zawleeya:start-rsvp-auto-scroll', onStartRequested);
    window.addEventListener('wheel', onUserInput, { passive: true });
    window.addEventListener('touchstart', onUserInput, { passive: true });
    window.addEventListener('pointerdown', onUserInput, { passive: true });
    window.addEventListener('keydown', onUserInput);
    return () => {
      stopAutoScroll();
      window.removeEventListener('zawleeya:start-rsvp-auto-scroll', onStartRequested);
      window.removeEventListener('wheel', onUserInput);
      window.removeEventListener('touchstart', onUserInput);
      window.removeEventListener('pointerdown', onUserInput);
      window.removeEventListener('keydown', onUserInput);
    };
  }, []);

  return (
    <div className={`relative min-h-screen bg-transparent selection:bg-yellow-200 selection:text-yellow-900 ${data.backgroundVideoUrl?.trim() ? 'invitation-vbg-active' : ''}`}>
      {data.backgroundVideoUrl?.trim() && (
        <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
          <video
            key={data.backgroundVideoUrl}
            src={data.backgroundVideoUrl}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            className="absolute inset-0 h-full w-full object-cover"
            onError={(event) => { event.currentTarget.style.display = 'none'; }}
          />
          <div className="absolute inset-0 bg-stone-950/35" />
        </div>
      )}
      {!isCoverOpen && <CoverEnvelope />}
      <main className="relative z-10 transition-opacity duration-700">
        <HeroSection />
        <CoupleSection />
        <GallerySection />
        <EventSchedule />
        <RSVPSection />
        <MomentsSection />
        <FooterSection />
      </main>
      <FloatingMusicPlayer />
    </div>
  );
};
