'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, Bell, X } from 'lucide-react';
import { getSocket } from '@/lib/socket';

interface Notification {
  id: string;
  type: 'order' | 'waiter' | 'gift';
  message: string;
  timestamp: string;
}

interface TopbarProps {
  onMenuToggle: () => void;
}

export function AdminTopbar({ onMenuToggle }: TopbarProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    const socket = getSocket();
    socket.emit('join-admin');

    socket.on('order-received', (order: any) => {
      const notif: Notification = {
        id: `order-${Date.now()}`,
        type: 'order',
        message: `New order from Table ${order.table?.number || order.tableId}`,
        timestamp: new Date().toISOString(),
      };
      setNotifications((prev) => [notif, ...prev].slice(0, 20));
    });

    socket.on('waiter-called', (data: any) => {
      const notif: Notification = {
        id: `waiter-${Date.now()}`,
        type: 'waiter',
        message: `Table ${data.tableNumber} is calling a waiter!`,
        timestamp: data.timestamp,
      };
      setNotifications((prev) => [notif, ...prev].slice(0, 20));
    });

    socket.on('gift-sent', (gift: any) => {
      const notif: Notification = {
        id: `gift-${Date.now()}`,
        type: 'gift',
        message: `Gift sent from Table ${gift.senderTable?.number} to Table ${gift.receiverTable?.number}`,
        timestamp: new Date().toISOString(),
      };
      setNotifications((prev) => [notif, ...prev].slice(0, 20));
    });

    return () => {
      socket.off('order-received');
      socket.off('waiter-called');
      socket.off('gift-sent');
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-white dark:bg-zinc-950/80 backdrop-blur-md border-b border-black/5 dark:border-white/5 px-6 py-4">
      <div className="flex items-center justify-between">
        <button
          onClick={onMenuToggle}
          className="lg:hidden p-2 rounded-xl bg-zinc-50 dark:bg-white/5 hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors"
        >
          <Menu size={20} className="text-zinc-600 dark:text-zinc-400" />
        </button>

        <div className="flex-1" />

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className={`relative p-2 rounded-xl transition-all ${
              showNotifications 
                ? 'bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400' 
                : 'bg-zinc-50 dark:bg-white/5 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/10'
            }`}
          >
            <Bell size={20} />
            {notifications.length > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-1 -right-1 w-5 h-5 bg-orange-600 rounded-full text-white text-[10px] flex items-center justify-center font-bold border-2 border-white dark:border-zinc-950"
              >
                {notifications.length > 9 ? '9+' : notifications.length}
              </motion.span>
            )}
          </button>

          <AnimatePresence>
            {showNotifications && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 top-12 w-80 bg-white dark:bg-zinc-900 rounded-[20px] p-4 shadow-2xl border border-black/5 dark:border-white/10 max-h-96 overflow-y-auto"
              >
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-black/5 dark:border-white/5">
                  <h3 className="font-bold text-sm dark:text-white">Notifications</h3>
                  {notifications.length > 0 && (
                    <button
                      onClick={() => setNotifications([])}
                      className="text-[10px] font-bold uppercase tracking-wider text-orange-600 hover:text-orange-700"
                    >
                      Clear all
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-12 h-12 bg-zinc-50 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Bell size={20} className="text-zinc-300 dark:text-zinc-700" />
                    </div>
                    <p className="text-xs text-zinc-400">
                      Everything's quiet right now
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {notifications.map((notif) => (
                      <motion.div
                        key={notif.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`p-3 rounded-xl text-[13px] border ${
                          notif.type === 'order'
                            ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-100 dark:border-emerald-500/20 text-emerald-800 dark:text-emerald-400'
                            : notif.type === 'waiter'
                            ? 'bg-orange-50 dark:bg-orange-500/10 border-orange-100 dark:border-orange-500/20 text-orange-800 dark:text-orange-400'
                            : 'bg-indigo-50 dark:bg-indigo-500/10 border-indigo-100 dark:border-indigo-500/20 text-indigo-800 dark:text-indigo-400'
                        }`}
                      >
                        <p className="font-bold mb-0.5">{notif.message}</p>
                        <p className="text-[10px] opacity-60">
                          {new Date(notif.timestamp).toLocaleTimeString()}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
