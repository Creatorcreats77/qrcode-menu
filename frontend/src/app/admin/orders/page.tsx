"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Clock,
  CheckCircle,
  ChefHat,
  Truck,
  XCircle,
  RefreshCw,
  Filter,
  Gift,
  ShoppingCart,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { getSocket } from "@/lib/socket";
import toast from "react-hot-toast";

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
    product?: {
      name: Record<string, string>;
    };
    combo?: {
      name: Record<string, string>;
      price: string;
    };
  }[];
}

interface Table {
  id: number;
  number: number;
  name: string;
}

import { useCartStore } from "@/store/cart-store";

const LABELS = {
  orders: { en: "Orders", tk: "Sargytlar", ru: "Заказы", tr: "Siparisler" },
  subtitle: { en: "Real-time order management and tracking", tk: "Real wagtda sargyt dolandyryşy we yzarlaýyş", ru: "Управление и отслеживание заказов в реальном времени", tr: "Gercek zamanli siparis yonetimi ve takibi" },
  allTables: { en: "All Tables", tk: "Ähli Stollar", ru: "Все столы", tr: "Tum Masalar" },
  table: { en: "Table", tk: "Stol", ru: "Стол", tr: "Masa" },
  notes: { en: "Notes", tk: "Bellikler", ru: "Заметки", tr: "Notlar" },
  total: { en: "Total", tk: "Jemi", ru: "Итого", tr: "Toplam" },
  nextStatus: { en: "Next Status", tk: "Indiki Ýagdaý", ru: "След. статус", tr: "Siradaki Durum" },
  cancel: { en: "Cancel", tk: "Yza al", ru: "Отмена", tr: "Iptal" },
  combo: { en: "Combo", tk: "Kombo", ru: "Комбо", tr: "Kombo" },
  gift: { en: "Gift", tk: "Sowgat", ru: "Подарок", tr: "Hediye" },
  noOrders: { en: "No active orders", tk: "Işjeň sargyt ýok", ru: "Активных заказов нет", tr: "Aktif siparis yok" },
  searchOrders: { en: "Search orders...", tk: "Sargyt gözle...", ru: "Поиск заказов...", tr: "Siparis ara..." },
};

