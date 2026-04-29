'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Minus, Plus, Trash2, Gift, ShoppingBag, MessageSquare, CheckCircle, Sparkles } from 'lucide-react';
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
    emptyDesc: language === 'tk' ? 'Menyudan haryt gosung' : language === 'ru' ? 'Добавьте товары из меню' : language === 'tr' ? 'Menuden urun ekleyin' : 'Add items from the menu to get started',
    total: language === 'tk' ? 'Jemi' : language === 'ru' ? 'Итого' : language === 'tr' ? 'Toplam' : 'Total',
    items: language === 'tk' ? 'haryt' : language === 'ru' ? 'товар.' : language === 'tr' ? 'urun' : 'items',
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

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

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
              <CheckCircle size={40} className="text-green-500" />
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
              className="rounded-2xl p-4 mb-4 inline-block bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20"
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
          /* Empty Cart */
          <motion.div key="empty" className="text-center py-16 px-4">
            <div className="w-20 h-20 mx-auto rounded-full bg-zinc-100 dark:bg-white/5 flex items-center justify-center mb-5">
              <ShoppingBag size={32} className="text-zinc-300 dark:text-zinc-600" />
            </div>
            <p className="font-semibold text-zinc-500 dark:text-zinc-400 mb-1">{labels.empty}</p>
            <p className="text-sm text-zinc-400 dark:text-zinc-500">{labels.emptyDesc}</p>
          </motion.div>
        ) : (
          /* Cart Items */
          <motion.div key="cart" className="space-y-4">
            {/* Item count badge */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                {totalItems} {labels.items}
              </span>
              <div className="flex-1 h-px bg-zinc-200 dark:bg-white/10" />
            </div>

            {/* Cart Items List */}
            <div className="space-y-2 max-h-[45vh] overflow-y-auto pr-1">
              <AnimatePresence>
                {items.map((item, index) => (
                  <motion.div
                    key={item.productId}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -50, height: 0 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <div className={`p-3 rounded-xl transition-colors ${
                      item.isGift
                        ? 'bg-pink-50 dark:bg-pink-500/10 border border-pink-200 dark:border-pink-500/20'
                        : 'bg-zinc-50 dark:bg-white/[0.03] border border-zinc-100 dark:border-white/[0.06] hover:border-zinc-200 dark:hover:border-white/10'
                    }`}>
                      <div className="flex items-center gap-3">
                        {/* Image */}
                        <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 bg-zinc-100 dark:bg-white/5">
                          {item.image ? (
                            <img src={getImageUrl(item.image)} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ShoppingBag size={18} className="text-zinc-300 dark:text-zinc-600" />
                            </div>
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
                          {item.giftFrom && (
                            <p className="text-[11px] text-pink-400 mt-0.5">
                              Table {item.giftFrom}
                            </p>
                          )}
                          <p className="text-sm font-semibold text-purple-600 dark:text-purple-400 mt-0.5">
                            {formatCurrency(item.price * item.quantity)}
                          </p>
                        </div>

                        {/* Quantity Controls */}
                        {!item.isGift && (
                          <div className="flex items-center gap-1.5 bg-zinc-100 dark:bg-white/[0.06] rounded-xl p-1">
                            <button
                              onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-white/10 transition-colors"
                            >
                              <Minus size={12} />
                            </button>
                            <span className="text-sm font-semibold w-5 text-center">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-white/10 transition-colors"
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                        )}

                        {/* Actions */}
                        <div className="flex flex-col items-center gap-1">
                          {!item.isGift && (
                            <button
                              onClick={() => setExpandedNotes(expandedNotes === item.productId ? null : item.productId)}
                              className={`p-1.5 rounded-lg transition-colors ${
                                item.notes
                                  ? 'text-purple-500 bg-purple-50 dark:bg-purple-500/10'
                                  : 'text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10'
                              }`}
                            >
                              <MessageSquare size={13} />
                            </button>
                          )}
                          <button
                            onClick={() => removeItem(item.productId)}
                            className="p-1.5 rounded-lg text-zinc-400 dark:text-zinc-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                          >
                            <Trash2 size={13} />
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
                              className="w-full mt-2 px-3 py-2 rounded-lg bg-white dark:bg-white/5 border border-zinc-200 dark:border-white/10 focus:outline-none focus:border-purple-400 dark:focus:border-purple-500/50 text-xs placeholder:text-zinc-400"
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
            <div className="border-t border-zinc-200 dark:border-white/10 pt-4 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">{labels.total}</span>
                <span className="text-2xl font-bold text-gradient">
                  {formatCurrency(getTotal())}
                </span>
              </div>
              <Button
                onClick={handleSubmitOrder}
                disabled={submitting}
                className="w-full h-14 text-base font-semibold"
              >
                {submitting ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                    className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                  />
                ) : (
                  <>
                    <Sparkles size={18} className="mr-2" />
                    {labels.placeOrder}
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  );
}
