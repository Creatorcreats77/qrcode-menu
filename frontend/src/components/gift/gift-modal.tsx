'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Gift, Send, CreditCard } from 'lucide-react';
import { DotLottieReact } from '@lottiefiles/dotlottie-react';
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

interface Category {
  id: number;
  name: Record<string, string>;
  image?: string;
}

interface Product {
  id: number;
  name: Record<string, string>;
  price: string;
  image?: string;
  category?: Category;
}

interface GiftModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GiftModal({ isOpen, onClose }: GiftModalProps) {
  const [step, setStep] = useState<'category' | 'product' | 'table' | 'confirm'>('category');
  const [tables, setTables] = useState<Table[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [sending, setSending] = useState(false);
  const { tableId, language } = useCartStore();

  const labels = {
    title: language === 'tk' ? 'Sowgat iber' : language === 'ru' ? 'Отправить подарок' : language === 'tr' ? 'Hediye gonder' : 'Send a Gift',
    selectItem: language === 'tk' ? 'Sowgat bermek ucin haryt sayla' : language === 'ru' ? 'Выберите товар для подарка' : language === 'tr' ? 'Hediye icin urun sec' : 'Select an item to send as a gift',
    selectTable: language === 'tk' ? 'Stol sayla' : language === 'ru' ? 'Выберите стол' : language === 'tr' ? 'Masa sec' : 'Select the table to send to',
    sending: language === 'tk' ? 'Iberilýar' : language === 'ru' ? 'Отправляю' : language === 'tr' ? 'Gonderiliyor' : 'Sending',
    toTable: language === 'tk' ? 'Stol' : language === 'ru' ? 'Стол' : language === 'tr' ? 'Masa' : 'Table',
    youPay: language === 'tk' ? 'Siz toleyarsiniz' : language === 'ru' ? 'Вы оплачиваете' : language === 'tr' ? 'Siz odiyorsunuz' : 'You will be charged',
    back: language === 'tk' ? 'Yza' : language === 'ru' ? 'Назад' : language === 'tr' ? 'Geri' : 'Back',
    send: language === 'tk' ? 'Iber' : language === 'ru' ? 'Отправить' : language === 'tr' ? 'Gonder' : 'Send Gift',
  };

  const categories = products.reduce<Category[]>((acc, product) => {
    if (product.category && !acc.find((c) => c.id === product.category!.id)) {
      acc.push(product.category);
    }
    return acc;
  }, []);

  const filteredProducts = selectedCategory
    ? products.filter((p) => p.category?.id === selectedCategory.id)
    : products;

  useEffect(() => {
    if (isOpen) {
      api.get<Table[]>('/tables').then(setTables);
      api.get<Product[]>('/menu/products').then(setProducts);
      setStep('category');
      setSelectedCategory(null);
      setSelectedProduct(null);
      setSelectedTable(null);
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
    <Modal isOpen={isOpen} onClose={onClose} title={
      <span className="flex items-center gap-2">
        <DotLottieReact src="/gift-animation.lottie" loop autoplay className="h-8 w-8" />
        {labels.title}
      </span>
    }>
      <div className="space-y-4">
        {/* Step 1: Category */}
        {step === 'category' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
            <p className="text-sm text-muted-foreground">{labels.selectItem}</p>
            <div className="grid grid-cols-2 gap-2 max-h-[40vh] overflow-y-auto">
              {categories.map((category) => (
                <button
                  key={category.id}
                  onClick={() => { setSelectedCategory(category); setStep('product'); }}
                  className="rounded-xl overflow-hidden text-center transition-all bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 hover:border-pink-500/30 border border-transparent"
                >
                  {category.image ? (
                    <img src={getImageUrl(category.image)} alt="" className="w-full h-20 object-cover" />
                  ) : (
                    <div className="w-full h-20 bg-zinc-200 dark:bg-white/10 flex items-center justify-center">
                      <Gift size={24} className="text-muted-foreground" />
                    </div>
                  )}
                  <div className="p-3">
                    <p className="text-sm font-semibold">
                      {getLocalizedName(category.name, language)}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {products.filter((p) => p.category?.id === category.id).length} {language === 'tr' ? 'urun' : language === 'ru' ? 'товар.' : 'items'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Step 2: Product */}
        {step === 'product' && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-3">
            {selectedCategory && (
              <p className="text-sm font-medium text-pink-400">
                {getLocalizedName(selectedCategory.name, language)}
              </p>
            )}
            <div className="flex flex-col gap-2 max-h-[40vh] overflow-y-auto">
              {filteredProducts.map((product) => (
                <button
                  key={product.id}
                  onClick={() => { setSelectedProduct(product); setStep('table'); }}
                  className="flex items-center gap-3 p-3 rounded-xl text-left transition-all bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 hover:border-pink-500/30 border border-transparent"
                >
                  {product.image ? (
                    <img src={getImageUrl(product.image)} alt="" className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-zinc-200 dark:bg-white/10 flex items-center justify-center flex-shrink-0">
                      <Gift size={16} className="text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {getLocalizedName(product.name, language)}
                    </p>
                    <p className="text-xs text-purple-400 mt-0.5">
                      {formatCurrency(parseFloat(product.price))}
                    </p>
                  </div>
                </button>
              ))}
            </div>
            <Button variant="ghost" onClick={() => setStep('category')} className="w-full">
              {labels.back}
            </Button>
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
