'use client';

import { useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useCartStore } from '@/store/cart-store';
import { useTheme } from '@/components/theme-provider';
import { CategoryPage } from '@/components/menu/category-page';
import { GiftNotification } from '@/components/gift/gift-notification';
import { getSocket } from '@/lib/socket';

function MenuPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { setTableId, setTableSession, tableId } = useCartStore();
  const { setTableId: setThemeTableId } = useTheme();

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

  const handleSelectCategory = (categoryId: number) => {
    const tableParam = tableId || searchParams.get('table') || '';
    router.push(`/menu/category/${categoryId}?table=${tableParam}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <CategoryPage onSelectCategory={handleSelectCategory} />
      <GiftNotification />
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
