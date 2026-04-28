'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Gift, Send, MessageCircle, CreditCard } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { useCartStore } from '@/store/cart-store';
import { api, getImageUrl } from '@/lib/api';
import { getLocalizedName, formatCurrency } from '@/lib/utils';
import toast from 'react-hot-toast';

interface Table {
  id: number;
  number: number;
  name: string;
}

interface Product {
  id: number;
  name: Record<string, string>;
  price: string;
  image?: string;
}

interface GiftModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GiftModal({ isOpen, onClose }: GiftModalProps) {
  const [step, setStep] = useState<'product' | 'table' | 'confirm'>('product');
  const [tables, setTables] = useState<Table[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const { tableId, language } = useCartStore();

  const labels = {
    title: language === 'tk' ? 'Sowgat iber' : language === 'ru' ? 'Отправить подарок' : language === 'tr' ? 'Hediye gonder' : 'Send a Gift',
    selectItem: language === 'tk' ? 'Sowgat bermek ucin haryt sayla' : language === 'ru' ? 'Выберите товар для подарка' : language === 'tr' ? 'Hediye icin urun sec' : 'Select an item to send as a gift',
    selectTable: language === 'tk' ? 'Stol sayla' : language === 'ru' ? 'Выберите стол' : language === 'tr' ? 'Masa sec' : 'Select the table to send to',
    message: language === 'tk' ? 'Hat yazyng...' : language === 'ru' ? 'Напишите сообщение...' : language === 'tr' ? 'Mesajinizi yazin...' : 'Write your message...',
    sending: language === 'tk' ? 'Iberilýar' : language === 'ru' ? 'Отправляю' : language === 'tr' ? 'Gonderiliyor' : 'Sending',
    toTable: language === 'tk' ? 'Stol' : language === 'ru' ? 'Стол' : language === 'tr' ? 'Masa' : 'Table',
    youPay: language === 'tk' ? 'Siz toleyarsiniz' : language === 'ru' ? 'Вы оплачиваете' : language === 'tr' ? 'Siz odiyorsunuz' : 'You will be charged',
    back: language === 'tk' ? 'Yza' : language === 'ru' ? 'Назад' : language === 'tr' ? 'Geri' : 'Back',
    send: language === 'tk' ? 'Iber' : language === 'ru' ? 'Отправить' : language === 'tr' ? 'Gonder' : 'Send Gift',
  };

  useEffect(() => {
    if (isOpen) {
      api.get<Table[]>('/tables').then(setTables);
      api.get<Product[]>('/menu/products').then(setProducts);
      setStep('product');
      setSelectedProduct(null);
      setSelectedTable(null);
      setMessage('');
    }
  }, [isOpen]);

  const handleSendGift = async () => {
    if (!selectedProduct || !selectedTable || !tableId) return;
    setSending(true);

    try {
      await api.post('/gifts', {
        senderTableId: tableId,
        receiverTableId: selectedTable.id,
        productId: selectedProduct.id,
        message: message || undefined,
      });
      toast.success(`Gift sent to ${labels.toTable} ${selectedTable.number}!`);
      onClose();
    } catch (error) {
      toast.error('Failed to send gift');
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={labels.title}>
      <div className="space-y-4">
        {/* Step 1: Product */}
        {step === 'product' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
            <p className="text-sm text-muted-foreground">{labels.selectItem}</p>
            <div className="grid grid-cols-2 gap-2 max-h-[40vh] overflow-y-auto">
              {products.map((product) => (
                <button
                  key={product.id}
                  onClick={() => { setSelectedProduct(product); setStep('table'); }}
                  className="p-3 rounded-xl text-left transition-all bg-white/5 hover:bg-white/10 hover:border-pink-500/30 border border-transparent"
                >
                  {product.image && (
                    <img src={getImageUrl(product.image)} alt="" className="w-full h-20 rounded-lg object-cover mb-2" />
                  )}
                  <p className="text-sm font-medium truncate">
                    {getLocalizedName(product.name, language)}
                  </p>
                  <p className="text-xs text-purple-400 mt-1">
                    {formatCurrency(parseFloat(product.price))}
                  </p>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Step 2: Table */}
        {step === 'table' && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-3">
            <p className="text-sm text-muted-foreground">{labels.selectTable}</p>
            <div className="grid grid-cols-3 gap-2">
              {tables
                .filter((t) => t.id !== tableId)
                .map((table) => (
                  <button
                    key={table.id}
                    onClick={() => { setSelectedTable(table); setStep('confirm'); }}
                    className="p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-all text-center"
                  >
                    <span className="text-lg font-bold">{table.number}</span>
                    <p className="text-xs text-muted-foreground mt-1">{labels.toTable}</p>
                  </button>
                ))}
            </div>
            <Button variant="ghost" onClick={() => setStep('product')} className="w-full">
              {labels.back}
            </Button>
          </motion.div>
        )}

        {/* Step 3: Confirm */}
        {step === 'confirm' && selectedProduct && selectedTable && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
            {/* Gift summary */}
            <div className="p-4 rounded-xl bg-pink-500/10 border border-pink-500/20 text-center">
              <Gift size={24} className="text-pink-400 mx-auto mb-2" />
              <p className="font-medium">
                {getLocalizedName(selectedProduct.name, language)}
              </p>
              <p className="text-sm text-muted-foreground">
                → {labels.toTable} {selectedTable.number}
              </p>
            </div>

            {/* Message input */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <MessageCircle size={14} className="text-pink-400" />
                <label className="text-sm font-medium">
                  {language === 'tk' ? 'Hatyng' : language === 'ru' ? 'Сообщение' : language === 'tr' ? 'Mesaj' : 'Message'}
                </label>
              </div>
              <textarea
                placeholder={labels.message}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={2}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-pink-500/50 text-sm resize-none"
              />
            </div>

            {/* Payment notice */}
            <div className="flex items-center gap-2 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
              <CreditCard size={16} className="text-yellow-400 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-xs text-yellow-400 font-medium">{labels.youPay}</p>
                <p className="text-sm font-bold text-gradient">
                  {formatCurrency(parseFloat(selectedProduct.price))}
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setStep('table')} className="flex-1">
                {labels.back}
              </Button>
              <Button onClick={handleSendGift} disabled={sending} className="flex-1 gradient-accent">
                {sending ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                ) : (
                  <Send size={16} className="mr-2" />
                )}
                {sending ? labels.sending : labels.send}
              </Button>
            </div>
          </motion.div>
        )}
      </div>
    </Modal>
  );
}
