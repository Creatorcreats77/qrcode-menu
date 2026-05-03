import { useEffect } from 'react';
import { useCartStore } from '@/store/cart-store';
import { getSocket } from '@/lib/socket';
import { api } from '@/lib/api';

export function useTableOrderSync() {
  const { tableId, sessionId, setOrderedItemsFromBackend, clearLockedCart } = useCartStore();

  useEffect(() => {
    if (!tableId) return;

    const fetchOrders = async () => {
      try {
        const orders = await api.get(`/orders/table/${tableId}`);

        // Only sync orders from OTHER sessions to avoid replacing our local
        // combo display with individual backend products from our own order
        const otherSessionOrders = orders.filter(
          (o: any) => o.sessionId !== sessionId
        );

        const fetchedItems: any[] = [];
        otherSessionOrders.forEach((order: any) => {
          order.items.forEach((item: any) => {
            const isCombo = !!item.combo;
            const itemData = isCombo ? item.combo : item.product;
            
            fetchedItems.push({
              productId: item.productId,
              comboId: item.comboId,
              isCombo: isCombo,
              name: itemData.name,
              price: parseFloat(item.price),
              quantity: item.quantity,
              image: itemData.image,
              notes: item.notes,
              isGift: item.isGift,
              status: 'ordered',
            });
          });
        });

        setOrderedItemsFromBackend(fetchedItems);
      } catch (error) {
        console.error('Failed to fetch table orders:', error);
      }
    };

    // Initial fetch on mount
    fetchOrders();

    const socket = getSocket();

    // Listen for new orders from other devices
    socket.on('table-order-updated', fetchOrders);

    // Listen for bill closure — clear everything
    socket.on('bill-closed', () => {
      clearLockedCart();
    });

    return () => {
      socket.off('table-order-updated', fetchOrders);
      socket.off('bill-closed');
    };
  }, [tableId, sessionId, setOrderedItemsFromBackend, clearLockedCart]);
}
