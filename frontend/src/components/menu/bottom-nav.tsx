'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Home, Bell, X } from 'lucide-react';
import { useCartStore } from '@/store/cart-store';
import { getSocket } from '@/lib/socket';
import { formatCurrency } from '@/lib/utils';
import toast from 'react-hot-toast';

interface BottomNavProps {
  onCartOpen: () => void;
  onHome: () => void;
}

export function BottomNav({ onCartOpen, onHome }: BottomNavProps) {
  const getItemCount = useCartStore((s) => s.getItemCount);
  const getTotal = useCartStore((s) => s.getTotal);
  const tableId = useCartStore((s) => s.tableId);
  const language = useCartStore((s) => s.language);
  const sessionId = useCartStore((s) => s.sessionId);
  const itemCount = getItemCount();
  const total = getTotal();

  const [waiterState, setWaiterState] = useState<'idle' | 'countdown' | 'called'>('idle');
  const [countdown, setCountdown] = useState(3);

  // Countdown timer
  useEffect(() => {
    if (waiterState !== 'countdown') return;
    if (countdown <= 0) {
      // Call waiter
      const socket = getSocket();
      socket.emit('call-waiter', { tableId, tableNumber: tableId, sessionId });
      setWaiterState('called');
      const msg =
        language === 'tk' ? 'Ofisiant çagyryldy!' :
        language === 'ru' ? 'Официант вызван!' :
        language === 'tr' ? 'Garson çagrildi!' :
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
      // Cancel
      setWaiterState('idle');
      setCountdown(3);
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 safe-bottom">
      <div className="max-w-lg mx-auto px-4 pb-3">
        <div className="bg-background/90 backdrop-blur-2xl border border-border rounded-2xl shadow-2xl shadow-black/20">
          <div className="flex items-center justify-between py-2 px-2">
            {/* Left: Cart */}
            <button
              onClick={onCartOpen}
              className="relative flex items-center gap-2 py-2.5 px-4 rounded-xl hover:bg-white/5 transition-colors"
            >
              <div className="relative">
                <ShoppingBag size={22} className={itemCount > 0 ? 'text-purple-400' : 'text-muted-foreground'} />
                <AnimatePresence>
                  {itemCount > 0 && (
                    <motion.span
                      key={itemCount}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      className="absolute -top-1.5 -right-1.5 bg-purple-600 text-white text-[9px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-0.5"
                    >
                      {itemCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
              {itemCount > 0 && (
                <motion.span
                  initial={{ opacity: 0, x: -5 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-xs font-bold text-purple-400"
                >
                  {formatCurrency(total)}
                </motion.span>
              )}
            </button>

            {/* Center: Waiter */}
            <motion.button
              onClick={handleWaiterPress}
              whileTap={{ scale: 0.9 }}
              className={`relative w-14 h-14 -mt-6 rounded-full flex items-center justify-center shadow-lg transition-all ${
                waiterState === 'countdown'
                  ? 'bg-red-500 shadow-red-500/30'
                  : waiterState === 'called'
                  ? 'bg-green-500 shadow-green-500/30'
                  : 'gradient-primary shadow-purple-500/30'
              }`}
            >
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
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                  >
                    <Bell size={20} className="text-white animate-bounce" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="bell"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                  >
                    <Bell size={20} className="text-white" />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Countdown ring */}
              {waiterState === 'countdown' && (
                <svg className="absolute inset-0 w-full h-full -rotate-90">
                  <circle
                    cx="28"
                    cy="28"
                    r="26"
                    fill="none"
                    stroke="rgba(255,255,255,0.3)"
                    strokeWidth="2"
                  />
                  <motion.circle
                    cx="28"
                    cy="28"
                    r="26"
                    fill="none"
                    stroke="white"
                    strokeWidth="2"
                    strokeDasharray={2 * Math.PI * 26}
                    initial={{ strokeDashoffset: 0 }}
                    animate={{ strokeDashoffset: 2 * Math.PI * 26 }}
                    transition={{ duration: 3, ease: 'linear' }}
                  />
                </svg>
              )}
            </motion.button>

            {/* Right: Home */}
            <button
              onClick={onHome}
              className="flex items-center gap-2 py-2.5 px-4 rounded-xl hover:bg-white/5 transition-colors"
            >
              <Home size={22} className="text-muted-foreground" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
