'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus, X } from 'lucide-react';
import { useCartStore } from '@/store/cart-store';
import { getLocalizedName, formatCurrency } from '@/lib/utils';
import { getImageUrl } from '@/lib/api';

interface Product {
  id: number;
  name: Record<string, string>;
  description?: Record<string, string>;
  price: string;
  image?: string;
}

interface ProductCardProps {
  product: Product;
  language: string;
  index: number;
}

export function ProductCard({ product, language, index }: ProductCardProps) {
  const { items, addItem, updateQuantity } = useCartStore();
  const [expanded, setExpanded] = useState(false);
  const cartItem = items.find((i) => i.productId === product.id && !i.isGift);
  const qty = cartItem?.quantity || 0;

  const handleAdd = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    addItem({
      productId: product.id,
      name: product.name,
      price: parseFloat(product.price),
      image: product.image,
    });
  };

  const handleDecrease = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (qty > 0) {
      updateQuantity(product.id, qty - 1);
    }
  };

  const description = product.description ? getLocalizedName(product.description, language) : '';

  return (
    <>
      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        onClick={() => setExpanded(true)}
        className="glass rounded-2xl overflow-hidden group hover:border-purple-500/30 transition-all duration-300 cursor-pointer"
      >
        {/* Image */}
        <div className="relative h-32 bg-gradient-to-br from-purple-100 to-blue-100 dark:from-purple-900/30 dark:to-blue-900/30 overflow-hidden">
          {product.image ? (
            <img
              src={getImageUrl(product.image)}
              alt={getLocalizedName(product.name, language)}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-4xl opacity-30">🍽️</span>
            </div>
          )}

          {/* Quantity badge */}
          <AnimatePresence>
            {qty > 0 && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="absolute top-2 right-2 w-6 h-6 rounded-full bg-purple-600 text-white text-xs font-bold flex items-center justify-center shadow-lg"
              >
                {qty}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Info */}
        <div className="p-3">
          <h3 className="font-medium text-sm truncate mb-1">
            {getLocalizedName(product.name, language)}
          </h3>
          <div className="flex items-center justify-between">
            <span className="text-purple-400 font-bold text-sm">
              {formatCurrency(parseFloat(product.price))}
            </span>

            <AnimatePresence mode="wait">
              {qty === 0 ? (
                <motion.button
                  key="add"
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  whileTap={{ scale: 0.85 }}
                  onClick={handleAdd}
                  className="w-8 h-8 rounded-full flex items-center justify-center gradient-primary shadow-lg shadow-purple-500/30"
                >
                  <Plus size={14} className="text-white" />
                </motion.button>
              ) : (
                <motion.div
                  key="controls"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="flex items-center gap-1.5"
                >
                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={handleDecrease}
                    className="w-7 h-7 rounded-full flex items-center justify-center bg-white/10 hover:bg-red-500/20 transition-colors"
                  >
                    <Minus size={12} />
                  </motion.button>
                  <span className="text-sm font-bold w-5 text-center">{qty}</span>
                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={handleAdd}
                    className="w-7 h-7 rounded-full flex items-center justify-center gradient-primary shadow-md shadow-purple-500/20"
                  >
                    <Plus size={12} className="text-white" />
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      {/* Expanded Detail Modal */}
      <AnimatePresence>
        {expanded && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
              onClick={() => setExpanded(false)}
            />

            {/* Detail Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', damping: 28, stiffness: 350 }}
              className="fixed inset-x-3 top-[8%] md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:max-w-md md:w-full z-50 bg-background rounded-3xl overflow-hidden shadow-2xl shadow-black/40 border border-white/10"
            >
              {/* Close */}
              <button
                onClick={() => setExpanded(false)}
                className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/40 backdrop-blur-sm hover:bg-black/60 transition-colors"
              >
                <X size={18} className="text-white" />
              </button>

              {/* Large Image */}
              <div className="relative w-full h-56 sm:h-64 bg-gradient-to-br from-purple-100 to-blue-100 dark:from-purple-900/30 dark:to-blue-900/30 overflow-hidden">
                {product.image ? (
                  <motion.img
                    initial={{ scale: 1.1 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5 }}
                    src={getImageUrl(product.image)}
                    alt={getLocalizedName(product.name, language)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="text-7xl opacity-20">🍽️</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
              </div>

              {/* Content */}
              <div className="px-5 pb-5 -mt-6 relative">
                <motion.h2
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="text-xl font-bold mb-1"
                >
                  {getLocalizedName(product.name, language)}
                </motion.h2>

                <motion.span
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 }}
                  className="text-lg font-bold text-gradient inline-block mb-3"
                >
                  {formatCurrency(parseFloat(product.price))}
                </motion.span>

                {/* Description */}
                {description && (
                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="text-sm text-muted-foreground leading-relaxed mb-5"
                  >
                    {description}
                  </motion.p>
                )}

                {!description && (
                  <div className="mb-5" />
                )}

                {/* Add to Cart Controls */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 }}
                  className="flex items-center justify-between"
                >
                  {/* Quantity */}
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleDecrease}
                      disabled={qty === 0}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                        qty === 0
                          ? 'bg-white/5 text-muted-foreground/30 cursor-not-allowed'
                          : 'bg-white/10 hover:bg-red-500/20 active:scale-95'
                      }`}
                    >
                      <Minus size={16} />
                    </button>
                    <span className="text-lg font-bold w-8 text-center">{qty}</span>
                    <button
                      onClick={() => handleAdd()}
                      className="w-10 h-10 rounded-xl flex items-center justify-center gradient-primary shadow-lg shadow-purple-500/20 active:scale-95 transition-transform"
                    >
                      <Plus size={16} className="text-white" />
                    </button>
                  </div>

                  {/* Add button */}
                  {qty === 0 ? (
                    <button
                      onClick={() => handleAdd()}
                      className="px-6 py-3 rounded-xl gradient-primary text-white font-semibold text-sm shadow-lg shadow-purple-500/20 active:scale-95 transition-transform"
                    >
                      {language === 'tk' ? 'Goş' :
                       language === 'ru' ? 'Добавить' :
                       language === 'tr' ? 'Ekle' : 'Add to Cart'}
                    </button>
                  ) : (
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">
                        {language === 'tk' ? 'Jemi' :
                         language === 'ru' ? 'Итого' :
                         language === 'tr' ? 'Toplam' : 'Total'}
                      </p>
                      <p className="text-lg font-bold text-gradient">
                        {formatCurrency(parseFloat(product.price) * qty)}
                      </p>
                    </div>
                  )}
                </motion.div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
