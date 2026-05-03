'use client';

import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  ShoppingCart,
  Bell,
  QrCode,
  Download,
  ChevronDown,
  ChevronUp,
  Clock,
  CheckCircle,
  ChefHat,
  X,
  History,
  CreditCard,
  Hash,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { formatCurrency } from '@/lib/utils';
import { QRCodeCanvas } from 'qrcode.react';
import toast from 'react-hot-toast';

interface OrderItem {
  id: number;
  quantity: number;
  price: string;
  isGift: boolean;
  product?: { name: Record<string, string>; image?: string };
  combo?: { name: Record<string, string>; image?: string };
}

interface Order {
  id: number;
  status: string;
  total: string;
  sessionId?: string;
  createdAt: string;
  items: OrderItem[];
}

interface Table {
  id: number;
  number: number;
  tableCode: string;
  name: string;
  status: string;
  orders: Order[];
}

const BASE_URL = typeof window !== 'undefined'
  ? window.location.origin.replace('localhost', window.location.hostname)
  : 'http://localhost:3000';

const statusIcons: Record<string, any> = {
  pending: Clock,
  preparing: ChefHat,
  ready: CheckCircle,
};

const statusColors: Record<string, string> = {
  pending: 'text-yellow-400',
  preparing: 'text-blue-400',
  ready: 'text-green-400',
};

import { useCartStore } from '@/store/cart-store';

const LABELS = {
  tables: { en: 'Tables', tk: 'Stollar', ru: 'Столы', tr: 'Masalar' },
  subtitle: { en: 'Manage restaurant seating and QR codes', tk: 'Restoran oturgyçlaryny we QR kodlaryny dolandyryň', ru: 'Управление столами и QR-кодами ресторана', tr: 'Restoran oturma planini ve QR kodlarini yonetin' },
  addTable: { en: 'Add Table', tk: 'Stol goş', ru: 'Добавить стол', tr: 'Masa Ekle' },
  tableNumber: { en: 'Table Number', tk: 'Stol belgisi', ru: 'Номер стола', tr: 'Masa Numarasi' },
  tableName: { en: 'Table Name', tk: 'Stol ady (islege görä)', ru: 'Название стола (опционально)', tr: 'Masa Adi (istege bagli)' },
  cancel: { en: 'Cancel', tk: 'Yza al', ru: 'Отмена', tr: 'Iptal' },
  create: { en: 'Create', tk: 'Döret', ru: 'Создать', tr: 'Olustur' },
  orderHistory: { en: 'Order History', tk: 'Sargyt taryhy', ru: 'История заказов', tr: 'Siparis Gecmisi' },
  closeBill: { en: 'Close Bill', tk: 'Hasaby ýap', ru: 'Закрыть счет', tr: 'Hesabi Kapat' },
  activeOrders: { en: 'Active Orders', tk: 'Işjeň sargytlar', ru: 'Активные заказы', tr: 'Aktif Siparisler' },
  noActiveOrders: { en: 'No active orders', tk: 'Işjeň sargyt ýok', ru: 'Активных заказов нет', tr: 'Aktif siparis yok' },
  downloadQR: { en: 'Download QR', tk: 'QR göçürip al', ru: 'Скачать QR', tr: 'QR Indir' },
  waiterCalled: { en: 'Waiter Called!', tk: 'Ofisiant çagyryldy!', ru: 'Вызвали официанта!', tr: 'Garson Cagrildi!' },
  viewHistory: { en: 'View History', tk: 'Taryhy gör', ru: 'Посмотреть историю', tr: 'Gecmisi Gor' },
  totalAmount: { en: 'Total Amount', tk: 'Jemi baha', ru: 'Общая сумма', tr: 'Toplam Tutar' },
  noHistory: { en: 'No order history found for this table', tk: 'Bu stol üçin sargyt taryhy tapylmady', ru: 'История заказов для этого стола не найдена', tr: 'Bu masa icin siparis gecmisi bulunamadi' },
};

