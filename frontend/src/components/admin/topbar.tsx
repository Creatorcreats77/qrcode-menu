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
    <header className="sticky top-0 z-30 glass-strong border-b border-white/5 px-6 py-4">
      <div className="flex items-center justify-between">
        <button
          onClick={onMenuToggle}
          className="lg:hidden p-2 rounded-xl hover:bg-white/10 transition-colors"
        >
          <Menu size={20} />
        </button>

        <div className="flex-1" />

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-xl hover:bg-white/10 transition-colors"
          >
            <Bell size={20} />
            {notifications.length > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-xs flex items-center justify-center font-bold"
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
                className="absolute right-0 top-12 w-80 glass-strong rounded-2xl p-4 shadow-2xl max-h-96 overflow-y-auto"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">Notifications</h3>
                  {notifications.length > 0 && (
                    <button
                      onClick={() => setNotifications([])}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      Clear all
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No notifications
                  </p>
                ) : (
                  <div className="space-y-2">
                    {notifications.map((notif) => (
                      <motion.div
                        key={notif.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`p-3 rounded-xl text-sm ${
                          notif.type === 'order'
                            ? 'bg-green-500/10 border border-green-500/20'
                            : notif.type === 'waiter'
                            ? 'bg-yellow-500/10 border border-yellow-500/20'
                            : 'bg-pink-500/10 border border-pink-500/20'
                        }`}
                      >
                        <p className="font-medium">{notif.message}</p>
                        <p className="text-xs text-muted-foreground mt-1">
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
