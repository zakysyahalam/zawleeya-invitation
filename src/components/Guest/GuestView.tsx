import React from 'react';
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
  const { isCoverOpen } = useWedding();

  return (
    <div className="min-h-screen bg-stone-100 selection:bg-amber-200 selection:text-amber-900">
      {!isCoverOpen && <CoverEnvelope />}
      <main className="transition-opacity duration-700">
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
