
import React, { useCallback, useEffect, useState } from 'react';
import { Order, OrderStatus } from '../types';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const ORDER_COLUMNS: { id: OrderStatus; label: string; color: string }[] = [
  { id: 'new', label: 'New', color: 'bg-blue-500' },
  { id: 'cooking', label: 'Cooking', color: 'bg-orange-500' },
  { id: 'ready', label: 'Ready', color: 'bg-green-500' },
  { id: 'completed', label: 'Completed', color: 'bg-gray-500' },
];

export const OrdersPage = () => {
  const { activeBusiness, activeOutlet, accessibleOutlets, isBootstrapped } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [selectedOutletId, setSelectedOutletId] = useState<string>('all');

  useEffect(() => {
    setSelectedOutletId(activeOutlet?.id ?? 'all');
  }, [activeBusiness?.id, activeOutlet?.id]);

  const fetchOrders = useCallback(async (opts?: { silent?: boolean }) => {
    const silent = opts?.silent === true;
    if (!isBootstrapped) return;
    if (!silent) setLoading(true);

    if (!activeBusiness?.id) {
      setOrders([]);
      setError(null);
      setLoading(false);
      return;
    }

    const params = {
      businessId: activeBusiness.id,
      ...(selectedOutletId !== 'all' ? { outletId: selectedOutletId } : {}),
    };
    const visibleStatuses = ORDER_COLUMNS.map((c) => c.id);

    try {
      // Use list here (not getActive RPC) because this page also shows completed orders.
      const response = await api.orders.list({
        ...params,
        status: visibleStatuses,
        sort: 'created_at:desc',
      } as any);
      setOrders((response.data ?? []) as Order[]);
      setError(null);
    } catch (err: any) {
      setOrders([]);
      setError(err?.message || 'Gagal memuat order');
    } finally {
      setLoading(false);
    }
  }, [activeBusiness?.id, isBootstrapped, selectedOutletId]);

  useEffect(() => {
    if (!isBootstrapped) return;

    fetchOrders();
    const interval = setInterval(() => {
      fetchOrders({ silent: true });
    }, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, [fetchOrders, isBootstrapped]);

  const advanceStatus = async (orderId: string, currentStatus: OrderStatus) => {
    if (updatingOrderId === orderId) return;

    const statusFlow: Record<OrderStatus, OrderStatus> = {
      'new': 'cooking',
      'cooking': 'ready',
      'ready': 'completed',
      'completed': 'completed',
      'cancelled': 'cancelled'
    };
    
    const nextStatus = statusFlow[currentStatus];
    if (!nextStatus) return;

    try {
      setUpdatingOrderId(orderId);
      setError(null);
      // Use centralized API
      await api.orders.updateStatus(orderId, nextStatus);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? ({ ...o, status: nextStatus } as Order) : o)));
      await fetchOrders({ silent: true });
    } catch (err: any) {
      setError(err?.message || 'Gagal update status order');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const getElapsedTime = (isoString: string) => {
    const totalMinutes = Math.max(0, Math.floor((Date.now() - new Date(isoString).getTime()) / 60000));
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;

    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const getOrderDisplayNumber = (order: any) => {
    const directValue =
      order?.order_number ??
      order?.orderNumber ??
      order?.order_no ??
      order?.orderNo ??
      order?.number;

    if (directValue !== null && directValue !== undefined && String(directValue).trim() !== '') {
      return String(directValue);
    }

    if (typeof order?.id === 'string' && order.id.trim() !== '') {
      return order.id.slice(-6).toUpperCase();
    }

    return 'N/A';
  };

  if (loading) return <div>Loading orders...</div>;

  return (
    <div className="h-[calc(100vh-120px)] overflow-x-auto">
      {error ? (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button onClick={() => fetchOrders()} className="ml-3 font-semibold underline">
            Coba lagi
          </button>
        </div>
      ) : null}
      <div className="h-full flex flex-col">
        <div className="mb-3 flex items-center justify-end">
          <label className="flex items-center gap-2 text-sm text-gray-600">
            Outlet
            <select
              value={selectedOutletId}
              onChange={(e) => setSelectedOutletId(e.target.value)}
              className="min-w-[220px] rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="all">All Outlets</option>
              {accessibleOutlets.map((outlet) => (
                <option key={outlet.id} value={outlet.id}>
                  {outlet.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex-1 flex gap-6 min-w-[1000px]">
          {ORDER_COLUMNS.map(col => (
            <div key={col.id} className="flex-1 flex flex-col bg-gray-100 rounded-xl overflow-hidden border border-gray-200">
              <div className={`p-3 ${col.color} text-white font-bold flex justify-between items-center`}>
                <span>{col.label}</span>
                <span className="bg-white/20 px-2 py-0.5 rounded-full text-xs">
                  {orders.filter(o => o.status === col.id).length}
                </span>
              </div>
              
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {orders.filter(o => o.status === col.id).map(order => (
                  <div key={order.id} className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col gap-2 group hover:border-indigo-300 transition-colors">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-bold text-lg text-gray-900">#{getOrderDisplayNumber(order)}</span>
                        <div className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                          <span className={`px-1.5 py-0.5 rounded ${order.type === 'takeaway' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'}`}>
                            {order.type === 'dine_in' ? 'Dine In' : 'Takeaway'}
                          </span>
                          {order.table_id && <span>â€¢ {order.table_id}</span>}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-mono font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded inline-block">
                          {getElapsedTime(order.created_at)}
                        </span>
                        <div className="mt-1 max-w-[220px] break-all text-[11px] font-mono text-gray-400 leading-tight" title={order.created_at}>
                          {order.created_at}
                        </div>
                      </div>
                    </div>
                    
                    <div className="border-t border-gray-100 pt-2 mt-1">
                      {(order.items || []).map((item, idx) => (
                        <div key={idx} className="flex justify-between text-sm py-0.5">
                          <span className="text-gray-600"><span className="font-bold text-gray-900">{item.quantity}x</span> {item.name}</span>
                        </div>
                      ))}
                    </div>

                    {order.status !== 'completed' ? (
                      <button 
                        onClick={() => advanceStatus(order.id, order.status)}
                        disabled={updatingOrderId === order.id}
                        className="mt-2 w-full py-2 bg-indigo-50 text-indigo-700 font-medium rounded-lg hover:bg-indigo-100 transition-colors text-sm disabled:opacity-60 disabled:cursor-wait"
                      >
                        {updatingOrderId === order.id ? 'Updating...' : 'Move to Next Stage'}
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
