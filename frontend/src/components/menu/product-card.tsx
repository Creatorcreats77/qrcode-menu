"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Minus, X, Tag, Utensils, Coins } from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { getLocalizedName, formatCurrency } from "@/lib/utils";
import { getImageUrl } from "@/lib/api";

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
  categoryName?: Record<string, string>;
}

export function ProductCard({
  product,
  language,
  index,
  categoryName,
}: ProductCardProps) {
  const { items, addItem, updateQuantity } = useCartStore();
  const [mounted, setMounted] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (expanded) {
      const scrollBarWidth =
        window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      document.body.style.paddingRight = `${scrollBarWidth}px`;
    } else {
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
    }
    return () => {
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
    };
  }, [expanded]);

  const lang = mounted ? language : "en";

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

  const description = product.description
    ? getLocalizedName(product.description, lang)
    : "";

  return (
    <>
      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        onClick={() => setExpanded(true)}
        className="relative flex flex-col bg-white dark:bg-zinc-900 rounded-[16px] overflow-hidden shadow-sm border border-[0.2px] border-black/5 dark:border-white/10 group hover:shadow-md transition-all h-full"
      >
        {/* Image */}
        <div className="relative h-32 md:h-40 overflow-hidden bg-zinc-50 dark:bg-zinc-800">
          {product.image ? (
            <img
              src={getImageUrl(product.image)}
              alt={getLocalizedName(product.name, lang)}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-4xl opacity-20">🍽️</span>
            </div>
          )}

          {/* Quantity badge */}
          <AnimatePresence>
            {qty > 0 && (
              <motion.div
                initial={{ scale: 0, rotate: -15 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0 }}
                className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-orange-600 text-white text-[10px] font-bold flex items-center justify-center shadow-lg z-20"
              >
                {qty}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>

        {/* Info */}
        <div className="p-3 flex flex-col flex-1 justify-between gap-2">
          <div>
            <h3 className="font-bold text-[14px] dark:text-white text-zinc-800 truncate leading-tight mb-0.5">
              {getLocalizedName(product.name, lang)}
            </h3>
            {description && (
              <p className="text-[10px] text-zinc-400 line-clamp-1 mb-1">
                {description}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between mt-auto pt-1">
            <span className="text-orange-500 dark:text-orange-500 font-bold text-sm">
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
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-orange-50 dark:bg-orange-500/10 border border-orange-200/50 dark:border-orange-500/30 text-orange-600 dark:text-orange-400 shadow-sm active:bg-orange-100 transition-colors"
                >
                  <Plus size={16} />
                </motion.button>
              ) : (
                <motion.div
                  key="controls"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="flex items-center gap-1 bg-zinc-50 dark:bg-white/5 rounded-full p-0.5 border border-black/5 dark:border-white/5"
                >
                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={handleDecrease}
                    className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-red-500/10 text-zinc-400 hover:text-red-500 transition-colors"
                  >
                    <Minus size={14} />
                  </motion.button>
                  <span className="text-xs font-bold w-4 text-center dark:text-white">
                    {qty}
                  </span>
                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={handleAdd}
                    className="w-7 h-7 rounded-full flex items-center justify-center bg-orange-500 text-white shadow-md active:bg-orange-600 transition-colors"
                  >
                    <Plus size={14} />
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
              className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100]"
              onClick={() => setExpanded(false)}
            />

            {/* Detail Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="fixed inset-x-4 top-[6%] bottom-[10%] md:inset-x-12 lg:inset-x-64 z-[101] bg-white dark:bg-zinc-900 rounded-[24px] md:rounded-[32px] overflow-hidden shadow-2xl flex flex-col border border-black/5 dark:border-white/10 overscroll-contain"
              // className="fixed inset-x-4 top-[6%] bottom-[10%] md:inset-x-4 md:left-1/2 md:-translate-x-1/2 md:top-1/2 md:-translate-y-1/2 md:max-w-4xl md:h-[min(800px,85vh)] md:w-full z-[101] bg-white dark:bg-zinc-900 rounded-[24px] md:rounded-[32px] overflow-hidden shadow-2xl flex flex-col md:flex-row border border-black/5 dark:border-white/10 overscroll-contain"
            >
              {/* Close */}
              <button
                onClick={() => setExpanded(false)}
                className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/80 dark:bg-black/40 backdrop-blur-sm shadow-md hover:bg-white dark:hover:bg-black/60 transition-colors border border-black/5 dark:border-white/10"
              >
                <X size={20} className="text-zinc-800 dark:text-white" />
              </button>

              {/* Large Image Section */}
              <div className="relative w-full h-[50%] md:h-[70%] flex-shrink-0 bg-zinc-50 dark:bg-zinc-800">
                {product.image ? (
                  <motion.img
                    initial={{ scale: 1.1 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.7 }}
                    src={getImageUrl(product.image)}
                    alt={getLocalizedName(product.name, lang)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="text-8xl opacity-10">🍽️</span>
                  </div>
                )}
                <div className="absolute inset-0" />
              </div>

              {/* Content Section */}
              <div className="flex-1 px-6 pb-6 -mt-10 md:mt-0 relative z-10 flex flex-col bg-white dark:bg-zinc-900 rounded-t-[32px] md:rounded-t-none overflow-hidden">
                <div className="flex pt-6">
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="md:flex md:flex-row items-center justify-around w-full md:flex-wrap"
                  >
                    {categoryName && (
                      <div className="flex items-center gap-2 py-3">
                        <div className="w-6 h-6 rounded-full bg-orange-500/10 flex items-center justify-center">
                          <Tag size={12} className="text-orange-500" />
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
                          {lang === "tk"
                            ? "Kategoriýa:"
                            : lang === "ru"
                              ? "Категория:"
                              : lang === "tr"
                                ? "Kategori:"
                                : "Category:"}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-500">
                          {getLocalizedName(categoryName, lang)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-3 py-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-white/5 flex items-center justify-center shrink-0">
                        <Utensils
                          size={20}
                          className="text-zinc-500 dark:text-zinc-400"
                        />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
                          {lang === "tk"
                            ? "Ady:"
                            : lang === "ru"
                              ? "Название:"
                              : lang === "tr"
                                ? "İsim:"
                                : "Name:"}
                        </span>
                        <h2 className="text-2xl md:text-3xl font-bold dark:text-white leading-tight">
                          {getLocalizedName(product.name, lang)}
                        </h2>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 bg-orange-50 dark:bg-orange-500/10 px-4 py-2 rounded-2xl">
                      <Coins
                        size={18}
                        className="text-orange-600 dark:text-orange-400"
                      />
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-600/60 dark:text-orange-400/60">
                          {lang === "tk"
                            ? "Bahasy:"
                            : lang === "ru"
                              ? "Цена:"
                              : lang === "tr"
                                ? "Fiyat:"
                                : "Price:"}
                        </span>
                        <span className="text-xl font-bold text-orange-600 dark:text-orange-400">
                          {formatCurrency(parseFloat(product.price))}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Bottom Bar Controls */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="mt-6 pt-6 border-t border-black/5 dark:border-white/5 flex items-center justify-between gap-4"
                >
                  {qty === 0 ? (
                    <button
                      onClick={() => handleAdd()}
                      className="flex-1 py-4 text-sm rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-bold shadow-lg shadow-orange-600/20 active:scale-95 transition-all flex items-center justify-center gap-2"
                    >
                      <Plus size={18} />
                      {lang === "tk"
                        ? "Goş"
                        : lang === "ru"
                          ? "Добавить"
                          : lang === "tr"
                            ? "Ekle"
                            : "Add to Cart"}
                    </button>
                  ) : (
                    <div className="flex-1 text-left">
                      <p className="text-xs text-zinc-400 mb-0.5">
                        {lang === "tk"
                          ? "Jemi bahasy"
                          : lang === "ru"
                            ? "Итоговая сумма"
                            : lang === "tr"
                              ? "Toplam tutar"
                              : "Total Price"}
                      </p>
                      <p className="text-2xl font-bold text-zinc-900 dark:text-white">
                        {formatCurrency(parseFloat(product.price) * qty)}
                      </p>
                    </div>
                  )}
                  {/* Quantity Selector */}
                  <div className="flex items-center gap-4 bg-zinc-100 dark:bg-white/5 p-1 rounded-2xl border border-black/5 dark:border-white/5">
                    <button
                      onClick={handleDecrease}
                      disabled={qty === 0}
                      className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
                        qty === 0
                          ? "text-zinc-300 dark:text-zinc-700 cursor-not-allowed"
                          : "hover:bg-white dark:hover:bg-white/10 active:scale-90 text-red-500 shadow-sm"
                      }`}
                    >
                      <Minus size={20} />
                    </button>
                    <span className="text-xl font-bold w-8 text-center dark:text-white">
                      {qty}
                    </span>
                    <button
                      onClick={() => handleAdd()}
                      className="w-11 h-11 rounded-xl flex items-center justify-center bg-white dark:bg-white/10 shadow-sm active:scale-90 transition-all text-orange-500"
                    >
                      <Plus size={20} />
                    </button>
                  </div>

                  {/* Add/Total Button */}
                </motion.div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