const STATUS_LABELS: Record<string, Record<string, string>> = {
  pending: { en: "Pending", tk: "Garaşylýar", ru: "Ожидание", tr: "Beklemede" },
  preparing: { en: "Preparing", tk: "Taýýarlanýar", ru: "Готовится", tr: "Hazirlaniyor" },
  ready: { en: "Ready", tk: "Taýýar", ru: "Готово", tr: "Hazir" },
  delivered: { en: "Delivered", tk: "Gowşuryldy", ru: "Доставлено", tr: "Teslim Edildi" },
  cancelled: { en: "Cancelled", tk: "Yza alyndy", ru: "Отменено", tr: "Iptal Edildi" },
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("");
  const [tableFilter, setTableFilter] = useState<number | null>(null);
  const { language } = useCartStore();

  const t = (key: keyof typeof LABELS) => LABELS[key][language as keyof (typeof LABELS)[typeof key]] || LABELS[key].en;
  const ts = (status: string) => STATUS_LABELS[status]?.[language as keyof (typeof STATUS_LABELS)[typeof status]] || STATUS_LABELS[status]?.en || status;

  const statusConfig: Record<
    string,
    { label: string; color: string; icon: any; badge: string }
  > = {
    pending: {
      label: ts("pending"),
      color: "text-yellow-400",
      icon: Clock,
      badge: "warning",
    },
    preparing: {
      label: ts("preparing"),
      color: "text-blue-400",
      icon: ChefHat,
      badge: "default",
    },
    ready: {
      label: ts("ready"),
      color: "text-green-400",
      icon: CheckCircle,
      badge: "success",
    },
    delivered: {
      label: ts("delivered"),
      color: "text-gray-400",
      icon: Truck,
      badge: "default",
    },
    cancelled: {
      label: ts("cancelled"),
      color: "text-red-400",
      icon: XCircle,
      badge: "error",
    },
  };

  const fetchOrders = async () => {
    try {
      const params = new URLSearchParams();
      if (filter) params.set("status", filter);
      if (tableFilter) params.set("tableId", tableFilter.toString());
      const query = params.toString() ? `?${params.toString()}` : "";
      const data = await api.get<{ orders: Order[] }>(`/orders${query}`, true);
      setOrders(data.orders);
    } catch (error) {
      console.error("Failed to fetch orders:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    api
      .get<Table[]>("/tables")
      .then(setTables)
      .catch(() => {});

    const socket = getSocket();
    socket.emit("join-admin");

    socket.on("order-received", (order: Order) => {
      setOrders((prev) => [order, ...prev]);
      toast.success(
        `New order from Table ${order.table?.number || order.tableId}`,
      );
    });

    socket.on("order-status-updated", (updated: Order) => {
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    });

    return () => {
      socket.off("order-received");
      socket.off("order-status-updated");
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
      toast.error(error.message || "Failed to update order status");
    }
  };

  const closeBill = async (tableId: number) => {
    try {
      await api.post(`/orders/table/${tableId}/close-bill`, {}, true);
      toast.success(`Bill closed for Table ${tableId}`);
      fetchOrders(); // Refresh orders list
    } catch (error: any) {
      toast.error(error.message || "Failed to close bill");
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
        <Skeleton className="h-12 w-48 rounded-xl" />
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold dark:text-white">{t('orders')}</h1>
          <p className="text-sm text-zinc-500 font-medium mt-1">
            {orders.length} {t('orders').toLowerCase()} found
          </p>
        </div>
        <button
          onClick={fetchOrders}
          className="flex items-center gap-2 px-4 py-2.5 bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 rounded-xl transition-all text-sm font-bold text-zinc-600 dark:text-white"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          {language === 'tk' ? 'Tazele' : language === 'ru' ? 'Обновить' : language === 'tr' ? 'Yenile' : 'Refresh'}
        </button>
      </div>

      {/* Filters Section */}
      <div className="bg-white dark:bg-zinc-900 rounded-[24px] p-6 shadow-sm border border-black/5 dark:border-white/10 space-y-6">
        {/* Status Filters */}
        <div>
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">
            {language === 'tk' ? 'Ýagdaý boýunça süzgüç' : language === 'ru' ? 'Фильтр по статусу' : language === 'tr' ? 'Duruma gore filtrele' : 'Filter by Status'}
          </p>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setFilter("")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                !filter
                  ? "bg-orange-600 text-white border-orange-600 shadow-lg shadow-orange-600/20"
                  : "bg-zinc-50 dark:bg-black/20 text-zinc-500 dark:text-zinc-400 border-black/5 dark:border-white/5 hover:bg-zinc-100 dark:hover:bg-white/5"
              }`}
            >
              {language === 'tk' ? 'Ähli Sargytlar' : language === 'ru' ? 'Все заказы' : language === 'tr' ? 'Tum Siparisler' : 'All Orders'}
            </button>
            {Object.entries(statusConfig).map(([key, config]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-2 ${
                  filter === key
                    ? "bg-orange-600 text-white border-orange-600 shadow-lg shadow-orange-600/20"
                    : "bg-zinc-50 dark:bg-black/20 text-zinc-500 dark:text-zinc-400 border-black/5 dark:border-white/5 hover:bg-zinc-100 dark:hover:bg-white/5"
                }`}
              >
                <config.icon
                  size={14}
                  className={filter === key ? "text-white" : config.color}
                />
                {config.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table Filter */}
        {tables.length > 0 && (
          <div className="pt-4 border-t border-black/5 dark:border-white/5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
                <Filter size={12} /> {language === 'tk' ? 'Stol boýunça süzgüç' : language === 'ru' ? 'Фильтр по столу' : language === 'tr' ? 'Masaya gore filtrele' : 'Filter by Table'}
              </p>
              {tableFilter && (
                <button
                  onClick={() => closeBill(tableFilter)}
                  className="px-3 py-1 bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 text-[10px] font-bold rounded-lg hover:bg-red-200 dark:hover:bg-red-500/30 transition-all"
                >
                  {language === 'tk' ? 'Hasaby ýap' : language === 'ru' ? 'Закрыть счет' : language === 'tr' ? 'Hesabi Kapat' : 'Close Bill'} {t('table')} {tableFilter}
                </button>
              )}
            </div>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setTableFilter(null)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                  tableFilter === null
                    ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-zinc-900 dark:border-white"
                    : "bg-zinc-50 dark:bg-black/20 text-zinc-500 border-black/5 dark:border-white/5"
                }`}
              >
                {t('allTables')}
              </button>
              {tables.map((table) => (
                <button
                  key={table.id}
                  onClick={() => setTableFilter(table.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                    tableFilter === table.id
                      ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-zinc-900 dark:border-white"
                      : "bg-zinc-50 dark:bg-black/20 text-zinc-500 border-black/5 dark:border-white/5"
                  }`}
                >
                  {table.name || `${t('table')} ${table.number}`}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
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
                exit={{ opacity: 0, scale: 0.95 }}
                className="group"
              >
                <div
                  className={`bg-white dark:bg-zinc-900 p-6 rounded-[24px] shadow-sm border transition-all ${
                    hasGiftItems
                      ? "border-pink-500/20 ring-1 ring-pink-500/10"
                      : "border-black/5 dark:border-white/10"
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start gap-6">
                    <div className="flex-1">
                      {/* Order Header */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-12 h-12 rounded-[16px] flex items-center justify-center shadow-sm border ${
                              hasGiftItems
                                ? "bg-pink-50 border-pink-100 text-pink-500"
                                : order.status === "pending"
                                  ? "bg-orange-50 border-orange-100 text-orange-500"
                                  : order.status === "preparing"
                                    ? "bg-blue-50 border-blue-100 text-blue-500"
                                    : order.status === "ready"
                                      ? "bg-emerald-50 border-emerald-100 text-emerald-500"
                                      : "bg-zinc-50 border-zinc-100 text-zinc-400"
                            }`}
                          >
                            {hasGiftItems ? (
                              <Gift size={22} />
                            ) : (
                              <StatusIcon size={22} />
                            )}
                          </div>
                          <div>
                            <h3 className="font-bold dark:text-white">
                              Order #{order.id}
                            </h3>
                            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                              {new Date(order.createdAt).toLocaleTimeString()}{" "}
                              &bull;{" "}
                              {new Date(order.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {hasGiftItems && (
                            <span className="text-[10px] font-bold bg-pink-100 dark:bg-pink-500/20 text-pink-600 dark:text-pink-400 px-3 py-1 rounded-full uppercase">
                              Gift
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-bold px-3 py-1 rounded-full uppercase border ${
                              order.status === "pending"
                                ? "bg-orange-100/50 border-orange-200 text-orange-600"
                                : order.status === "preparing"
                                  ? "bg-blue-100/50 border-blue-200 text-blue-600"
                                  : order.status === "ready"
                                    ? "bg-emerald-100/50 border-emerald-200 text-emerald-600"
                                    : "bg-zinc-100/50 border-zinc-200 text-zinc-500"
                            }`}
                          >
                            {config.label}
                          </span>
                        </div>
                      </div>

                      {/* Order Info */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div className="bg-zinc-50 dark:bg-black/20 p-3 rounded-2xl border border-black/5 dark:border-white/5">
                          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">
                            Table
                          </p>
                          <p className="text-sm font-bold dark:text-white">
                            Table {order.table?.number}{" "}
                            <span className="text-zinc-400 font-medium text-xs">
                              #{order.sessionId}
                            </span>
                          </p>
                        </div>
                        {order.notes && (
                          <div className="bg-orange-50/50 dark:bg-orange-500/5 p-3 rounded-2xl border border-orange-100 dark:border-orange-500/10">
                            <p className="text-[10px] font-bold text-orange-400 uppercase tracking-widest mb-1">
                              Instructions
                            </p>
                            <p className="text-sm font-medium dark:text-orange-200">
                              {order.notes}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Items List */}
                      <div className="space-y-2">
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                          Ordered Items
                        </p>
                        <div className="bg-zinc-50 dark:bg-black/20 rounded-2xl border border-black/5 dark:border-white/5 overflow-hidden">
                          {order.items.map((item, idx) => {
                            const isCombo = !!item.combo;
                            const nameObj = isCombo ? item.combo?.name : item.product?.name;
                            const displayName = nameObj?.en || (nameObj ? Object.values(nameObj)[0] : "Unknown Item");

                            return (
                              <div
                                key={item.id}
                                className={`flex items-center justify-between p-3 ${
                                  idx !== order.items.length - 1
                                    ? "border-b border-black/5 dark:border-white/5"
                                    : ""
                                } ${isCombo ? "bg-amber-500/5" : ""}`}
                              >
                                <div className="flex items-center gap-3">
                                  <span
                                    className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shadow-sm ${
                                      isCombo
                                        ? "bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400"
                                        : "bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                                    }`}
                                  >
                                    {item.quantity}x
                                  </span>
                                  <div className="flex flex-col">
                                    <span className={`text-sm font-bold ${isCombo ? "text-amber-700 dark:text-amber-400" : "dark:text-white"}`}>
                                      {displayName}
                                    </span>
                                    {isCombo && (
                                      <span className="text-[10px] font-bold text-amber-500/70 uppercase tracking-tighter">
                                        Combo Menu
                                      </span>
                                    )}
                                  </div>
                                  {item.isGift && (
                                    <Gift size={12} className="text-pink-500" />
                                  )}
                                  {isCombo && (
                                    <ShoppingCart size={12} className="text-amber-500" />
                                  )}
                                </div>
                                <div className="flex flex-col items-end">
                                  <span className={`text-xs font-bold ${isCombo ? "text-amber-600 dark:text-amber-400" : "text-zinc-500"}`}>
                                    {formatCurrency(parseFloat(item.price) * item.quantity)}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Actions Side */}
                    <div className="lg:w-48 flex flex-col lg:items-end justify-between lg:pt-2">
                      <div className="text-right mb-6 lg:mb-0">
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">
                          Total Amount
                        </p>
                        <p className="text-3xl font-black dark:text-white">
                          {formatCurrency(parseFloat(order.total))}
                        </p>
                      </div>

                      <div className="flex flex-col gap-2 w-full">
                        {nextStatus && (
                          <button
                            onClick={() => updateStatus(order.id, nextStatus)}
                            className={`w-full py-3 rounded-xl font-bold text-sm transition-all shadow-lg active:scale-95 ${
                              nextStatus === "preparing"
                                ? "bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20"
                                : nextStatus === "ready"
                                  ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20"
                                  : "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-black/20"
                            }`}
                          >
                            Mark as {statusConfig[nextStatus]?.label}
                          </button>
                        )}
                        {order.status === "pending" && (
                          <button
                            onClick={() => updateStatus(order.id, "cancelled")}
                            className="w-full py-3 rounded-xl font-bold text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all"
                          >
                            Cancel Order
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {orders.length === 0 && (
          <div className="text-center py-20 bg-white dark:bg-zinc-900 rounded-[24px] border border-black/5 dark:border-white/10 shadow-sm">
            <div className="w-16 h-16 bg-zinc-50 dark:bg-black/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <ShoppingCart size={28} className="text-zinc-200" />
            </div>
            <h3 className="text-lg font-bold dark:text-white">
              No orders found
            </h3>
            <p className="text-sm text-zinc-400 mt-1 font-medium">
              Try changing your filters or checking back later.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
