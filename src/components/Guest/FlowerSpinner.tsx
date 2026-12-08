import React from 'react';

/** Minimal flower-only loading indicator used throughout the guest experience. */
export const FlowerSpinner: React.FC<{ className?: string }> = ({ className = 'text-4xl' }) => (
  <span
    role="status"
    aria-label="Memuat"
    className={`inline-flex select-none items-center justify-center leading-none animate-invitation-flower ${className}`}
  >
    🌼
  </span>
);
