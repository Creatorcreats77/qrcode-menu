'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gift, Check, X, MessageCircle } from 'lucide-react';
import { getSocket } from '@/lib/socket';
import { useCartStore } from '@/store/cart-store';
import { api } from '@/lib/api';
import { getLocalizedName, formatCurrency } from '@/lib/utils';
import toast from 'react-hot-toast';

interface GiftData {
  id: number;
  product: {
    id: number;
    name: Record<string, string>;
    price: string;
    image?: string;
  };
  senderTable: { number: number };
  message?: string;
}

export function GiftNotification() {
  const [pendingGift, setPendingGift] = useState<GiftData | null>(null);
  const { addItem, language } = useCartStore();

  const labels = {
    received: language === 'tk' ? 'Sowgat aldyňyz!' : language === 'ru' ? 'Вы получили подарок!' : language === 'tr' ? 'Hediye aldiniz!' : 'You received a gift!',
    from: language === 'tk' ? 'Stoldan' : language === 'ru' ? 'От стола' : language === 'tr' ? 'Masadan' : 'From Table',
    free: language === 'tk' ? 'Mugt' : language === 'ru' ? 'Бесплатно' : language === 'tr' ? 'Ucretsiz' : 'Free for you',
    decline: language === 'tk' ? 'Ret et' : language === 'ru' ? 'Отклонить' : language === 'tr' ? 'Reddet' : 'Decline',
    accept: language === 'tk' ? 'Kabul et' : language === 'ru' ? 'Принять' : language === 'tr' ? 'Kabul et' : 'Accept',
  };

  useEffect(() => {
    const socket = getSocket();
    socket.on('gift-received', (gift: GiftData) => {
      setPendingGift(gift);
    });
    return () => { socket.off('gift-received'); };
  }, []);

  const handleAccept = async () => {
    if (!pendingGift) return;
    try {
      await api.put(`/gifts/${pendingGift.id}/respond`, { status: 'accepted' });
      addItem({
        productId: pendingGift.product.id,
        name: pendingGift.product.name,
        price: 0,
        image: pendingGift.product.image,
        isGift: true,
        giftFrom: String(pendingGift.senderTable.number),
      });
      toast.success(language === 'tr' ? 'Hediye kabul edildi!' : 'Gift accepted!');
    } catch (error) {
      toast.error('Failed to accept gift');
    }
    setPendingGift(null);
  };

  const handleReject = async () => {
    if (!pendingGift) return;
    try {
      await api.put(`/gifts/${pendingGift.id}/respond`, { status: 'rejected' });
    } catch {}
    setPendingGift(null);
  };

  return (
    <AnimatePresence>
      {pendingGift && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 50 }}
            className="fixed inset-x-4 top-[25%] md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:max-w-sm md:w-full z-[60] glass-strong rounded-2xl p-6 text-center"
          >
            <motion.div
              animate={{ rotate: [0, -10, 10, -10, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
            >
              <Gift size={48} className="text-pink-400 mx-auto mb-4" />
            </motion.div>

            <h3 className="text-xl font-bold mb-1">{labels.received}</h3>
            <p className="text-muted-foreground mb-4">
              {labels.from} {pendingGift.senderTable.number}
            </p>

            <div className="p-4 rounded-xl bg-pink-500/10 border border-pink-500/20 mb-4">
              <p className="font-semibold text-lg">
                {getLocalizedName(pendingGift.product.name, language)}
              </p>
              <p className="text-sm text-green-400 font-medium mt-1">
                {labels.free}
              </p>

              {/* Message */}
              {pendingGift.message && (
                <div className="mt-3 pt-3 border-t border-pink-500/20">
                  <div className="flex items-center justify-center gap-1.5 mb-1">
                    <MessageCircle size={12} className="text-pink-400" />
                    <span className="text-[10px] text-pink-400 uppercase tracking-wider font-medium">
                      {language === 'ru' ? 'Сообщение' : language === 'tr' ? 'Mesaj' : 'Message'}
                    </span>
                  </div>
                  <p className="text-sm italic text-foreground">
                    &ldquo;{pendingGift.message}&rdquo;
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleReject}
                className="flex-1 py-3 rounded-xl bg-red-500/20 border border-red-500/30 text-red-400 font-medium flex items-center justify-center gap-2 hover:bg-red-500/30 transition-colors"
              >
                <X size={18} />
                {labels.decline}
              </button>
              <button
                onClick={handleAccept}
                className="flex-1 py-3 rounded-xl bg-green-500/20 border border-green-500/30 text-green-400 font-medium flex items-center justify-center gap-2 hover:bg-green-500/30 transition-colors"
              >
                <Check size={18} />
                {labels.accept}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
