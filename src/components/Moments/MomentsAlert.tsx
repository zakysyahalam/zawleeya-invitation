import React from 'react';
import { Info } from 'lucide-react';

type MomentsAlertProps = {
  message: string;
  onClose: () => void;
  title?: string;
};

export const MomentsAlert: React.FC<MomentsAlertProps> = ({
  message,
  onClose,
  title = 'Informasi',
}) => (
  <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-4" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="w-full max-w-sm rounded-3xl border border-yellow-100 bg-[#fffdf8] p-6 text-center shadow-2xl" role="alertdialog" aria-modal="true" aria-labelledby="moments-alert-title" aria-describedby="moments-alert-message">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-yellow-100 text-yellow-800"><Info className="h-6 w-6" /></div>
      <h2 id="moments-alert-title" className="mt-4 font-serif text-2xl text-stone-900">{title}</h2>
      <p id="moments-alert-message" className="mt-2 text-sm leading-relaxed text-stone-600">{message}</p>
      <button type="button" autoFocus onClick={onClose} className="mt-5 w-full rounded-full bg-stone-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-stone-700">Mengerti</button>
    </div>
  </div>
);
