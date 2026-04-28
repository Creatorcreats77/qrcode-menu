'use client';

import { useState } from 'react';
import { Gift } from 'lucide-react';
import { GiftModal } from './gift-modal';

export function GiftButton() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-2.5 rounded-xl glass hover:bg-white/10 transition-colors"
      >
        <Gift size={18} className="text-pink-400" />
      </button>
      <GiftModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
