'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useCartStore } from '@/store/cart-store';
import { CategoryPage } from '@/components/menu/category-page';
import { MenuContent } from '@/components/menu/menu-content';
import { CartModal } from '@/components/cart/cart-modal';
import { GiftNotification } from '@/components/gift/gift-notification';
import { BottomNav } from '@/components/menu/bottom-nav';
import { getSocket } from '@/lib/socket';

function MenuPageContent() {
  const searchParams = useSearchParams();
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const { setTableId, setTableSession } = useCartStore();

  useEffect(() => {
    const tableParam = searchParams.get('table');
    if (tableParam) {
      const tableId = parseInt(tableParam);
      setTableId(tableId);
      setTableSession(tableParam);
      const socket = getSocket();
      socket.emit('join-table', tableId);
    }
  }, [searchParams, setTableId, setTableSession]);

  return (
    <div className="min-h-screen bg-background">
      <AnimatePresence mode="wait">
        {selectedCategory === null ? (
          <motion.div
            key="categories"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.2 }}
          >
            <CategoryPage onSelectCategory={(id) => setSelectedCategory(id)} />
          </motion.div>
        ) : (
          <motion.div
            key="products"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 30 }}
            transition={{ duration: 0.2 }}
          >
            <MenuContent
              initialCategoryId={selectedCategory}
              onBack={() => {
                window.scrollTo({ top: 0 });
                setSelectedCategory(null);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <CartModal isOpen={cartOpen} onClose={() => setCartOpen(false)} />
      <GiftNotification />

      {/* Bottom nav on both pages */}
      <BottomNav
        onCartOpen={() => setCartOpen(true)}
        onHome={() => {
          window.scrollTo({ top: 0 });
          setSelectedCategory(null);
        }}
      />
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <MenuPageContent />
    </Suspense>
  );
}
