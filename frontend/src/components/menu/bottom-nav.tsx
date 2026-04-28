'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Home, Bell, X, ChevronRight } from 'lucide-react';
import { useCartStore } from '@/store/cart-store';
import { getSocket } from '@/lib/socket';
import { formatCurrency } from '@/lib/utils';
import toast from 'react-hot-toast';

interface BottomNavProps {
  onCartOpen: () => void;
  onHome: () => void;
  showHome?: boolean;
}

export function BottomNav({ onCartOpen, onHome, showHome = true }: BottomNavProps) {
  const getItemCount = useCartStore((s) => s.getItemCount);
  const getTotal = useCartStore((s) => s.getTotal);
  const tableId = useCartStore((s) => s.tableId);
  const language = useCartStore((s) => s.language);
  const sessionId = useCartStore((s) => s.sessionId);

  const [mounted, setMounted] = useState(false);
  const [waiterState, setWaiterState] = useState<'idle' | 'countdown' | 'called'>('idle');
  const [countdown, setCountdown] = useState(3);

  useEffect(() => setMounted(true), []);

  const itemCount = mounted ? getItemCount() : 0;
  const total = mounted ? getTotal() : 0;

  const cartLabel =
    language === 'tk' ? 'Sebet' :
    language === 'ru' ? 'Корзина' :
    language === 'tr' ? 'Sepet' : 'Cart';

  const viewCartLabel =
    language === 'tk' ? 'Sargyt ber' :
    language === 'ru' ? 'Оформить' :
    language === 'tr' ? 'Sipariş ver' : 'View Cart';

  const waiterLabel =
    language === 'tk' ? 'Ofisiant' :
    language === 'ru' ? 'Официант' :
    language === 'tr' ? 'Garson' : 'Waiter';

  const calledLabel =
    language === 'tk' ? 'Çagyryldy' :
    language === 'ru' ? 'Вызван' :
    language === 'tr' ? 'Çağrıldı' : 'Called';

  // Countdown timer
  useEffect(() => {
    if (waiterState !== 'countdown') return;
    if (countdown <= 0) {
      const socket = getSocket();
      socket.emit('call-waiter', { tableId, tableNumber: tableId, sessionId });
      setWaiterState('called');
      const msg =
        language === 'tk' ? 'Ofisiant çagyryldy!' :
        language === 'ru' ? 'Официант вызван!' :
        language === 'tr' ? 'Garson çağrıldı!' :
        'Waiter has been called!';
      toast.success(msg);
      setTimeout(() => setWaiterState('idle'), 5000);
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [waiterState, countdown, tableId, sessionId, language]);

  const handleWaiterPress = () => {
    if (waiterState === 'idle') {
      setWaiterState('countdown');
      setCountdown(3);
    } else if (waiterState === 'countdown') {
      setWaiterState('idle');
      setCountdown(3);
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50">
      <div className="max-w-lg mx-auto px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
        <div className="flex flex-col gap-2">

          {/* Cart bar - only when items exist */}
          <AnimatePresence>
            {itemCount > 0 && (
              <motion.button
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                whileTap={{ scale: 0.97 }}
                onClick={onCartOpen}
                className="w-full gradient-primary rounded-2xl px-4 py-3.5 flex items-center justify-between shadow-lg shadow-purple-500/30"
              >
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <ShoppingBag size={20} className="text-white" />
                    <motion.span
                      key={itemCount}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-1.5 -right-2 bg-white text-purple-600 text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-0.5"
                    >
                      {itemCount}
                    </motion.span>
                  </div>
                  <span className="text-white font-semibold text-sm">{viewCartLabel}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-white font-bold text-sm">{formatCurrency(total)}</span>
                  <ChevronRight size={16} className="text-white/70" />
                </div>
              </motion.button>
            )}
          </AnimatePresence>

          {/* Navigation bar */}
          <div className="bg-background/90 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl shadow-black/20">
            <div className="grid grid-cols-3 items-center py-1.5 px-1.5">

              {/* Home */}
              <button
                onClick={onHome}
                className="flex flex-col items-center gap-0.5 py-2 rounded-xl hover:bg-white/5 active:scale-95 transition-all"
              >
                <Home size={20} className={showHome ? 'text-muted-foreground' : 'text-purple-400'} />
                <span className="text-[10px] text-muted-foreground font-medium">
                  {language === 'tk' ? 'Baş sahypa' :
                   language === 'ru' ? 'Главная' :
                   language === 'tr' ? 'Ana Sayfa' : 'Home'}
                </span>
              </button>

              {/* Call Waiter - center elevated */}
              <div className="flex justify-center">
                <motion.button
                  onClick={handleWaiterPress}
                  whileTap={{ scale: 0.88 }}
                  className={`relative flex flex-col items-center justify-center w-16 h-16 -mt-7 rounded-full shadow-lg transition-all ${
                    waiterState === 'countdown'
                      ? 'bg-red-500 shadow-red-500/40'
                      : waiterState === 'called'
                      ? 'bg-green-500 shadow-green-500/40'
                      : 'gradient-primary shadow-purple-500/30'
                  }`}
                >
                  {/* Outer ring for visual polish */}
                  <div className="absolute inset-[-3px] rounded-full border-[3px] border-background" />

                  <AnimatePresence mode="wait">
                    {waiterState === 'countdown' ? (
                      <motion.div
                        key="cancel"
                        initial={{ scale: 0, rotate: -90 }}
                        animate={{ scale: 1, rotate: 0 }}
                        exit={{ scale: 0 }}
                        className="flex flex-col items-center"
                      >
                        <X size={18} className="text-white" />
                        <span className="text-[9px] text-white font-bold -mt-0.5">{countdown}</span>
                      </motion.div>
                    ) : waiterState === 'called' ? (
                      <motion.div
                        key="called"
                        initial={{ scale: 0 }}
                        animate={{ scale: [1, 1.15, 1] }}
                        transition={{ repeat: Infinity, duration: 1.2 }}
                        className="flex flex-col items-center"
                      >
                        <Bell size={18} className="text-white" />
                        <span className="text-[8px] text-white/90 font-semibold mt-0.5">{calledLabel}</span>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="bell"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        className="flex flex-col items-center"
                      >
                        <Bell size={18} className="text-white" />
                        <span className="text-[8px] text-white/80 font-medium mt-0.5">{waiterLabel}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Countdown ring */}
                  {waiterState === 'countdown' && (
                    <svg className="absolute inset-0 w-full h-full -rotate-90">
                      <circle
                        cx="32" cy="32" r="30"
                        fill="none"
                        stroke="rgba(255,255,255,0.2)"
                        strokeWidth="2.5"
                      />
                      <motion.circle
                        cx="32" cy="32" r="30"
                        fill="none"
                        stroke="white"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 30}
                        initial={{ strokeDashoffset: 0 }}
                        animate={{ strokeDashoffset: 2 * Math.PI * 30 }}
                        transition={{ duration: 3, ease: 'linear' }}
                      />
                    </svg>
                  )}
                </motion.button>
              </div>

              {/* Cart button (when empty) / placeholder (when cart bar visible) */}
              <button
                onClick={onCartOpen}
                className="flex flex-col items-center gap-0.5 py-2 rounded-xl hover:bg-white/5 active:scale-95 transition-all relative"
              >
                <div className="relative">
                  <ShoppingBag size={20} className={itemCount > 0 ? 'text-purple-400' : 'text-muted-foreground'} />
                  <AnimatePresence>
                    {itemCount > 0 && (
                      <motion.span
                        key={itemCount}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        className="absolute -top-1 -right-1.5 bg-purple-600 text-white text-[8px] font-bold rounded-full min-w-[14px] h-[14px] flex items-center justify-center"
                      >
                        {itemCount}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
                <span className={`text-[10px] font-medium ${itemCount > 0 ? 'text-purple-400' : 'text-muted-foreground'}`}>
                  {cartLabel}
                </span>
              </button>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
