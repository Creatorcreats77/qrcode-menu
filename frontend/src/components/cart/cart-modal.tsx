'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Minus, Plus, Trash2, Gift, ShoppingBag, MessageSquare, CheckCircle } from 'lucide-react';
import { useCartStore } from '@/store/cart-store';
import { getLocalizedName, formatCurrency } from '@/lib/utils';
import { api, getImageUrl } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import toast from 'react-hot-toast';

interface CartModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface OrderResult {
  id: number;
  total: string;
  items: any[];
}

export function CartModal({ isOpen, onClose }: CartModalProps) {
  const { items, updateQuantity, updateItemNotes, removeItem, clearCart, getTotal, tableId, sessionId, language } = useCartStore();
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderResult | null>(null);
  const [expandedNotes, setExpandedNotes] = useState<number | null>(null);

  const labels = {
    cart: language === 'tk' ? 'Sebet' : language === 'ru' ? 'Корзина' : language === 'tr' ? 'Sepet' : 'Your Cart',
    empty: language === 'tk' ? 'Sebet boş' : language === 'ru' ? 'Корзина пуста' : language === 'tr' ? 'Sepet bos' : 'Your cart is empty',
    total: language === 'tk' ? 'Jemi' : language === 'ru' ? 'Итого' : language === 'tr' ? 'Toplam' : 'Total',
    placeOrder: language === 'tk' ? 'Sargyt ber' : language === 'ru' ? 'Оформить заказ' : language === 'tr' ? 'Siparis ver' : 'Place Order',
    notes: language === 'tk' ? 'Bellik...' : language === 'ru' ? 'Примечание...' : language === 'tr' ? 'Not ekle...' : 'Special request...',
    orderPlaced: language === 'tk' ? 'Sargyt kabul edildi!' : language === 'ru' ? 'Заказ принят!' : language === 'tr' ? 'Siparis alindi!' : 'Order Placed!',
    orderNumber: language === 'tk' ? 'Sargyt belgisi' : language === 'ru' ? 'Номер заказа' : language === 'tr' ? 'Siparis no' : 'Order Number',
    preparing: language === 'tk' ? 'Taýýarlanýar...' : language === 'ru' ? 'Готовится...' : language === 'tr' ? 'Hazirlaniyor...' : 'Your order is being prepared...',
    close: language === 'tk' ? 'Ýapmak' : language === 'ru' ? 'Закрыть' : language === 'tr' ? 'Kapat' : 'Close',
  };

  const handleSubmitOrder = async () => {
    if (!tableId || items.length === 0) return;
    setSubmitting(true);

    try {
      const orderItems = items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        notes: item.notes || undefined,
        isGift: item.isGift || false,
      }));

      const order = await api.post<OrderResult>('/orders', {
        tableId,
        sessionId,
        items: orderItems,
      });

      const socket = getSocket();
      socket.emit('new-order', order);

      setConfirmedOrder(order);
      clearCart();
    } catch (error) {
      toast.error('Failed to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setConfirmedOrder(null);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={confirmedOrder ? undefined : labels.cart}>
      <AnimatePresence mode="wait">
        {/* Order Confirmation */}
        {confirmedOrder ? (
          <motion.div
            key="confirmed"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="text-center py-6"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', bounce: 0.4, delay: 0.1 }}
              className="w-20 h-20 mx-auto rounded-full bg-green-500/20 flex items-center justify-center mb-4"
            >
              <CheckCircle size={40} className="text-green-400" />
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-xl font-bold mb-2"
            >
              {labels.orderPlaced}
            </motion.h2>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="glass rounded-2xl p-4 mb-4 inline-block"
            >
              <p className="text-xs text-muted-foreground mb-1">{labels.orderNumber}</p>
              <p className="text-3xl font-bold text-gradient">#{confirmedOrder.id}</p>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-sm text-muted-foreground mb-2"
            >
              {labels.preparing}
            </motion.p>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.45 }}
              className="text-lg font-bold text-gradient mb-6"
            >
              {labels.total}: {formatCurrency(parseFloat(confirmedOrder.total))}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <Button onClick={handleClose} className="w-full h-12">
                {labels.close}
              </Button>
            </motion.div>
          </motion.div>
        ) : items.length === 0 ? (
          <motion.div key="empty" className="text-center py-12">
            <ShoppingBag size={48} className="mx-auto text-muted-foreground mb-4 opacity-30" />
            <p className="text-muted-foreground">{labels.empty}</p>
          </motion.div>
        ) : (
          <motion.div key="cart" className="space-y-4">
            {/* Cart Items */}
            <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-2">
              <AnimatePresence>
                {items.map((item) => (
                  <motion.div
                    key={item.productId}
                    layout
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20, height: 0 }}
                  >
                    <div className={`p-3 rounded-xl ${
                      item.isGift ? 'bg-pink-500/10 border border-pink-500/20' : 'bg-white/5'
                    }`}>
                      <div className="flex items-center gap-3">
                        {/* Image */}
                        <div className="w-12 h-12 rounded-lg bg-white/5 flex-shrink-0 overflow-hidden">
                          {item.image ? (
                            <img src={getImageUrl(item.image)} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-lg">🍽️</div>
                          )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-sm truncate">
                              {getLocalizedName(item.name, language)}
                            </p>
                            {item.isGift && (
                              <Badge variant="gift"><Gift size={10} className="mr-1" />Gift</Badge>
                            )}
                          </div>
                          <p className="text-purple-400 text-sm font-semibold">
                            {formatCurrency(item.price * item.quantity)}
                          </p>
                        </div>

                        {/* Quantity Controls */}
                        {!item.isGift && (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                              className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
                            >
                              <Minus size={12} />
                            </button>
                            <span className="text-sm font-medium w-5 text-center">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                              className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                        )}

                        {/* Notes + Remove */}
                        <div className="flex items-center gap-1">
                          {!item.isGift && (
                            <button
                              onClick={() => setExpandedNotes(expandedNotes === item.productId ? null : item.productId)}
                              className={`p-1.5 rounded-lg transition-colors ${
                                item.notes ? 'text-purple-400 bg-purple-500/10' : 'text-muted-foreground hover:bg-white/10'
                              }`}
                            >
                              <MessageSquare size={13} />
                            </button>
                          )}
                          <button
                            onClick={() => removeItem(item.productId)}
                            className="p-1.5 rounded-lg hover:bg-red-500/20 transition-colors"
                          >
                            <Trash2 size={13} className="text-red-400" />
                          </button>
                        </div>
                      </div>

                      {/* Notes input */}
                      <AnimatePresence>
                        {expandedNotes === item.productId && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <input
                              type="text"
                              value={item.notes || ''}
                              onChange={(e) => updateItemNotes(item.productId, e.target.value)}
                              placeholder={labels.notes}
                              className="w-full mt-2 px-3 py-2 rounded-lg bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 text-xs"
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Total & Submit */}
            <div className="border-t border-white/10 pt-4 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">{labels.total}</span>
                <span className="text-2xl font-bold text-gradient">
                  {formatCurrency(getTotal())}
                </span>
              </div>
              <Button
                onClick={handleSubmitOrder}
                disabled={submitting}
                className="w-full h-14 text-lg"
              >
                {submitting ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                    className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                  />
                ) : (
                  labels.placeOrder
                )}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  );
}
