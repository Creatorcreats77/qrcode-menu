'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, CheckCircle, ChefHat, Truck, XCircle, RefreshCw, Filter, Gift } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { getSocket } from '@/lib/socket';
import toast from 'react-hot-toast';

interface Order {
  id: number;
  tableId: number;
  table: { number: number; name: string };
  status: string;
  total: string;
  notes?: string;
  sessionId?: string;
  createdAt: string;
  items: {
    id: number;
    quantity: number;
    price: string;
    isGift: boolean;
    notes?: string;
    product: {
      name: Record<string, string>;
    };
  }[];
}

interface Table {
  id: number;
  number: number;
  name: string;
}

const statusConfig: Record<string, { label: string; color: string; icon: any; badge: string }> = {
  pending: { label: 'Pending', color: 'text-yellow-400', icon: Clock, badge: 'warning' },
  preparing: { label: 'Preparing', color: 'text-blue-400', icon: ChefHat, badge: 'default' },
  ready: { label: 'Ready', color: 'text-green-400', icon: CheckCircle, badge: 'success' },
  delivered: { label: 'Delivered', color: 'text-gray-400', icon: Truck, badge: 'default' },
  cancelled: { label: 'Cancelled', color: 'text-red-400', icon: XCircle, badge: 'error' },
};

const statusFlow = ['pending', 'preparing', 'ready', 'delivered'];

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('');
  const [tableFilter, setTableFilter] = useState<number | null>(null);

  const fetchOrders = async () => {
    try {
      const params = new URLSearchParams();
      if (filter) params.set('status', filter);
      if (tableFilter) params.set('tableId', tableFilter.toString());
      const query = params.toString() ? `?${params.toString()}` : '';
      const data = await api.get<{ orders: Order[] }>(`/orders${query}`, true);
      setOrders(data.orders);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    api.get<Table[]>('/tables').then(setTables).catch(() => {});

    const socket = getSocket();
    socket.emit('join-admin');

    socket.on('order-received', (order: Order) => {
      setOrders((prev) => [order, ...prev]);
      toast.success(`New order from Table ${order.table?.number || order.tableId}`);
    });

    socket.on('order-status-updated', (updated: Order) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === updated.id ? updated : o))
      );
    });

    return () => {
      socket.off('order-received');
      socket.off('order-status-updated');
    };
  }, []);

  // Re-fetch when filters change
  useEffect(() => {
    setLoading(true);
    fetchOrders();
  }, [filter, tableFilter]);

  const updateStatus = async (orderId: number, status: string) => {
    try {
      await api.put(`/orders/${orderId}/status`, { status }, true);
      toast.success(`Order #${orderId} updated to ${status}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update order status');
    }
  };

  const getNextStatus = (currentStatus: string) => {
    const idx = statusFlow.indexOf(currentStatus);
    if (idx < statusFlow.length - 1) return statusFlow[idx + 1];
    return null;
  };

  if (loading && orders.length === 0) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Orders</h1>
          <p className="text-muted-foreground">{orders.length} orders found</p>
        </div>
        <Button variant="secondary" onClick={fetchOrders}>
          <RefreshCw size={16} className="mr-2" />
          Refresh
        </Button>
      </div>

      {/* Status Filters */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setFilter('')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
            !filter ? 'gradient-primary text-white' : 'glass text-muted-foreground hover:text-foreground'
          }`}
        >
          All
        </button>
        {Object.entries(statusConfig).map(([key, config]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              filter === key ? 'gradient-primary text-white' : 'glass text-muted-foreground hover:text-foreground'
            }`}
          >
            {config.label}
          </button>
        ))}
      </div>

      {/* Table Filter */}
      {tables.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <Filter size={14} className="text-muted-foreground" />
          <span className="text-xs text-muted-foreground mr-1">Table:</span>
          <button
            onClick={() => setTableFilter(null)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              tableFilter === null ? 'gradient-primary text-white' : 'glass text-muted-foreground hover:text-foreground'
            }`}
          >
            All
          </button>
          {tables.map((table) => (
            <button
              key={table.id}
              onClick={() => setTableFilter(table.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                tableFilter === table.id ? 'gradient-primary text-white' : 'glass text-muted-foreground hover:text-foreground'
              }`}
            >
              {table.name || `Table ${table.number}`}
            </button>
          ))}
        </div>
      )}

      {/* Orders List */}
      <div className="space-y-4">
        <AnimatePresence>
          {orders.map((order) => {
            const config = statusConfig[order.status] || statusConfig.pending;
            const StatusIcon = config.icon;
            const nextStatus = getNextStatus(order.status);
            const hasGiftItems = order.items.some((item) => item.isGift);

            return (
              <motion.div
                key={order.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <Card className={`transition-all ${
                hasGiftItems ? 'border-pink-500/20 hover:border-pink-500/40' : 'hover:border-purple-500/20'
              }`}>
                  <CardContent>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          hasGiftItems ? 'bg-pink-500/20' :
                          order.status === 'pending' ? 'bg-yellow-500/20' :
                          order.status === 'preparing' ? 'bg-blue-500/20' :
                          order.status === 'ready' ? 'bg-green-500/20' :
                          'bg-white/10'
                        }`}>
                          {hasGiftItems ? (
                            <Gift size={22} className="text-pink-400" />
                          ) : (
                            <StatusIcon size={22} className={config.color} />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold">Order #{order.id}</span>
                            <Badge variant={config.badge as any}>{config.label}</Badge>
                            {hasGiftItems && (
                              <Badge variant="gift">Gift Order</Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mb-1">
                            Table {order.table?.number}
                            {order.sessionId && (
                              <span className="ml-1.5 text-xs font-mono bg-purple-500/10 text-purple-400 px-1.5 py-0.5 rounded">
                                #{order.sessionId}
                              </span>
                            )}
                            {' '}&bull; {new Date(order.createdAt).toLocaleString()}
                          </p>
                          {/* Gift note */}
                          {order.notes && order.notes.includes('Gift to') && (
                            <p className="text-xs text-pink-400 mb-2 flex items-center gap-1">
                              <Gift size={11} />
                              {order.notes}
                            </p>
                          )}
                          <div className="space-y-1">
                            {order.items.map((item) => (
                              <div key={item.id} className="flex items-center gap-2 text-sm">
                                <span className="text-muted-foreground">{item.quantity}x</span>
                                <span>{item.product.name.en || Object.values(item.product.name)[0]}</span>
                                {item.isGift && (
                                  <Badge variant="gift">Gift</Badge>
                                )}
                                {item.notes && (
                                  <span className="text-xs text-muted-foreground italic">({item.notes})</span>
                                )}
                                <span className="text-muted-foreground ml-auto">
                                  {formatCurrency(parseFloat(item.price) * item.quantity)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2 ml-auto">
                        <span className="text-xl font-bold text-gradient">
                          {formatCurrency(parseFloat(order.total))}
                        </span>
                        {nextStatus && (
                          <Button
                            size="sm"
                            onClick={() => updateStatus(order.id, nextStatus)}
                          >
                            Mark as {statusConfig[nextStatus]?.label}
                          </Button>
                        )}
                        {order.status === 'pending' && (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => updateStatus(order.id, 'cancelled')}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {orders.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            No orders found
          </div>
        )}
      </div>
    </div>
  );
}
