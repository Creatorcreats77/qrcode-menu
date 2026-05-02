'use client';

import { useEffect, useState, Suspense } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useCartStore } from '@/store/cart-store';
import { useTheme } from '@/components/theme-provider';
import { MenuContent } from '@/components/menu/menu-content';
import { CartModal } from '@/components/cart/cart-modal';
import { GiftNotification } from '@/components/gift/gift-notification';
import { BottomNav } from '@/components/menu/bottom-nav';
import { getSocket } from '@/lib/socket';

function CategoryPageContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [cartOpen, setCartOpen] = useState(false);
  const { setTableId, setTableSession, tableId } = useCartStore();
  const { setTableId: setThemeTableId } = useTheme();

  const categoryId = params.id ? parseInt(params.id as string) : null;

  useEffect(() => {
    const tableParam = searchParams.get('table');
    if (tableParam) {
      const id = parseInt(tableParam);
      setTableId(id);
      setTableSession(tableParam);
      setThemeTableId(tableParam);
      const socket = getSocket();
      socket.emit('join-table', id);
    }
  }, [searchParams, setTableId, setTableSession, setThemeTableId]);

  const goHome = () => {
    const tableParam = tableId || searchParams.get('table') || '';
    router.push(`/menu?table=${tableParam}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <MenuContent
        initialCategoryId={categoryId}
        onBack={goHome}
      />

      <CartModal isOpen={cartOpen} onClose={() => setCartOpen(false)} />
      <GiftNotification />

      <BottomNav
        onCartOpen={() => setCartOpen(true)}
        onHome={goHome}
      />
    </div>
  );
}

export default function CategoryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <CategoryPageContent />
    </Suspense>
  );
}