export default function TablesPage() {
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newTableNumber, setNewTableNumber] = useState('');
  const [newTableName, setNewTableName] = useState('');
  const [waiterCalls, setWaiterCalls] = useState<Set<number>>(new Set());
  const [qrTable, setQrTable] = useState<Table | null>(null);
  const [expandedTable, setExpandedTable] = useState<number | null>(null);
  const [historyTable, setHistoryTable] = useState<Table | null>(null);
  const [historyOrders, setHistoryOrders] = useState<Order[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);
  const { language } = useCartStore();

  const t = (key: keyof typeof LABELS) => LABELS[key][language as keyof (typeof LABELS)[typeof key]] || LABELS[key].en;

  const fetchTables = async () => {
    try {
      const data = await api.get<Table[]>('/tables');
      setTables(data);
    } catch (error) {
      console.error('Failed to fetch tables:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTables();

    const socket = getSocket();
    socket.emit('join-admin');

    socket.on('waiter-called', (data: any) => {
      setWaiterCalls((prev) => new Set([...prev, data.tableId]));
      toast(`Table ${data.tableNumber} needs a waiter!`, { icon: '🔔' });
      setTimeout(() => {
        setWaiterCalls((prev) => {
          const next = new Set(prev);
          next.delete(data.tableId);
          return next;
        });
      }, 30000);
    });

    socket.on('order-received', () => fetchTables());
    socket.on('order-status-updated', () => fetchTables());
    socket.on('table-updated', () => fetchTables());

    return () => {
      socket.off('waiter-called');
      socket.off('order-received');
      socket.off('order-status-updated');
      socket.off('table-updated');
    };
  }, []);

  const handleCreateTable = async () => {
    if (!newTableNumber) return;
    try {
      await api.post('/tables', {
        number: parseInt(newTableNumber),
        name: newTableName || `Table ${newTableNumber}`,
      }, true);
      setShowCreate(false);
      setNewTableNumber('');
      setNewTableName('');
      fetchTables();
      toast.success('Table created');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create table');
    }
  };

  const handleCloseBill = async (table: Table) => {
    try {
      await api.post(`/tables/${table.id}/close-bill`, {}, true);
      toast.success(`Table ${table.number} bill closed`);
      setExpandedTable(null);
      fetchTables();
    } catch (error: any) {
      toast.error(error.message || 'Failed to close bill');
    }
  };

  const openHistory = async (table: Table) => {
    setHistoryTable(table);
    setHistoryLoading(true);
    try {
      const orders = await api.get<Order[]>(`/tables/${table.id}/history`, true);
      setHistoryOrders(orders);
    } catch {
      toast.error('Failed to load history');
    } finally {
      setHistoryLoading(false);
    }
  };

  const getMenuUrl = (table: Table) => `${BASE_URL}/menu?table=${table.tableCode || table.number}`;

  const downloadQR = (table: Table) => {
    const canvas = qrRef.current?.querySelector('canvas');
    if (!canvas) return;
    const exportCanvas = document.createElement('canvas');
    const ctx = exportCanvas.getContext('2d')!;
    const padding = 40;
    const textHeight = 50;
    exportCanvas.width = canvas.width + padding * 2;
    exportCanvas.height = canvas.height + padding * 2 + textHeight;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    ctx.drawImage(canvas, padding, padding);
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(table.name || `Table ${table.number}`, exportCanvas.width / 2, canvas.height + padding + 35);
    const link = document.createElement('a');
    link.download = `table-${table.number}-qr.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
    toast.success('QR code downloaded');
  };

  const downloadAllQR = async () => {
    const { QRCodeCanvas: QRC } = await import('qrcode.react');
    const React = await import('react');
    const { createRoot } = await import('react-dom/client');
    for (const table of tables) {
      const wrapper = document.createElement('div');
      wrapper.style.position = 'fixed';
      wrapper.style.left = '-9999px';
      document.body.appendChild(wrapper);
      const root = createRoot(wrapper);
      root.render(React.createElement(QRC, { value: getMenuUrl(table), size: 256, level: 'H' }));
      await new Promise((r) => setTimeout(r, 150));
      const canvas = wrapper.querySelector('canvas');
      if (canvas) {
        const exportCanvas = document.createElement('canvas');
        const ctx = exportCanvas.getContext('2d')!;
        const padding = 40, textHeight = 50;
        exportCanvas.width = canvas.width + padding * 2;
        exportCanvas.height = canvas.height + padding * 2 + textHeight;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
        ctx.drawImage(canvas, padding, padding);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(table.name || `Table ${table.number}`, exportCanvas.width / 2, canvas.height + padding + 35);
        const link = document.createElement('a');
        link.download = `table-${table.number}-qr.png`;
        link.href = exportCanvas.toDataURL('image/png');
        link.click();
      }
      root.unmount();
      wrapper.remove();
    }
    toast.success(`${tables.length} QR codes downloaded`);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'occupied': return 'from-green-500 to-emerald-600';
      case 'reserved': return 'from-yellow-500 to-orange-600';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'occupied': return 'success';
      case 'reserved': return 'warning';
      default: return 'default';
    }
  };

  const getActiveTotal = (orders: Order[]) => {
    return orders.reduce((sum, o) => sum + parseFloat(o.total), 0);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold dark:text-white">{t('tables')}</h1>
          <p className="text-muted-foreground">{t('subtitle')}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={downloadAllQR}>
            <Download size={18} className="mr-2" />
            {language === 'tk' ? 'Ähli QR göçürip al' : language === 'ru' ? 'Скачать все QR' : language === 'tr' ? 'Tum QR lari Indir' : 'Export All QR'}
          </Button>
          <Button onClick={() => setShowCreate(true)}>
            <Plus size={18} className="mr-2" />
            {t('addTable')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tables.map((table, index) => {
          const isExpanded = expandedTable === table.id;
          const activeOrders = table.orders;
          const activeTotal = getActiveTotal(activeOrders);

          return (
            <motion.div
              key={table.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card className={`relative overflow-hidden transition-all ${
                waiterCalls.has(table.id) ? 'border-yellow-500/50 animate-pulse' : ''
              } ${isExpanded ? 'border-purple-500/40' : 'hover:border-purple-500/20'}`}>
                {waiterCalls.has(table.id) && (
                  <div className="absolute top-3 right-3 z-10">
                    <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 1 }}>
                      <Bell size={20} className="text-yellow-400" />
                    </motion.div>
                  </div>
                )}

                <CardContent className="p-0">
                  {/* Table header - clickable */}
                  <button
                    onClick={() => setExpandedTable(isExpanded ? null : table.id)}
                    className="w-full p-4 text-left hover:bg-white/5 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${getStatusColor(table.status)} flex items-center justify-center shadow-lg flex-shrink-0`}>
                        <span className="text-white text-xl font-bold">{table.number}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="font-semibold">{table.name || `Table ${table.number}`}</p>
                          <Badge variant={getStatusBadge(table.status) as any}>
                            {table.status}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Hash size={11} />
                          <span className="font-mono">{table.tableCode || '---'}</span>
                        </div>
                        {activeOrders.length > 0 && (
                          <div className="flex items-center gap-3 mt-1">
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <ShoppingCart size={11} />
                              {activeOrders.length} order{activeOrders.length > 1 ? 's' : ''}
                            </span>
                            <span className="text-xs font-semibold text-purple-400">
                              {formatCurrency(activeTotal)}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {isExpanded ? (
                          <ChevronUp size={18} className="text-muted-foreground" />
                        ) : (
                          <ChevronDown size={18} className="text-muted-foreground" />
                        )}
                      </div>
                    </div>
                  </button>

                  {/* Expanded dropdown */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden border-t border-border"
                      >
                        <div className="p-4 space-y-3">
                          {/* Active orders */}
                          {activeOrders.length > 0 ? (
                            <div className="space-y-2">
                              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Active Orders</p>
                              {activeOrders.map((order) => {
                                const StatusIcon = statusIcons[order.status] || Clock;
                                return (
                                  <div key={order.id} className="glass rounded-xl p-3">
                                    <div className="flex items-center justify-between mb-2">
                                      <div className="flex items-center gap-2">
                                        <StatusIcon size={14} className={statusColors[order.status] || 'text-muted-foreground'} />
                                        <span className="text-sm font-medium">#{order.id}</span>
                                        <Badge variant={
                                          order.status === 'pending' ? 'warning' :
                                          order.status === 'ready' ? 'success' : 'default'
                                        }>
                                          {order.status}
                                        </Badge>
                                      </div>
                                      <span className="text-sm font-semibold text-purple-400">
                                        {formatCurrency(parseFloat(order.total))}
                                      </span>
                                    </div>
                                    <div className="space-y-1">
                                      {order.items.map((item) => (
                                        <div key={item.id} className="flex justify-between text-xs text-muted-foreground">
                                          <span>
                                            {item.quantity}x {
                                              item.combo?.name?.en || 
                                              (item.combo?.name ? Object.values(item.combo.name)[0] : 
                                               (item.product?.name?.en || (item.product?.name ? Object.values(item.product.name)[0] : "Unknown Item")))
                                            }
                                            {item.combo && <span className="ml-1 text-[8px] font-bold text-amber-500 uppercase tracking-tighter">(Combo)</span>}
                                          </span>
                                          <span>{formatCurrency(parseFloat(item.price) * item.quantity)}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })}

                              {/* Total */}
                              <div className="flex items-center justify-between px-1 pt-1">
                                <span className="text-sm font-semibold">Total</span>
                                <span className="text-lg font-bold text-gradient">
                                  {formatCurrency(activeTotal)}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <p className="text-sm text-muted-foreground text-center py-3">No active orders</p>
                          )}

                          {/* Action buttons */}
                          <div className="flex gap-2 pt-1">
                            <button
                              onClick={() => openHistory(table)}
                              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium glass hover:bg-white/10 transition-colors"
                            >
                              <History size={14} />
                              History
                            </button>
                            <button
                              onClick={() => setQrTable(table)}
                              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 transition-colors"
                            >
                              <QrCode size={14} />
                              QR Code
                            </button>
                            {activeOrders.length > 0 && (
                              <button
                                onClick={() => handleCloseBill(table)}
                                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors"
                              >
                                <CreditCard size={14} />
                                Close Bill
                              </button>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* QR Code Modal */}
      <Modal isOpen={!!qrTable} onClose={() => setQrTable(null)} title={`QR Code - ${qrTable?.name || `Table ${qrTable?.number}`}`}>
        {qrTable && (
          <div className="flex flex-col items-center gap-4">
            <div ref={qrRef} className="bg-white p-6 rounded-2xl">
              <QRCodeCanvas value={getMenuUrl(qrTable)} size={256} level="H" includeMargin={false} />
            </div>
            <p className="text-xs text-muted-foreground text-center break-all px-4">{getMenuUrl(qrTable)}</p>
            <div className="flex gap-2 w-full">
              <Button variant="secondary" className="flex-1" onClick={() => {
                navigator.clipboard.writeText(getMenuUrl(qrTable));
                toast.success('URL copied!');
              }}>
                Copy URL
              </Button>
              <Button className="flex-1" onClick={() => downloadQR(qrTable)}>
                <Download size={16} className="mr-2" />
                Download PNG
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Table History Modal */}
      <Modal isOpen={!!historyTable} onClose={() => setHistoryTable(null)} title={`History - ${historyTable?.name || `Table ${historyTable?.number}`}`}>
        {historyLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        ) : historyOrders.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">No order history</p>
        ) : (
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            {historyOrders.map((order) => (
              <div key={order.id} className="glass rounded-xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Order #{order.id}</span>
                    <Badge variant={
                      order.status === 'delivered' ? 'success' :
                      order.status === 'cancelled' ? 'error' :
                      order.status === 'pending' ? 'warning' : 'default'
                    }>
                      {order.status}
                    </Badge>
                  </div>
                  <span className="text-sm font-semibold text-purple-400">
                    {formatCurrency(parseFloat(order.total))}
                  </span>
                </div>
                <div className="space-y-0.5">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between text-xs text-muted-foreground">
                      <span>
                        {item.quantity}x {
                          item.combo?.name?.en || 
                          (item.combo?.name ? Object.values(item.combo.name)[0] : 
                           (item.product?.name?.en || (item.product?.name ? Object.values(item.product.name)[0] : "Unknown Item")))
                        }
                        {item.combo && <span className="ml-1 text-[8px] font-bold text-amber-500 uppercase tracking-tighter">(Combo)</span>}
                        {item.isGift && ' (Gift)'}
                      </span>
                      <span>{formatCurrency(parseFloat(item.price) * item.quantity)}</span>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-muted-foreground mt-1.5">
                  {new Date(order.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Create Table Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Add New Table">
        <div className="space-y-4">
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Table Number</label>
            <input
              type="number"
              value={newTableNumber}
              onChange={(e) => setNewTableNumber(e.target.value)}
              placeholder="e.g., 13"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50"
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Table Name (optional)</label>
            <input
              type="text"
              value={newTableName}
              onChange={(e) => setNewTableName(e.target.value)}
              placeholder="e.g., Window Seat"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            A unique 8-character Table ID will be generated automatically.
          </p>
          <Button onClick={handleCreateTable} className="w-full">
            Create Table
          </Button>
        </div>
      </Modal>
    </div>
  );
}
